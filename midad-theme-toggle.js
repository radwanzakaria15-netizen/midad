/* مِداد — زر الوضع الليلي/النهاري في الشريط العلوي بجانب «منصتي» */
(function(){
"use strict";
const KEY="midad_ui_prefs";
const SUN='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
const MOON='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7Z"/></svg>';
const prefs=()=>{try{return Object.assign({theme:"day",notifications:true,vibration:false},JSON.parse(localStorage.getItem(KEY)||"{}"))}catch(e){return{theme:"day",notifications:true,vibration:false}}};
const isNight=()=>prefs().theme==="night";
function apply(night){
 document.body.classList.toggle("midad-night",night);
 const m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute("content",night?"#0e1a18":"#f5eee4");
 const b=document.getElementById("midadThemeButton");
 if(b){b.innerHTML=night?SUN:MOON;const t=night?"التبديل إلى الوضع النهاري":"التبديل إلى الوضع الليلي";b.title=t;b.setAttribute("aria-label",t);b.setAttribute("aria-pressed",night?"true":"false")}
}
window.midadToggleTheme=function(){
 const p=prefs();p.theme=isNight()?"day":"night";
 try{localStorage.setItem(KEY,JSON.stringify(p))}catch(e){}
 apply(p.theme==="night");
 /* إن كانت نافذة الإعدادات مفتوحة نُزامن مفتاحها */
 const t=document.getElementById("midadThemeToggle");if(t)t.checked=p.theme==="night";
};
function mount(){
 if(document.getElementById("midadThemeButton"))return true;
 const anchor=document.getElementById("personalSpaceButton"),bar=document.querySelector(".topbar .top-actions");
 if(!bar)return false;
 const b=document.createElement("button");b.type="button";b.id="midadThemeButton";b.onclick=window.midadToggleTheme;
 if(anchor&&anchor.parentNode===bar)anchor.after(b);else bar.prepend(b);
 apply(isNight());return true;
}
const css=document.createElement("style");
css.textContent=`#midadThemeButton{display:inline-grid;place-items:center;flex:none;width:40px;height:40px;padding:0;border:1px solid #dce8dc;border-radius:13px;background:#edf4ed;color:#286342;cursor:pointer;transition:transform .15s,background .2s}
#midadThemeButton:hover{transform:translateY(-1px)}#midadThemeButton:active{transform:scale(.94)}
#midadThemeButton svg{width:19px;height:19px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
html body.midad-night #midadThemeButton{background:var(--n-card3,#243a30)!important;border-color:var(--n-line,#2f473e)!important;color:#ffd479!important}
@media(max-width:760px){#midadThemeButton{width:36px;height:36px;border-radius:11px}}`;
document.head.appendChild(css);
function init(){mount();apply(isNight())}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
/* إن أُعيد بناء الشريط أو تغيّر الوضع من الإعدادات */
window.addEventListener("storage",e=>{if(e.key===KEY)apply(isNight())});
let _tq=0;new MutationObserver(()=>{if(_tq)return;_tq=requestAnimationFrame(()=>{_tq=0;if(!document.getElementById("midadThemeButton"))mount()})}).observe(document.body,{childList:true,subtree:true});
document.addEventListener("click",e=>{if(e.target.closest&&e.target.closest("#modal .btn.primary"))setTimeout(()=>apply(isNight()),50)},true);
})();
