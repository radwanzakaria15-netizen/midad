/* شكل بطاقة القسم: ألوان ورسمات يتحكم بها الأستاذ، ويراها الطالب في «أقسامي». */
(()=>{
  const THEMES=[['#0f766e','#2dd4bf','زمردي'],['#4338ca','#818cf8','نيلي'],['#c2410c','#fb923c','برتقالي'],['#9d174d','#f472b6','وردي'],['#1d4ed8','#38bdf8','أزرق'],['#6d28d9','#c084fc','بنفسجي'],['#334155','#94a3b8','رمادي'],['#15803d','#86efac','أخضر']];
  const ART=[
    '<rect x="18" y="58" width="74" height="14" rx="4"/><rect x="26" y="42" width="62" height="14" rx="4"/><rect x="22" y="26" width="68" height="14" rx="4"/><path d="M104 72V30l9-14 9 14v42z"/>',
    '<circle cx="70" cy="46" r="9"/><g fill="none" stroke="#fff" stroke-width="4"><ellipse cx="70" cy="46" rx="48" ry="17"/><ellipse cx="70" cy="46" rx="48" ry="17" transform="rotate(60 70 46)"/><ellipse cx="70" cy="46" rx="48" ry="17" transform="rotate(120 70 46)"/></g>',
    '<path d="M16 22q27-10 52 6v50q-25-15-52-6zM124 22q-27-10-52 6v50q25-15 52-6z"/><circle cx="104" cy="8" r="5"/><circle cx="40" cy="6" r="3"/>',
    '<path d="M20 76L64 12l44 64z" opacity=".7"/><circle cx="100" cy="30" r="20"/><rect x="8" y="30" width="30" height="30" rx="5" transform="rotate(14 23 45)"/>',
    '<path d="M24 74l8-22 40-40 14 14-40 40z"/><path d="M90 8l8-6 18 18-6 8z" opacity=".7"/><rect x="78" y="58" width="56" height="14" rx="3" opacity=".8"/>',
    '<circle cx="70" cy="36" r="24"/><rect x="58" y="62" width="24" height="8" rx="3"/><rect x="62" y="73" width="16" height="6" rx="3"/><path d="M70 2v6M34 16l5 4M106 16l-5 4M20 40h7M113 40h7" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>'
  ];
  /* رسومات تغطي البطاقة كلها (تُقصّ لتملأ أي حجم). */
  const rng=s=>()=>(s=(s*9301+49297)%233280)/233280;
  const pick=(r,str)=>str[Math.floor(r()*str.length)];
  const scatter=(seed,chars,count,min,span,opMin,opSpan,weight)=>{const r=rng(seed);return Array.from({length:count},()=>{const x=Math.floor(r()*380),y=20+Math.floor(r()*170),s=min+Math.floor(r()*span),a=Math.floor(r()*50-25);return '<text x="'+x+'" y="'+y+'" font-size="'+s+'" font-weight="'+weight+'" fill-opacity="'+(opMin+r()*opSpan).toFixed(2)+'" transform="rotate('+a+' '+x+' '+y+')">'+pick(r,chars)+'</text>'}).join('')};
  const FULL=[
    {n:'فقاعات',s:(()=>{const r=rng(3);return Array.from({length:16},()=>'<circle cx="'+Math.floor(r()*400)+'" cy="'+Math.floor(r()*200)+'" r="'+(12+Math.floor(r()*34))+'" fill-opacity="'+(.08+r()*.14).toFixed(2)+'"/>').join('')})()},
    {n:'أمواج',s:'<path d="M0 110q50-30 100 0t100 0 100 0 100 0v90H0z" fill-opacity=".13"/><path d="M0 145q50-26 100 0t100 0 100 0 100 0v55H0z" fill-opacity=".14"/><path d="M0 175q50-20 100 0t100 0 100 0 100 0v25H0z" fill-opacity=".18"/>'},
    {n:'ورق مربعات',s:(()=>{let d='';for(let x=0;x<=400;x+=25)d+='M'+x+' 0V200';for(let y=0;y<=200;y+=25)d+='M0 '+y+'H400';return '<path d="'+d+'" stroke="#fff" stroke-opacity=".17" stroke-width="1.2" fill="none"/><circle cx="75" cy="75" r="5" fill-opacity=".5"/><circle cx="200" cy="125" r="5" fill-opacity=".5"/><circle cx="325" cy="50" r="5" fill-opacity=".5"/><path d="M75 75L200 125L325 50" stroke="#fff" stroke-opacity=".4" stroke-width="2" fill="none"/>'})()},
    {n:'مثلثات',s:(()=>{let s='';for(let row=0;row<5;row++)for(let col=0;col<11;col++){const x=col*40-(row%2?20:0),y=row*44;s+='<path d="M'+x+' '+(y+44)+'l20-44 20 44z" fill-opacity="'+((row+col)%3?.05:.13)+'"/>'}return s})()},
    {n:'نجوم',s:(()=>{const r=rng(7);return Array.from({length:22},()=>{const x=Math.floor(r()*400),y=Math.floor(r()*200),s=4+Math.floor(r()*10);return '<path d="M'+x+' '+(y-s)+'l'+s*.3+' '+s*.7+' '+s*.7+' '+s*.3+'-'+s*.7+' '+s*.3+'-'+s*.3+' '+s*.7+'-'+s*.3+'-'+s*.7+'-'+s*.7+'-'+s*.3+' '+s*.7+'-'+s*.3+'z" fill-opacity="'+(.15+r()*.3).toFixed(2)+'"/>'}).join('')})()},
    {n:'حروف عربية',s:scatter(5,'أبتثجحخدذرزسشصضطظعغفقكلمنهوي',26,22,34,.1,.14,900)},
    {n:'رموز رياضية',s:scatter(11,'+−×÷π√∑%=∞²',24,22,34,.1,.14,900)},
    {n:'خطوط مائلة',s:(()=>{let d='';for(let x=-200;x<=400;x+=56)d+='M'+x+' 200L'+(x+200)+' 0';return '<path d="'+d+'" stroke="#fff" stroke-opacity=".13" stroke-width="20" fill="none"/>'})()}
  ];
  const ALL=ART.length+FULL.length;
  const idx=(v,n)=>{if(v===''||v==null)return -1;const k=Number(v);return Number.isInteger(k)&&k>=0&&k<n?k:-1};
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const themeOf=(look,i)=>{const n=idx(look&&look.theme,THEMES.length),t=THEMES[n>=0?n:(i||0)%THEMES.length];return[t[0],t[1]]};
  const artOf=(look,seed)=>{const n=idx(look&&look.art,ART.length);return ART[n>=0?n:(seed||0)%ART.length]};
  /* عنصر الرسمة كاملاً: رسمة الزاوية أو الرسمة التي تغطي البطاقة. */
  const artHtml=(look,seed,cls)=>{
    const n=idx(look&&look.art,ALL);
    if(n>=ART.length)return '<svg class="'+cls+' full" viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="#fff">'+FULL[n-ART.length].s+'</svg>';
    return '<svg class="'+cls+'" viewBox="0 0 140 90" aria-hidden="true" fill="#fff">'+ART[n>=0?n:(seed||0)%ART.length]+'</svg>';
  };

  /* حقل «شكل البطاقة» في نموذج القسم عند الأستاذ */
  function field(c){
    c=c||{};
    const t=idx(c.cardTheme,THEMES.length),a=idx(c.cardArt,ALL),th=themeOf({theme:c.cardTheme},0);
    const sw=THEMES.map((x,i)=>'<label class="lk-opt" title="'+x[2]+'"><input type="radio" name="cardTheme" value="'+i+'"'+(t===i?' checked':'')+'><i style="background:linear-gradient(135deg,'+x[0]+','+x[1]+')"></i></label>').join('');
    const names=ART.map((x,i)=>'رسمة '+(i+1)).concat(FULL.map(x=>x.n));
    const ar=names.map((nm,i)=>'<label class="lk-opt" title="'+nm+'"><input type="radio" name="cardArt" value="'+i+'"'+(a===i?' checked':'')+'><i class="lk-art">'+artHtml({art:i},0,'lk-th')+'</i></label>').join('');
    return '<style>.lk .lk-prev{position:relative;overflow:hidden;border-radius:20px;padding:14px 16px;min-height:92px;color:#fff;display:grid;align-content:space-between;background:linear-gradient(125deg,var(--a),var(--b))}.lk .lk-prev svg{position:absolute;inset-inline-end:6px;bottom:4px;width:110px;opacity:.28}.lk .lk-prev svg.full{inset:0;width:100%;height:100%;opacity:1}.lk .lk-prev b{position:relative;font-size:18px}.lk .lk-prev small{position:relative;opacity:.9}.lk-row{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px}.lk-opt{position:relative;cursor:pointer}.lk-opt input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}.lk-opt i{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;border:3px solid transparent;box-shadow:0 0 0 1px #8884}.lk-opt input:checked+i{border-color:var(--deep,#243f50);box-shadow:0 0 0 2px #fff inset}.lk-opt .lk-art{background:linear-gradient(135deg,#475569,#94a3b8)}.lk-opt .lk-art{overflow:hidden;position:relative}.lk-opt .lk-art svg{width:30px}.lk-opt .lk-art svg.full{position:absolute;inset:0;width:100%;height:100%}.lk-auto{font-size:12px;color:var(--muted)}</style>'+
      '<div class="form-field full lk"><label>شكل بطاقة القسم عند الطلبة</label><div class="lk-prev" style="--a:'+th[0]+';--b:'+th[1]+'">'+artHtml({art:c.cardArt},0,'lk-svg')+'<b>'+E(c.name||'اسم القسم')+'</b><small>'+E(c.level||'المستوى')+'</small></div>'+
      '<label style="margin-top:10px">اللون</label><div class="lk-row">'+sw+'</div><label>الرسمة</label><div class="lk-row">'+ar+'</div><small class="lk-auto">إن لم تختر شيئاً يُحدَّد الشكل تلقائياً.</small></div>';
  }
  function preview(form){
    const p=form.querySelector('.lk-prev');if(!p)return;
    const v=n=>(form.querySelector('input[name="'+n+'"]:checked')||{}).value;
    const th=themeOf({theme:v('cardTheme')},0);p.style.setProperty('--a',th[0]);p.style.setProperty('--b',th[1]);
    const old=p.querySelector('svg');if(old)old.remove();p.insertAdjacentHTML('afterbegin',artHtml({art:v('cardArt')},0,'lk-svg'));
    p.querySelector('b').textContent=(form.elements.name&&form.elements.name.value)||'اسم القسم';
    p.querySelector('small').textContent=(form.elements.level&&form.elements.level.value)||'المستوى';
  }
  window.MIDAD_LOOK={THEMES,ART,FULL,themeOf,artOf,artHtml,field};
  window.midadLookPreview=preview;
})();
