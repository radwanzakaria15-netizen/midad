/* زر تفعيل إشعارات الهاتف للطالب + تسجيل الاشتراك. */
(()=>{
  if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))return;
  let done='',busy=false,btn;
  async function subscribe(code){
    busy=true;
    try{
      await navigator.serviceWorker.register('./midad-notifications-sw.js');
      const reg=await navigator.serviceWorker.ready;
      let sub=await reg.pushManager.getSubscription();
      if(!sub){
        const {key}=await (await fetch('/api/push')).json();
        sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:Uint8Array.from(atob(key.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))});
      }
      const r=await fetch('/api/push',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,subscription:sub})});
      done=code;
      if(!r.ok)throw new Error((await r.json().catch(()=>({}))).error||'رمز الخطأ '+r.status);
      navigator.vibrate?.([200,100,200]);window.toast?.('✅ سُجّل هاتفك لاستقبال الإشعارات');
    }catch(e){done=code;window.toast?.('تعذر تسجيل الإشعارات: '+e.message)}
    busy=false;
  }
  setInterval(()=>{
    const code=document.body.classList.contains('student-mode')&&window.midadGetStudentCode?.();
    const p=Notification.permission;
    if(code&&p==='granted'&&done!==code&&!busy)subscribe(code);
    const show=code&&p==='default';
    if(show&&!btn){
      btn=document.createElement('button');btn.className='btn primary';btn.textContent='🔔 فعّل إشعارات الهاتف';
      btn.style.cssText='position:fixed;bottom:90px;left:12px;z-index:999';
      btn.onclick=async()=>{if(await Notification.requestPermission()==='granted')subscribe(window.midadGetStudentCode())};
      document.body.appendChild(btn);
    }
    if(btn)btn.hidden=!show;
  },4000);
})();
