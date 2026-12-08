/* Midad teacher authentication — Supabase JS v2 */
(() => {
  const SUPABASE_URL = 'https://titltzjtsxmlqadpmezr.supabase.co';
  const SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_2084oivvToJNqZvQwHTBiA_YXR3ouo7';
  const authStorage = {
    getItem(key){return (localStorage.getItem('midad_auth_remember')==='false'?sessionStorage.getItem(key):localStorage.getItem(key)) || sessionStorage.getItem(key) || localStorage.getItem(key);},
    setItem(key,value){if(localStorage.getItem('midad_auth_remember')==='false'){sessionStorage.setItem(key,value);localStorage.removeItem(key);}else{localStorage.setItem(key,value);sessionStorage.removeItem(key);}},
    removeItem(key){localStorage.removeItem(key);sessionStorage.removeItem(key);}
  };
  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {auth:{storage:authStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
  let mode = 'login';
  let busy = false;
  let currentUser = null;
  window.midadGetTeacherIdentity = () => currentUser?.id || ('guest-' + (document.getElementById('teacherName')?.textContent || 'teacher'));
  let pendingConfirmationEmail = '';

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
      <div class="ma-brand"><div class="ma-logo" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 5.5c2.8-.9 5.4-.4 8 1.4v12c-2.6-1.8-5.2-2.3-8-1.4z"/><path d="M20 5.5c-2.8-.9-5.4-.4-8 1.4v12c2.6-1.8 5.2-2.3 8-1.4z"/></svg></div><div><strong>مِداد</strong><small>مساحة الأستاذ التعليمية</small></div></div>
      <div class="ma-card">
        <div class="ma-tabs midad-auth-tabs" id="midad-auth-tabs"><button type="button" id="midad-login-tab" class="active" onclick="midadAuthMode('login')">تسجيل الدخول</button><button type="button" id="midad-signup-tab" onclick="midadAuthMode('signup')">إنشاء حساب</button></div>
        <h2 class="ma-title" id="midad-auth-title">مرحباً بعودتك</h2>
        <p class="ma-sub" id="midad-auth-sub">أدخل اسمك وكلمة السر لمتابعة عملك.</p>
        <form id="midad-auth-form" novalidate>
          <label class="midad-auth-field" id="midad-name-wrap"><span>الاسم الكامل</span><div class="midad-auth-input-wrap"><svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><input id="midad-auth-name" autocomplete="username" maxlength="90" placeholder="اكتب اسمك الكامل"></div><small class="midad-auth-error" id="midad-name-error"></small></label>
          <label class="midad-auth-field"><span>كلمة السر</span><div class="midad-auth-input-wrap"><svg viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg><input id="midad-auth-password" type="password" autocomplete="current-password" required placeholder="••••••••" dir="ltr"><button type="button" class="midad-auth-eye" id="midad-auth-eye" aria-label="إظهار كلمة المرور"><svg viewBox="0 0 24 24"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg></button></div><small class="midad-auth-error" id="midad-password-error"></small><div class="midad-auth-strength" id="midad-auth-strength" data-level="0" hidden><i></i><i></i><i></i><i></i></div></label>
          <div class="midad-auth-row" id="midad-auth-row"><label class="midad-auth-remember"><input type="checkbox" id="midad-remember" checked><span class="midad-auth-switch"></span>تذكّرني</label></div>
          <button class="midad-auth-submit" id="midad-auth-submit" type="submit">دخول إلى مِداد</button>
        </form>
        <div class="midad-auth-divider"><span>أو</span></div>
        <button type="button" class="midad-auth-google" id="midad-auth-google"><svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.9 6.1-15Z"/><path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 2-6.9 2-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z"/><path fill="#4A90E2" d="M12.6 27.6a12 12 0 0 1 0-7.2v-5.3H5.8a20 20 0 0 0 0 17.8l6.8-5.3Z"/><path fill="#EA4335" d="M24 11.9c3 0 5.7 1 7.8 3.1l5.8-5.8C34.1 5.8 29.5 4 24 4A20 20 0 0 0 5.8 15.1l6.8 5.3c1.6-4.9 6.1-8.5 11.4-8.5Z"/></svg>المتابعة باستخدام Google</button>
        <button type="button" class="midad-auth-guest" id="midad-auth-resend" hidden onclick="midadResendConfirmation()">إعادة إرسال رسالة التأكيد</button>
        <div class="midad-auth-msg" id="midad-auth-msg" role="status" aria-live="polite"></div>
        <p class="midad-auth-note" id="midad-auth-note">بياناتك محفوظة بأمان في مساحة مِداد.</p>
      </div>
    </div>`;
  document.body.insertBefore(gate, document.body.firstChild);

  function message(text, type='ok') {
    const el = document.getElementById('midad-auth-msg');
    el.textContent = text;
    el.className = 'midad-auth-msg show ' + type;
    const resend = document.getElementById('midad-auth-resend');
    if (resend) resend.hidden = !pendingConfirmationEmail;
  }
  function setBusy(value) {
    busy = value;
    const button = document.getElementById('midad-auth-submit');
    button.disabled = value;
    button.innerHTML = value ? '<span class="midad-auth-spinner"></span> جارٍ التنفيذ…' : (mode === 'login' ? 'دخول إلى مِداد' : 'إنشاء الحساب');
    document.getElementById('midad-auth-google').disabled = value;
  }
  function validEmail(email){return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);}
  function fieldError(id,text){const el=document.getElementById(id);el.textContent=text||'';el.classList.toggle('show',!!text);}
  function validateForm(){
    let ok=true;
    const name=document.getElementById('midad-auth-name').value.trim();
    const password=document.getElementById('midad-auth-password').value;
    const min=mode==='login'?6:8;
    fieldError('midad-name-error',name?'':'أدخل اسمك الكامل.');
    fieldError('midad-password-error',password.length>=min?'':'كلمة السر يجب أن تتكون من '+min+' أحرف على الأقل.');
    if(!name||password.length<min)ok=false;
    return ok;
  }
  /* الدخول بالاسم الكامل: يُحوَّل الاسم إلى بريد داخلي ثابت لأن Supabase يشترط بريدًا */
  const NAME_EMAIL_DOMAIN='users.midad.app';
  function normalizeName(n){return String(n||'').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/\s+/g,' ').trim().toLowerCase();}
  async function nameToEmail(name){
    const n=normalizeName(name);
    if(n.includes('@'))return n;
    let hex='';
    try{const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(n));hex=Array.from(new Uint8Array(buf)).map(b=>b.toString(16).padStart(2,'0')).join('').slice(0,40);}
    catch(e){let h1=5381,h2=52711;for(const c of n){h1=(h1*33)^c.charCodeAt(0);h2=(h2*33)^c.charCodeAt(0);}hex=((h1>>>0).toString(16)+(h2>>>0).toString(16)).padStart(16,'0');}
    return 'u'+hex+'@'+NAME_EMAIL_DOMAIN;
  }
  function strengthLevel(value){
    let score=0;if(value.length>=8)score++;if(/[A-Z]/.test(value)&&/[a-z]/.test(value))score++;if(/\d/.test(value))score++;if(/[^A-Za-z0-9]/.test(value))score++;return Math.min(4,score);
  }
  window.midadAuthMode = (next) => {
    mode = next === 'signup' ? 'signup' : 'login';
    document.getElementById('midad-login-tab').classList.toggle('active',mode==='login');
    document.getElementById('midad-signup-tab').classList.toggle('active',mode==='signup');
    document.getElementById('midad-auth-tabs').classList.toggle('signup',mode==='signup');
    document.getElementById('midad-auth-password').autocomplete=mode==='login'?'current-password':'new-password';
    document.getElementById('midad-auth-strength').hidden=mode!=='signup';
    document.getElementById('midad-auth-row').hidden=mode==='signup';
    document.getElementById('midad-auth-title').textContent=mode==='signup'?'أنشئ حسابك':'مرحباً بعودتك';
    document.getElementById('midad-auth-sub').textContent=mode==='signup'?'ثوانٍ قليلة وتبدأ بتنظيم أقسامك وتلاميذك.':'أدخل اسمك وكلمة السر لمتابعة عملك.';
    document.getElementById('midad-auth-note').textContent=mode==='signup'?'بإنشاء حسابك ستحفظ عملك وتتابع أقسامك من أي جهاز.':'بياناتك محفوظة بأمان في مساحة مِداد.';
    document.getElementById('midad-auth-msg').className='midad-auth-msg';
    ['midad-password-error','midad-name-error'].forEach(id=>fieldError(id,''));
    pendingConfirmationEmail='';
    document.getElementById('midad-auth-resend').hidden=true;
    setBusy(false);
  };
  document.getElementById('midad-remember').checked=localStorage.getItem('midad_auth_remember')!=='false';
  document.getElementById('midad-remember').addEventListener('change',e=>{
    const key='sb-titltzjtsxmlqadpmezr-auth-token';
    const token=localStorage.getItem(key)||sessionStorage.getItem(key);
    localStorage.setItem('midad_auth_remember',e.target.checked?'true':'false');
    if(token){if(e.target.checked){localStorage.setItem(key,token);sessionStorage.removeItem(key);}else{sessionStorage.setItem(key,token);localStorage.removeItem(key);}}
  });
  document.getElementById('midad-auth-eye').addEventListener('click',()=>{
    const input=document.getElementById('midad-auth-password');const visible=input.type==='password';input.type=visible?'text':'password';
    document.getElementById('midad-auth-eye').setAttribute('aria-label',visible?'إخفاء كلمة المرور':'إظهار كلمة المرور');
  });
  document.getElementById('midad-auth-password').addEventListener('input',e=>{
    const meter=document.getElementById('midad-auth-strength');meter.dataset.level=String(strengthLevel(e.target.value));
  });
  ['midad-auth-password','midad-auth-name'].forEach(id=>document.getElementById(id).addEventListener('input',()=>fieldError(id.replace('midad-auth-','midad-')+'-error','')));
  window.midadGuestMode = () => {
    currentUser=null;
    if(window.midadUseGuestWorkspace)window.midadUseGuestWorkspace();
    gate.style.display='none';
    document.body.classList.add('midad-authenticated','midad-guest');
    if(typeof window.toast==='function')window.toast('وضع مؤقت: تُحفظ بياناتك على هذا الجهاز فقط.');
  };
  function showWorkspace(user){
    document.body.classList.remove('midad-guest');
    const changedUser=!currentUser||currentUser.id!==user.id;currentUser=user;
    if(changedUser&&typeof window.midadUseUserWorkspace==='function')window.midadUseUserWorkspace(user);
    gate.style.display='none';document.body.classList.add('midad-authenticated');
  }
  function showGate(){
    if(window.midadJoinMode||document.body.classList.contains('student-mode'))return;
    if(typeof window.closeModal==='function')window.closeModal();
    document.body.classList.remove('midad-guest');currentUser=null;document.body.classList.remove('midad-authenticated');
    gate.style.display='grid';window.midadAuthMode('login');
  }
  /* عند اختيار «أستاذ»: يدخل صاحب الجلسة مباشرة، وغيره يرى تسجيل الدخول. */
  window.midadRequireTeacher=async()=>{
    const {data}=await client.auth.getSession();
    if(data.session?.user)showWorkspace(data.session.user);else showGate();
  };
  async function showSuccessThenWorkspace(user){
    const button=document.getElementById('midad-auth-submit');
    button.disabled=true;button.innerHTML='<span class="midad-auth-success"><svg viewBox="0 0 24 24"><path d="m5 12 5 5L20 7"/></svg></span> تم بنجاح';
    await new Promise(resolve=>setTimeout(resolve,550));showWorkspace(user);
  }
  document.getElementById('midad-auth-form').addEventListener('submit',async event=>{
    event.preventDefault();if(busy)return;
    if(!validateForm())return;
    const typedName=document.getElementById('midad-auth-name').value.trim();
    const password=document.getElementById('midad-auth-password').value;
    setBusy(true);
    try{
      const email=await nameToEmail(typedName);
      if(mode==='login'){
        const {data,error}=await client.auth.signInWithPassword({email,password});
        if(error)throw error;
        await showSuccessThenWorkspace(data.user);
      }else{
        const fullName=typedName.replace(/\s+/g,' ');
        const {data,error}=await client.auth.signUp({email,password,options:{data:{full_name:fullName}}});
        if(error)throw error;
        if(data.session&&data.user){await showSuccessThenWorkspace(data.user);message('تم إنشاء الحساب وتسجيل الدخول بنجاح.');}
        else{pendingConfirmationEmail=email;message('تم إنشاء الحساب. افتح رسالة تأكيد البريد واضغط رابط التأكيد. يمكنك إعادة إرسال الرسالة من الزر أدناه.','ok');}
      }
    }catch(error){
      const raw=String(error.message||'');
      if(/invalid login credentials/i.test(raw))message('الاسم الكامل أو كلمة السر غير صحيحة.','error');
      else if(/already registered|already been registered|user_already_exists/i.test(raw))message('هذا الاسم مسجّل مسبقًا. استخدم تبويب «دخول» أو أضف اسمًا مميزًا.','error');
      else if(/email_address_not_authorized|not authorized/i.test(raw))message('خدمة البريد الافتراضية في Supabase لا ترسل إلى هذا العنوان. يلزم إعداد SMTP مخصص حتى تصل رسائل التأكيد.','error');
      else if(/over_email_send_rate_limit|email rate limit|too many requests/i.test(raw))message('تجاوز المشروع حد إرسال رسائل البريد مؤقتًا. انتظر قبل المحاولة مجددًا.','error');
      else if(/email not confirmed/i.test(raw)){pendingConfirmationEmail=email;message('حسابك موجود لكنه ينتظر تأكيد البريد. أعد إرسال رسالة التأكيد أدناه.','error');}
      else message(raw||'تعذّر إكمال العملية. تحقق من البيانات وحاول مجددًا.','error');
    }finally{setBusy(false);}
  });
  document.getElementById('midad-auth-google').addEventListener('click',async()=>{
    if(busy)return;setBusy(true);
    try{
      const redirectTo=window.location.origin+window.location.pathname;
      const {error}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo}});
      if(error)throw error;
    }catch(error){message(error.message||'تعذّر بدء تسجيل الدخول عبر Google.','error');setBusy(false);}
  });
  window.midadResendConfirmation=async()=>{
    if(busy||!pendingConfirmationEmail)return;setBusy(true);
    try{const {error}=await client.auth.resend({type:'signup',email:pendingConfirmationEmail});if(error)throw error;message('طلبنا إعادة إرسال رسالة التأكيد. افحص الوارد والرسائل غير المرغوب فيها.','ok');}
    catch(error){const raw=String(error.message||'');if(/rate|too many|frequency/i.test(raw))message('وصلت إلى حد إعادة الإرسال مؤقتًا. انتظر قليلًا.','error');else if(/not authorized|email address/i.test(raw))message('Supabase لا يسمح بإرسال البريد إلى هذا العنوان عبر خادم البريد الافتراضي. يلزم إعداد SMTP مخصص.','error');else message(raw||'تعذرت إعادة إرسال رسالة التأكيد.','error');}
    finally{setBusy(false);}
  };
  window.midadSignOut=async()=>{if(typeof window.closeModal==='function')window.closeModal();const {error}=await client.auth.signOut();if(error)toast(error.message);};
  window.midadSupabase=client;
  client.auth.onAuthStateChange((event,session)=>{
    if(session?.user){showWorkspace(session.user);}
    else if(event==='SIGNED_OUT'){if(window.midadCloudStop)window.midadCloudStop();showGate();}
  });
  client.auth.getSession().then(({data,error})=>{
    if(error)message(error.message,'error');
    if(data.session?.user)showWorkspace(data.session.user);else showGate();
  });
})();