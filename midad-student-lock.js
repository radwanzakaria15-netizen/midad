/* قفل حساب الطالب: أيقونة في الأعلى لإضافة كلمة مرور، وطلبها عند الدخول. */
(()=>{
  const orig=window.fetch.bind(window),LOCK='/api/student-lock';
  const keyName=code=>'midad_skey_'+code;
  const digits=v=>String(v??'').replace(/\D/g,'');
  let current='',asking=null;
  const css=document.createElement('style');
  css.textContent='#midadLockBtn{display:none;width:42px;height:42px;border-radius:12px;border:1px solid #8884;background:#fff;font-size:20px;cursor:pointer;margin-inline-start:auto;place-items:center}body.student-mode #midadLockBtn.ready{display:grid}#midadLockBox{position:fixed;inset:0;z-index:100000;background:#0009;display:grid;place-items:center;padding:20px}#midadLockBox form{background:#fff;color:#233;border-radius:18px;padding:20px;width:min(340px,100%);display:grid;gap:10px}#midadLockBox input{padding:12px;border:1px solid #ccd;border-radius:10px;font-size:16px}#midadLockBox button{padding:11px;border:0;border-radius:10px;cursor:pointer;font-weight:700;background:#eef1f0;color:#233}#midadLockBox button[type=submit]{background:#17695a;color:#fff}#midadLockBox p{margin:0;color:#a4473c;font-size:13px}';
  document.head.appendChild(css);

  /* نافذة بسيطة. submit تعيد رسالة خطأ لإبقائها مفتوحة. */
  function dialog(title,fields,submit,extra){
    return new Promise(done=>{
      const box=document.createElement('div');box.id='midadLockBox';box.dir='rtl';
      box.innerHTML='<form><b>'+title+'</b>'+fields.map(f=>'<input type="password" name="'+f[0]+'" placeholder="'+f[1]+'" maxlength="64">').join('')+'<p role="alert"></p><button type="submit">تأكيد</button>'+(extra?'<button type="button" data-extra>'+extra.label+'</button>':'')+'<button type="button" data-close>إلغاء</button></form>';
      const form=box.firstChild,error=form.querySelector('p');
      const close=value=>{box.remove();done(value)};
      const run=async action=>{
        const values=Object.fromEntries(new FormData(form));
        let message;try{message=await action(values)}catch(e){message='تعذر الاتصال بالخادم.'}
        if(message)error.textContent=message;else close(true);
      };
      form.onsubmit=e=>{e.preventDefault();run(submit)};
      form.querySelector('[data-close]').onclick=()=>close(false);
      if(extra)form.querySelector('[data-extra]').onclick=()=>run(extra.action);
      document.body.appendChild(box);form.querySelector('input')?.focus();
    });
  }
  async function lockCall(body,headers){
    const r=await orig(LOCK,{method:'POST',headers:{'Content-Type':'application/json',...headers},body:JSON.stringify(body)});
    const data=await r.json().catch(()=>({}));
    return {ok:r.ok,key:data.key,error:r.ok?'':(data.error||'تعذر الاتصال بالخادم.')};
  }
  const remember=(code,key)=>{if(key)sessionStorage.setItem(keyName(code),key);else sessionStorage.removeItem(keyName(code))};
  const unlock=code=>asking||(asking=dialog('أدخل كلمة المرور',[['password','كلمة المرور']],async v=>{
    const r=await lockCall({action:'unlock',code,password:v.password});
    if(!r.ok)return r.error;remember(code,r.key);
  }).finally(()=>asking=null));

  function codeOf(url,options){
    const fromUrl=new URL(url,location.href).searchParams.get('code');if(fromUrl)return digits(fromUrl);
    try{const b=JSON.parse(options?.body||'{}');return digits(b.code||b.passkey?.code||b.google?.code)}catch{return''}
  }
  window.fetch=async function(url,options){
    if(typeof url!=='string'||!/^\/api\/student(-action|-auth|-classes)?([?]|$)/.test(url))return orig(url,options);
    const code=codeOf(url,options);
    const send=()=>{
      const key=code&&sessionStorage.getItem(keyName(code));
      return orig(url,key?{...options,headers:{...(options?.headers||{}),'X-Student-Key':key}}:options);
    };
    let response=await send();
    if(code&&response.status===401&&(await response.clone().json().catch(()=>({}))).locked&&await unlock(code))response=await send();
    if(response.ok&&/^\/api\/student-classes/.test(url)){current=code;showButton()}
    else if(response.ok&&/^\/api\/student([?]|$)/.test(url)){current=sessionStorage.getItem('midad_account')||code;showButton()}
    return response;
  };
  window.midadRefreshLock=code=>{current=code;showButton()};
  function showButton(){
    let button=document.getElementById('midadLockBtn');
    if(!button){
      button=document.createElement('button');button.id='midadLockBtn';button.type='button';button.textContent='🔒';
      button.title='كلمة المرور';button.setAttribute('aria-label','كلمة مرور الحساب');button.onclick=manage;
      (document.querySelector('.topbar')||document.body).appendChild(button);
    }
    button.classList.add('ready');
  }
  async function manage(){
    const code=current;
    const r=await orig(LOCK+'?code='+code,{cache:'no-store'}).catch(()=>null);
    if(!r?.ok){toast('تعذر الاتصال بالخادم.');return}
    const {locked}=await r.json();
    const save=async v=>{
      if(v.password!==v.again)return 'الكلمتان غير متطابقتين.';
      const x=await lockCall({action:'set',code,password:v.password,current:v.current});
      if(!x.ok)return x.error;remember(code,x.key);toast('تم حفظ كلمة المرور.');
    };
    const remove={label:'إزالة كلمة المرور',action:async v=>{
      const x=await lockCall({action:'remove',code,current:v.current});
      if(!x.ok)return x.error;remember(code,'');toast('أزيلت كلمة المرور.');
    }};
    dialog(locked?'تغيير كلمة المرور':'إضافة كلمة مرور للحماية',[...(locked?[['current','كلمة المرور الحالية']]:[]),['password','كلمة المرور الجديدة'],['again','أعد كتابتها']],save,locked?remove:null);
  }
  /* الأستاذ: إزالة كلمة مرور طالب نسيها، من نافذة تعديل الطالب. */
  window.midadResetStudentPassword=async function(code){
    if(!await ui.confirm('إزالة كلمة مرور هذا الطالب؟ سيدخل بمعرّفه فقط.',{title:'إزالة كلمة المرور',icon:'!',okText:'إزالة'}))return;
    try{
      const token=(await window.midadSupabase.auth.getSession()).data.session.access_token;
      const x=await lockCall({action:'reset',code},{Authorization:'Bearer '+token});
      toast(x.ok?'أزيلت كلمة مرور الطالب.':x.error);
    }catch(e){toast('سجّل الدخول بحساب الأستاذ أولاً.')}
  };
  document.addEventListener('DOMContentLoaded',()=>{
    const open=window.openStudent;if(!open)return;
    window.openStudent=function(edit){
      open.apply(this,arguments);
      const code=digits((db.students||[]).find(s=>s.id===edit)?.studentCode),actions=document.querySelector('#modal .modal-actions');
      if(code&&actions)actions.insertAdjacentHTML('beforeend','<button type="button" class="btn light" onclick="midadResetStudentPassword(\''+code+'\')">إزالة كلمة مرور الطالب</button>');
    };
  });
})();
