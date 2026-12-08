/* «أقسامي»: معرّف واحد للطالب، وكل قسم يُفتح وحده بعد إعادة تحميل الصفحة حتى لا تختلط البيانات. */
(()=>{
  const ACCOUNT='midad_account',OPEN='midad_open_class';
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const digits=v=>String(v??'').replace(/\D/g,'');
  const css=document.createElement('style');
  css.textContent='.mc-wrap{max-width:560px;margin:auto;display:grid;gap:12px}.mc-card{display:grid;gap:4px;text-align:start;padding:18px;border-radius:18px;border:1px solid #8883;border-inline-start:6px solid #17695a;background:var(--paper,#fff);color:inherit;cursor:pointer}.mc-card b{font-size:18px}.mc-row{display:flex;gap:8px}.mc-row input{flex:1;min-width:0;padding:11px;border-radius:10px;border:1px solid #8885;font-size:16px}#midadBackClasses{display:none;margin:0 0 10px}body.student-mode #midadBackClasses{display:inline-flex}';
  document.head.appendChild(css);
  async function call(body){
    const r=await fetch('/api/student-classes',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store'});
    const data=await r.json().catch(()=>({}));
    if(!r.ok){const e=new Error(data.error||'تعذر الاتصال بالخادم.');e.status=r.status;throw e}
    /* مفتاح كلمة المرور يسري على كل أقسام الحساب. */
    const key=sessionStorage.getItem('midad_skey_'+body.code);
    if(key)data.classes.forEach(c=>sessionStorage.setItem('midad_skey_'+c.code,key));
    return data;
  }
  function render(data){
    const main=document.getElementById('studentLoginCode')?.closest('.student-login-card')?.parentElement||document.getElementById('midadClasses')?.parentElement;
    if(!main)return;
    const code=data.account.code;
    main.innerHTML='<div class="mc-wrap" id="midadClasses"><h2>أقسامي</h2><p class="muted">'+E(data.account.name)+' · معرّفك: '+E(code)+'</p>'+
      (data.classes.length?data.classes.map(c=>'<button class="mc-card" data-code="'+E(c.code)+'"><b>'+E(c.className)+'</b><span>الأستاذ: '+E(c.teacher)+'</span><small class="muted">'+E(c.level)+'</small></button>').join(''):'<p class="muted">لم تنضم إلى أي قسم بعد.</p>')+
      '<form class="mc-row" data-action="join"><input name="value" maxlength="7" placeholder="رمز القسم" autocomplete="off" dir="ltr"><button class="btn primary">＋ انضمام</button></form>'+
      '<details><summary>لدي معرّف آخر من أستاذ</summary><form class="mc-row" data-action="link" style="margin-top:8px"><input name="value" maxlength="6" inputmode="numeric" placeholder="المعرّف الآخر" autocomplete="off"><button class="btn light">ضمّه</button></form></details></div>';
    main.querySelectorAll('.mc-card').forEach(card=>card.onclick=()=>{const key=sessionStorage.getItem('midad_skey_'+code);if(key)sessionStorage.setItem('midad_skey_'+card.dataset.code,key);sessionStorage.setItem(OPEN,card.dataset.code);location.reload()});
    main.querySelectorAll('form[data-action]').forEach(form=>form.onsubmit=async e=>{
      e.preventDefault();
      const value=new FormData(form).get('value').trim(),action=form.dataset.action;if(!value)return;
      try{render(await call({action,code,[action==='join'?'classCode':'memberCode']:value}));toast(action==='join'?'تم الانضمام.':'تم ضم القسم.')}catch(error){toast(error.message)}
    });
    window.midadRefreshLock?.(code);
  }
  document.addEventListener('DOMContentLoaded',()=>{
    const openClass=window.midadStudentLogin;if(!openClass)return;
    window.midadStudentLogin=async function(){
      const code=digits(document.getElementById('studentLoginCode')?.value);
      if(code.length!==6){toast('أدخل المعرّف المكوّن من ستة أرقام.');return}
      try{const data=await call({action:'list',code});sessionStorage.setItem(ACCOUNT,code);render(data)}
      catch(error){
        /* خادم لم يُحدَّث بعد: ندخل بالطريقة القديمة. */
        if(error.status===404)return openClass.apply(this,arguments);
        toast(error.message);
      }
    };
    const goHome=window.midadGoHome;
    window.midadGoHome=function(){sessionStorage.removeItem(ACCOUNT);return goHome?.apply(this,arguments)};
    const account=sessionStorage.getItem(ACCOUNT),member=sessionStorage.getItem(OPEN);
    sessionStorage.removeItem(OPEN);
    if(!account||window.midadJoinMode)return;
    window.midadChooseRole('student');
    const input=document.getElementById('studentLoginCode');if(!input)return;
    if(!member){input.value=account;window.midadStudentLogin();return}
    input.value=member;
    openClass().then(()=>{
      const back=document.createElement('button');back.id='midadBackClasses';back.className='btn light';back.textContent='→ أقسامي';
      back.onclick=()=>location.reload();
      document.querySelector('.topbar')?.appendChild(back);
    });
  });
})();
