/* مِداد — الانضمام إلى قسم عبر رمز QR
   (أ) صفحة الطالب: تظهر عند فتح رابط ‎?join=TOKEN‎ (من مسح الرمز).
   (ب) جهة الأستاذ: نافذة رمز QR للقسم + سحب الطلاب الجدد تلقائيًا إلى القسم. */
(() => {
  const JOIN_TOKEN = new URLSearchParams(location.search).get('join') || '';
  const isTok = t => /^[A-Za-z0-9]{16,40}$/.test(t || '');
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const $ = id => document.getElementById(id);
  const say = m => (typeof window.toast === 'function' ? window.toast(m) : alert(m));

  /* ============ (أ) صفحة انضمام الطالب ============ */
  if (JOIN_TOKEN) {
    window.midadJoinMode = true;
    const css = document.createElement('style');
    css.textContent = `
      body.midad-joining{overflow:hidden}
      #midad-join{position:fixed;inset:0;z-index:10001;overflow:auto;display:grid;place-items:center;padding:20px;direction:rtl;
        background:#f1f4f1;font-family:Cairo,Tajawal,sans-serif;color:#25362d}
      #midad-join *{box-sizing:border-box}
      .mj-wrap{width:min(420px,100%);display:grid;gap:16px}
      .mj-brand{text-align:center}
      .mj-brand b{display:block;font-size:30px;font-weight:900}
      .mj-brand small{color:#6f7d74;font-size:12px;font-weight:600}
      .mj-card{background:#fff;border:1px solid #dde5de;border-radius:22px;padding:24px 22px;box-shadow:0 2px 4px rgba(37,54,45,.04),0 12px 30px -14px rgba(37,54,45,.16)}
      .mj-chip{display:inline-block;background:#e9f1ec;color:#2f6f52;border-radius:99px;padding:5px 12px;font-size:11px;font-weight:800;margin-bottom:10px}
      .mj-card h1{font-size:22px;margin:0 0 4px;font-weight:900}
      .mj-card p{font-size:13px;color:#6f7d74;margin:0 0 16px;line-height:1.8}
      .mj-card label{display:block;font-size:12px;font-weight:800;margin:0 2px 6px}
      .mj-card input{width:100%;height:50px;border:1px solid #dde5de;border-radius:12px;background:#fafcfa;padding:0 14px;font:600 15px Cairo,Tajawal,sans-serif;color:#25362d;outline:0}
      .mj-card input:focus{border-color:#2f6f52;box-shadow:0 0 0 3px rgba(47,111,82,.12)}
      .mj-btn{width:100%;min-height:50px;margin-top:14px;border:0;border-radius:12px;background:#2f6f52;color:#fff;font:900 14px Cairo,Tajawal,sans-serif;cursor:pointer}
      .mj-btn:disabled{opacity:.65;cursor:wait}
      .mj-btn.ghost{background:#fff;color:#2f6f52;border:1px solid #cfdcd2}
      .mj-err{margin-top:12px;padding:10px 12px;border-radius:10px;background:#f8ecea;color:#8c3b31;font-size:12px;line-height:1.8;display:none}
      .mj-err.show{display:block}
      .mj-code{direction:ltr;text-align:center;font-size:40px;font-weight:900;letter-spacing:6px;color:#25594a;background:#e9f1ec;border-radius:16px;padding:16px 8px;margin:6px 0 4px;user-select:all}
      .mj-note{font-size:12px;color:#6f7d74;text-align:center;margin-top:16px;line-height:1.8}
      .mj-spin{width:26px;height:26px;border:3px solid #dde5de;border-top-color:#2f6f52;border-radius:50%;animation:mjspin .8s linear infinite;margin:18px auto}
      @keyframes mjspin{to{transform:rotate(360deg)}}
      @media(prefers-color-scheme:dark){
        #midad-join{background:#17211b;color:#e7efe9}.mj-card{background:#202c25;border-color:#33433a}
        .mj-card input{background:#1a251f;border-color:#33433a;color:#e7efe9}.mj-chip,.mj-code{background:#1a2b21;color:#8fd0aa}
        .mj-card p,.mj-brand small,.mj-note{color:#9fb0a4}.mj-btn.ghost{background:#202c25;border-color:#33433a;color:#8fd0aa}
      }`;
    document.head.appendChild(css);
    const root = document.createElement('section');
    root.id = 'midad-join';
    root.innerHTML = '<div class="mj-wrap"><div class="mj-brand"><b>مِداد</b><small>الانضمام إلى القسم</small></div><div class="mj-card" id="mj-body"><div class="mj-spin"></div><p style="text-align:center;margin:0">جارٍ التحقق من الرمز…</p></div></div>';
    const mount = () => { document.body.classList.add('midad-joining'); document.body.insertBefore(root, document.body.firstChild); };
    document.body ? mount() : document.addEventListener('DOMContentLoaded', mount);

    const body = () => $('mj-body');
    const memKey = 'midad_join_' + JOIN_TOKEN;
    const api = async (path, opt) => {
      const r = await fetch(path, opt);
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || 'تعذر الاتصال بالخادم.');
      return j;
    };
    function showDone(info, className) {
      body().innerHTML = '<span class="mj-chip">تم الانضمام ✓</span><h1>أهلاً ' + esc(info.name) + '</h1><p>تم تسجيلك في قسم «' + esc(className) + '». هذا معرّفك الشخصي، احتفظ به لتدخل به إلى فضائك في أي وقت:</p>' +
        '<div class="mj-code" id="mj-code">' + esc(info.studentCode) + '</div>' +
        '<button class="mj-btn" id="mj-enter">الدخول إلى فضائي</button><button class="mj-btn ghost" id="mj-copy">نسخ المعرّف</button>' +
        '<p class="mj-note">التقط صورة للشاشة أو انسخ المعرّف كي لا تنساه.</p>';
      $('mj-copy').onclick = async () => { try { await navigator.clipboard.writeText(info.studentCode); $('mj-copy').textContent = 'تم النسخ ✓'; } catch { $('mj-copy').textContent = 'حدّد الأرقام وانسخها يدويًا'; } };
      $('mj-enter').onclick = async () => {
        history.replaceState(null, '', location.pathname);
        window.midadJoinMode = false;
        document.body.classList.remove('midad-joining');
        root.remove();
        if (typeof window.midadChooseRole === 'function') window.midadChooseRole('student');
        setTimeout(() => { const i = $('studentLoginCode'); if (i && window.midadStudentLogin) { i.value = info.studentCode; window.midadStudentLogin(); } }, 150);
      };
    }
    async function start() {
      if (!isTok(JOIN_TOKEN)) { body().innerHTML = '<h1>الرابط غير صالح</h1><p>اطلب من أستاذك رمز QR جديدًا.</p>'; return; }
      let cls;
      try { cls = await api('/api/join?t=' + encodeURIComponent(JOIN_TOKEN)); }
      catch (e) { body().innerHTML = '<h1>تعذّر الانضمام</h1><p>' + esc(e.message) + '</p>'; return; }
      let saved = null; try { saved = JSON.parse(localStorage.getItem(memKey) || 'null'); } catch {}
      if (saved && saved.studentCode) { showDone(saved, cls.className); return; }
      body().innerHTML = '<span class="mj-chip">' + esc(cls.level || 'قسم دراسي') + '</span><h1>' + esc(cls.className) + '</h1><p>الأستاذ: ' + esc(cls.teacher) + (cls.school ? ' · ' + esc(cls.school) : '') + '<br>اكتب اسمك الكامل لتنضم إلى هذا القسم مباشرة.</p>' +
        '<form id="mj-form" novalidate><label for="mj-name">الاسم واللقب</label><input id="mj-name" autocomplete="name" maxlength="70" placeholder="مثال: أمين بن علي"><div class="mj-err" id="mj-err" role="alert"></div><button class="mj-btn" id="mj-go" type="submit">انضمام إلى القسم</button></form>';
      body().insertAdjacentHTML('beforeend', '<form id="mj-have" novalidate style="margin-top:18px"><label for="mj-mine">لديك معرّف في مِداد؟ أضف القسم إليه</label><input id="mj-mine" inputmode="numeric" maxlength="6" placeholder="معرّفك (6 أرقام)"><div class="mj-err" id="mj-have-err" role="alert"></div><button class="mj-btn ghost" type="submit">انضمام بمعرّفي</button></form>');
      $('mj-have').onsubmit = async ev => {
        ev.preventDefault();
        const code = $('mj-mine').value.replace(/\D/g, ''), err = $('mj-have-err');
        err.classList.remove('show');
        try {
          await api('/api/student-classes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action: 'join', code, token: JOIN_TOKEN }) });
          sessionStorage.setItem('midad_account', code);
          location.replace(location.pathname);
        } catch (e) { err.textContent = e.message; err.classList.add('show'); }
      };
      $('mj-form').onsubmit = async ev => {
        ev.preventDefault();
        const name = $('mj-name').value.replace(/\s+/g, ' ').trim(), err = $('mj-err'), go = $('mj-go');
        err.classList.remove('show');
        if (name.length < 3 || !name.includes(' ')) { err.textContent = 'اكتب اسمك الكامل (الاسم واللقب).'; err.classList.add('show'); return; }
        go.disabled = true; go.textContent = 'جارٍ الانضمام…';
        try {
          const r = await api('/api/join', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: JOIN_TOKEN, name }) });
          const info = { name: r.student.name, studentCode: r.student.studentCode };
          try { localStorage.setItem(memKey, JSON.stringify(info)); } catch {}
          showDone(info, r.className);
        } catch (e) { err.textContent = e.message; err.classList.add('show'); go.disabled = false; go.textContent = 'انضمام إلى القسم'; }
      };
    }
    start();
  }

  /* ============ (ب) جهة الأستاذ ============ */
  const newToken = () => Array.from(crypto.getRandomValues(new Uint8Array(18))).map(b => 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 54]).join('');
  window.midadNewJoinToken = newToken;
  const joinUrl = tok => location.origin + location.pathname + '?join=' + tok;
  const getClass = cid => (window.db || db).classes.find(c => c.id === cid);
  const isGuest = () => document.body.classList.contains('midad-guest') || !window.midadSupabase;

  function qrHtml(c) {
    const url = joinUrl(c.joinToken);
    return { url, svg: window.midadQRSvg(url, { fg: '#1f3a2c', bg: '#ffffff' }) };
  }
  function joinedCount(cid) { return (db.students || []).filter(s => s.classId === cid && (s.joinedVia === 'qr' || s.joinedVia === 'code')).length; }

  window.midadClassQR = function (cid, fresh) {
    const c = getClass(cid); if (!c) return;
    if (!isTok(c.joinToken)) { c.joinToken = newToken(); c.joinEnabled = true; save(); }
    if (c.joinEnabled === undefined) c.joinEnabled = true;
    const on = c.joinEnabled !== false, q = qrHtml(c);
    const guestNote = isGuest() ? '<div class="midad-qr-warn">أنت في الوضع المؤقت. سجّل الدخول بحساب حتى يعمل الانضمام عبر QR ويُحفظ الطلاب سحابيًا.</div>' : '';
    openModal(
      fresh ? 'تم إنشاء القسم ✓' : 'رمز انضمام القسم',
      fresh ? 'اعرض هذا الرمز على طلابك: عند مسحه ينضمون إلى «' + esc(c.name) + '» مباشرة بمعرّفاتهم.' : 'قسم «' + esc(c.name) + '» — يمسحه الطالب بكاميرا هاتفه فيُسجَّل ضمن القسم.',
      '<style>.midad-qr-box{display:grid;justify-items:center;gap:12px;margin:6px 0 12px}.midad-qr-frame{background:#fff;border:1px solid #dde5de;border-radius:18px;padding:12px;width:min(270px,72vw)}.midad-qr-frame svg{display:block;width:100%;height:auto}.midad-qr-frame.off{opacity:.25;filter:grayscale(1)}.midad-qr-link{direction:ltr;font-size:11px;color:#6f7d74;word-break:break-all;text-align:center;user-select:all;max-width:100%}.midad-qr-stat{font-weight:800;font-size:13px;color:#2f6f52}.midad-qr-warn{background:#f9f3e7;color:#8a6420;border-radius:10px;padding:10px 12px;font-size:12px;line-height:1.8;margin-bottom:8px}.midad-qr-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}</style>' +
      guestNote + '<div class="midad-qr-box"><div class="midad-qr-frame' + (on ? '' : ' off') + '" id="midadQrFrame">' + q.svg + '</div>' +
      '<div style="text-align:center">رمز القسم<br><b id="midadClassCode" dir="ltr" style="font-size:28px;letter-spacing:4px;user-select:all">…</b></div><div class="midad-qr-stat" id="midadQrStat">' + (on ? 'انضمّ عبر QR: ' + joinedCount(cid) + ' طالب' : 'الانضمام موقوف') + '</div><div class="midad-qr-link">' + esc(q.url) + '</div></div>' +
      '<div class="midad-qr-row"><button class="btn primary small" onclick="midadQrCopy(\'' + cid + '\')">نسخ الرابط</button><button class="btn light small" onclick="midadQrPrint(\'' + cid + '\')">طباعة</button>' +
      (navigator.share ? '<button class="btn light small" onclick="midadQrShare(\'' + cid + '\')">مشاركة</button>' : '') +
      '<button class="btn light small" onclick="midadQrToggle(\'' + cid + '\')">' + (on ? 'إيقاف الانضمام' : 'تفعيل الانضمام') + '</button><button class="btn light small" onclick="midadQrRenew(\'' + cid + '\')">رمز جديد</button></div>' +
      '<div class="modal-actions"><button class="btn light" onclick="closeModal()">إغلاق</button></div>');
    pull(); window.__midadQrCid = cid;
    /* الرمز القصير مشتق من رمز QR، بالطريقة نفسها في الخادم. */
    crypto.subtle.digest('SHA-256', new TextEncoder().encode('class:' + c.joinToken)).then(hash => {
      const el = $('midadClassCode');
      if (el) el.textContent = Array.from(new Uint8Array(hash).slice(0, 7), b => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
    });
  };
  window.midadQrCopy = async cid => { const c = getClass(cid); try { await navigator.clipboard.writeText(joinUrl(c.joinToken)); say('تم نسخ رابط الانضمام'); } catch { say('انسخ الرابط يدويًا'); } };
  window.midadQrShare = cid => { const c = getClass(cid); navigator.share({ title: 'الانضمام إلى ' + c.name, text: 'انضم إلى قسم ' + c.name + ' على مِداد', url: joinUrl(c.joinToken) }).catch(() => {}); };
  window.midadQrToggle = cid => { const c = getClass(cid); c.joinEnabled = c.joinEnabled === false; save(); say(c.joinEnabled ? 'تم تفعيل الانضمام' : 'تم إيقاف الانضمام'); window.midadClassQR(cid); };
  window.midadQrRenew = async cid => {
    const ok = await (window.ui?.confirm ? ui.confirm('سيتوقف الرمز الحالي عن العمل ويُنشأ رمز جديد. الطلاب المنضمّون سابقًا لا يتأثرون.', { title: 'إنشاء رمز جديد', icon: '!', okText: 'إنشاء' }) : confirm('إنشاء رمز جديد؟'));
    if (!ok) return; const c = getClass(cid); c.joinToken = newToken(); c.joinEnabled = true; save(); window.midadClassQR(cid); say('تم إنشاء رمز جديد');
  };
  window.midadQrPrint = cid => {
    const c = getClass(cid), q = qrHtml(c), w = window.open('', '_blank'); if (!w) { say('اسمح بالنوافذ المنبثقة للطباعة'); return; }
    w.document.write('<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><title>QR — ' + esc(c.name) + '</title><style>body{font-family:Cairo,Tahoma,sans-serif;text-align:center;padding:40px;color:#25362d}h1{font-size:30px;margin:0 0 6px}p{color:#6f7d74;font-size:16px}svg{width:380px;max-width:90%;height:auto;margin:20px auto;display:block}small{direction:ltr;display:block;color:#888;font-size:12px}</style><h1>' + esc(c.name) + '</h1><p>امسح الرمز بكاميرا هاتفك للانضمام إلى القسم</p>' + q.svg + '<small>' + esc(q.url) + '</small><script>onload=()=>setTimeout(()=>print(),300)<\/script></html>');
    w.document.close();
  };

  /* سحب الطلاب المنضمّين عبر QR إلى مساحة الأستاذ */
  let pulling = false;
  async function pull() {
    if (JOIN_TOKEN || pulling || isGuest() || !document.body.classList.contains('midad-authenticated')) return;
    pulling = true;
    try {
      const { data } = await window.midadSupabase.auth.getSession();
      const access = data?.session?.access_token; if (!access) return;
      /* طلاب ألغوا تسجيلهم من أقسامهم */
      try {
        const lr = await fetch('/api/join?leaves=1', { headers: { Authorization: 'Bearer ' + access }, cache: 'no-store' });
        if (lr.ok) {
          const ids = ((await lr.json()).ids || []).map(String);
          const gone = db.students.filter(s => ids.includes(String(s.id)));
          if (gone.length) {
            db.students = db.students.filter(s => !ids.includes(String(s.id)));
            if (save() !== false) {
              await fetch('/api/join', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + access }, body: JSON.stringify({ ackLeaves: ids }) });
              say(gone.length === 1 ? 'غادر القسم: ' + gone[0].name : 'غادر ' + gone.length + ' طلاب أقسامهم');
              if (!document.getElementById('modal')?.classList.contains('wide')) render();
            }
          } else if (ids.length) {
            await fetch('/api/join', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + access }, body: JSON.stringify({ ackLeaves: ids }) });
          }
        }
      } catch (e) { console.warn('Midad leave pull:', e); }
      const r = await fetch('/api/join?inbox=1', { headers: { Authorization: 'Bearer ' + access }, cache: 'no-store' });
      if (!r.ok) return;
      const { students = [] } = await r.json();
      if (!students.length) return;
      let added = 0;
      students.forEach(s => {
        if (!db.students.some(x => x.id === s.id) && db.classes.some(c => c.id === s.classId)) { db.students.push(s); added++; }
      });
      if (added && save() === false) return;
      await fetch('/api/join', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + access }, body: JSON.stringify({ ack: students.map(s => s.id) }) });
      if (added) {
        say(added === 1 ? 'انضم طالب جديد عبر QR' : 'انضم ' + added + ' طلاب جدد عبر QR');
        if (!document.getElementById('modal')?.classList.contains('wide')) render();
        const st = $('midadQrStat'), cid = window.__midadQrCid; if (st && cid) st.textContent = 'انضمّ عبر QR: ' + joinedCount(cid) + ' طالب';
      }
    } catch (e) { console.warn('Midad join pull:', e); } finally { pulling = false; }
  }
  window.midadJoinPull = pull;
  if (!JOIN_TOKEN) {
    setInterval(() => { if (!document.hidden) pull(); }, (window.midadLite && window.midadLite.on) ? 20000 : 8000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pull(); });
    setTimeout(pull, 3000);
  }
})();
