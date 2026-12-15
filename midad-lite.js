/* مِداد — الوضع الخفيف للهواتف الضعيفة.
   يُحمَّل أول شيء في <head>. يكتشف الجهاز الضعيف أو الاتصال البطيء أو «توفير البيانات»
   ويضيف الصنف midad-lite على <html>؛ ثم يتولّى midad-lite.css إلغاء التمويه والظلال والحركات.
   التفضيل اليدوي: localStorage.midad_lite = "1" (تشغيل) أو "0" (إيقاف)، وإلا فالاكتشاف التلقائي. */
(function(){
"use strict";
var KEY="midad_lite",de=document.documentElement;
function stored(){try{return localStorage.getItem(KEY)}catch(e){return null}}
function detect(){
 try{
  var n=navigator,c=n.connection||n.mozConnection||n.webkitConnection||{};
  var mem=n.deviceMemory,cores=n.hardwareConcurrency;
  if(c.saveData)return true;
  if(/(^|-)2g$|^3g$/.test(c.effectiveType||""))return true;
  if(mem&&mem<=2)return true;
  if(cores&&cores<=2)return true;
  if(mem&&mem<=4&&cores&&cores<=4)return true;
  if(window.matchMedia){
   if(matchMedia("(prefers-reduced-motion: reduce)").matches)return true;
   /* الهواتف عموماً: المتصفح لا يكشف قدرة الجهاز دائماً (iOS وFirefox لا يعطيان deviceMemory) */
   if(matchMedia("(pointer: coarse)").matches&&Math.min(screen.width,screen.height)<=820)return true;
  }
 }catch(e){}
 return false;
}
function compute(){var s=stored();return s==="1"?true:s==="0"?false:detect()}
var on=compute();
function apply(v){
 on=!!v;de.classList.toggle("midad-lite",on);
 if(window.midadLite)window.midadLite.on=on;
}
window.midadLite={
 on:on,
 auto:detect,
 /* v: true | false | null (رجوع للاكتشاف التلقائي) */
 set:function(v){
  try{if(v===null||v===undefined)localStorage.removeItem(KEY);else localStorage.setItem(KEY,v?"1":"0")}catch(e){}
  apply(compute());
 }
};
apply(on);
/* في الوضع الخفيف نتخطى شاشة البداية المتحركة (فيها عشرات المسارات والظلال) */
if(on){try{sessionStorage.setItem("midad_splash","1")}catch(e){}}
})();
