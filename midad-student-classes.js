/* بوابة الطالب (مثل Classroom): دخول بالحساب ← «أقسامي» ← الانضمام برمز القسم.
   كل قسم يُفتح وحده بعد إعادة تحميل الصفحة حتى لا تختلط البيانات. */
(()=>{
  const SESSION='midad_student_session',ACTIVE='midad_student_active',OPEN='midad_open_class',PENDING='midad_pending_class',OAUTH='midad_student_oauth';
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const say=m=>window.toast?.(m);
  const read=()=>{try{return JSON.parse(localStorage.getItem(SESSION))}catch{return null}};
  let opening=false,signup=false;
  const CACHE='midad_my_classes';
  const remember=data=>localStorage.setItem(CACHE,JSON.stringify(data));
  const booted=()=>document.documentElement.classList.remove('midad-boot');
  const loading=(main,text)=>{main.innerHTML='<div class="mc-wrap" data-mc><p class="muted" style="text-align:center">'+text+'</p></div>'};

  /* رابط QR (‎?join=‎) يمر أيضاً عبر تسجيل الدخول، ثم يتم الانضمام. */
  const url=new URL(location.href),token=url.searchParams.get('join');
  if(token){sessionStorage.setItem(PENDING,token);url.searchParams.delete('join');history.replaceState(null,'',url)}
  const fromGoogle=sessionStorage.getItem(OAUTH)==='1'&&/access_token=|[?&]code=/.test(location.href);
  const saved=read();if(saved)sessionStorage.setItem('midad_skey_'+saved.code,saved.key);

  const css=document.createElement('style');
  css.textContent='.mc-wrap{max-width:520px;margin:20px auto;display:grid;gap:12px}.mc-wrap form{display:grid;gap:10px}.mc-wrap input{width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid #8885;font-size:16px;background:var(--paper,#fff);color:inherit}.mc-card{display:grid;gap:4px;text-align:start;padding:18px;border-radius:18px;border:1px solid #8883;border-inline-start:6px solid #17695a;background:var(--paper,#fff);color:inherit;cursor:pointer}.mc-card b{font-size:18px}#midadBackClasses{display:none;margin:0 0 10px}body.student-mode #midadBackClasses{display:inline-flex}';
  css.textContent+=`
  .mc-home{gap:16px;margin-top:4px;padding-bottom:96px}
  .mc-head{display:flex;align-items:center;justify-content:space-between}.mc-head h2{margin:0;font-size:26px}
  .mc-me{position:relative}.mc-me summary{list-style:none;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(135deg,#1d4ed8,#38bdf8);color:#fff;font-weight:900;font-size:19px;cursor:pointer}.mc-me summary::-webkit-details-marker{display:none}
  .mc-me>div{position:absolute;inset-inline-end:0;top:52px;z-index:5;min-width:210px;display:grid;gap:10px;padding:14px;border-radius:16px;background:var(--paper,#fff);box-shadow:0 12px 32px #0003;text-align:center}.mc-me>div button{border:0;border-radius:10px;padding:10px;background:#8882;color:inherit;font:inherit;font-weight:800}
  .mc-home .mc-class{position:relative;overflow:hidden;display:flex;flex-direction:column;align-items:flex-start;width:100%;min-height:178px;box-sizing:border-box;padding:20px 22px;border-radius:26px;background:radial-gradient(120% 90% at 100% 0%,#ffffff2e,transparent 55%),linear-gradient(125deg,var(--a),var(--b));color:#fff;text-align:start;cursor:pointer;box-shadow:0 12px 26px -12px var(--a);-webkit-tap-highlight-color:transparent;outline:0}
  .mc-class:focus-visible{box-shadow:0 0 0 3px #fff,0 0 0 6px var(--a)}
  .mc-class:active{transform:scale(.985)}
  .mc-class.is-hidden{opacity:.55;filter:saturate(.6)}
  .mc-class .mc-art{position:absolute;inset-inline-end:10px;bottom:8px;width:158px;opacity:.26;pointer-events:none}
  .mc-class .mc-art.full{inset:0;width:100%;height:100%;opacity:1}
  .mc-class span{position:relative;max-width:100%;color:#fff}
  .mc-title{max-width:calc(100% - 44px)!important;font-size:24px;line-height:1.5;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;text-shadow:0 1px 8px #0002}
  .mc-level{margin-top:2px;font-size:13px;font-weight:700;opacity:.92}
  .mc-teacher{margin-top:auto;padding-top:20px;display:flex;align-items:center;gap:9px;font-size:14px;font-weight:700}
  .mc-teacher i{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:#ffffff38;font-style:normal;font-weight:900}
  .mc-class .mc-dots{position:absolute;top:8px;inset-inline-end:8px;z-index:2;width:44px;height:44px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;background:transparent;color:#fff;cursor:pointer}
  .mc-dots:active,.mc-dots:hover{background:#ffffff2e}
  .mc-dots svg{width:22px;height:22px;fill:currentColor}
  .mc-showhidden{justify-self:center;border:0;background:transparent;color:inherit;font:inherit;font-weight:800;font-size:14px;padding:10px 16px;border-radius:12px;opacity:.75;cursor:pointer}
  dialog.mc-menu{margin:auto auto 0;width:100%;max-width:520px;border-radius:26px 26px 0 0;padding:10px 12px calc(14px + env(safe-area-inset-bottom,0px));gap:2px}
  dialog.mc-menu[open]{display:grid}
  .mc-menu .mc-menu-title{display:block;padding:12px 14px 8px;font-size:15px;opacity:.7;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .mc-menu button{width:100%;box-sizing:border-box;border:0;border-radius:14px;padding:15px 14px;background:transparent;color:inherit;font:inherit;font-weight:800;font-size:16px;text-align:start;cursor:pointer}
  .mc-menu button:hover,.mc-menu button:active{background:#8881}
  .mc-menu button.danger{color:#b42318}
  .mc-empty{text-align:center;padding:48px 20px;border:2px dashed #8885;border-radius:20px}
  html body .mc-home button.mc-fab{position:fixed;inset-inline-end:20px;bottom:calc(22px + env(safe-area-inset-bottom,0px));z-index:30;width:62px;height:62px;border:0;border-radius:20px;background:#1d4ed8!important;color:#fff!important;font-size:30px;box-shadow:0 10px 24px #1d4ed866;cursor:pointer}
  .mc-sheet{width:min(420px,calc(100% - 32px));box-sizing:border-box;border:0;border-radius:24px;padding:22px;background:var(--paper,#fff);color:var(--ink,#263a46);direction:rtl}.mc-sheet::backdrop{background:#0f172a99}
  .mc-sheet h3,.mc-sheet p{margin:0}.mc-sheet input{text-align:center;font-size:24px;letter-spacing:4px}.mc-sheet input::placeholder{letter-spacing:0;font-size:17px}.mc-err{color:#b42318;font-size:13px}`;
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
  function store(data){
    localStorage.removeItem(CACHE);
    localStorage.setItem(SESSION,JSON.stringify({code:data.code,key:data.key}));
    sessionStorage.setItem('midad_skey_'+data.code,data.key);
    sessionStorage.setItem(ACTIVE,'1');
  }
  function signIn(data){
    store(data);
    const main=document.getElementById('main');main.innerHTML='';window.midadStudentGate(main);
  }
  window.midadStudentSignOut=function(){
    localStorage.removeItem(SESSION);localStorage.removeItem(CACHE);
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

  /* أغلفة الأقسام: لون ورسمة ثابتان لكل قسم. */
  const L=window.MIDAD_LOOK;
  const hash=t=>[...String(t)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7);
  const initial=t=>E([...String(t||'؟').trim()][0]||'؟');

  let showHidden=false;
  const hidKey=()=>'midad_hidden_classes_'+((read()||{}).code||'');
  const hiddenList=()=>{try{return JSON.parse(localStorage.getItem(hidKey()))||[]}catch{return[]}};
  const setHidden=l=>{try{localStorage.setItem(hidKey(),JSON.stringify(l))}catch{}};
  const DOTS='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="5" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="19" r="2.2"/></svg>';
  function classCard(c,i,hid){
    const h=hash(c.className+c.teacher),t=L.themeOf(c.look,h);
    return '<div class="mc-class'+(hid?' is-hidden':'')+'" role="button" tabindex="0" data-code="'+E(c.code)+'" style="--a:'+t[0]+';--b:'+t[1]+'">'+
      L.artHtml(c.look,h,'mc-art')+
      '<button type="button" class="mc-dots" data-menu="'+E(c.code)+'" aria-label="خيارات القسم">'+DOTS+'</button>'+
      '<span class="mc-title" dir="auto">'+E(c.className)+'</span><span class="mc-level" dir="auto">'+E(c.level)+'</span>'+
      '<span class="mc-teacher"><i>'+initial(c.teacher)+'</i><bdi>'+E(c.teacher)+'</bdi></span></div>';
  }
  function classList(main,data){
    const name=data.account.name,all=data.classes,hid=hiddenList();
    const shown=all.map((c,i)=>({c,i,h:hid.includes(c.code)})).filter(x=>showHidden||!x.h);
    const hiddenCount=all.filter(c=>hid.includes(c.code)).length;
    main.innerHTML='<div class="mc-wrap mc-home" data-mc>'+
      '<header class="mc-head"><h2>أقسامي</h2><details class="mc-me"><summary aria-label="حسابي">'+initial(name)+'</summary><div><b dir="auto">'+E(name)+'</b><button type="button" onclick="midadStudentSignOut()">تسجيل الخروج</button></div></details></header>'+
      (shown.length?shown.map(x=>classCard(x.c,x.i,x.h)).join(''):'<div class="mc-empty">'+(all.length?'<b>كل أقسامك مخفية</b><p>اضغط «الأقسام المخفية» لإظهارها.</p>':'<b>لا توجد أقسام بعد</b><p>اضغط زر ＋ وأدخل رمز القسم الذي أعطاك إياه أستاذك.</p>')+'</div>')+
      (hiddenCount?'<button type="button" class="mc-showhidden">'+(showHidden?'إخفاء الأقسام المخفية':'الأقسام المخفية ('+hiddenCount+')')+'</button>':'')+
      '<button type="button" class="mc-fab" aria-label="الانضمام إلى قسم">＋</button>'+
      '<dialog class="mc-sheet"><form data-action="join"><h3>الانضمام إلى قسم</h3><p>اطلب رمز القسم من أستاذك ثم اكتبه هنا.</p>'+
      '<input name="value" maxlength="7" placeholder="رمز القسم" autocomplete="off" autocapitalize="off" dir="ltr" required readonly><p class="mc-err" role="alert"></p>'+
      '<button class="btn primary">انضمام</button><button type="button" class="btn light" data-close>إلغاء</button></form></dialog>'+
      '<dialog class="mc-sheet mc-menu"><b class="mc-menu-title" dir="auto"></b><button type="button" data-act="hide"></button><button type="button" class="danger" data-act="leave">إلغاء التسجيل</button><button type="button" data-act="cancel">إلغاء</button></dialog></div>';
    const sheet=main.querySelector('.mc-sheet'),form=sheet.querySelector('form'),err=sheet.querySelector('.mc-err'),input=form.value,menu=main.querySelector('.mc-menu');
    /* لوحة المفاتيح لا تظهر عند فتح النافذة، بل عند لمس الحقل فقط. */
    const unlock=()=>input.removeAttribute('readonly');
    input.addEventListener('pointerdown',unlock);input.addEventListener('touchstart',unlock,{passive:true});input.addEventListener('mousedown',unlock);
    main.querySelector('.mc-fab').onclick=()=>{err.textContent='';input.value='';input.setAttribute('readonly','');sheet.showModal();input.blur();document.activeElement&&document.activeElement.blur&&document.activeElement.blur()};
    sheet.querySelector('[data-close]').onclick=()=>sheet.close();
    main.querySelectorAll('.mc-class').forEach(card=>{
      card.onclick=()=>{sessionStorage.setItem(OPEN,card.dataset.code);location.reload()};
      card.onkeydown=e=>{if(e.target===card&&(e.key==='Enter'||e.key===' ')){e.preventDefault();card.click()}};
    });
    let menuCode='';
    main.querySelectorAll('.mc-dots').forEach(b=>b.onclick=e=>{
      e.stopPropagation();menuCode=b.dataset.menu;const c=all.find(x=>x.code===menuCode);
      menu.querySelector('.mc-menu-title').textContent=c?c.className:'';
      menu.querySelector('[data-act=hide]').textContent=hid.includes(menuCode)?'إظهار':'إخفاء';
      menu.showModal();
    });
    menu.addEventListener('click',e=>{if(e.target===menu)menu.close()});
    menu.querySelector('[data-act=cancel]').onclick=()=>menu.close();
    menu.querySelector('[data-act=hide]').onclick=()=>{
      const was=hid.includes(menuCode);setHidden(was?hid.filter(x=>x!==menuCode):hid.concat(menuCode));
      menu.close();classList(main,data);say(was?'تم إظهار القسم.':'تم إخفاء القسم.');
    };
    menu.querySelector('[data-act=leave]').onclick=async()=>{
      const code=menuCode,c=all.find(x=>x.code===code);menu.close();
      const msg='سيُحذف «'+(c?c.className:'القسم')+'» من قائمتك ويُزال اسمك من قسم الأستاذ. للعودة ستحتاج إلى رمز القسم.';
      const ok=window.ui&&window.ui.confirm?await window.ui.confirm(msg,{title:'إلغاء التسجيل',icon:'!',okText:'إلغاء التسجيل',danger:true}):confirm(msg);
      if(!ok)return;
      try{const next=await classes({action:'leave',memberCode:code});setHidden(hiddenList().filter(x=>x!==code));remember(next);classList(main,next);say('تم إلغاء التسجيل.')}
      catch(error){say(error.message)}
    };
    const more=main.querySelector('.mc-showhidden');if(more)more.onclick=()=>{showHidden=!showHidden;classList(main,data)};
    form.onsubmit=async e=>{
      e.preventDefault();
      const value=input.value.trim(),button=form.querySelector('.primary');if(!value)return;
      button.disabled=true;
      try{const next=await classes({action:'join',classCode:value});remember(next);sheet.close();classList(main,next);say('تم الانضمام.')}
      catch(error){err.textContent=error.message;button.disabled=false}
    };
  }

  /* تستدعيها studentPortal() عندما لا يكون هناك قسم مفتوح. */
  window.midadStudentGate=async function(main){
    if(main.querySelector('[data-mc]'))return;
    /* أثناء فتح القسم نغطي محتوى الأستاذ فوراً. */
    if(opening){loading(main,'جارٍ فتح القسم…');return}
    if(!read()){loginScreen(main);return}
    sessionStorage.setItem(ACTIVE,'1');
    /* نعرض آخر قائمة محفوظة فوراً ثم نحدّثها. */
    let cached=null;try{cached=JSON.parse(localStorage.getItem(CACHE))}catch{}
    if(cached)classList(main,cached);else loading(main,'جارٍ تحميل أقسامك…');
    try{
      let data=await classes({action:'list'});
      const pending=sessionStorage.getItem(PENDING);
      if(pending){
        sessionStorage.removeItem(PENDING);
        try{data=await classes({action:'join',token:pending});say('تم الانضمام.')}catch(error){say(error.message)}
      }
      remember(data);
      if(JSON.stringify(data)!==JSON.stringify(cached))classList(main,data);
    }catch(error){
      if([401,404].includes(error.status)){localStorage.removeItem(SESSION);localStorage.removeItem(CACHE);loginScreen(main);return}
      if(cached){say(error.message);return}
      main.innerHTML='<div class="mc-wrap" data-mc><p>'+E(error.message)+'</p><button class="btn primary" onclick="location.reload()">إعادة المحاولة</button><button class="btn light" onclick="midadStudentSignOut()">تسجيل الخروج</button></div>';
    }
  };

  /* العودة من Google: نستبدل جلسة Supabase بجلسة طالب (تستدعيها supabase-auth.js). */
  window.midadFinishStudentGoogle=async function(client,session){
    try{
      const data=await post('/api/student-account',{action:'google'},{Authorization:'Bearer '+session.access_token});
      store(data);window.midadChooseRole('student');
    }catch(error){window.midadChooseRole('student');say(error.message)}
    finally{booted();await client.auth.signOut({scope:'local'})}
  };

  document.addEventListener('DOMContentLoaded',()=>{
    const goHome=window.midadGoHome;
    window.midadGoHome=function(){sessionStorage.removeItem(ACTIVE);return goHome?.apply(this,arguments)};
    const member=sessionStorage.getItem(OPEN);sessionStorage.removeItem(OPEN);
    if(member&&read()){
      opening=true;window.midadChooseRole('student');
      /* شاشة «جارٍ فتح القسم» ظهرت الآن، فنكشف الصفحة دون ومضة اختيار الدور */
      booted();
      /* إن تعلّق الفتح أو فشل: نعرض زر إعادة المحاولة بدل الانتظار بلا نهاية */
      const stuck=()=>{
        if(!opening)return;booted();
        const main=document.getElementById('main');
        main.innerHTML='<div data-mc style="text-align:center;padding:40px 16px"><p>تعذر فتح القسم. تحقق من الاتصال.</p><button type="button" class="btn primary">إعادة المحاولة</button> <button type="button" class="btn light">أقسامي</button></div>';
        const [retry,list]=main.querySelectorAll('button');
        retry.onclick=()=>{sessionStorage.setItem(OPEN,member);location.reload()};
        list.onclick=()=>{window.midadForgetStudentView?.();location.reload()};
      };
      const timer=setTimeout(stuck,15000);
      window.midadStudentLogin(member).then(ok=>{
        clearTimeout(timer);
        opening=false;booted();
        if(!ok){window.midadStudentGate(document.getElementById('main'));return}
        const back=document.createElement('button');back.id='midadBackClasses';back.className='btn light';back.textContent='→ أقسامي';
        back.onclick=()=>{window.midadForgetStudentView?.();location.reload()};
        document.querySelector('.topbar')?.appendChild(back);
      }).catch(e=>{console.error(e);clearTimeout(timer);stuck()});
    }else{
      if(sessionStorage.getItem(PENDING)||sessionStorage.getItem(ACTIVE))window.midadChooseRole('student');
      /* العائد من Google يبقى مغطى حتى يكتمل دخوله. */
      if(!fromGoogle)booted();
    }
  });
})();
