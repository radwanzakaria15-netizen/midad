/* بوابة الطالب (مثل Classroom): دخول بالحساب ← «أقسامي» ← الانضمام برمز القسم.
   كل قسم يُفتح وحده بعد إعادة تحميل الصفحة حتى لا تختلط البيانات. */
(()=>{
  const SESSION='midad_student_session',ACTIVE='midad_student_active',OPEN='midad_open_class',PENDING='midad_pending_class',OAUTH='midad_student_oauth';
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const say=m=>window.toast?.(m);
  const read=()=>{try{return JSON.parse(localStorage.getItem(SESSION))}catch{return null}};
  let opening=false,signup=false;

  /* رابط QR (‎?join=‎) يمر أيضاً عبر تسجيل الدخول، ثم يتم الانضمام. */
  const url=new URL(location.href),token=url.searchParams.get('join');
  if(token){sessionStorage.setItem(PENDING,token);url.searchParams.delete('join');history.replaceState(null,'',url)}
  const saved=read();if(saved)sessionStorage.setItem('midad_skey_'+saved.code,saved.key);

  const css=document.createElement('style');
  css.textContent='.mc-wrap{max-width:520px;margin:20px auto;display:grid;gap:12px}.mc-wrap form{display:grid;gap:10px}.mc-wrap input{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid #8885;font-size:16px;background:var(--paper,#fff);color:inherit}.mc-card{display:grid;gap:4px;text-align:start;padding:18px;border-radius:18px;border:1px solid #8883;border-inline-start:6px solid #17695a;background:var(--paper,#fff);color:inherit;cursor:pointer}.mc-card b{font-size:18px}#midadBackClasses{display:none;margin:0 0 10px}body.student-mode #midadBackClasses{display:inline-flex}';
  document.head.appendChild(css);

  async function post(path,body,headers){
    const r=await fetch(path,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body),cache:'no-store'});
    const data=await r.json().catch(()=>({}));
    if(!r.ok){const e=new Error(data.error||'تعذر الاتصال بالخادم.');e.status=r.status;throw e}
    return data;
  }
  async function classes(body){
    const s=read(),data=await post('/api/student-classes',{...body,code:s.code});
    data.classes.forEach(c=>sessionStorage.setItem('midad_skey_'+c.code,s.key));
    return data;
  }
  function signIn(data){
    localStorage.setItem(SESSION,JSON.stringify({code:data.code,key:data.key}));
    sessionStorage.setItem('midad_skey_'+data.code,data.key);
    sessionStorage.setItem(ACTIVE,'1');
    const main=document.getElementById('main');main.innerHTML='';window.midadStudentGate(main);
  }
  window.midadStudentSignOut=function(){
    localStorage.removeItem(SESSION);
    Object.keys(sessionStorage).filter(k=>k.startsWith('midad_skey_')||k===ACTIVE||k===OPEN).forEach(k=>sessionStorage.removeItem(k));
    location.reload();
  };

  function loginScreen(main){
    main.innerHTML='<div class="mc-wrap" data-mc><section class="card student-login-card" style="margin:0;width:100%;box-sizing:border-box">'+
      '<div class="student-login-mark">مِداد</div><h2>'+(signup?'إنشاء حساب طالب':'دخول الطالب')+'</h2>'+
      '<button type="button" class="btn light" data-google style="width:100%;margin-bottom:14px">المتابعة بحساب Google</button><p class="muted">أو</p>'+
      '<form>'+(signup?'<input name="name" placeholder="الاسم واللقب" autocomplete="name" maxlength="70" required>':'')+
      '<input name="login" placeholder="اسم المستخدم أو البريد الإلكتروني" autocomplete="username" maxlength="80" required dir="auto">'+
      '<input name="password" type="password" placeholder="كلمة المرور (6 أحرف على الأقل)" autocomplete="'+(signup?'new':'current')+'-password" maxlength="64" required>'+
      '<button class="btn primary">'+(signup?'إنشاء الحساب':'دخول')+'</button></form>'+
      '<button type="button" class="btn light" data-switch style="margin-top:12px">'+(signup?'لدي حساب — دخول':'ليس لدي حساب — إنشاء حساب')+'</button></section></div>';
    main.querySelector('[data-switch]').onclick=()=>{signup=!signup;loginScreen(main)};
    main.querySelector('[data-google]').onclick=async()=>{
      if(!window.midadSupabase){say('خدمة Google غير متاحة حالياً.');return}
      sessionStorage.setItem(OAUTH,'1');
      const {error}=await window.midadSupabase.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname,queryParams:{prompt:'select_account'}}});
      if(error){sessionStorage.removeItem(OAUTH);say(error.message)}
    };
    const form=main.querySelector('form');
    form.onsubmit=async e=>{
      e.preventDefault();const button=form.querySelector('button');button.disabled=true;
      try{signIn(await post('/api/student-account',{action:signup?'register':'login',...Object.fromEntries(new FormData(form))}))}
      catch(error){say(error.message);button.disabled=false}
    };
  }

  function classList(main,data){
    main.innerHTML='<div class="mc-wrap" data-mc><h2>أقسامي</h2><p class="muted">'+E(data.account.name)+'</p>'+
      (data.classes.length?data.classes.map(c=>'<button class="mc-card" data-code="'+E(c.code)+'"><b>'+E(c.className)+'</b><span>الأستاذ: '+E(c.teacher)+'</span><small class="muted">'+E(c.level)+'</small></button>').join(''):'<p class="muted">لم تنضم إلى أي قسم بعد. اطلب رمز القسم من أستاذك.</p>')+
      '<form class="card" data-action="join"><b>الانضمام إلى قسم</b><input name="value" maxlength="7" placeholder="رمز القسم (7 خانات)" autocomplete="off" autocapitalize="off" dir="ltr"><button class="btn primary">＋ انضمام</button></form>'+
      '<details><summary>لدي معرّف قديم من أستاذ (6 أرقام)</summary><form data-action="link" style="margin-top:8px"><input name="value" maxlength="6" inputmode="numeric" placeholder="المعرّف" autocomplete="off"><button class="btn light">ضمّه إلى حسابي</button></form></details>'+
      '<button type="button" class="btn light" onclick="midadStudentSignOut()">تسجيل الخروج</button></div>';
    main.querySelectorAll('.mc-card').forEach(card=>card.onclick=()=>{sessionStorage.setItem(OPEN,card.dataset.code);location.reload()});
    main.querySelectorAll('form[data-action]').forEach(form=>form.onsubmit=async e=>{
      e.preventDefault();
      const value=String(new FormData(form).get('value')).trim(),action=form.dataset.action;if(!value)return;
      try{classList(main,await classes({action,[action==='join'?'classCode':'memberCode']:value}));say(action==='join'?'تم الانضمام.':'تم ضم القسم.')}
      catch(error){say(error.message)}
    });
  }

  /* تستدعيها studentPortal() عندما لا يكون هناك قسم مفتوح. */
  window.midadStudentGate=async function(main){
    if(opening||main.querySelector('[data-mc]'))return;
    if(!read()){loginScreen(main);return}
    sessionStorage.setItem(ACTIVE,'1');
    main.innerHTML='<div class="mc-wrap" data-mc><p class="muted">جارٍ تحميل أقسامك…</p></div>';
    try{
      let data=await classes({action:'list'});
      const pending=sessionStorage.getItem(PENDING);
      if(pending){
        sessionStorage.removeItem(PENDING);
        try{data=await classes({action:'join',token:pending});say('تم الانضمام.')}catch(error){say(error.message)}
      }
      classList(main,data);
    }catch(error){
      if([401,404].includes(error.status)){localStorage.removeItem(SESSION);loginScreen(main);return}
      main.innerHTML='<div class="mc-wrap" data-mc><p>'+E(error.message)+'</p><button class="btn primary" onclick="location.reload()">إعادة المحاولة</button><button class="btn light" onclick="midadStudentSignOut()">تسجيل الخروج</button></div>';
    }
  };

  /* العودة من Google: نستبدل جلسة Supabase بجلسة طالب (تستدعيها supabase-auth.js). */
  window.midadFinishStudentGoogle=async function(client,session){
    try{
      const data=await post('/api/student-account',{action:'google'},{Authorization:'Bearer '+session.access_token});
      window.midadChooseRole('student');signIn(data);
    }catch(error){window.midadChooseRole('student');say(error.message)}
    finally{await client.auth.signOut({scope:'local'})}
  };

  document.addEventListener('DOMContentLoaded',()=>{
    const goHome=window.midadGoHome;
    window.midadGoHome=function(){sessionStorage.removeItem(ACTIVE);return goHome?.apply(this,arguments)};
    const member=sessionStorage.getItem(OPEN);sessionStorage.removeItem(OPEN);
    if(member&&read()){
      opening=true;window.midadChooseRole('student');
      window.midadStudentLogin(member).then(ok=>{
        opening=false;
        if(!ok){window.midadStudentGate(document.getElementById('main'));return}
        const back=document.createElement('button');back.id='midadBackClasses';back.className='btn light';back.textContent='→ أقسامي';
        back.onclick=()=>location.reload();
        document.querySelector('.topbar')?.appendChild(back);
      });
    }else if(sessionStorage.getItem(PENDING)||sessionStorage.getItem(ACTIVE))window.midadChooseRole('student');
  });
})();
