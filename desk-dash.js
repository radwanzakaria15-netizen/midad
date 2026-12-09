/* مِداد — Desk Dash
   لعبة جري بثلاثة ممرات فوق مكتب: يظهر السؤال، وتعبر البوابة التي تحمل الإجابة الصحيحة،
   وتجمع النجوم وتتفادى العوائق. تُبنى أسئلتها من نتيجة المراجعة (أسئلة، بطاقات، فراغات، مطابقة).
   لا تعتمد على أي خدمة خارجية، ولا تحفظ سوى أفضل نتيجة محلياً. */
(function(){
"use strict";
const G=typeof window!=="undefined"?window:globalThis;
const arr=v=>Array.isArray(v)?v:[];
const txt=v=>String(v==null?"":v).trim();
const esc=v=>String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const LANE_COL=["#ef6f6c","#f2b134","#4a8fd6"],LANE_TINT=["#fde9e7","#fdf2d9","#e0edfb"],LETTER=["أ","ب","ج"];
const ZMAX=120,ZF=14,ROW_GAP=16,ROWS_BETWEEN=4,RUNWAY=22,STRIPE=6;
const BASE_SPEED=11,TOP_SPEED=16.5,JUMP_TIME=.78,JUMP_H=1.05,SLIDE_TIME=.7,LIVES=3;
const BEST_KEY="midad_deskdash_best",MUTE_KEY="midad_deskdash_mute";
const FONT="Tajawal,Cairo,system-ui,sans-serif";

/* ───────── أسئلة تجريبية للتجربة السريعة ───────── */
const demoData={title:"أسئلة تجريبية",questions:[
 {type:"mcq",topic:"جغرافيا",question:"ما عاصمة الجزائر؟",options:["الجزائر العاصمة","وهران","قسنطينة"],correctIndex:0,explanation:"الجزائر العاصمة هي أكبر مدن البلاد ومقر الحكومة."},
 {type:"mcq",topic:"علوم",question:"أي الكواكب يُعرف بالكوكب الأحمر؟",options:["الزهرة","المريخ","المشتري"],correctIndex:1,explanation:"لونه الأحمر سببه أكاسيد الحديد على سطحه."},
 {type:"mcq",topic:"رياضيات",question:"ما ناتج 7 × 8؟",options:["54","56","48"],correctIndex:1,explanation:"7 × 8 = 56."},
 {type:"tf",topic:"علوم",question:"صح أم خطأ: يغلي الماء عند 100 درجة مئوية عند مستوى سطح البحر.",options:["صح","خطأ"],correctIndex:0,explanation:"هذه درجة الغليان المعتادة للماء النقي عند الضغط الجوي العادي."},
 {type:"mcq",topic:"جغرافيا",question:"ما أكبر محيط في العالم؟",options:["الأطلسي","الهندي","الهادئ"],correctIndex:2,explanation:"المحيط الهادئ يغطي نحو ثلث سطح الأرض."},
 {type:"mcq",topic:"لغة عربية",question:"ما مرادف كلمة «سرور»؟",options:["حزن","فرح","غضب"],correctIndex:1,explanation:"السرور والفرح بمعنى واحد."},
 {type:"tf",topic:"علوم",question:"صح أم خطأ: الشمس كوكب يدور حول الأرض.",options:["صح","خطأ"],correctIndex:1,explanation:"الشمس نجم، والأرض هي التي تدور حولها."},
 {type:"mcq",topic:"أدوات",question:"أي هذه الأدوات تُستعمل لقياس الطول؟",options:["الميزان","المسطرة","المحرار"],correctIndex:1,explanation:"المسطرة لقياس الأطوال، والميزان للكتلة، والمحرار للحرارة."},
 {type:"mcq",topic:"رياضيات",question:"ما ناتج 144 ÷ 12؟",options:["12","14","10"],correctIndex:0,explanation:"12 × 12 = 144."},
 {type:"mcq",topic:"لغة عربية",question:"ما نوع الكلمة «كتبَ» في جملة: كتبَ الطالبُ الدرسَ؟",options:["اسم","فعل","حرف"],correctIndex:1,explanation:"«كتبَ» فعل ماضٍ يدل على حدث وقع وانتهى."}
]};

/* ───────── بناء مجموعة الأسئلة ───────── */
function shuffle(a,rnd){const x=a.slice(),r=rnd||Math.random;for(let i=x.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x}
function lanesFrom(correct,wrong,rnd){return shuffle([{text:correct,correct:true}].concat(wrong.map(t=>({text:t,correct:false}))),rnd)}
function fromPairs(list,rnd){
 const clean=list.filter(x=>txt(x.q)&&txt(x.a)),answers=Array.from(new Set(clean.map(x=>txt(x.a))));
 if(answers.length<3)return [];
 return clean.map(x=>{const a=txt(x.a),wrong=shuffle(answers.filter(v=>v!==a),rnd).slice(0,2);return{question:txt(x.q),kind:"mcq",topic:txt(x.topic),explanation:txt(x.explanation),lanes:lanesFrom(a,wrong,rnd)}});
}
function buildPool(data,opts){
 opts=opts||{};const rnd=opts.rnd||Math.random,max=Math.max(2,opts.max||12),d=data||{},items=[],seen=new Set();
 const push=it=>{if(!it||!it.question||seen.has(it.question))return;seen.add(it.question);items.push(it)};
 arr(d.questions).forEach(q=>{
  const question=txt(q&&(q.question||q.q)),options=arr(q&&q.options).map(txt),ci=Number(q&&(q.correctIndex??q.answerIndex??0));
  if(!question||options.length<2||options.some(o=>!o)||!(ci>=0&&ci<options.length))return;
  const topic=txt(q.topic),explanation=txt(q.explanation||q.feedback);
  if(options.length===2){
   /* صح/خطأ: الخيار الأول في الممر الأيمن والثاني في الأيسر، والأوسط مسدود */
   push({question,kind:"tf",topic,explanation,lanes:[{text:options[1],correct:ci===1},null,{text:options[0],correct:ci===0}]});
  }else{
   const wrong=shuffle(options.filter((_,i)=>i!==ci),rnd).slice(0,2);
   push({question,kind:"mcq",topic,explanation,lanes:lanesFrom(options[ci],wrong,rnd)});
  }
 });
 fromPairs(arr(d.flashcards||d.cards).map(c=>({q:c&&(c.front||c.question),a:c&&(c.back||c.answer),topic:c&&c.topic})),rnd).forEach(push);
 fromPairs(arr(d.fillBlanks).map(x=>({q:"أكمل: "+txt(x&&x.sentence).replace(/_{2,}|□+/g,"……"),a:x&&x.answer,explanation:x&&x.explanation,topic:"إكمال الفراغات"})),rnd).forEach(push);
 fromPairs(arr(d.matchPairs).map(x=>({q:"ما المطابق لـ: "+txt(x&&x.left)+"؟",a:x&&x.right,topic:"المطابقة"})),rnd).forEach(push);
 return shuffle(items,rnd).slice(0,max);
}

/* ───────── رسوم مشتركة ───────── */
function dropSvg(size){
 return '<svg width="'+size+'" height="'+size+'" viewBox="-1.3 -1.9 2.6 3.4" aria-hidden="true"><defs><linearGradient id="ddg'+size+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4d7fe0"/><stop offset="1" stop-color="#1b3f8f"/></linearGradient></defs>'+
 '<path d="M0 -1.6C.25 -1.1 1 -.6 1 .1A1 1 0 0 1 -1 .1C-1 -.6 -.25 -1.1 0 -1.6Z" fill="url(#ddg'+size+')"/><ellipse cx="-.42" cy="-.38" rx=".2" ry=".34" transform="rotate(25 -.42 -.38)" fill="#fff" opacity=".35"/>'+
 '<circle cx="-.36" cy="-.02" r=".27" fill="#fff"/><circle cx=".36" cy="-.02" r=".27" fill="#fff"/><circle cx="-.33" cy=".02" r=".13" fill="#142a52"/><circle cx=".39" cy=".02" r=".13" fill="#142a52"/>'+
 '<path d="M-.22 .46Q0 .66 .22 .46" fill="none" stroke="#142a52" stroke-width=".07" stroke-linecap="round"/></svg>';
}
function art(){
 return '<svg viewBox="0 0 320 180" role="img" aria-label="مشهد من لعبة Desk Dash" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="ddaBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cfe5ea"/><stop offset=".42" stop-color="#e7f0ee"/><stop offset=".42" stop-color="#f1dcae"/><stop offset="1" stop-color="#e0c283"/></linearGradient></defs>'+
 '<rect width="320" height="180" fill="url(#ddaBg)"/>'+
 '<polygon points="128,76 192,76 300,180 20,180" fill="#fbfcfa"/><polygon points="128,76 192,76 300,180 20,180" fill="none" stroke="#4a8fd6" stroke-width="1.6" opacity=".55"/>'+
 '<line x1="149.3" y1="76" x2="113.3" y2="180" stroke="#4a8fd6" stroke-width="1" opacity=".5"/><line x1="170.7" y1="76" x2="206.7" y2="180" stroke="#4a8fd6" stroke-width="1" opacity=".5"/>'+
 '<g stroke="#4a8fd6" opacity=".22" stroke-width="1"><line x1="118" y1="104" x2="202" y2="104"/><line x1="100" y1="128" x2="220" y2="128"/></g>'+
 '<g><rect x="129" y="82" width="28" height="5" rx="2" fill="#ef6f6c"/><rect x="146" y="82" width="28" height="5" rx="2" fill="#f2b134"/><rect x="163" y="82" width="28" height="5" rx="2" fill="#4a8fd6"/>'+
 '<rect x="129" y="82" width="2.2" height="16" fill="#ef6f6c"/><rect x="189" y="82" width="2.2" height="16" fill="#4a8fd6"/></g>'+
 '<g fill="#ffc93c" stroke="#e0a020" stroke-width="1"><path d="M205 120l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/><path d="M121 108l2 4 5 .8-3.5 3.4.8 5-4.3-2.3-4.3 2.3.8-5-3.5-3.4 5-.8z"/></g>'+
 '<rect x="42" y="136" width="46" height="9" rx="2" fill="#2fb59f"/><rect x="266" y="140" width="22" height="6" rx="2" fill="#e8725a"/><rect x="262" y="134" width="26" height="6" rx="2" fill="#f2b134"/>'+
 '<ellipse cx="160" cy="165" rx="20" ry="4" fill="#3a2a10" opacity=".18"/><g transform="translate(160 146) scale(17)">'+dropSvg(0).replace(/^<svg[^>]*>|<\/svg>$/g,"").replace(/ddg0/g,"ddaP")+'</g>'+
 '</svg>';
}
function readBest(){try{return Number(localStorage.getItem(BEST_KEY))||0}catch(_){return 0}}
function writeBest(v){try{localStorage.setItem(BEST_KEY,String(v))}catch(_){}}

/* ───────── التنسيق ───────── */
function injectStyle(){
 if(typeof document==="undefined"||document.getElementById("midad-dd-style"))return;
 const st=document.createElement("style");st.id="midad-dd-style";
 st.textContent=`
.dd-overlay{position:fixed;inset:0;z-index:10000;display:grid;place-items:center;background:rgba(7,22,24,.8);-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);direction:rtl;font-family:${FONT}}
.dd-overlay [hidden]{display:none!important}
.dd-panel{position:relative;width:min(480px,100vw);height:min(100dvh,880px);display:flex;flex-direction:column;background:#0d2a30;border-radius:26px;overflow:hidden;box-shadow:0 34px 90px -24px #000c,0 0 0 1px #ffffff14}
@media(max-width:520px){.dd-panel{border-radius:0;height:100dvh}}
.dd-view{position:relative;flex:1;min-height:0;touch-action:none;-webkit-user-select:none;user-select:none;overflow:hidden}
.dd-view canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
.dd-hud{position:absolute;inset:10px 10px auto;display:flex;align-items:center;gap:8px;z-index:3}
.dd-hud .sp{flex:1}
.dd-pill{display:flex;align-items:center;gap:6px;height:38px;padding:0 13px;border-radius:999px;background:rgba(255,255,255,.9);color:#16363a;font-weight:800;font-size:14px;box-shadow:0 4px 14px -6px #0006}
.dd-lives{color:#e0524f;letter-spacing:2px;font-size:17px}.dd-lives .off{color:#c9d3d1}
.dd-combo{background:#f2b134;color:#3b2a05}
.dd-ico{width:38px;height:38px;border-radius:50%;border:0;background:rgba(255,255,255,.9);color:#16363a;font:800 15px/1 ${FONT};cursor:pointer;box-shadow:0 4px 14px -6px #0006;display:grid;place-items:center}
.dd-ico:focus-visible,.dd-btn:focus-visible,.dd-ans:focus-visible{outline:3px solid #f2b134;outline-offset:2px}
.dd-top{position:absolute;inset:58px 12px auto;z-index:2;display:flex;flex-direction:column;gap:8px;pointer-events:none}
.dd-board{padding:9px 14px 11px;border:3px solid transparent;border-radius:16px;background:linear-gradient(#fffdf7,#fffdf7) padding-box,linear-gradient(90deg,#ef6f6c,#f2b134,#4a8fd6) border-box;box-shadow:0 10px 24px -12px #0008;color:#1b2f33}
.dd-board small{display:block;color:#6b8480;font-size:11px;font-weight:700;margin-bottom:2px}
.dd-board p{margin:0;font-size:17px;font-weight:800;line-height:1.6}.dd-board p.long{font-size:14.5px;line-height:1.55}
.dd-fb{align-self:center;max-width:100%;padding:8px 14px;border-radius:12px;font-size:13px;font-weight:800;line-height:1.6;box-shadow:0 8px 20px -10px #0009;text-align:center}
.dd-fb.ok{background:#dff5e8;color:#145a35}.dd-fb.bad{background:#fde6e4;color:#8a2622}.dd-fb.info{background:#fff3d6;color:#6b4a06}
.dd-fb small{display:block;font-weight:600;opacity:.85;margin-top:2px}
.dd-answers{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;padding:10px;background:#0a2025;direction:ltr}
.dd-ans{display:flex;flex-direction:column;align-items:center;gap:5px;min-height:74px;padding:8px 6px 9px;border:0;border-bottom:4px solid var(--c);border-radius:14px;background:var(--t);color:#17302f;font:700 12.5px/1.45 ${FONT};direction:rtl;text-align:center;cursor:pointer;transition:transform .12s,box-shadow .12s}
.dd-ans i{font-style:normal;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:var(--c);color:#fff;font-size:12px;font-weight:900;flex:none}
.dd-ans span{overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;word-break:break-word}
.dd-ans.on{transform:translateY(-3px);box-shadow:0 8px 18px -8px var(--c)}.dd-ans.off{background:#25383d;color:#8aa0a3;border-bottom-color:#3c5258;cursor:not-allowed}.dd-ans.off i{background:#3c5258}
.dd-screen{position:absolute;inset:0;z-index:5;display:grid;place-items:center;padding:16px;background:rgba(8,26,30,.86);overflow:auto}
.dd-card{width:100%;max-width:380px;padding:22px 20px;border-radius:22px;background:#fffdf7;color:#1b2f33;text-align:center;box-shadow:0 24px 60px -20px #000a}
.dd-logo{display:flex;align-items:center;justify-content:center;gap:10px}.dd-logo h2{margin:0;font-size:30px;letter-spacing:.5px;color:#14305f;direction:ltr}
.dd-tag{margin:8px 0 4px;color:#4d6764;font-size:14px;line-height:1.7}
.dd-meta{display:inline-block;margin:6px 0 4px;padding:5px 12px;border-radius:999px;background:#e9f3f1;color:#0d5d55;font-size:12.5px;font-weight:800}
.dd-how{list-style:none;margin:12px 0 16px;padding:0;display:grid;gap:8px;text-align:right}
.dd-how li{display:flex;align-items:center;gap:10px;font-size:13px;line-height:1.6;color:#2c4744}
.dd-how li span{flex:none;width:30px;height:30px;border-radius:10px;display:grid;place-items:center;background:#e4eef9;color:#2b5aa8;font-weight:900}
.dd-btn{display:block;width:100%;margin-top:8px;padding:13px 16px;border:0;border-radius:14px;background:linear-gradient(135deg,#0f766e,#14a394);color:#fff;font:800 16px/1 ${FONT};cursor:pointer;box-shadow:0 10px 22px -12px #0f766e}
.dd-btn.ghost{background:#eef3f2;color:#2c4744;box-shadow:none;font-size:14px}
.dd-best{display:block;margin-top:10px;color:#7b8f8c;font-size:12px}
.dd-count{position:absolute;inset:0;z-index:4;display:grid;place-items:center;pointer-events:none}
.dd-count b{font:900 96px/1 ${FONT};color:#fff;text-shadow:0 6px 0 #14305f,0 14px 30px #0008;animation:ddpop .9s ease-out}
@keyframes ddpop{from{transform:scale(1.6);opacity:0}30%{opacity:1}to{transform:scale(.9);opacity:.2}}
.dd-res h3{margin:2px 0 4px;font-size:22px;color:#14305f}.dd-stars{font-size:34px;letter-spacing:6px;color:#d8e0de}.dd-stars .on{color:#f2b134;text-shadow:0 2px 0 #c98a10}
.dd-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:12px 0}
.dd-grid div{padding:10px 4px;border-radius:14px;background:#f1f6f5}.dd-grid b{display:block;font-size:20px;color:#0d5d55}.dd-grid small{color:#6b8480;font-size:11px}
.dd-miss{max-height:190px;overflow:auto;margin:10px 0 4px;padding:0;list-style:none;text-align:right;display:grid;gap:8px}
.dd-miss li{padding:10px 12px;border-radius:12px;background:#fdf1ef;border-right:4px solid #ef6f6c;font-size:12.5px;line-height:1.65}
.dd-miss b{display:block;color:#1b2f33}.dd-miss em{display:block;font-style:normal;color:#145a35;font-weight:700}.dd-miss small{color:#6b7f7c}
.dd-new{display:inline-block;padding:3px 10px;border-radius:999px;background:#f2b134;color:#3b2a05;font-size:12px;font-weight:900}
`;
 document.head.appendChild(st);
}

/* ───────── اللعبة ───────── */
let current=null;
function close(){if(current){const c=current;current=null;c.destroy()}}
function open(cfg){
 if(typeof document==="undefined")return false;
 cfg=cfg||{};
 const items=buildPool(cfg.data,{max:cfg.max});
 if(items.length<2)return false;
 close();current=createGame(items,cfg);return true;
}

function createGame(items,cfg){
 injectStyle();
 const doc=document,prevFocus=doc.activeElement,calm=!!(G.matchMedia&&G.matchMedia("(prefers-reduced-motion: reduce)").matches);
 const ov=doc.createElement("div");ov.className="dd-overlay";ov.setAttribute("role","dialog");ov.setAttribute("aria-modal","true");ov.setAttribute("aria-label","Desk Dash");
 ov.innerHTML='<div class="dd-panel"><div class="dd-view" id="ddView"><canvas id="ddCanvas"></canvas>'+
  '<div class="dd-hud"><button class="dd-ico" data-act="close" aria-label="إغلاق اللعبة">✕</button><div class="dd-pill dd-lives" id="ddLives" aria-label="القلوب"></div><div class="dd-pill"><span id="ddScore">0</span><small style="font-weight:600;color:#5d7773">نقطة</small></div><div class="dd-pill dd-combo" id="ddCombo" hidden></div><span class="sp"></span><button class="dd-ico" data-act="mute" id="ddMute" aria-label="كتم الصوت">♪</button><button class="dd-ico" data-act="pause" aria-label="إيقاف مؤقت">❚❚</button></div>'+
  '<div class="dd-top"><div class="dd-board"><small id="ddQnum"></small><p id="ddQ"></p></div><div class="dd-fb" id="ddFb" role="status" hidden></div></div>'+
  '<div class="dd-count" id="ddCount" hidden></div><div class="dd-screen" id="ddScreen"></div></div>'+
  '<div class="dd-answers" id="ddAnswers"></div></div>';
 doc.body.appendChild(ov);
 const bodyOverflow=doc.body.style.overflow;doc.body.style.overflow="hidden";
 const $=id=>ov.querySelector("#"+id),view=$("ddView"),canvas=$("ddCanvas"),ctx=canvas.getContext("2d"),ui={lives:$("ddLives"),score:$("ddScore"),combo:$("ddCombo"),qnum:$("ddQnum"),q:$("ddQ"),fb:$("ddFb"),count:$("ddCount"),screen:$("ddScreen"),answers:$("ddAnswers"),mute:$("ddMute")};
 let geo={W:360,H:600,cx:180,hy:180,gy:516,lw:90,U:64},dpr=1,raf=0,last=0,ac=null,muted=false,best=readBest(),destroyed=false;
 try{muted=localStorage.getItem(MUTE_KEY)==="1"}catch(_){}
 const rnd=Math.random,randInt=n=>Math.floor(rnd()*n);
 ui.answers.innerHTML=[0,1,2].map(l=>'<button class="dd-ans off" data-lane="'+l+'" style="--c:'+LANE_COL[l]+';--t:'+LANE_TINT[l]+'" disabled><i>'+LETTER[l]+'</i><span>—</span></button>').join("");
 const chips=Array.from(ui.answers.children);

 let S={resetting:true};
 function reset(){
  const keepReset=S&&S.resetting;S={resetting:keepReset,state:"start",t:0,speed:BASE_SPEED,px:1,tl:1,jt:-1,h:0,sl:0,slk:0,inv:0,shake:0,lives:LIVES,score:0,combo:0,maxCombo:0,stars:0,correct:0,resolved:0,
   objs:[],decor:[],parts:[],floats:[],cursor:36,rowsLeft:1,spawned:0,rowN:0,decorCursor:6,decorN:0,stripe:0,answers:[],shown:null,fbUntil:0,endAt:null,cd:0,cdShown:0};
  genWorld();setHud();showQuestion(null);ui.fb.hidden=true;
 }
 const P=z=>1/(1+z/ZF),Y=p=>geo.hy+(geo.gy-geo.hy)*p,X=(lane,p)=>geo.cx+(lane-1)*geo.lw*p;

 /* —— توليد العالم —— */
 function spawnGate(z,item){S.objs.push({type:"gate",z,item,idx:S.spawned-1,done:false})}
 function obstacle(lane,z){S.objs.push({type:rnd()<.5?"books":"cactus",lane,z,done:false})}
 function star(lane,z,elev){S.objs.push({type:"star",lane,z,elev:!!elev,done:false})}
 function spawnRow(z){
  const lvl=Math.min(1,S.resolved/Math.max(4,items.length-1)),lane=randInt(3);
  let k=["stars","ruler","beam","block1","beam","block1","block2","bonus"][randInt(8)];
  if(S.rowN===0)k="stars";if(k==="beam"&&S.rowN<2)k="ruler";if(k==="block2"&&lvl<.25)k="block1";S.rowN++;
  if(k==="stars"){for(let i=-2;i<=2;i++)star(lane,z+i*2.6)}
  else if(k==="ruler"){S.objs.push({type:"ruler",lane:-1,z,done:false});star(1,z-3,true);star(1,z,true);star(1,z+3,true)}
  else if(k==="beam"){S.objs.push({type:"beam",lane:-1,z,done:false});for(let i=1;i<=3;i++)star(randInt(3),z+i*3.4)}
  else if(k==="block1"){const o=randInt(3),free=(o+1+randInt(2))%3;obstacle(o,z);for(let i=-1.5;i<=1.5;i++)star(free,z+i*2.8)}
  else if(k==="block2"){const free=randInt(3);for(let l=0;l<3;l++)if(l!==free)obstacle(l,z);for(let i=-1.5;i<=1.5;i++)star(free,z+i*2.8)}
  else{if(S.lives<LIVES)S.objs.push({type:"heart",lane,z,done:false});else for(let i=-1;i<=1;i++)star(lane,z+i*2.6)}
 }
 function spawnDecor(z){S.decor.push({type:["books","cactus","cup","lamp","eraser"][randInt(5)],z,side:(S.decorN++%2)?1:-1,s:.85+rnd()*.3,c:randInt(4)});}
 function genWorld(){
  while(S.cursor<ZMAX+8){
   if(S.rowsLeft>0){spawnRow(S.cursor);S.cursor+=ROW_GAP;S.rowsLeft--}
   else if(S.spawned<items.length){const z=S.cursor+RUNWAY;S.spawned++;spawnGate(z,items[S.spawned-1]);S.cursor=z+RUNWAY-2;S.rowsLeft=ROWS_BETWEEN}
   else break;
  }
  while(S.decorCursor<ZMAX+8){spawnDecor(S.decorCursor);S.decorCursor+=3.5+rnd()*4}
 }

 /* —— صوت —— */
 function tone(f,d,type,vol,delay,to){
  if(muted||!ac)return;try{const t0=ac.currentTime+(delay||0),o=ac.createOscillator(),g=ac.createGain();o.type=type||"sine";o.frequency.setValueAtTime(f,t0);if(to)o.frequency.exponentialRampToValueAtTime(to,t0+d);g.gain.setValueAtTime(vol||.12,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g);g.connect(ac.destination);o.start(t0);o.stop(t0+d+.02)}catch(_){}
 }
 function sfx(k){
  if(k==="ok"){tone(660,.12,"triangle",.14);tone(880,.18,"triangle",.14,.09)}
  else if(k==="bad"){tone(220,.28,"sawtooth",.1,0,120)}
  else if(k==="hit"){tone(140,.2,"square",.09,0,70)}
  else if(k==="star"){tone(1180,.07,"sine",.07)}
  else if(k==="jump"){tone(320,.16,"sine",.08,0,620)}
  else if(k==="slide"){tone(520,.22,"triangle",.07,0,200)}
  else if(k==="heart"){tone(520,.1,"triangle",.12);tone(780,.14,"triangle",.12,.08)}
  else if(k==="win"){[523,659,784,1047].forEach((f,i)=>tone(f,.2,"triangle",.14,i*.11))}
  else if(k==="lose"){[400,330,260].forEach((f,i)=>tone(f,.25,"sawtooth",.09,i*.14))}
 }
 const vib=n=>{try{navigator.vibrate&&navigator.vibrate(n)}catch(_){}};

 /* —— واجهة HUD —— */
 function setHud(){
  ui.lives.innerHTML=[0,1,2].map(i=>'<span class="'+(i<S.lives?"":"off")+'">♥</span>').join("");
  ui.score.textContent=S.score;
  const mult=Math.min(3,1+Math.floor(S.combo/2));
  if(S.combo>=2){ui.combo.hidden=false;ui.combo.textContent="تتابع "+S.combo+(mult>1?" · ×"+mult:"")}else ui.combo.hidden=true;
  ui.mute.textContent=muted?"✕♪":"♪";ui.mute.setAttribute("aria-label",muted?"تشغيل الصوت":"كتم الصوت");
 }
 function showFb(text,kind,sub){ui.fb.className="dd-fb "+kind;ui.fb.innerHTML=esc(text)+(sub?"<small>"+esc(sub)+"</small>":"");ui.fb.hidden=false;S.fbUntil=S.t+(kind==="bad"?3.4:1.8)}
 function showQuestion(g){
  if(g&&g===S.shown)return;if(!g&&S.shown&&!S.resetting)return;S.shown=g;
  if(!g){ui.qnum.textContent="Desk Dash";ui.q.textContent="استعد… السؤال الأول في الطريق";ui.q.className="";chips.forEach((c,l)=>{c.disabled=true;c.className="dd-ans off";c.innerHTML="<i>"+LETTER[l]+"</i><span>—</span>"});return}
  ui.qnum.textContent="السؤال "+(g.idx+1)+" من "+items.length+(g.item.topic?" · "+g.item.topic:"");
  ui.q.textContent=g.item.question;ui.q.className=g.item.question.length>95?"long":"";
  chips.forEach((c,l)=>{const o=g.item.lanes[l];c.disabled=!o;c.className="dd-ans"+(o?"":" off");c.innerHTML='<i>'+(o?LETTER[l]:"—")+'</i><span>'+esc(o?o.text:"ممر مسدود")+'</span>'});
 }
 function markLane(){chips.forEach((c,l)=>c.classList.toggle("on",!c.disabled&&Math.round(S.px)===l))}

 /* —— أحداث اللعب —— */
 function burst(x,y,col,n){for(let i=0;i<n;i++){const a=rnd()*6.283,v=60+rnd()*170;S.parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-80,life:.6+rnd()*.4,max:1,col,s:2+rnd()*3})}}
 function floatText(text,col,x,y){S.floats.push({text,col,x:x==null?X(S.px,1):x,y:y==null?geo.gy-geo.U*1.9:y,t:0})}
 function loseLife(){
  S.lives=Math.max(0,S.lives-1);S.combo=0;S.inv=Math.max(S.inv,1.3);S.shake=.35;vib(90);setHud();
  if(S.lives<=0){S.state="dying";S.endAt=S.t+.9;sfx("lose")}
 }
 function hit(){if(S.inv>0||S.state!=="run")return;sfx("hit");floatText("آخ!","#ef6f6c");burst(X(S.px,1),geo.gy-geo.U*.6,"#ef6f6c",14);loseLife()}
 function resolveGate(g){
  const lane=Math.max(0,Math.min(2,Math.round(S.px))),opt=g.item.lanes[lane],ok=!!(opt&&opt.correct),right=g.item.lanes.find(o=>o&&o.correct);
  S.resolved++;
  S.answers.push({question:g.item.question,topic:g.item.topic,chosen:opt?opt.text:null,correct:right?right.text:"",explanation:g.item.explanation,ok});
  const px=X(S.px,1),py=geo.gy-geo.U;
  if(ok){
   S.combo++;S.maxCombo=Math.max(S.maxCombo,S.combo);S.correct++;const mult=Math.min(3,1+Math.floor(S.combo/2)),pts=100*mult;S.score+=pts;
   floatText("+"+pts,"#14a394");burst(px,py,"#f2b134",22);burst(px,py,"#14a394",12);sfx("ok");vib(25);
   showFb(["أحسنت!","إجابة صحيحة","ممتاز!","رائع!"][randInt(4)],"ok",mult>1?"مضاعف ×"+mult:"");setHud();
  }else{
   sfx("bad");burst(px,py,"#ef6f6c",16);
   showFb(opt?"ليست الإجابة الصحيحة":"اخترت ممراً مسدوداً","bad","الصواب: "+(right?right.text:"")+(g.item.explanation?" — "+g.item.explanation:""));
   S.inv=0;loseLife();
  }
  if(S.resolved>=items.length&&S.state==="run")S.endAt=S.t+1.7;
 }
 function moveLane(d){if(S.state!=="run")return;const n=Math.max(0,Math.min(2,S.tl+d));if(n!==S.tl){S.tl=n;sfx("star")}}
 function jump(){if(S.state!=="run"||S.jt>=0)return;S.sl=0;S.jt=0;sfx("jump")}
 function slide(){
  if(S.state!=="run"||S.sl>0)return;
  if(S.jt>=0){S.jt=-1;S.h=0}/* سحب للأسفل أثناء القفز: هبوط سريع ثم انزلاق */
  S.sl=SLIDE_TIME;sfx("slide");
  for(let i=0;i<8;i++)S.parts.push({x:X(S.px,1)+(rnd()-.5)*geo.U*.5,y:geo.gy-2,vx:(rnd()-.5)*90,vy:-20-rnd()*50,life:.35+rnd()*.25,max:1,col:"#d9c9a3",s:2+rnd()*2.5});
 }
 const HALF={ruler:.55,beam:.6,books:.9,cactus:.8,star:1.1,heart:1.1};
 function collide(){
  for(const o of S.objs){
   if(o.done)continue;
   if(o.type==="gate"){if(o.z<=0){o.done=true;resolveGate(o)}continue}
   if(o.z<-HALF[o.type]){o.done=true;continue}
   if(o.z>HALF[o.type])continue;
   if(o.type==="ruler"){if(S.h<.3){o.done=true;hit()}continue}
   if(o.type==="beam"){if(S.sl<=0){o.done=true;hit()}continue}
   if(Math.abs(S.px-o.lane)>=.55)continue;
   if(o.type==="star"){if(o.elev&&S.h<.5)continue;o.done=true;S.stars++;S.score+=10;burst(X(o.lane,P(o.z)),Y(P(o.z))-geo.U*(o.elev?1.1:.55),"#ffc93c",6);sfx("star");setHud()}
   else if(o.type==="heart"){o.done=true;if(S.lives<LIVES){S.lives++;floatText("+♥","#e0524f");sfx("heart");setHud()}}
   else{o.done=true;hit()}
  }
 }
 function update(dt){
  S.t+=dt;
  const dying=S.state==="dying";
  const prog=Math.min(1,S.resolved/Math.max(1,items.length-1));
  S.speed=dying?Math.max(0,S.speed-dt*14):BASE_SPEED+(TOP_SPEED-BASE_SPEED)*prog;
  const dz=S.speed*dt;
  S.cursor-=dz;S.decorCursor-=dz;S.stripe=(S.stripe+dz)%STRIPE;
  S.objs.forEach(o=>{o.z-=dz});S.decor.forEach(d=>{d.z-=dz});
  S.px+=(S.tl-S.px)*(1-Math.exp(-15*dt));
  if(S.jt>=0){S.jt+=dt;const k=S.jt/JUMP_TIME;if(k>=1){S.jt=-1;S.h=0}else S.h=4*JUMP_H*k*(1-k)}
  if(S.sl>0)S.sl=Math.max(0,S.sl-dt);S.slk+=((S.sl>0?1:0)-S.slk)*(1-Math.exp(-22*dt));
  if(S.inv>0)S.inv-=dt;if(S.shake>0)S.shake-=dt;
  genWorld();if(!dying)collide();
  S.objs=S.objs.filter(o=>o.z>-4);S.decor=S.decor.filter(d=>d.z>-4);
  S.parts.forEach(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=520*dt});S.parts=S.parts.filter(p=>p.life>0);
  S.floats.forEach(f=>{f.t+=dt});S.floats=S.floats.filter(f=>f.t<1.1);
  /* السؤال الحالي = أقرب بوابة لم تُحسم */
  const g=S.objs.filter(o=>o.type==="gate"&&!o.done).sort((a,b)=>a.z-b.z)[0];if(g)showQuestion(g);
  if(S.fbUntil&&S.t>S.fbUntil){S.fbUntil=0;ui.fb.hidden=true}
  markLane();
  if(S.endAt!=null&&S.t>=S.endAt)finish(S.lives>0);
 }
 function updateCount(dt){
  S.cd-=dt;const n=Math.ceil(S.cd);
  if(n!==S.cdShown&&n>0){S.cdShown=n;ui.count.hidden=false;ui.count.innerHTML="<b>"+n+"</b>";tone(440,.12,"sine",.1)}
  if(S.cd<=0){ui.count.hidden=true;S.state="run";tone(880,.25,"triangle",.14);showQuestion(S.objs.find(o=>o.type==="gate"&&!o.done)||null)}
 }

 /* —— الشاشات —— */
 function setScreen(html){ui.screen.innerHTML=html;ui.screen.hidden=!html;if(html){const b=ui.screen.querySelector("button");b&&b.focus({preventScroll:true})}}
 function startScreen(){
  setScreen('<div class="dd-card"><div class="dd-logo">'+dropSvg(64)+'<h2>Desk Dash</h2></div><p class="dd-tag">اركض فوق المكتب وأجب عن أسئلة مراجعتك بالمرور من البوابة الصحيحة.</p>'+
   '<span class="dd-meta">'+items.length+' سؤال'+(cfg.label?" · "+esc(cfg.label):"")+'</span>'+
   '<ul class="dd-how"><li><span>↔</span>اسحب يميناً أو يساراً، أو المس الإجابة بالأسفل، لتغيير الممر</li><li><span>↑</span>اسحب للأعلى (أو المس الشاشة) لتقفز فوق المساطر</li><li><span>↓</span>اسحب للأسفل لتنزلق تحت العوارض الصفراء</li><li><span>♥</span>لديك ٣ قلوب: الإجابة الخاطئة والاصطدام يخسّرانك قلباً</li><li><span>★</span>اجمع النجوم، وتتابع الإجابات الصحيحة يضاعف نقاطك</li></ul>'+
   '<button class="dd-btn" data-act="start">ابدأ اللعب</button><button class="dd-btn ghost" data-act="close">إغلاق</button>'+(best?'<small class="dd-best">أفضل نتيجة لك: '+best+'</small>':'')+'</div>');
 }
 function pauseScreen(){setScreen('<div class="dd-card"><h3 style="margin:0 0 6px;font-size:22px;color:#14305f">اللعبة متوقفة</h3><p class="dd-tag">خذ نفساً، وراجع السؤال بهدوء.</p><button class="dd-btn" data-act="resume">متابعة</button><button class="dd-btn ghost" data-act="restart">إعادة من البداية</button><button class="dd-btn ghost" data-act="close">خروج</button></div>')}
 function finish(win){
  if(S.state==="end")return;S.state="end";S.endAt=null;ui.count.hidden=true;
  const total=items.length,acc=total?Math.round(S.correct/total*100):0,isBest=S.score>best;
  if(isBest){best=S.score;writeBest(best)}
  const rating=!win?0:acc>=90?3:acc>=60?2:1;
  const missed=S.answers.filter(a=>!a.ok);
  sfx(win?"win":"lose");
  setScreen('<div class="dd-card dd-res"><div class="dd-stars" aria-label="التقييم '+rating+' من 3">'+[1,2,3].map(i=>'<span class="'+(i<=rating?"on":"")+'">★</span>').join("")+'</div>'+
   '<h3>'+(win?(rating===3?"أداء ممتاز!":rating===2?"أحسنت!":"أكملت الجولة"):"انتهت القلوب")+'</h3>'+
   '<p class="dd-tag">'+(win?"عبرت كل البوابات.":"أجبت عن "+S.resolved+" من "+total+" سؤالاً قبل أن تنتهي القلوب.")+'</p>'+(isBest?'<span class="dd-new">رقم قياسي جديد</span>':'')+
   '<div class="dd-grid"><div><b>'+S.score+'</b><small>النقاط</small></div><div><b>'+S.correct+'/'+total+'</b><small>إجابات صحيحة</small></div><div><b>'+S.stars+'</b><small>نجوم</small></div></div>'+
   (missed.length?'<b style="font-size:13px;color:#8a2622">راجع هذه الأسئلة</b><ul class="dd-miss">'+missed.map(m=>'<li><b>'+esc(m.question)+'</b><em>الصواب: '+esc(m.correct)+'</em>'+(m.explanation?'<small>'+esc(m.explanation)+'</small>':'')+'</li>').join("")+'</ul>':(win?'<p class="dd-tag" style="color:#145a35;font-weight:800">لا أخطاء في هذه الجولة.</p>':''))+
   '<button class="dd-btn" data-act="restart">العب مرة أخرى</button><button class="dd-btn ghost" data-act="close">إغلاق</button>'+(best?'<small class="dd-best">أفضل نتيجة: '+best+'</small>':'')+'</div>');
 }
 function begin(){
  if(!ac&&!muted){try{const AC=G.AudioContext||G.webkitAudioContext;if(AC)ac=new AC()}catch(_){}}
  if(ac&&ac.state==="suspended")try{ac.resume()}catch(_){}
  S.resetting=true;reset();S.resetting=false;S.state="count";S.cd=3.2;S.cdShown=0;setScreen("");
 }

 /* —— الرسم —— */
 const rr=(x,y,w,h,r)=>{r=Math.min(r,w/2,h/2);ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()};
 const fade=z=>Math.max(0,Math.min(1,(ZMAX+8-z)/22));
 const shelf=[];for(let i=0;i<26;i++)shelf.push({h:.35+((i*37)%10)/16,w:.8+((i*53)%7)/9,c:["#9bb7c2","#c7a98a","#8fb09a","#c98f8f","#a79bc2","#d8c38b"][(i*5)%6]});
 function drawScene(){
  const {W,H,hy,cx,lw}=geo;
  let g=ctx.createLinearGradient(0,0,0,hy);g.addColorStop(0,"#bcd8df");g.addColorStop(1,"#e8f1ee");ctx.fillStyle=g;ctx.fillRect(0,0,W,hy+1);
  /* رف كتب بعيد */
  let x=-4;const bh=hy*.2;shelf.forEach(b=>{const w=W/18*b.w;ctx.fillStyle=b.c;ctx.globalAlpha=.55;ctx.fillRect(x,hy-bh*b.h*1.2,w-1.5,bh*b.h*1.2);x+=w});ctx.globalAlpha=1;
  /* سطح المكتب */
  g=ctx.createLinearGradient(0,hy,0,H);g.addColorStop(0,"#f6e6bf");g.addColorStop(1,"#dcbb7a");ctx.fillStyle=g;ctx.fillRect(0,hy,W,H-hy);
  ctx.strokeStyle="rgba(120,80,30,.10)";ctx.lineWidth=1;
  for(let i=-8;i<=8;i++){ctx.beginPath();ctx.moveTo(cx+i*lw*.28,hy);ctx.lineTo(cx+i*lw*1.9,H);ctx.stroke()}
  /* الورقة/الطريق */
  const p0=P(ZMAX),p1=(H-hy)/(geo.gy-hy),hw=1.5*lw;
  g=ctx.createLinearGradient(0,hy,0,H);g.addColorStop(0,"#e6ecea");g.addColorStop(.35,"#f8faf8");g.addColorStop(1,"#ffffff");
  ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(cx-hw*p0,Y(p0));ctx.lineTo(cx+hw*p0,Y(p0));ctx.lineTo(cx+hw*p1,H);ctx.lineTo(cx-hw*p1,H);ctx.closePath();ctx.fill();
  /* سطور الدفتر المتحركة */
  ctx.strokeStyle="rgba(74,143,214,.26)";
  for(let z=STRIPE-S.stripe;z<ZMAX;z+=STRIPE){const p=P(z),y=Y(p);ctx.lineWidth=.6+p*1.6;ctx.beginPath();ctx.moveTo(cx-hw*p,y);ctx.lineTo(cx+hw*p,y);ctx.stroke()}
  /* حواف وممرات */
  const edge=(off,col,w)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(cx+off*lw*p0,Y(p0));ctx.lineTo(cx+off*lw*p1,H);ctx.stroke()};
  edge(-1.5,"#e26d6d",4);edge(1.5,"#4a8fd6",3);edge(-.5,"rgba(74,143,214,.45)",2);edge(.5,"rgba(74,143,214,.45)",2);
  /* ضباب الأفق */
  g=ctx.createLinearGradient(0,hy,0,hy+H*.16);g.addColorStop(0,"rgba(232,241,238,.95)");g.addColorStop(1,"rgba(232,241,238,0)");ctx.fillStyle=g;ctx.fillRect(0,hy,W,H*.16);
 }
 function shadow(x,y,w){ctx.fillStyle="rgba(58,42,16,.16)";ctx.beginPath();ctx.ellipse(x,y,w,w*.22,0,0,6.283);ctx.fill()}
 function starPath(cx,cy,r){ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,rad=i%2?r*.46:r;ctx.lineTo(cx+Math.cos(a)*rad,cy+Math.sin(a)*rad)}ctx.closePath()}
 function drawEntity(e){
  const p=P(e.z);if(p<=0)return;
  const x0=e.lane===undefined?0:X(e.lane<0?1:e.lane,p),y=Y(p),u=geo.U*p;
  ctx.save();ctx.globalAlpha=fade(e.z);
  if(e.type==="gate")drawGate(e,p,y,u);
  else if(e.type==="ruler"){
   const hw=1.5*geo.lw*p,h=u*.3,x=geo.cx-hw,w=hw*2;
   ctx.fillStyle="rgba(58,42,16,.16)";ctx.fillRect(x,y,w,u*.08);
   ctx.fillStyle="#26a893";ctx.fillRect(x,y-h,w,h);ctx.fillStyle="#58d3bd";ctx.fillRect(x,y-h,w,h*.22);
   ctx.strokeStyle="#0d6d5f";ctx.lineWidth=Math.max(1,p*1.5);ctx.beginPath();for(let i=0;i<=34;i++){const tx=x+w*i/34,th=i%5===0?h*.55:h*.32;ctx.moveTo(tx,y-h+h*.22);ctx.lineTo(tx,y-h+h*.22+th)}ctx.stroke();
  }else if(e.type==="beam"){
   const hw=1.5*geo.lw*p,x=geo.cx-hw,w=hw*2,top=y-u*1.4,bh=u*.62,post=Math.max(2,u*.1);
   ctx.fillStyle="rgba(58,42,16,.16)";ctx.fillRect(x,y-u*.03,w,u*.06);
   ctx.fillStyle="#2c5a63";ctx.fillRect(x-post*.5,top,post*1.4,y-top);ctx.fillRect(x+w-post*.9,top,post*1.4,y-top);
   ctx.save();rr(x,top,w,bh,u*.1);ctx.clip();ctx.fillStyle="#f2b134";ctx.fillRect(x,top,w,bh);
   ctx.fillStyle="#3b2a05";const sw=Math.max(5,u*.34);for(let sx=x-bh;sx<x+w;sx+=sw*2){ctx.beginPath();ctx.moveTo(sx,top+bh);ctx.lineTo(sx+sw,top+bh);ctx.lineTo(sx+sw+bh*.6,top);ctx.lineTo(sx+bh*.6,top);ctx.closePath();ctx.fill()}
   ctx.restore();ctx.strokeStyle="#c98a10";ctx.lineWidth=Math.max(1,p*2);rr(x,top,w,bh,u*.1);ctx.stroke();
   ctx.fillStyle="#fff";ctx.strokeStyle="#3b2a05";ctx.lineWidth=Math.max(2,u*.08);ctx.font="900 "+Math.max(8,bh*.7)+"px "+FONT;ctx.textAlign="center";ctx.textBaseline="middle";
   ctx.strokeText("↓",geo.cx,top+bh*.52);ctx.fillText("↓",geo.cx,top+bh*.52);
  }else if(e.type==="books"){
   shadow(x0,y,geo.lw*.4*p);const cols=["#e8725a","#f2b134","#4a8fd6"],w=geo.lw*.72*p;
   for(let i=0;i<3;i++){const bw=w*(1-i*.08),bx=x0-bw/2+(i===1?w*.05:i===2?-w*.04:0),by=y-u*.24*(i+1);ctx.fillStyle=cols[(i+e.lane)%3];rr(bx,by,bw,u*.23,u*.04);ctx.fill();ctx.fillStyle="rgba(255,255,255,.75)";ctx.fillRect(bx+bw*.08,by+u*.06,bw*.84,u*.05)}
  }else if(e.type==="cactus"){
   shadow(x0,y,geo.lw*.3*p);const w=geo.lw*.5*p;
   ctx.fillStyle="#c8643c";ctx.beginPath();ctx.moveTo(x0-w*.5,y-u*.3);ctx.lineTo(x0+w*.5,y-u*.3);ctx.lineTo(x0+w*.36,y);ctx.lineTo(x0-w*.36,y);ctx.closePath();ctx.fill();
   ctx.fillStyle="#4aa564";rr(x0-w*.22,y-u*.95,w*.44,u*.7,w*.2);ctx.fill();rr(x0-w*.55,y-u*.7,w*.3,u*.14,u*.06);ctx.fill();rr(x0-w*.55,y-u*.82,w*.14,u*.2,u*.06);ctx.fill();rr(x0+w*.25,y-u*.6,w*.3,u*.14,u*.06);ctx.fill();rr(x0+w*.41,y-u*.74,w*.14,u*.2,u*.06);ctx.fill();
   ctx.fillStyle="#f27c9a";ctx.beginPath();ctx.arc(x0,y-u*.97,u*.07,0,6.283);ctx.fill();
  }else if(e.type==="star"){
   const cy=y-u*(e.elev?1.25:.55)+Math.sin(S.t*5+e.z*.4)*u*.05;shadow(x0,y,u*.18*(e.elev?.6:1));
   ctx.fillStyle="#ffc93c";ctx.strokeStyle="#e09b12";ctx.lineWidth=Math.max(1,p*2);starPath(x0,cy,u*.26);ctx.fill();ctx.stroke();ctx.fillStyle="rgba(255,255,255,.55)";ctx.beginPath();ctx.arc(x0-u*.07,cy-u*.07,u*.05,0,6.283);ctx.fill();
  }else if(e.type==="heart"){
   const cy=y-u*.65+Math.sin(S.t*5)*u*.05,r=u*.2;shadow(x0,y,u*.2);ctx.fillStyle="#e0524f";ctx.beginPath();ctx.moveTo(x0,cy+r*1.1);ctx.bezierCurveTo(x0-r*2.2,cy-r*.2,x0-r*.9,cy-r*1.6,x0,cy-r*.5);ctx.bezierCurveTo(x0+r*.9,cy-r*1.6,x0+r*2.2,cy-r*.2,x0,cy+r*1.1);ctx.fill();
  }else drawDecor(e,p,y,u);
  ctx.restore();
 }
 function drawGate(g,p,y,u){
  const w=geo.lw*.9*p,h=u*1.9,bar=u*.5,post=Math.max(2,u*.12);
  for(let l=0;l<3;l++){
   const x=X(l,p),o=g.item.lanes[l],col=o?LANE_COL[l]:"#7d8a93";
   ctx.globalAlpha=fade(g.z)*.4;ctx.fillStyle=col;ctx.fillRect(x-w/2,y-u*.05,w,u*.1);
   ctx.globalAlpha=fade(g.z);
   if(o){ctx.fillStyle=col;ctx.globalAlpha=fade(g.z)*.13;ctx.fillRect(x-w/2,y-h+bar,w,h-bar);ctx.globalAlpha=fade(g.z)}
   else{ctx.fillStyle="#9aa6ae";rr(x-w/2+post,y-h+bar,w-post*2,h-bar,u*.05);ctx.fill();ctx.strokeStyle="#7d8a93";ctx.lineWidth=Math.max(1,p*2);ctx.beginPath();ctx.moveTo(x-w*.3,y-h*.45);ctx.lineTo(x+w*.3,y-h*.45);ctx.moveTo(x-w*.3,y-h*.2);ctx.lineTo(x+w*.3,y-h*.2);ctx.stroke()}
   ctx.fillStyle=col;ctx.fillRect(x-w/2,y-h,post,h);ctx.fillRect(x+w/2-post,y-h,post,h);rr(x-w/2-post*.4,y-h,w+post*.8,bar,u*.12);ctx.fill();
   ctx.fillStyle="#fff";ctx.font="900 "+Math.max(7,bar*.62)+"px "+FONT;ctx.textAlign="center";ctx.textBaseline="middle";ctx.direction="rtl";
   ctx.fillText(o?(g.item.kind==="tf"?o.text:LETTER[l]):"×",x,y-h+bar*.54);
  }
 }
 function drawDecor(d,p,y,u){
  /* الزينة تُوضع في الهامش بين حافة الممر وحافة الشاشة، وتُصغَّر لتناسبه، وتتلاشى قبل أن تُقطع */
  const dm=geo.W/2/geo.lw-1.5,s=Math.min(d.s,Math.max(.55,(dm-.12)/.72)),hw=.36*s,x=geo.cx+d.side*geo.lw*(1.6+hw)*p,pal=["#e8725a","#f2b134","#4a8fd6","#7fbf9a"];
  const edge=geo.W/2-(Math.abs(x-geo.cx)+.5*u*s),a=Math.max(0,Math.min(1,edge/(u*.25)));
  if(a<=0)return;ctx.globalAlpha*=a;
  shadow(x,y,u*.5*s);
  if(d.type==="books"){for(let i=0;i<3;i++){ctx.fillStyle=pal[(d.c+i)%4];rr(x-u*.5*s+(i%2)*u*.06,y-u*.2*s*(i+1),u*s,u*.19*s,u*.03);ctx.fill();ctx.fillStyle="rgba(255,255,255,.7)";ctx.fillRect(x-u*.42*s,y-u*.2*s*(i+1)+u*.06*s,u*.84*s,u*.04*s)}}
  else if(d.type==="cactus"){ctx.fillStyle="#c8643c";ctx.beginPath();ctx.moveTo(x-u*.28*s,y-u*.3*s);ctx.lineTo(x+u*.28*s,y-u*.3*s);ctx.lineTo(x+u*.2*s,y);ctx.lineTo(x-u*.2*s,y);ctx.fill();ctx.fillStyle="#4aa564";rr(x-u*.12*s,y-u*1.05*s,u*.24*s,u*.8*s,u*.12*s);ctx.fill();rr(x-u*.3*s,y-u*.75*s,u*.2*s,u*.1*s,u*.05*s);ctx.fill();rr(x+u*.1*s,y-u*.6*s,u*.2*s,u*.1*s,u*.05*s);ctx.fill()}
  else if(d.type==="cup"){ctx.fillStyle="#4a8fd6";rr(x-u*.22*s,y-u*.5*s,u*.44*s,u*.5*s,u*.05*s);ctx.fill();ctx.strokeStyle="#f2b134";ctx.lineWidth=Math.max(1,u*.05);for(let i=-1;i<=1;i++){ctx.beginPath();ctx.moveTo(x+i*u*.1*s,y-u*.5*s);ctx.lineTo(x+i*u*.17*s,y-u*.95*s);ctx.stroke()}}
  else if(d.type==="lamp"){ctx.strokeStyle="#2f6fb0";ctx.lineWidth=Math.max(1.5,u*.07);ctx.lineCap="round";ctx.beginPath();ctx.moveTo(x,y-u*.1*s);ctx.lineTo(x-u*.15*s,y-u*.9*s);ctx.lineTo(x+u*.3*s,y-u*1.25*s);ctx.stroke();ctx.fillStyle="#4a8fd6";ctx.beginPath();ctx.ellipse(x,y-u*.06*s,u*.32*s,u*.1*s,0,0,6.283);ctx.fill();ctx.beginPath();ctx.arc(x+u*.32*s,y-u*1.2*s,u*.17*s,0,6.283);ctx.fill();ctx.fillStyle="#ffe9a8";ctx.beginPath();ctx.arc(x+u*.38*s,y-u*1.17*s,u*.07*s,0,6.283);ctx.fill()}
  else{ctx.fillStyle=pal[d.c];rr(x-u*.3*s,y-u*.2*s,u*.6*s,u*.2*s,u*.04*s);ctx.fill();ctx.fillStyle="#fff";ctx.fillRect(x-u*.3*s,y-u*.2*s,u*.18*s,u*.2*s)}
 }
 function drawPlayer(){
  const x=X(S.px,1),u=geo.U,air=S.h,r=u*.4,sk=S.slk;
  ctx.fillStyle="rgba(58,42,16,.28)";ctx.globalAlpha=1/(1+air*1.4);ctx.beginPath();ctx.ellipse(x,geo.gy+2,r*(1.05+sk*.35)*(1-air*.2),r*.26,0,0,6.283);ctx.fill();ctx.globalAlpha=1;
  if(S.inv>0&&S.state!=="dying"&&Math.floor(S.t*14)%2===0)return;
  const running=S.state==="run",bob=running&&air===0&&sk<.1?Math.abs(Math.sin(S.t*11))*r*.12:0,sx=1-air*.07+sk*.35,sy=1+air*.1-sk*.5,tilt=(S.tl-S.px)*.22+(S.state==="dying"?Math.min(1.2,(S.t-(S.endAt-.9))*2):0);
  ctx.save();ctx.translate(x,geo.gy-r*1.3+sk*r*.62-air*u-bob);ctx.rotate(tilt);ctx.scale(r*sx,r*sy);
  /* قدمان */
  const sw=running?Math.sin(S.t*11)*.14:0;ctx.fillStyle="#142a52";ctx.beginPath();ctx.ellipse(-.45,1.2+sw,.3,.15,0,0,6.283);ctx.fill();ctx.beginPath();ctx.ellipse(.45,1.2-sw,.3,.15,0,0,6.283);ctx.fill();
  const gr=ctx.createLinearGradient(0,-1.6,0,1.1);gr.addColorStop(0,"#4d7fe0");gr.addColorStop(1,"#1b3f8f");ctx.fillStyle=gr;
  ctx.beginPath();ctx.moveTo(0,-1.6);ctx.bezierCurveTo(.25,-1.1,1,-.6,1,.1);ctx.arc(0,.1,1,0,Math.PI,false);ctx.bezierCurveTo(-1,-.6,-.25,-1.1,0,-1.6);ctx.closePath();ctx.fill();
  ctx.fillStyle="rgba(255,255,255,.32)";ctx.beginPath();ctx.ellipse(-.45,-.42,.2,.34,.45,0,6.283);ctx.fill();
  const look=(S.tl-S.px)*.12,blink=Math.floor(S.t*10)%34===0;
  ctx.fillStyle="#fff";[-.36,.36].forEach(ex=>{ctx.beginPath();ctx.ellipse(ex,-.02,.27,blink?.04:.29,0,0,6.283);ctx.fill()});
  if(!blink){ctx.fillStyle="#142a52";[-.36,.36].forEach(ex=>{ctx.beginPath();ctx.arc(ex+look,.03,.13,0,6.283);ctx.fill()})}
  ctx.strokeStyle="#142a52";ctx.lineWidth=.07;ctx.lineCap="round";ctx.beginPath();
  if(air>.2||S.state==="dying"){ctx.ellipse(0,.55,.12,.15,0,0,6.283)}else{ctx.moveTo(-.22,.46);ctx.quadraticCurveTo(0,.68,.22,.46)}ctx.stroke();
  ctx.fillStyle="rgba(255,120,140,.35)";[-.62,.62].forEach(cx2=>{ctx.beginPath();ctx.ellipse(cx2,.38,.13,.08,0,0,6.283);ctx.fill()});
  ctx.restore();
 }
 function drawFx(){
  S.parts.forEach(p=>{ctx.globalAlpha=Math.max(0,p.life);ctx.fillStyle=p.col;ctx.beginPath();ctx.arc(p.x,p.y,p.s,0,6.283);ctx.fill()});ctx.globalAlpha=1;
  S.floats.forEach(f=>{ctx.globalAlpha=Math.max(0,1-f.t/1.1);ctx.fillStyle=f.col;ctx.strokeStyle="#fff";ctx.lineWidth=4;ctx.font="900 24px "+FONT;ctx.textAlign="center";ctx.textBaseline="middle";ctx.direction="rtl";const y=f.y-f.t*46;ctx.strokeText(f.text,f.x,y);ctx.fillText(f.text,f.x,y)});ctx.globalAlpha=1;
 }
 function draw(){
  ctx.save();
  if(S.shake>0&&!calm)ctx.translate((rnd()-.5)*12*S.shake,(rnd()-.5)*12*S.shake);
  drawScene();
  const list=S.objs.concat(S.decor).filter(e=>e.z>-.6&&e.z<ZMAX+10).sort((a,b)=>b.z-a.z);
  list.filter(e=>e.z>0).forEach(drawEntity);drawPlayer();list.filter(e=>e.z<=0).forEach(drawEntity);drawFx();ctx.restore();
 }
 function frame(ts){
  if(destroyed)return;
  const dt=Math.min(.05,Math.max(0,(ts-last)/1000||0));last=ts;
  if(S.state==="run"||S.state==="dying")update(dt);else if(S.state==="count")updateCount(dt);
  draw();raf=G.requestAnimationFrame(frame);
 }
 function resize(){
  const r=view.getBoundingClientRect();dpr=Math.min(2,G.devicePixelRatio||1);
  const W=Math.max(220,Math.round(r.width)),H=Math.max(300,Math.round(r.height));
  canvas.width=Math.round(W*dpr);canvas.height=Math.round(H*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
  geo={W,H,cx:W/2,hy:H*.31,gy:H*.87,lw:Math.min(W*.25,H*.19),U:0};geo.U=geo.lw*.72;
 }

 /* —— إدخال —— */
 function pause(){if(S.state==="run"){S.state="paused";pauseScreen()}}
 function resume(){if(S.state==="paused"){S.state="run";setScreen("");last=performance.now()}}
 function onKey(e){
  const k=e.key;let used=true;
  if(k==="ArrowLeft"||k==="a"||k==="A")moveLane(-1);
  else if(k==="ArrowRight"||k==="d"||k==="D")moveLane(1);
  else if(k==="ArrowDown"||k==="s"||k==="S")slide();
  else if(k==="ArrowUp"||k==="w"||k==="W"||k===" ")(S.state==="run")?jump():(e.target&&e.target.tagName==="BUTTON"?used=false:0);
  else if(k==="p"||k==="P")S.state==="paused"?resume():pause();
  else if(k==="Escape"){if(S.state==="run")pause();else if(S.state==="paused")resume();else close()}
  else if(k==="1"||k==="2"||k==="3"){if(S.state==="run"){const l=Number(k)-1,g=S.shown;if(g&&g.item.lanes[l])S.tl=l}}
  else used=false;
  if(used){e.preventDefault();e.stopPropagation()}
 }
 function onClick(e){
  const b=e.target.closest("[data-act],[data-lane]");if(!b||!ov.contains(b))return;
  if(b.dataset.lane!==undefined){if(S.state==="run"&&!b.disabled)S.tl=Number(b.dataset.lane);return}
  const a=b.dataset.act;
  if(a==="close")close();else if(a==="start"||a==="restart")begin();else if(a==="pause")S.state==="paused"?resume():pause();else if(a==="resume")resume();
  else if(a==="mute"){muted=!muted;try{localStorage.setItem(MUTE_KEY,muted?"1":"0")}catch(_){}setHud();if(!muted&&!ac)try{const AC=G.AudioContext||G.webkitAudioContext;if(AC)ac=new AC()}catch(_){}}
 }
 let ptr=null;
 const onDown=e=>{if(e.target.closest("button")||S.state!=="run")return;ptr={x:e.clientX,y:e.clientY,moved:false};try{view.setPointerCapture(e.pointerId)}catch(_){}};
 const onMove=e=>{
  if(!ptr||S.state!=="run")return;const dx=e.clientX-ptr.x,dy=e.clientY-ptr.y;
  if(Math.abs(dx)>26&&Math.abs(dx)>Math.abs(dy)){moveLane(dx>0?1:-1);ptr.x=e.clientX;ptr.y=e.clientY;ptr.moved=true}
  else if(dy<-30&&Math.abs(dy)>Math.abs(dx)){jump();ptr.moved=true;ptr.y=e.clientY;ptr.x=e.clientX}
  else if(dy>30&&Math.abs(dy)>Math.abs(dx)){slide();ptr.moved=true;ptr.y=e.clientY;ptr.x=e.clientX}
 };
 const onUp=()=>{if(ptr&&!ptr.moved&&S.state==="run")jump();ptr=null};
 const onVis=()=>{if(doc.hidden)pause()};
 ov.addEventListener("click",onClick);view.addEventListener("pointerdown",onDown);view.addEventListener("pointermove",onMove);view.addEventListener("pointerup",onUp);view.addEventListener("pointercancel",()=>{ptr=null});
 doc.addEventListener("keydown",onKey,true);doc.addEventListener("visibilitychange",onVis);
 let ro=null;if(G.ResizeObserver){ro=new G.ResizeObserver(resize);ro.observe(view)}else G.addEventListener("resize",resize);

 function destroy(){
  destroyed=true;G.cancelAnimationFrame(raf);doc.removeEventListener("keydown",onKey,true);doc.removeEventListener("visibilitychange",onVis);
  if(ro)ro.disconnect();else G.removeEventListener("resize",resize);
  try{ac&&ac.close()}catch(_){}ov.remove();doc.body.style.overflow=bodyOverflow;
  try{prevFocus&&prevFocus.focus&&prevFocus.focus({preventScroll:true})}catch(_){}
 }
 resize();reset();S.resetting=false;startScreen();raf=G.requestAnimationFrame(t=>{last=t;frame(t)});
 return{destroy};
}

G.MidadDeskDash={open,close,buildPool,demoData,art,bestScore:readBest};
})();
