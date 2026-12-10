/* زر «تحميل المنصة»: تثبيت مِداد كتطبيق على الهاتف. */
(()=>{
  if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)return;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  let prompt=null;
  const btn=document.createElement('button');
  btn.type='button';btn.className='btn light';btn.textContent='📲 تحميل المنصة';
  btn.style.cssText='position:fixed;bottom:90px;right:12px;z-index:999;box-shadow:0 3px 12px #0003';
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e});
  addEventListener('appinstalled',()=>btn.remove());
  btn.onclick=async()=>{
    if(prompt){prompt.prompt();await prompt.userChoice;prompt=null;return}
    alert(ios?'في Safari: اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية».':'من قائمة المتصفح ⋮ اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».');
  };
  document.body.appendChild(btn);
})();
