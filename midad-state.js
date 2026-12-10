/* مِداد: البقاء في الصفحة نفسها بعد التحديث، وتثبيت موضع التمرير عند إعادة الرسم.
   يجب تحميله بعد بقية السكربتات لأنه يغلّف render و navigate. */
(() => {
  const TEACHER='midad_view',STUDENT='midad_student_view';
  const PAGES=['home','classes','students','attendance','lessons','activities','assessments','library','reports','settings','schedule','announce','revision','experience','play'];
  const get=k=>{try{return JSON.parse(sessionStorage.getItem(k))}catch(e){return null}};
  const set=(k,v)=>{try{sessionStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const drop=k=>{try{sessionStorage.removeItem(k)}catch(e){}};
  const isStudent=()=>document.body.classList.contains('student-mode');
  const isTeacher=()=>!isStudent()&&!document.body.classList.contains('midad-at-welcome');
  const savedPage=get(TEACHER),savedStudent=get(STUDENT);

  /* ===== الأستاذ ===== */
  let drawn=page;
  const baseRender=window.render;
  window.render=function(){
    const main=document.getElementById('main');
    const keep=!isStudent()&&drawn===page&&main,y=window.scrollY;
    /* نحجز ارتفاع الصفحة أثناء إعادة الرسم حتى لا تقفز إلى الأعلى */
    if(keep)main.style.minHeight=main.offsetHeight+'px';
    try{return baseRender.apply(this,arguments)}
    finally{
      drawn=page;
      if(keep){
        window.scrollTo({top:y,behavior:'instant'});
        requestAnimationFrame(()=>requestAnimationFrame(()=>{main.style.minHeight=''}));
      }
      if(isTeacher()){const p=String(page).replace(/-result$/,'');if(PAGES.includes(p))set(TEACHER,p)}
    }
  };

  /* ===== الطالب: القسم المفتوح والتبويب ===== */
  let code='',pending=savedStudent;
  const baseLogin=window.midadStudentLogin;
  window.midadStudentLogin=async function(member){
    const ok=await baseLogin.apply(this,arguments);
    if(ok){
      code=String(member).replace(/\D/g,'');
      const tab=pending&&pending.code===code?pending.tab:'home';
      pending=null;set(STUDENT,{code,tab});
      if(tab!=='home')window.midadStudentTab(tab);
    }
    return ok;
  };
  const baseTab=window.midadStudentTab;
  window.midadStudentTab=function(tab){if(code)set(STUDENT,{code,tab});return baseTab.apply(this,arguments)};

  window.midadForgetStudentView=()=>{code='';pending=null;drop(STUDENT)};
  const goHome=window.midadGoHome;
  window.midadGoHome=function(){drop(TEACHER);window.midadForgetStudentView();return goHome?.apply(this,arguments)};
  const signOut=window.midadStudentSignOut;
  window.midadStudentSignOut=function(){window.midadForgetStudentView();return signOut?.apply(this,arguments)};

  /* ===== الاستعادة بعد التحديث ===== */
  try{
    if(sessionStorage.getItem('midad_student_active')){
      /* midad-student-classes.js يفتح هذا القسم عند اكتمال التحميل */
      if(savedStudent?.code)sessionStorage.setItem('midad_open_class',savedStudent.code);
    }else if(localStorage.getItem('midad_role')==='teacher'&&isTeacher()&&PAGES.includes(savedPage)&&savedPage!=='home'){
      window.navigate(savedPage);
    }
  }catch(e){console.warn('midad-state',e)}
})();
