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
  const idx=(v,n)=>{if(v===''||v==null)return -1;const k=Number(v);return Number.isInteger(k)&&k>=0&&k<n?k:-1};
  const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const themeOf=(look,i)=>{const n=idx(look&&look.theme,THEMES.length),t=THEMES[n>=0?n:(i||0)%THEMES.length];return[t[0],t[1]]};
  const artOf=(look,seed)=>{const n=idx(look&&look.art,ART.length);return ART[n>=0?n:(seed||0)%ART.length]};

  /* حقل «شكل البطاقة» في نموذج القسم عند الأستاذ */
  function field(c){
    c=c||{};
    const t=idx(c.cardTheme,THEMES.length),a=idx(c.cardArt,ART.length),th=themeOf({theme:c.cardTheme},0);
    const sw=THEMES.map((x,i)=>'<label class="lk-opt" title="'+x[2]+'"><input type="radio" name="cardTheme" value="'+i+'"'+(t===i?' checked':'')+'><i style="background:linear-gradient(135deg,'+x[0]+','+x[1]+')"></i></label>').join('');
    const ar=ART.map((x,i)=>'<label class="lk-opt" title="رسمة '+(i+1)+'"><input type="radio" name="cardArt" value="'+i+'"'+(a===i?' checked':'')+'><i class="lk-art"><svg viewBox="0 0 140 90" fill="#fff">'+x+'</svg></i></label>').join('');
    return '<style>.lk .lk-prev{position:relative;overflow:hidden;border-radius:20px;padding:14px 16px;min-height:92px;color:#fff;display:grid;align-content:space-between;background:linear-gradient(125deg,var(--a),var(--b))}.lk .lk-prev svg{position:absolute;inset-inline-end:6px;bottom:4px;width:110px;opacity:.28}.lk .lk-prev b{position:relative;font-size:18px}.lk .lk-prev small{position:relative;opacity:.9}.lk-row{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0 12px}.lk-opt{position:relative;cursor:pointer}.lk-opt input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}.lk-opt i{display:grid;place-items:center;width:40px;height:40px;border-radius:12px;border:3px solid transparent;box-shadow:0 0 0 1px #8884}.lk-opt input:checked+i{border-color:var(--deep,#243f50);box-shadow:0 0 0 2px #fff inset}.lk-opt .lk-art{background:linear-gradient(135deg,#475569,#94a3b8)}.lk-opt .lk-art svg{width:30px}.lk-auto{font-size:12px;color:var(--muted)}</style>'+
      '<div class="form-field full lk"><label>شكل بطاقة القسم عند الطلبة</label><div class="lk-prev" style="--a:'+th[0]+';--b:'+th[1]+'"><svg viewBox="0 0 140 90" fill="#fff">'+artOf({art:c.cardArt},0)+'</svg><b>'+E(c.name||'اسم القسم')+'</b><small>'+E(c.level||'المستوى')+'</small></div>'+
      '<label style="margin-top:10px">اللون</label><div class="lk-row">'+sw+'</div><label>الرسمة</label><div class="lk-row">'+ar+'</div><small class="lk-auto">إن لم تختر شيئاً يُحدَّد الشكل تلقائياً.</small></div>';
  }
  function preview(form){
    const p=form.querySelector('.lk-prev');if(!p)return;
    const v=n=>(form.querySelector('input[name="'+n+'"]:checked')||{}).value;
    const th=themeOf({theme:v('cardTheme')},0);p.style.setProperty('--a',th[0]);p.style.setProperty('--b',th[1]);
    p.querySelector('svg').innerHTML=artOf({art:v('cardArt')},0);
    p.querySelector('b').textContent=(form.elements.name&&form.elements.name.value)||'اسم القسم';
    p.querySelector('small').textContent=(form.elements.level&&form.elements.level.value)||'المستوى';
  }
  window.MIDAD_LOOK={THEMES,ART,themeOf,artOf,field};
  window.midadLookPreview=preview;
})();
