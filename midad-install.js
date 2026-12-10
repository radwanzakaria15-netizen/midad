/* زر «تحميل المنصة»: تثبيت مِداد كتطبيق على الهاتف. */
(()=>{
  if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)return;
  const ios=/iphone|ipad|ipod/i.test(navigator.userAgent);
  let prompt=null;
  try{if(sessionStorage.getItem('midad_install_x'))return}catch(e){}
  const bar=document.createElement('div');bar.dir='rtl';
  bar.style.cssText='position:fixed;top:calc(8px + env(safe-area-inset-top,0px));left:10px;right:10px;max-width:420px;margin:auto;z-index:999;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:18px;background:linear-gradient(135deg,#1f3a5f,#34659c);color:#fff;box-shadow:0 8px 24px #0004';
  bar.innerHTML='<img src="./midad-icon-192.png?v=2" alt="" width="42" height="42" style="border-radius:12px;border:1px solid #fff4"><div style="flex:1;min-width:0;line-height:1.5"><b style="display:block;font-size:15px">تطبيق مِداد</b><small style="opacity:.85">أضِفه إلى هاتفك</small></div><button type="button" style="border:0;border-radius:99px;padding:8px 18px;background:#fff;color:#1f3a5f;font:inherit;font-weight:700;cursor:pointer">تحميل</button><button type="button" aria-label="إغلاق" style="border:0;background:none;color:#fff;font-size:22px;cursor:pointer">×</button>';
  const [btn,close]=bar.querySelectorAll('button');
  close.onclick=()=>{bar.remove();try{sessionStorage.setItem('midad_install_x','1')}catch(e){}};
  addEventListener('beforeinstallprompt',e=>{e.preventDefault();prompt=e});
  addEventListener('appinstalled',()=>bar.remove());
  btn.onclick=async()=>{
    if(prompt){prompt.prompt();await prompt.userChoice;prompt=null;return}
    alert(ios?'في Safari: اضغط زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية».':'من قائمة المتصفح ⋮ اختر «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».');
  };
  document.body.appendChild(bar);
})();
