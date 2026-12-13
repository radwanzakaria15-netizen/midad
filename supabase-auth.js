/* Midad teacher authentication — Supabase JS v2 */
(() => {
  const SUPABASE_URL = 'https://titltzjtsxmlqadpmezr.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_2084oivvToJNqZvQwHTBiA_YXR3ouo7';
  const authStorage = {
    getItem(key){return (localStorage.getItem('midad_auth_remember')==='false'?sessionStorage.getItem(key):localStorage.getItem(key)) || sessionStorage.getItem(key) || localStorage.getItem(key);},
    setItem(key,value){if(localStorage.getItem('midad_auth_remember')==='false'){sessionStorage.setItem(key,value);localStorage.removeItem(key);}else{localStorage.setItem(key,value);sessionStorage.removeItem(key);}},
    removeItem(key){localStorage.removeItem(key);sessionStorage.removeItem(key);}
  };
  if(!window.supabase||!window.supabase.createClient){
    document.documentElement.classList.remove('midad-boot');
    const box=document.createElement('div');
    box.setAttribute('style','position:fixed;inset:0;z-index:2147483646;display:grid;place-items:center;padding:24px;background:#f1f4f1;color:#25362d;font-family:Cairo,Tajawal,sans-serif;direction:rtl;text-align:center');
    box.innerHTML='<div><h2 style="margin:0 0 10px">تعذّر تحميل مكتبة تسجيل الدخول</h2><p style="margin:0 0 16px;color:#6f7d74">تحقق من اتصال الإنترنت ثم أعد المحاولة. قد تكون بعض الشبكات تحجب الخدمة.</p><button type="button" onclick="location.reload()" style="padding:12px 26px;border:0;border-radius:12px;background:#2f6f52;color:#fff;font:inherit;font-weight:700">إعادة المحاولة</button></div>';
    (document.body||document.documentElement).appendChild(box);
    const sp=document.getElementById('midadSplash');if(sp)sp.remove();
    return;
  }
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {auth:{storage:authStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  let busy = false;
  let currentUser = null;
  window.midadGetTeacherIdentity = () => currentUser?.id || ('guest-' + (document.getElementById('teacherName')?.textContent || 'teacher'));

  const css = document.createElement('style');
  css.textContent = `
    .app,.mobile-nav{display:none!important}
    body.midad-authenticated .app{display:block!important}
    @media(max-width:760px){body.midad-authenticated .mobile-nav{display:flex!important}}
      @media(min-width:761px){body .mobile-nav,body.midad-authenticated .mobile-nav{display:none!important}}
    body.student-mode .mobile-nav{display:none!important}
    .mobile-nav [hidden]{display:none!important}
    body.midad-guest [onclick="midadSignOut()"]{display:none!important}

    #midad-auth-gate{
      --a-bg:#f1f4f1;--a-card:#fff;--a-text:#25362d;--a-muted:#6f7d74;--a-line:#dde5de;
      --a-green:#2f6f52;--a-green-d:#255942;--a-soft:#e9f1ec;--a-err:#a4473c;
      min-height:100vh;min-height:100svh;display:grid;place-items:center;padding:20px;
      background:var(--a-bg);color:var(--a-text);font-family:Cairo,Tajawal,sans-serif;
      position:fixed;inset:0;z-index:9999;overflow:auto;direction:rtl;
    }
    body.midad-at-welcome #midad-auth-gate{display:none!important}
    #midad-auth-gate *{box-sizing:border-box}
    .ma-wrap{width:min(400px,100%);display:grid;gap:18px}
    .ma-brand{display:flex;align-items:center;justify-content:center;gap:12px}
    .ma-logo{width:48px;height:48px;border-radius:15px;background:var(--a-green);display:grid;place-items:center}
    .ma-logo svg{width:26px;height:26px;stroke:#fff;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .ma-brand strong{font-size:28px;font-weight:900;color:var(--a-text);line-height:1}
    .ma-brand small{display:block;font-size:11px;color:var(--a-muted);margin-top:5px;font-weight:600}
    .ma-card{background:var(--a-card);border:1px solid var(--a-line);border-radius:22px;padding:24px 22px 20px;box-shadow:0 2px 4px rgba(37,54,45,.04),0 12px 30px -14px rgba(37,54,45,.16)}
    .ma-tabs{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;background:var(--a-soft);border-radius:13px;margin-bottom:20px}
    .ma-tabs button{border:0;background:transparent;height:40px;border-radius:10px;font:800 13px Cairo,Tajawal,sans-serif;color:var(--a-muted);cursor:pointer;transition:background .15s,color .15s}
    .ma-tabs button.active{background:#fff;color:var(--a-green);box-shadow:0 1px 3px rgba(37,54,45,.12)}
    .ma-title{font-size:20px;font-weight:900;margin:0 0 4px}
    .ma-sub{font-size:12px;color:var(--a-muted);margin:0 0 16px;line-height:1.8}
    .midad-auth-field{display:block;margin:12px 0}
    .midad-auth-field>span{display:block;font-size:12px;font-weight:800;margin:0 2px 6px}
    .midad-auth-input-wrap{height:48px;display:flex;align-items:center;gap:10px;padding:0 13px;border:1px solid var(--a-line);border-radius:12px;background:#fafcfa;transition:border-color .15s,box-shadow .15s}
    .midad-auth-input-wrap:focus-within{border-color:var(--a-green);box-shadow:0 0 0 3px rgba(47,111,82,.12)}
    .midad-auth-input-wrap>svg{width:18px;height:18px;flex:none;stroke:#7b9484;fill:none;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
    .midad-auth-input-wrap input{min-width:0;width:100%;height:100%;border:0!important;outline:0!important;background:transparent!important;box-shadow:none!important;color:var(--a-text);font:600 14px Cairo,Tajawal,sans-serif;padding:0!important}
    .midad-auth-input-wrap input[dir=ltr]{direction:ltr;text-align:left}
    .midad-auth-input-wrap input::placeholder{color:#9aa69e;font-weight:500}
    .midad-auth-eye{width:30px;height:30px;flex:none;border:0;border-radius:8px;background:transparent;color:var(--a-muted);display:grid;place-items:center;cursor:pointer}
    .midad-auth-eye svg{width:17px;height:17px;stroke:currentColor;fill:none;stroke-width:1.8}
    .midad-auth-error{display:none;color:var(--a-err);font-size:11px;margin:5px 3px 0;line-height:1.6}
    .midad-auth-error.show{display:block}
    .midad-auth-strength{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin:8px 2px 0}
    .midad-auth-strength i{height:4px;border-radius:8px;background:#e1e8e2}
    .midad-auth-strength[data-level="1"] i:nth-child(-n+1),.midad-auth-strength[data-level="2"] i:nth-child(-n+2),.midad-auth-strength[data-level="3"] i:nth-child(-n+3),.midad-auth-strength[data-level="4"] i{background:#5f9a78}
    .midad-auth-row{display:flex;align-items:center;justify-content:space-between;margin:12px 2px 2px}
    .midad-auth-remember{display:flex;align-items:center;gap:9px;color:var(--a-muted);font-size:12px;font-weight:700;cursor:pointer}
    .midad-auth-remember input{position:absolute;opacity:0;pointer-events:none}
    .midad-auth-switch{width:38px;height:22px;border-radius:20px;background:#d5ded7;position:relative;transition:background .2s}
    .midad-auth-switch:after{content:'';position:absolute;top:3px;right:3px;width:16px;height:16px;border-radius:50%;background:#fff;transition:transform .2s;box-shadow:0 1px 2px rgba(0,0,0,.2)}
    .midad-auth-remember input:checked+.midad-auth-switch{background:var(--a-green)}
    .midad-auth-remember input:checked+.midad-auth-switch:after{transform:translateX(-16px)}
    .midad-auth-submit{width:100%;min-height:50px;margin-top:18px;border:0;border-radius:12px;background:var(--a-green);color:#fff;font:900 14px Cairo,Tajawal,sans-serif;display:flex;align-items:center;justify-content:center;gap:9px;cursor:pointer;transition:background .15s}
    .midad-auth-submit:hover{background:#285f46}
    .midad-auth-submit:disabled{opacity:.7;cursor:wait}
    .midad-auth-spinner{width:17px;height:17px;border:2px solid rgba(255,255,255,.35);border-top-color:#fff;border-radius:50%;animation:midad-spin .7s linear infinite}
    @keyframes midad-spin{to{transform:rotate(360deg)}}
    .midad-auth-success{width:24px;height:24px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.2)}
    .midad-auth-success svg{width:15px;height:15px;stroke:#fff;fill:none;stroke-width:2.5}
    .midad-auth-divider{display:flex;align-items:center;gap:11px;margin:18px 0 12px;color:#8b978f;font-size:11px;font-weight:700}
    .midad-auth-divider:before,.midad-auth-divider:after{content:'';height:1px;flex:1;background:var(--a-line)}
    .midad-auth-google{width:100%;height:48px;border:1px solid var(--a-line);border-radius:12px;background:#fff;color:var(--a-text);display:flex;align-items:center;justify-content:center;gap:10px;font:800 13px Cairo,Tajawal,sans-serif;cursor:pointer}
    .midad-auth-google:hover{background:#f6f9f6}
    .midad-auth-google svg{width:18px;height:18px}
    .midad-auth-guest{width:100%;margin-top:8px;min-height:38px;border:0;background:transparent;color:var(--a-green);font:800 12px Cairo,Tajawal,sans-serif;cursor:pointer}
    .midad-auth-msg{font-size:12px;line-height:1.8;margin-top:12px;padding:10px 12px;border-radius:10px;display:none;white-space:pre-wrap}
    .midad-auth-msg.show{display:block}
    .midad-auth-msg.error{background:#f8ecea;color:#8c3b31}
    .midad-auth-msg.ok{background:#e9f1ec;color:#25594a}
    .midad-auth-note{font-size:11px;line-height:1.8;color:var(--a-muted);text-align:center;margin:14px 0 0}
    .ma-foot{text-align:center;font-size:11px;color:var(--a-muted)}
    @media(prefers-color-scheme:dark){
      #midad-auth-gate{--a-bg:#17211b;--a-card:#202c25;--a-text:#e7efe9;--a-muted:#9fb0a4;--a-line:#33433a;--a-green:#4f9a73;--a-soft:#1a251f}
      .ma-tabs button.active{background:#2b3a31;color:#8fd0aa}
      .midad-auth-input-wrap{background:#1a251f}
      .midad-auth-switch{background:#3a4b40}
      .midad-auth-google{background:#26352c}.midad-auth-google:hover{background:#2d3d33}
      .midad-auth-msg.error{background:#3a2522;color:#f0b8b0}.midad-auth-msg.ok{background:#1f3328;color:#a6e2b7}
      .midad-auth-input-wrap input:-webkit-autofill{-webkit-box-shadow:0 0 0 1000px #1a251f inset!important;-webkit-text-fill-color:#e7efe9!important}
    }
    @media(prefers-reduced-motion:reduce){#midad-auth-gate *{animation:none!important;transition:none!important}}
  `;
  document.head.appendChild(css);
  const gate = document.createElement('section');
  gate.id = 'midad-auth-gate';
  gate.innerHTML = `
    <div class="ma-wrap">
      <button type="button" onclick="window.midadGoHome?.()" style="justify-self:start;border:1px solid var(--a-line);background:var(--a-card);color:var(--a-text);border-radius:12px;padding:10px 18px;font:800 13px Cairo,Tajawal,sans-serif;cursor:pointer">→ رجوع إلى اختيار أستاذ / طالب</button>
      <div class="ma-brand"><div class="ma-logo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5.5c2.8-.9 5.4-.4 8 1.4v12c-2.6-1.8-5.2-2.3-8-1.4z"/><path d="M20 5.5c-2.8-.9-5.4-.4-8 1.4v12c2.6-1.8 5.2-2.3 8-1.4z"/></svg></div><div><strong>مِداد</strong><small>مساحة الأستاذ التعليمية</small></div></div>
      <div class="ma-card">
        <h2 class="ma-title">دخول الأستاذ</h2>
        <p class="ma-sub" id="midad-auth-sub"></p>
        <button type="button" class="midad-auth-google" id="midad-auth-google"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.9 6.1-15Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"/><path fill="#4A90E2" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z"/><path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.8 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3c1.6-4.9 6.1-8.5 11.4-8.5Z"/></svg>المتابعة باستخدام Google</button>
        <div class="midad-auth-msg" id="midad-auth-msg" role="status" aria-live="polite"></div>
        <details id="midad-legacy" style="margin-top:14px;font-size:12px">
          <summary>لدي حساب قديم بالاسم وكلمة السر</summary>
          <form id="midad-auth-form">
            <label class="midad-auth-field"><span>الاسم الكامل</span><div class="midad-auth-input-wrap"><input id="midad-auth-name" autocomplete="username" maxlength="90" required></div></label>
            <label class="midad-auth-field"><span>كلمة السر</span><div class="midad-auth-input-wrap"><input id="midad-auth-password" type="password" autocomplete="current-password" required dir="ltr"></div></label>
            <button class="midad-auth-submit" id="midad-auth-submit" type="submit">متابعة لربط Google</button>
          </form>
        </details>
      </div>
    </div>`;
  document.body.insertBefore(gate, document.body.firstChild);
  /* عند التحديث: إن كانت هناك جلسة محفوظة لأستاذ فلا تُظهر شاشة الدخول لحظةً قبل استعادة الجلسة. */
  try{
    const hasSaved=[localStorage,sessionStorage].some(s=>s.getItem('sb-titltzjtsxmlqadpmezr-auth-token'));
    if(hasSaved&&localStorage.getItem('midad_role')==='teacher')gate.style.display='none';
  }catch(e){}

  const byId=id=>document.getElementById(id);
  const INTRO='سجّل الدخول بحساب Google لمتابعة عملك.';
  /* العودة من Google بعد ضغط الطالب على زر Google: لا تُعامل كجلسة أستاذ. */
  const OAUTH='midad_student_oauth';
  let studentReturn=sessionStorage.getItem(OAUTH)==='1'&&/access_token=|[?&]code=/.test(location.href);
  sessionStorage.removeItem(OAUTH);
  let linking=null; /* حساب قديم بانتظار ربط Google */
  function message(text,type='ok'){const el=byId('midad-auth-msg');el.textContent=text;el.className='midad-auth-msg show '+type;}
  const isGoogle=user=>{const m=user.app_metadata||{};return (m.providers||[m.provider]).includes('google');};
  /* الأسماء القديمة كانت تُحوَّل إلى بريد داخلي لأن Supabase يشترط بريدًا. */
  async function nameToEmail(name){
    const n=String(name||'').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
    if(n.includes('@'))return n;
    const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(n));
    return 'u'+Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,40)+'@users.midad.app';
  }
  window.midadGuestMode = () => {
    currentUser=null;
    if(window.midadUseGuestWorkspace)window.midadUseGuestWorkspace();
    gate.style.display='none';
    document.body.classList.add('midad-authenticated','midad-guest');
  };
  function resetGate(){
    linking=null;byId('midad-legacy').hidden=false;byId('midad-auth-sub').textContent=INTRO;
    byId('midad-auth-msg').className='midad-auth-msg';byId('midad-auth-google').disabled=false;
  }
  function showGate(){
    if(window.midadJoinMode||document.body.classList.contains('student-mode'))return;
    if(typeof window.closeModal==='function')window.closeModal();
    document.body.classList.remove('midad-guest','midad-authenticated');currentUser=null;
    resetGate();gate.style.display='grid';
  }
  function showWorkspace(user){
    if(document.body.classList.contains('student-mode'))return;
    if(!isGoogle(user)){
      linking=user;currentUser=null;document.body.classList.remove('midad-authenticated','midad-guest');gate.style.display='grid';
      byId('midad-legacy').hidden=true;
      byId('midad-auth-sub').textContent='أصبح الدخول بحساب Google إلزامياً. اضغط الزر لربط حسابك، وستبقى بياناتك كما هي.';
      return;
    }
    document.body.classList.remove('midad-guest');
    const changedUser=!currentUser||currentUser.id!==user.id;currentUser=user;
    if(changedUser&&typeof window.midadUseUserWorkspace==='function')window.midadUseUserWorkspace(user);
    gate.style.display='none';document.body.classList.add('midad-authenticated');
  }
  /* عند اختيار «أستاذ»: يدخل صاحب الجلسة مباشرة، وغيره يرى تسجيل الدخول. */
  window.midadRequireTeacher=async()=>{
    const {data}=await client.auth.getSession();
    if(data.session?.user)showWorkspace(data.session.user);else showGate();
  };
  byId('midad-auth-form').addEventListener('submit',async event=>{
    event.preventDefault();if(busy)return;busy=true;
    try{
      const email=await nameToEmail(byId('midad-auth-name').value);
      const {error}=await client.auth.signInWithPassword({email,password:byId('midad-auth-password').value});
      if(error)throw error;
    }catch(error){message(/invalid login/i.test(error.message)?'الاسم أو كلمة السر غير صحيحة.':error.message,'error');}
    finally{busy=false;}
  });
  byId('midad-auth-google').addEventListener('click',async()=>{
    if(busy)return;busy=true;sessionStorage.removeItem(OAUTH);
    try{
      const options={redirectTo:window.location.origin+window.location.pathname,queryParams:{prompt:'select_account'}};
      const {error}=linking?await client.auth.linkIdentity({provider:'google',options}):await client.auth.signInWithOAuth({provider:'google',options});
      if(error)throw error;
    }catch(error){message(error.message||'تعذّر بدء تسجيل الدخول عبر Google.','error');}
    finally{busy=false;}
  });
  window.midadSignOut=async()=>{if(typeof window.closeModal==='function')window.closeModal();const {error}=await client.auth.signOut();if(error)toast(error.message);};
  window.midadSupabase=client;
  const domReady=new Promise(done=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',done):done());
  client.auth.onAuthStateChange((event,session)=>{
    if(studentReturn)return;
    if(session?.user){showWorkspace(session.user);}
    else if(event==='SIGNED_OUT'){if(window.midadCloudStop)window.midadCloudStop();showGate();}
  });
  client.auth.getSession().then(async({data,error})=>{
    if(studentReturn){
      await domReady;studentReturn=false;
      if(data.session)await window.midadFinishStudentGoogle(client,data.session);
      return;
    }
    if(error)message(error.message,'error');
    if(data.session?.user)showWorkspace(data.session.user);else showGate();
  });
})();
