/* مِداد — طبقة التبسيط (تُحمَّل أخيرًا)
   الهدف: شاشة رئيسية بخطوات واضحة، قائمة قصيرة، وشريط جوال من 5 أزرار.
   لا تحذف أي ميزة: ما لا يظهر في القائمة الرئيسية يوجد تحت «المزيد». */
(function(){
"use strict";
var PRIMARY=["home","attendance","classes","lessons","activities","assessments"];
var MOBILE_PRIMARY=["home","classes","attendance","lessons"];
var LABELS={home:"الرئيسية",attendance:"الحضور والغياب",classes:"الأقسام",lessons:"الدروس",activities:"الأنشطة",assessments:"تقويم الطلاب",schedule:"جدول التوقيت",students:"التلاميذ",library:"مكتبة الموارد",revision:"مساعد المراجعة",reports:"التقارير",announce:"الإعلانات والتصويت",experience:"التجربة"};
var ICONS={
 more:'<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
 check:'<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="m8 12 2.5 2.5L16 9M8 6h8"/></svg>',
 lesson:'<svg viewBox="0 0 24 24"><path d="M5 3h10l4 4v14H5z"/><path d="M14 3v5h5M8 12h8M8 16h8"/></svg>',
 spark:'<svg viewBox="0 0 24 24"><path d="m12 3 2.4 5.6L20 11l-5.6 2.4L12 19l-2.4-5.6L4 11l5.6-2.4z"/></svg>',
 test:'<svg viewBox="0 0 24 24"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
 cls:'<svg viewBox="0 0 24 24"><rect x="3" y="4" width="8" height="7" rx="2"/><rect x="13" y="4" width="8" height="7" rx="2"/><rect x="3" y="13" width="8" height="7" rx="2"/><rect x="13" y="13" width="8" height="7" rx="2"/></svg>',
 stu:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20v-1.5a6 6 0 0 1 12 0V20z"/><path d="M16 5.5a3 3 0 0 1 0 5.8M18 14a4 4 0 0 1 3 4v2"/></svg>'
};
function $(s,r){return (r||document).querySelector(s)}
function $$(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}
function E(s){return typeof esc==="function"?esc(s):String(s==null?"":s)}

/* ---------- الشاشة الرئيسية ---------- */
function bigBtn(icon,title,sub,fn,cid){
 return '<button class="quick simple-big" '+'onclick="'+fn+'"><div class="qico">'+icon+'</div><b>'+title+'</b><small>'+sub+'</small></button>';
}
function step(n,done,title,sub,btnHtml){
 return '<div class="simple-step'+(done?' done':'')+'"><span class="simple-step-n">'+(done?'✓':n)+'</span><div class="simple-step-t"><b>'+title+'</b><small>'+sub+'</small></div>'+(done?'':btnHtml)+'</div>';
}
window.homePage=function(){
 var hasClass=db.classes.length>0,hasStu=db.students.length>0,hasAtt=db.attendance.length>0;
 var name=E(db.teacher||"أستاذنا");
 var head='<div class="page-head"><div><h1>مرحباً، '+name+'</h1><p>'+(hasClass&&hasStu?"ماذا تريد أن تفعل الآن؟":"ابدأ بثلاث خطوات بسيطة وستكون جاهزاً.")+'</p></div></div>';
 var body="";
 if(!(hasClass&&hasStu&&hasAtt)){
  body+='<section class="card simple-start"><div class="section-title"><div><h3>خطوات البداية</h3><p>أكملها بالترتيب — كل خطوة تأخذ دقيقة.</p></div></div>'+
   step(1,hasClass,"أنشئ قسماً","مثال: السنة الأولى متوسط — القسم 2",btn("إنشاء قسم","openClass()"))+
   step(2,hasStu,"أضف تلاميذك","أضفهم واحداً واحداً، أو الصق القائمة كاملة",btn("إضافة تلميذ","openStudent()"))+
   step(3,hasAtt,"سجّل أول حضور","اختر القسم ثم اضغط على حالة كل تلميذ",btn("تسجيل الحضور","navigate('attendance')"))+
  '</section>';
 }
 body+='<section class="card"><div class="section-title"><div><h3>مهامك اليومية</h3><p>اضغط على ما تريد فعله</p></div></div><div class="quick-grid simple-grid" id="simpleQuickGrid">'+
  bigBtn(ICONS.check,"تسجيل الحضور","سجّل غياب وحضور اليوم","navigate('attendance')","attendance")+
  bigBtn(ICONS.lesson,"تحضير درس","ارفع ملف الدرس واحتفظ به","openLesson()","lessons")+
  bigBtn(ICONS.spark,"إنشاء نشاط","اكتب عنوان الدرس ودع المساعد يقترح","navigate('activities')","activities")+
  bigBtn(ICONS.test,"تقويم الطلاب","واجب أو اختبار جاهز","navigate('assessments')","assessments")+
 '</div></section>';
 var recent=db.lessons.slice().sort(function(a,b){return (b.created||"").localeCompare(a.created||"")}).slice(0,3);
 if(recent.length){
  body+='<section class="card"><div class="section-title"><div><h3>آخر دروسك</h3></div><button class="text-link" onclick="navigate(\'lessons\')">عرض الكل ←</button></div><div class="list">'+
   recent.map(function(x){return '<div class="list-row"><div class="list-main"><div class="mini-icon">▤</div><div><b>'+E(x.title)+'</b><small>'+E(x.subject||"دون مادة")+' · '+dateLabel(x.created)+'</small></div></div><button class="text-link" onclick="viewLesson(\''+x.id+'\')">فتح</button></div>'}).join("")+'</div></section>';
 }
 if(hasClass){
  body+='<div class="simple-counts"><span>'+ICONS.cls+count(db.classes)+' قسم</span><span>'+ICONS.stu+count(db.students)+' تلميذ</span><span>'+ICONS.lesson+count(db.lessons)+' درس</span></div>';
 }
 return head+body;
};

/* ---------- القائمة الجانبية والجوال ---------- */
function relabel(btn,text){
 var node=null;btn.childNodes.forEach(function(n){if(n.nodeType===3&&n.textContent.trim())node=n});
 if(node){if(node.textContent.trim()!==text)node.textContent=text}
}
var busy=false;
function buildSidebar(){
 var side=$(".sidebar");if(!side)return;
 var holder=$("#simpleNav",side);
 if(!holder){
  holder=document.createElement("nav");holder.className="nav";holder.id="simpleNav";
  var sh=$(".side-heading",side);if(sh){sh.innerHTML="<b>مِداد</b>"}
  var first=$(".nav-label",side)||$(".nav",side);
  side.insertBefore(holder,first||$(".side-bottom",side));
  var tg=document.createElement("button");tg.type="button";tg.id="simpleMoreToggle";tg.className="simple-more-toggle";
  tg.innerHTML='<span class="ni">'+ICONS.more+'</span><span class="simple-more-t">المزيد</span><i class="simple-caret">▾</i>';
  tg.onclick=function(){side.classList.toggle("show-more")};
  holder.appendChild(tg);
  var more=document.createElement("div");more.id="simpleMore";more.className="simple-more";holder.appendChild(more);
 }
 var more2=$("#simpleMore",holder);
 var all=$$("button[data-page]",side).filter(function(b){return !b.closest("#simpleMore")||true});
 var byPage={};all.forEach(function(b){if(!byPage[b.dataset.page])byPage[b.dataset.page]=b});
 /* الأساسيات بالترتيب */
 PRIMARY.forEach(function(p){var b=byPage[p];if(b){holder.insertBefore(b,$("#simpleMoreToggle",holder));if(LABELS[p])relabel(b,LABELS[p])}});
 all.forEach(function(b){if(PRIMARY.indexOf(b.dataset.page)<0&&b.parentNode!==more2){more2.appendChild(b)}});
 $$("button[data-page]",more2).forEach(function(b){if(LABELS[b.dataset.page])relabel(b,LABELS[b.dataset.page])});
 /* أزل التسميات والأقسام الفارغة */
 $$(".nav-label",side).forEach(function(l){l.remove()});
 $$(".nav",side).forEach(function(n){if(n!==holder&&!n.querySelector("button"))n.remove()});
 var bottom=$(".side-bottom",side);if(bottom&&bottom.textContent.indexOf("إصدار")>-1)bottom.innerHTML="بياناتك محفوظة على هذا الجهاز.";
 var cur=typeof page!=="undefined"?page:"home";
 if(PRIMARY.indexOf(cur)<0&&byPage[cur])side.classList.add("show-more");
}
function buildMobile(){
 var nav=$(".mobile-nav");if(!nav)return;
 $$("button[data-page]",nav).forEach(function(b){
  var p=b.dataset.page;
  b.classList.toggle("simple-off",MOBILE_PRIMARY.indexOf(p)<0);
  if(MOBILE_PRIMARY.indexOf(p)>=0&&b.hidden)b.hidden=false;
 });
 var order=MOBILE_PRIMARY.slice();
 var moreBtn=$("#simpleMobileMore",nav);
 if(!moreBtn){
  moreBtn=document.createElement("button");moreBtn.type="button";moreBtn.id="simpleMobileMore";
  moreBtn.innerHTML="<span>"+ICONS.more+"</span>المزيد";
  moreBtn.onclick=openMoreSheet;
 }
 order.forEach(function(p){var b=$('button[data-page="'+p+'"]',nav);if(b)nav.appendChild(b)});
 nav.appendChild(moreBtn);
}
function openMoreSheet(){
 var items=["activities","assessments","students","schedule","library","revision","reports","announce"];
 var html='<div class="list simple-sheet">'+items.map(function(p){
  return '<button class="btn light" onclick="closeModal();navigate(\''+p+'\')">'+LABELS[p]+'</button>';
 }).join("")+
 '<button class="btn light" onclick="closeModal();window.midadOpenMore&&window.midadOpenMore()">الإعدادات والحساب</button></div>';
 openModal("المزيد","كل أدوات المنصة الأخرى.",html);
}
window.midadSimpleMore=openMoreSheet;

function refresh(){
 if(busy)return;busy=true;
 try{buildSidebar();buildMobile()}catch(e){console.warn("midad-simple",e)}
 busy=false;
}

/* أعد البناء عند حقن عناصر جديدة من سكربتات أخرى */
var t=null;
function schedule(){clearTimeout(t);t=setTimeout(refresh,60)}
function start(){
 refresh();
 var targets=[$(".sidebar"),$(".mobile-nav")].filter(Boolean);
 var mo=new MutationObserver(function(muts){
  /* تجاهل تغييراتنا نحن */
  if(busy)return;schedule();
 });
 targets.forEach(function(el){mo.observe(el,{childList:true,subtree:true})});
 var oldNav=window.navigate;
 if(typeof oldNav==="function"){
  window.navigate=function(p){var r=oldNav.apply(this,arguments);schedule();return r};
 }
 /* إن كانت الصفحة الحالية هي الرئيسية أعد رسمها بالتصميم الجديد */
 if(typeof render==="function"&&typeof page!=="undefined"&&page==="home"){try{render()}catch(e){}}
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",function(){setTimeout(start,0)});
else setTimeout(start,0);
})();
