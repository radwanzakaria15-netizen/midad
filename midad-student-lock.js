/* يرفق مفتاح جلسة الطالب بطلباته، ويتيح للأستاذ إعادة تعيين حساب طالب نسي كلمته. */
(()=>{
  const orig=window.fetch.bind(window);
  const digits=v=>String(v??'').replace(/\D/g,'');
  function codeOf(url,options){
    const fromUrl=new URL(url,location.href).searchParams.get('code');if(fromUrl)return digits(fromUrl);
    try{const b=JSON.parse(options?.body||'{}');return digits(b.code||b.passkey?.code||b.google?.code)}catch{return''}
  }
  window.fetch=function(url,options){
    if(typeof url!=='string'||!/^\/api\/student(-action|-auth|-classes)?([?]|$)/.test(url))return orig(url,options);
    const code=codeOf(url,options),key=code&&sessionStorage.getItem('midad_skey_'+code);
    return orig(url,key?{...options,headers:{...(options?.headers||{}),'X-Student-Key':key}}:options);
  };
  window.midadResetStudentPassword=async function(code){
    if(!await ui.confirm('إعادة تعيين دخول هذا الطالب؟ سينشئ حساباً جديداً ثم يضيف معرّفه القديم.',{title:'إعادة تعيين الحساب',icon:'!',okText:'إعادة تعيين'}))return;
    try{
      const token=(await window.midadSupabase.auth.getSession()).data.session.access_token;
      const r=await orig('/api/student-lock',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify({action:'reset',code})});
      const data=await r.json().catch(()=>({}));
      toast(r.ok?'أُعيد تعيين حساب الطالب. معرّفه: '+code:(data.error||'تعذر الاتصال بالخادم.'));
    }catch(e){toast('سجّل الدخول بحساب الأستاذ أولاً.')}
  };
  document.addEventListener('DOMContentLoaded',()=>{
    const open=window.openStudent;if(!open)return;
    window.openStudent=function(edit){
      open.apply(this,arguments);
      const code=digits((db.students||[]).find(s=>s.id===edit)?.studentCode),actions=document.querySelector('#modal .modal-actions');
      if(code&&actions)actions.insertAdjacentHTML('beforeend','<button type="button" class="btn light" onclick="midadResetStudentPassword(\''+code+'\')">إعادة تعيين دخول الطالب</button>');
    };
  });
})();
