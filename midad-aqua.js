/* مِداد — لمسات الهوية الفيروزية: استبدال الرموز النصية بأيقونات خطية. لا يغيّر أي وظيفة. */
(function(){
"use strict";
var DOC='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h10l4 4v14H5z"/><path d="M14 3v5h5M8 12h8M8 16h8"/></svg>';
var CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="3"/><path d="m8 12 2.5 2.5L16 9M8 6h8"/></svg>';
var SEARCH='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/></svg>';
function swap(root){
  (root||document).querySelectorAll('.stat-icon,.mini-icon').forEach(function(el){
    if(el.querySelector('svg'))return;
    var t=(el.textContent||'').trim();
    if(t==='✓')el.innerHTML=CHECK;else if(t==='▤')el.innerHTML=DOC;
  });
}
function search(){
  var l=document.querySelector('label.search');if(!l||l.querySelector('.aq-search-ico'))return;
  var n=l.firstChild;
  if(n&&n.nodeType===3&&n.nodeValue.indexOf('⌕')>-1){
    var s=document.createElement('span');s.className='aq-search-ico';s.innerHTML=SEARCH;l.replaceChild(s,n);
  }
}
function boot(){
  search();swap(document);
  var main=document.getElementById('main');
  if(main){var q=0;new MutationObserver(function(){if(q)return;q=requestAnimationFrame(function(){q=0;swap(main)})}).observe(main,{childList:true,subtree:true})}
  var m=document.querySelector('meta[name="theme-color"]');
  if(m&&!document.body.classList.contains('midad-night'))m.setAttribute('content','#14877f');
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
})();
