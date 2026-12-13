/* زر الرجوع في الهاتف: يغلق النافذة أو يعود إلى الرئيسية بدل الخروج من الموقع. */
(()=>{
  let leaving=0;
  const arm=()=>{if(!history.state?.midadBack)history.pushState({midadBack:1},'')};
  addEventListener('click',()=>{if(Date.now()>leaving)arm()},true);
  function goBack(){
    const g=document.getElementById('midad-auth-gate');
    if(g&&getComputedStyle(g).display!=='none'){window.midadGoHome?.();return true}
    if(document.getElementById('modalBackdrop')?.classList.contains('show')){closeModal();return true}
    if(document.body.classList.contains('student-mode')){
      const b=[...document.querySelectorAll('[onclick*="midadStudentTab"]')].find(x=>x.getAttribute('onclick').includes("'home'")&&x.offsetParent&&x.textContent.includes('العودة'));
      if(b){b.click();return true}
      return false;
    }
    if(!document.body.classList.contains('midad-at-welcome')&&typeof page!=='undefined'&&page!=='home'){navigate('home');return true}
    return false;
  }
  addEventListener('popstate',()=>{
    if(history.state?.midadBack)return;
    if(goBack()){arm();return}
    leaving=Date.now()+2000;
    window.toast?.('اضغط رجوع مرة أخرى للخروج');
    setTimeout(arm,2000);
  });
})();
