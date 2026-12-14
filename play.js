(function(){
"use strict";
/* ===== المنطق الصافي (يُختبر دون متصفح) ===== */
const arr=v=>Array.isArray(v)?v:[];
const str=(v,n)=>String(v==null?"":v).replace(/\s+/g," ").trim().slice(0,n||400);
function shuffle(a,rnd){const x=a.slice(),r=rnd||Math.random;for(let i=x.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[x[i],x[j]]=[x[j],x[i]]}return x}
function splitWords(s){return String(s||"").split(/\s+/).filter(Boolean)}
function cleanToken(t){return String(t||"").replace(/^[\s.,;:!?؟،؛"'«»()\[\]{}\-–—…]+|[\s.,;:!?؟،؛"'«»()\[\]{}\-–—…]+$/g,"").toLowerCase()}
function isWrongToken(item,token){
  if(!item||item.scope!=="word")return false;
  const t=cleanToken(token);if(!t)return false;
  return splitWords(item.wrong).map(cleanToken).includes(t);
}
function whoPoints(total,shown){return Math.max(1,total-shown+1)}
function normalizeSet(raw){
  const d=raw&&raw.result?raw.result:(raw||{});
  const who=arr(d.whoAmI||d.who).map(x=>({
    answer:str(x&&(x.answer||x.term),120),
    clues:arr(x&&(x.clues||x.hints)).map(c=>str(c,220)).filter(Boolean).slice(0,5),
    topic:str(x&&x.topic,80)
  })).filter(x=>x.answer&&x.clues.length>=2);
  const spot=arr(d.spotError||d.spot).map(x=>{
    x=x||{};
    let sentence=str(x.sentence,400);const wrong=str(x.wrong||x.wrongWord,120);let correction=str(x.correction||x.correct,300),explanation=str(x.explanation,400);
    let scope=(x.scope==="correct"||x.allCorrect===true)?"correct":(x.scope==="all"||x.allWrong===true||!wrong)?"all":"word";
    if(scope==="all"){/* الصيغ القديمة: جملة خاطئة كلها → نعرض صيغتها الصحيحة كجملة صحيحة */
      if(!correction)return null;sentence=correction;scope="correct";explanation="";
    }
    if(scope==="word"){
      const toks=splitWords(sentence).map(cleanToken),w=splitWords(wrong).map(cleanToken);
      if(!w.length||!w.every(t=>t&&toks.includes(t)))scope="invalid";
    }
    return {sentence,scope,wrong:scope==="word"?wrong:"",correction:scope==="word"?correction:"",explanation};
  }).filter(x=>x&&x.sentence&&x.scope!=="invalid"&&(x.scope==="correct"||x.correction));
  const odd=arr(d.oddOne||d.odd).map(x=>{
    x=x||{};
    const words=Array.from(new Set(arr(x.words||x.items).map(w=>str(w,60)).filter(Boolean))).slice(0,6);
    return {theme:str(x.theme||x.domain,120),words,odd:str(x.odd||x.outsider,60),explanation:str(x.explanation,300)};
  }).filter(x=>x.words.length>=4&&x.words.includes(x.odd));
  const mcq=arr(d.mcq||d.questions).map(x=>{
    x=x||{};
    return {
      question:str(x.question||x.q,500),
      options:arr(x.options).map(o=>str(o,220)).filter(Boolean).slice(0,4),
      correctIndex:Number(x.correctIndex!=null?x.correctIndex:x.answerIndex),
      explanation:str(x.explanation||x.feedback,500)
    };
  }).filter(x=>x.question&&x.options.length>=3&&Number.isInteger(x.correctIndex)&&x.correctIndex>=0&&x.correctIndex<x.options.length);
  if(!who.length&&!spot.length&&!odd.length&&!mcq.length)throw new Error("لم تُنتج الخدمة ألعاباً صالحة. أعد المحاولة أو غيّر المصدر.");
  return {title:str(d.title,160)||"ألعاب المراجعة",difficulty:str(d.difficulty,20),who,spot,odd,mcq,demo:!!d.demo};
}
function buildOdd(item,rnd){const words=shuffle(item.words,rnd);return {theme:item.theme,words,oddIndex:words.indexOf(item.odd),odd:item.odd,explanation:item.explanation}}
function buildMcq(item,rnd){
  const opts=shuffle(item.options.map((text,i)=>({text,ok:i===item.correctIndex})),rnd);
  return {question:item.question,options:opts.map(o=>o.text),correctIndex:opts.findIndex(o=>o.ok),explanation:item.explanation};
}
function makeGame(id,set,rnd){
  let items=shuffle(arr(set[id]),rnd);
  if(id==="odd")items=items.map(x=>buildOdd(x,rnd));
  if(id==="mcq")items=items.map(x=>buildMcq(x,rnd));
  const max=id==="who"?items.reduce((s,x)=>s+x.clues.length,0):items.length;
  return {id,items,i:0,score:0,max,right:0,shown:1,revealed:false,picked:null,correct:null,done:false,saved:false,streak:0,fresh:true,newClue:-1,bump:false};
}
const DEMO={demo:true,title:"مصطلحات تقنية (أسئلة تجريبية)",difficulty:"متوسط",
 whoAmI:[
  {answer:"الذكاء الاصطناعي (AI)",clues:["أنا من صنع الإنسان وليس لي جسد حي.","أتعلم من البيانات وأستنتج وأتخذ قراراتي.","تسألني فأجيبك مثل مساعد مِداد."]},
  {answer:"الواقع الافتراضي (VR)",clues:["أحتاج إلى نظارة تضعها على عينيك.","أنقلك إلى عالم ثلاثي الأبعاد غير حقيقي.","تستعملني الألعاب والتدريب الطبي."]},
  {answer:"HTML",clues:["كل صفحة ويب تقف عليّ.","أنا لغة ترميز ولست لغة برمجة.","أستعمل وسوماً مثل العناوين والفقرات."]},
  {answer:"GPT",clues:["أولّد نصوصاً جديدة ولا أكتفي بالمحفوظ.","تدرّبت على مليارات النصوص قبل أن تحادثني.","في اسمي كلمة Transformer."]},
  {answer:"Transformer",clues:["بنية تعمل داخل نماذج اللغة الحديثة.","أربط كل كلمة بباقي كلمات الجملة.","أفهم السياق بدقة وسرعة."]}],
 spotError:[
  {sentence:"الواقع الافتراضي بيئة رقمية ثنائية الأبعاد صممها الحاسوب.",scope:"word",wrong:"ثنائية",correction:"ثلاثية",explanation:"بيئة الواقع الافتراضي ثلاثية الأبعاد."},
  {sentence:"HTML هي لغة برمجة تحدد وظيفة العناصر في صفحات الويب.",scope:"word",wrong:"برمجة",correction:"ترميز",explanation:"HTML لغة ترميز (Markup) وليست لغة برمجة."},
  {sentence:"الحرف T في كلمة HTML يرمز إلى Transformer.",scope:"word",wrong:"Transformer",correction:"Text",explanation:"الحرف T هنا هو Text، أما Transformer ففي GPT."},
  {sentence:"الذكاء الاصطناعي أنظمة وبرمجيات من صنع الإنسان تحاكي قدرات العقل.",scope:"correct",explanation:"الجملة صحيحة."},
  {sentence:"كلمة Pre-trained تعني أن النموذج تدرب مسبقاً على كمّ هائل من النصوص.",scope:"correct",explanation:"الجملة صحيحة."}],
 oddOne:[
  {theme:"كلمات اسم GPT وما يتصل به",words:["GPT","Transformer","Generative","Pre-trained","HTML"],odd:"HTML",explanation:"HTML لغة ترميز للويب وليست من مصطلحات نماذج اللغة."},
  {theme:"تقنيات صفحات الويب",words:["HTML","CSS","JavaScript","Browser","VR"],odd:"VR",explanation:"VR تقنية واقع افتراضي وليست من أدوات بناء صفحات الويب."},
  {theme:"أجهزة الواقع الافتراضي",words:["نظارة VR","يد التحكم","سماعات","مستشعرات الحركة","طابعة ورق"],odd:"طابعة ورق",explanation:"الطابعة لا علاقة لها بتجربة الواقع الافتراضي."},
  {theme:"تطبيقات الذكاء الاصطناعي",words:["مساعد صوتي","ترجمة آلية","التعرف على الوجه","روبوت دردشة","آلة حاسبة عادية"],odd:"آلة حاسبة عادية",explanation:"الآلة الحاسبة العادية تنفذ عمليات ثابتة ولا تتعلم."},
  {theme:"ما تحدده وسوم HTML",words:["عناوين","فقرات","صور","روابط","تدريب نموذج لغوي"],odd:"تدريب نموذج لغوي",explanation:"تدريب النماذج ليس من وظائف الوسوم."}],
 mcq:[
  {question:"ماذا يعني الحرف P في GPT؟",options:["Pre-trained","Programming","Python","Private"],correctIndex:0,explanation:"GPT = Generative Pre-trained Transformer."},
  {question:"أي مصطلح يصف بيئة رقمية ثلاثية الأبعاد غامرة؟",options:["VR","HTML","GPT","AI"],correctIndex:0,explanation:"VR هو الواقع الافتراضي."},
  {question:"ما وظيفة وسوم HTML؟",options:["تحديد وظيفة كل عنصر في الصفحة","تدريب نماذج الذكاء الاصطناعي","تشغيل الألعاب","حفظ الصور على الجهاز"],correctIndex:0,explanation:"الوسوم تنظم العناوين والفقرات والصور."},
  {question:"ماذا تعني كلمة Artificial؟",options:["اصطناعي","ذكي","افتراضي","تشعبي"],correctIndex:0,explanation:"Artificial = اصطناعي."},
  {question:"أي بنية تربط الكلمات ببعضها لفهم السياق؟",options:["Transformer","Browser","Markup","Reality"],correctIndex:0,explanation:"Transformer يفهم السياق بربط الكلمات."}]
};
window.MidadPlay={normalizeSet,shuffle,splitWords,cleanToken,isWrongToken,whoPoints,buildOdd,buildMcq,makeGame,demo:()=>normalizeSet(DEMO)};
if(typeof document==="undefined")return;

/* ===== الواجهة ===== */
const $=id=>document.getElementById(id);
const esc=v=>window.esc?window.esc(v==null?"":String(v)):String(v==null?"":v).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const KEY="midad_play_last",BEST="midad_play_best",MIN_CHARS=80,MAX_CHARS=17000;
const GAMES=[
 {id:"who",name:"من أنا؟",desc:"بطاقات مراجعة تتكشف تلميحاتها تدريجياً. كلما عرفت مبكراً زادت نقاطك.",color:"#7a5cc0",ico:'<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>'},
 {id:"spot",name:"اكتشف الخطأ",desc:"جملة فيها كلمة خاطئة، أو جملة صحيحة كلها. اضغط على الخطأ أو اختر أنها صحيحة.",color:"#c8553d",ico:'<circle cx="11" cy="11" r="6"/><path d="m20 20-4.2-4.2M9 9l4 4M13 9l-4 4"/>'},
 {id:"odd",name:"برا الحوار",desc:"كلمات من مجال واحد إلا واحدة دخيلة. اعثر على الغريبة.",color:"#1f8f7a",ico:'<circle cx="7" cy="8" r="2.5"/><circle cx="17" cy="8" r="2.5"/><circle cx="7" cy="17" r="2.5"/><rect x="14.5" y="14.5" width="5" height="5" rx="1"/>'},
 {id:"mcq",name:"اختر الإجابة الصحيحة",desc:"أسئلة متعددة الخيارات، لكل سؤال أربع إجابات محتملة.",color:"#3b6fb6",ico:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'}
];
const gameMeta=id=>GAMES.find(x=>x.id===id);
const icon=(g,size)=>'<svg viewBox="0 0 24 24" width="'+(size||26)+'" height="'+(size||26)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+g.ico+'</svg>';
const MODE="midad_play_mode";
let st={turnMode:(function(){try{return localStorage.getItem("midad_play_turn")==="turns"?"turns":"fast"}catch(_){return"fast"}})(),mode:(function(){try{return localStorage.getItem("midad_play_mode")==="teams"?"teams":"solo"}catch(_){return"solo"}})(),src:"text",diff:"سهل",count:8,image:"",imageName:""},set=null,view="setup",g=null,busy=false;

function loadSaved(){try{const t=localStorage.getItem(KEY);return t?normalizeSet(JSON.parse(t)):null}catch(_){return null}}
function saveSet(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(_){}}
/* مكتبة المجموعات: كل مجموعة تُنشأ تبقى محفوظة (آخر 40) */
const LIB="midad_play_lib",LIB_MAX=40,LIB_SYNC_BYTES=250000,LIB_DEL_MAX=200;
/* المكتبة تُحفظ في ذاكرة الجهاز (LIB) وأيضاً داخل مساحة العمل db.playLib، فتنتقل مع حساب جوجل إلى كل الأجهزة.
   المحذوفات تُسجَّل في db.playLibDel كي لا تعود من جهاز آخر. */
function dbRef(){try{return typeof db!=="undefined"&&db&&typeof db==="object"?db:null}catch(_){return null}}
function libClean(a){
  return arr(a).map(e=>{try{return e&&e.id?{id:String(e.id),at:Number(e.at)||0,set:normalizeSet(e.set)}:null}catch(_){return null}}).filter(Boolean);
}
function libLocal(){
  try{const l=JSON.parse(localStorage.getItem(LIB)||"[]");return libClean(l)}catch(_){return []}
}
function libMerge(...lists){
  const m=new Map();
  lists.forEach(l=>libClean(l).forEach(e=>{const o=m.get(e.id);if(!o||e.at>=o.at)m.set(e.id,e)}));
  return Array.from(m.values()).sort((a,b)=>b.at-a.at);
}
function libTrim(l){
  const out=[];let size=0;
  for(const e of l.slice(0,LIB_MAX)){const n=JSON.stringify(e).length;if(out.length&&size+n>LIB_SYNC_BYTES)break;out.push(e);size+=n}
  return out;
}
function libMirror(l,dead){
  const d=dbRef();if(!d)return;
  const nextLib=libTrim(l),nextDel=Array.from(new Set(arr(dead))).slice(-LIB_DEL_MAX);
  if(JSON.stringify(d.playLib||[])===JSON.stringify(nextLib)&&JSON.stringify(d.playLibDel||[])===JSON.stringify(nextDel))return;
  d.playLib=nextLib;d.playLibDel=nextDel;
  try{if(typeof save==="function")save()}catch(_){}
}
function libLoad(){
  const d=dbRef(),dead=new Set(d?arr(d.playLibDel).map(String):[]);
  let l=libMerge(libLocal(),d?d.playLib:[]).filter(e=>!dead.has(e.id)).slice(0,LIB_MAX);
  if(!l.length){const old=loadSaved();if(old&&!old.demo){l=[{id:"l"+Date.now().toString(36),at:Date.now(),set:old}];libSave(l)}}
  else if(d)libMirror(l,d.playLibDel);
  return l;
}
function libSave(l,dead){
  try{localStorage.setItem(LIB,JSON.stringify(l))}catch(_){}
  const d=dbRef();libMirror(l,dead||(d?d.playLibDel:[]));
}
function libAdd(s){if(!s||s.demo)return null;const l=libLoad(),e={id:"l"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),at:Date.now(),set:s};l.unshift(e);libSave(l.slice(0,LIB_MAX));return e.id}
function libDel(id){const d=dbRef();libSave(libLoad().filter(e=>e.id!==id),(d?arr(d.playLibDel):[]).concat(id))}
/* تُستدعى عند تسجيل الدخول: تضيف مجموعات هذا الجهاز إلى مساحة العمل قبل دمجها مع السحابة */
function libAttach(ws){
  if(!ws||typeof ws!=="object")return ws;
  const dead=new Set(arr(ws.playLibDel).map(String));
  ws.playLib=libTrim(libMerge(libLocal(),ws.playLib).filter(e=>!dead.has(e.id)));
  ws.playLibDel=Array.from(dead);
  return ws;
}
window.MidadPlay.attachLib=libAttach;
const fmtDate=t=>{try{return new Date(t).toLocaleDateString("ar",{day:"numeric",month:"short"})}catch(_){return""}};
function libHTML(){
  const l=libLoad();if(!l.length)return "";
  return '<div class="pl-lib"><span class="pl-lbl">مجموعاتي المحفوظة ('+l.length+')</span>'+l.map(e=>'<div class="pl-lib-row"><button type="button" class="pl-btn ghost pl-lib-open" onclick="midadPlay(\'open\',\''+esc(e.id)+'\')"><b>'+esc(e.set.title)+'</b><small>'+esc(e.set.difficulty?"مستوى "+e.set.difficulty+" · ":"")+esc(fmtDate(e.at))+'</small></button><button type="button" class="pl-btn ghost pl-lib-del" aria-label="حذف المجموعة" onclick="midadPlay(\'del\',\''+esc(e.id)+'\')">✕</button></div>').join("")+'</div>';
}
function bests(){try{return JSON.parse(localStorage.getItem(BEST)||"{}")||{}}catch(_){return {}}}
function saveBest(id,pct){try{const b=bests();if(!(b[id]>=pct)){b[id]=pct;localStorage.setItem(BEST,JSON.stringify(b))}}catch(_){}}
const say=m=>{try{window.toast(m)}catch(_){}};

const css=`
.pl-wrap{--p1:#5b3fa8;--p2:#1f8f7a;--ink2:#2a2150}
.pl-hero{position:relative;overflow:hidden;margin-bottom:18px;padding:30px 28px;border-radius:28px;color:#fff;background:linear-gradient(125deg,#241a58 0%,#5b3fa8 52%,#1f8f7a 100%);background-size:200% 200%;animation:plGrad 14s ease infinite,plIn .55s both;box-shadow:0 22px 44px -22px #3b2a8a}
.pl-hero>*{position:relative;z-index:1}
.pl-orb{position:absolute!important;z-index:0!important;border-radius:50%;filter:blur(2px);opacity:.5;animation:plFloat 9s ease-in-out infinite}
.pl-orb.a{width:170px;height:170px;left:-40px;top:-50px;background:radial-gradient(circle at 30% 30%,#ffffff55,#ffffff00 70%)}
.pl-orb.b{width:120px;height:120px;left:22%;bottom:-50px;background:radial-gradient(circle at 30% 30%,#f2b13480,#f2b13400 70%);animation-delay:-3s}
.pl-orb.c{width:90px;height:90px;right:8%;top:14%;background:radial-gradient(circle at 30% 30%,#7ff0d455,#7ff0d400 70%);animation-delay:-6s}
.pl-hero h2{margin:12px 0 8px;font-size:27px;line-height:1.5;color:#fff}.pl-hero p{margin:0;max-width:560px;line-height:1.9;font-size:14px;color:#ffffffd9}
.pl-eyebrow{display:inline-block;padding:5px 13px;border-radius:999px;background:#ffffff22;border:1px solid #ffffff40;font-size:12px;font-weight:800;letter-spacing:.6px;backdrop-filter:blur(6px)}
.pl-pills{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.pl-pills span{padding:6px 13px;border-radius:999px;background:#ffffff1c;border:1px solid #ffffff26;font-size:12.5px;font-weight:700;animation:plIn .5s both}
.pl-pills span:nth-child(2){animation-delay:.08s}.pl-pills span:nth-child(3){animation-delay:.16s}.pl-pills span:nth-child(4){animation-delay:.24s}
.pl-layout{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(280px,.9fr);gap:16px;align-items:start}
.pl-card{background:var(--white,#fff);border:1px solid var(--line,#e5e0d8);border-radius:24px;padding:22px;box-shadow:var(--shadow-sm)}
.pl-card+.pl-card{margin-top:16px}.pl-card h3{margin:0 0 4px;font-size:16.5px;color:var(--deep)}.pl-card .pl-sub{margin:0 0 14px;font-size:12.5px;color:var(--muted)}
.pl-card.enter{animation:plSlide .45s cubic-bezier(.2,.8,.2,1) both}
.pl-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;margin-bottom:14px;background:var(--cream);border:1px solid var(--line);border-radius:16px}
.pl-seg button{padding:10px 6px;border:0;border-radius:12px;background:transparent;color:var(--muted);font:800 13px/1.2 inherit;cursor:pointer;transition:.2s}
.pl-seg button.on{background:var(--white,#fff);color:#4a2fa0;box-shadow:var(--shadow-sm)}
.pl-seg button:focus-visible,.pl-opt:focus-visible,.pl-btn:focus-visible,.pl-chip:focus-visible,.pl-tile:focus-visible{outline:3px solid #f2b134;outline-offset:2px}
.pl-field label{display:block;margin:0 0 7px;font-size:12.5px;font-weight:800;color:var(--deep)}
.pl-field textarea,.pl-field input[type=file]{width:100%;border:1.5px solid var(--line);border-radius:16px;background:var(--cream);color:var(--ink);padding:13px;font:inherit;line-height:1.9;transition:.2s}
.pl-field textarea{min-height:180px;resize:vertical}.pl-field textarea:focus{outline:0;border-color:#5b3fa8;background:var(--white,#fff);box-shadow:0 0 0 4px #5b3fa816}.pl-field+.pl-field{margin-top:12px}
.pl-hint{margin:10px 0 0;font-size:12.5px;line-height:1.8;color:var(--muted)}
.pl-prev{display:none;margin-top:12px;align-items:center;gap:12px}.pl-prev.on{display:flex}.pl-prev img{width:92px;height:68px;object-fit:cover;border-radius:12px;border:1px solid var(--line)}
.pl-row{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 14px}.pl-row button{min-width:58px;padding:10px 16px;border:1.5px solid var(--line);border-radius:13px;background:var(--cream);color:var(--ink);font:800 13px/1 inherit;cursor:pointer;transition:.18s}
.pl-row button:hover{transform:translateY(-2px)}.pl-row button.on{border-color:transparent;background:linear-gradient(135deg,#5b3fa8,#7a5cc0);color:#fff;box-shadow:0 8px 16px -8px #5b3fa8}.pl-lbl{display:block;margin:0 0 8px;font-size:12.5px;font-weight:800;color:var(--deep)}
.pl-btn{position:relative;overflow:hidden;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:13px 18px;border:0;border-radius:16px;font:800 14px/1.2 inherit;cursor:pointer;background:var(--latte);color:var(--deep);transition:transform .18s,box-shadow .18s,filter .18s}
.pl-btn:hover:not(:disabled){transform:translateY(-2px);box-shadow:0 12px 20px -12px #2a2150aa}.pl-btn:active:not(:disabled){transform:scale(.97)}
.pl-btn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;flex:none}
.pl-btn.main{width:100%;padding:16px;font-size:16px;color:#fff;background:linear-gradient(135deg,#5b3fa8,#1f8f7a)}.pl-btn.main:disabled{opacity:.65;cursor:wait}
.pl-btn.main:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,#ffffff40 50%,transparent 70%);transform:translateX(120%);animation:plShine 3.2s ease-in-out infinite}
.pl-btn.gold{background:linear-gradient(135deg,#f6c453,#f2a134);color:#3b2a05}.pl-btn.ghost{background:transparent;border:1.5px solid var(--line)}.pl-btn.block{width:100%;margin-top:10px}.pl-lib{margin-top:14px}.pl-lib-row{display:flex;gap:6px;margin-top:8px}.pl-lib-open{flex:1;display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:start;padding:9px 12px;min-width:0}.pl-lib-open b{font-size:13px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}.pl-lib-open small{font-size:10.5px;opacity:.65}.pl-lib-del{flex:0 0 auto;padding:0 12px;color:#c8553d}
.pl-btn.know{background:linear-gradient(135deg,#d9f3e8,#c4ebd9);color:#16573f}.pl-btn.dont{background:linear-gradient(135deg,#fbe8e5,#f6d6d2);color:#8c2e29}
.pl-notice{margin:12px 0 0;font-size:12.5px;line-height:1.8;color:var(--muted)}
.pl-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}.pl-top h2{margin:0;font-size:20px;color:var(--deep)}
.pl-tag{display:inline-block;margin-top:6px;padding:4px 12px;border-radius:999px;background:#ece6fa;color:#4a2fa0;font-size:12px;font-weight:800}
.pl-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}
.pl-tile{position:relative;overflow:hidden;display:flex;flex-direction:column;gap:10px;text-align:right;padding:20px;border:1.5px solid color-mix(in srgb,var(--c) 30%,var(--line));border-radius:24px;background:linear-gradient(160deg,color-mix(in srgb,var(--c) 11%,var(--white,#fff)),var(--white,#fff) 70%);cursor:pointer;font:inherit;color:var(--ink);transition:transform .25s cubic-bezier(.2,.8,.2,1),box-shadow .25s;animation:plIn .5s both}
.pl-tile:nth-child(2){animation-delay:.07s}.pl-tile:nth-child(3){animation-delay:.14s}.pl-tile:nth-child(4){animation-delay:.21s}
.pl-tile:after{content:"";position:absolute;width:140px;height:140px;left:-50px;bottom:-60px;border-radius:50%;background:var(--c);opacity:.09;transition:transform .4s}
.pl-tile:hover:not(:disabled){transform:translateY(-6px) rotate(-.6deg);box-shadow:0 22px 30px -20px var(--c)}.pl-tile:hover:not(:disabled):after{transform:scale(1.6)}.pl-tile:active:not(:disabled){transform:scale(.98)}.pl-tile:disabled{opacity:.5;cursor:not-allowed}
.pl-tile .ic{display:grid;place-items:center;width:54px;height:54px;border-radius:18px;background:linear-gradient(135deg,var(--c),color-mix(in srgb,var(--c) 60%,#000));color:#fff;box-shadow:0 12px 18px -10px var(--c);transition:transform .3s}.pl-tile:hover:not(:disabled) .ic{transform:rotate(-8deg) scale(1.08)}
.pl-tile b{font-size:17px;color:var(--deep)}.pl-tile p{margin:0;font-size:12.5px;line-height:1.8;color:var(--muted)}.pl-tile small{font-weight:800;color:var(--c);display:flex;align-items:center;justify-content:space-between;gap:8px}
.pl-tile .go{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--c);color:#fff;transition:transform .25s}.pl-tile:hover:not(:disabled) .go{transform:translateX(-4px)}.pl-tile .go svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}
.pl-game{--c:#5b3fa8}
.pl-prog{display:flex;gap:5px;margin:4px 0 16px}.pl-prog i{flex:1;height:8px;border-radius:9px;background:var(--latte);overflow:hidden;position:relative}.pl-prog i.done{background:var(--c)}.pl-prog i.now{background:color-mix(in srgb,var(--c) 35%,var(--latte))}.pl-prog i.now:after{content:"";position:absolute;inset:0;background:var(--c);transform-origin:right;animation:plPulse 1.6s ease-in-out infinite}
.pl-meta{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 14px}.pl-meta .n{font-size:12.5px;font-weight:800;color:var(--muted)}
.pl-q{margin:0 0 18px;font-size:22px;line-height:1.9;font-weight:900;color:var(--deep)}
.pl-score{display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border-radius:999px;background:linear-gradient(135deg,var(--c),color-mix(in srgb,var(--c) 60%,#000));color:#fff;font-size:13px;font-weight:900}.pl-score.bump{animation:plBump .5s}
.pl-streak{display:inline-flex;align-items:center;gap:4px;padding:5px 11px;border-radius:999px;background:#fff1d6;color:#a45a00;font-size:12.5px;font-weight:900;animation:plPop .4s}.pl-streak svg{width:15px;height:15px;fill:#f59e0b;stroke:#d97706;stroke-width:1.5}
.pl-opts{display:grid;gap:11px}.pl-opts.cols{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.pl-opt{position:relative;display:flex;align-items:center;gap:12px;width:100%;text-align:right;padding:14px 16px;border:2px solid var(--line);border-radius:18px;background:var(--cream);color:var(--ink);font:700 16px/1.7 inherit;cursor:pointer;transition:transform .18s,border-color .18s,background .18s,box-shadow .18s;animation:plIn .4s both}
.pl-opts .pl-opt:nth-child(2){animation-delay:.05s}.pl-opts .pl-opt:nth-child(3){animation-delay:.1s}.pl-opts .pl-opt:nth-child(4){animation-delay:.15s}.pl-opts .pl-opt:nth-child(5){animation-delay:.2s}
.pl-opt .lt{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:11px;background:color-mix(in srgb,var(--c) 14%,var(--white,#fff));color:var(--c);font-size:14px;font-weight:900;transition:.2s}
.pl-opt:hover:not(:disabled){border-color:var(--c);transform:translateX(-4px);box-shadow:0 10px 18px -14px var(--c)}.pl-opt:hover:not(:disabled) .lt{background:var(--c);color:#fff}.pl-opt:active:not(:disabled){transform:scale(.98)}.pl-opt:disabled{cursor:default}
.pl-opt.ok{border-color:#2f9e7a;background:#e1f2ea;color:#1b5e46;animation:plPop .45s}.pl-opt.ok .lt{background:#2f9e7a;color:#fff}.pl-opt.bad{border-color:#c0504a;background:#f8e6e3;color:#8c2e29;animation:plShake .45s}.pl-opt.bad .lt{background:#c0504a;color:#fff}.pl-opt.dim{opacity:.55}
.pl-sentence{display:flex;flex-wrap:wrap;gap:9px;margin:0 0 16px}.pl-chip{padding:9px 15px;border:2px solid var(--line);border-radius:14px;background:var(--cream);color:var(--ink);font:700 17px/1.5 inherit;cursor:pointer;transition:.18s;animation:plIn .35s both}
.pl-chip:hover:not(:disabled){border-color:var(--c);transform:translateY(-3px);box-shadow:0 10px 16px -12px var(--c)}.pl-chip:disabled{cursor:default}.pl-chip.ok{border-color:#2f9e7a;background:#e1f2ea;animation:plPop .45s}.pl-chip.bad{border-color:#c0504a;background:#f8e6e3;animation:plShake .45s}.pl-chip.mark{border-color:#2f9e7a;background:#e1f2ea;animation:plPop .45s}
.pl-clues{margin:0 0 16px;padding:0;list-style:none;display:grid;gap:11px}.pl-clues li{display:flex;gap:12px;align-items:flex-start;padding:14px 16px;border-radius:18px;background:linear-gradient(135deg,color-mix(in srgb,var(--c) 11%,var(--white,#fff)),var(--white,#fff));border:1.5px solid color-mix(in srgb,var(--c) 28%,var(--line));font-size:16px;line-height:1.8;font-weight:700}
.pl-clues li.new{animation:plSlide .5s cubic-bezier(.2,.8,.2,1) both}
.pl-clues li b{flex:none;display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--c);color:#fff;font-size:13px}
.pl-answer{position:relative;overflow:hidden;margin:0 0 14px;padding:22px 16px;border-radius:20px;text-align:center;font-size:26px;font-weight:900;color:var(--c);background:linear-gradient(135deg,color-mix(in srgb,var(--c) 14%,var(--white,#fff)),color-mix(in srgb,var(--c) 5%,var(--white,#fff)));border:2px dashed var(--c);animation:plFlip .6s cubic-bezier(.2,.8,.2,1) both}
.pl-answer:after{content:"";position:absolute;inset:0;background:linear-gradient(110deg,transparent 30%,#ffffff99 50%,transparent 70%);transform:translateX(120%);animation:plShine 1.4s .3s 1}
.pl-fb{display:flex;gap:12px;margin:16px 0 0;padding:15px 16px;border-radius:18px;line-height:1.9;font-size:14.5px;animation:plSlide .4s both}.pl-fb.ok{background:#e1f2ea;color:#1b5e46}.pl-fb.bad{background:#f8e6e3;color:#8c2e29}.pl-fb b{display:block;margin-bottom:2px}
.pl-fb .fi{flex:none;display:grid;place-items:center;width:34px;height:34px;border-radius:50%;color:#fff}.pl-fb.ok .fi{background:#2f9e7a}.pl-fb.bad .fi{background:#c0504a}.pl-fb .fi svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.6;stroke-linecap:round;stroke-linejoin:round}
.pl-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}.pl-actions .pl-btn{flex:1;min-width:140px}
.pl-end{position:relative;text-align:center;padding:14px 0 4px}.pl-ring{position:relative;width:170px;height:170px;margin:0 auto 6px}.pl-ring svg{width:100%;height:100%;transform:rotate(-90deg)}.pl-ring circle{fill:none;stroke-width:11;stroke-linecap:round}
.pl-ring .bg{stroke:var(--latte)}.pl-ring .fg{stroke:var(--c);stroke-dasharray:314;stroke-dashoffset:314;animation:plRing 1.3s .2s cubic-bezier(.2,.8,.2,1) forwards}
.pl-ring .big{position:absolute;inset:0;display:grid;place-items:center;font-size:42px;font-weight:900;color:var(--c)}.pl-end p{margin:8px 0 0;color:var(--muted);line-height:1.9;animation:plIn .5s .5s both}.pl-end h3{margin:8px 0 0;font-size:21px;color:var(--deep);animation:plIn .5s .4s both}
.pl-conf{position:absolute;inset:0;overflow:hidden;pointer-events:none}.pl-conf i{position:absolute;top:-14px;width:9px;height:14px;border-radius:2px;animation:plFall 2.6s ease-in forwards}
.pl-mode{max-width:360px;grid-template-columns:repeat(2,1fr);margin:0 0 16px}
.pl-teams{display:flex;gap:8px;align-items:center}.pl-team{display:inline-flex;align-items:center;gap:7px;padding:6px 13px;border-radius:999px;color:#fff;font-size:13px;font-weight:900;opacity:.6;transition:.25s}.pl-team.red{background:linear-gradient(135deg,#ef5a5f,#c9303a)}.pl-team.blue{background:linear-gradient(135deg,#4a90f0,#2755c4)}.pl-team.turn{opacity:1;box-shadow:0 0 0 3px #fff,0 0 0 5px currentColor;transform:scale(1.06)}.pl-team.red.turn{box-shadow:0 0 0 3px #fff,0 0 0 5px #ef5a5f}.pl-team.blue.turn{box-shadow:0 0 0 3px #fff,0 0 0 5px #4a90f0}.pl-team.bump{animation:plBump .5s}
.pl-turn{display:inline-block;padding:5px 13px;border-radius:999px;font-size:12.5px;font-weight:900;color:#fff;animation:plPop .4s}.pl-turn.red{background:#d63c44}.pl-turn.blue{background:#2f64d4}
.pl-btn.red{background:linear-gradient(135deg,#ef5a5f,#c9303a);color:#fff}.pl-btn.blue{background:linear-gradient(135deg,#4a90f0,#2755c4);color:#fff}
.pl-win{margin:6px 0 4px;padding:22px 16px;border-radius:22px;text-align:center;color:#fff;animation:plFlip .6s both}.pl-win.red{background:linear-gradient(135deg,#ef5a5f,#c9303a)}.pl-win.blue{background:linear-gradient(135deg,#4a90f0,#2755c4)}.pl-win.tie{background:linear-gradient(135deg,#6b5aa8,#1f8f7a)}.pl-win b{display:block;font-size:26px;margin-bottom:6px}.pl-win span{font-size:15px;font-weight:800}
html.pl-full body .sidebar,html.pl-full body .mobile-nav,html.pl-full body.midad-authenticated .mobile-nav,html.pl-full body .side-bottom,html.pl-full body .footer-note{display:none!important;visibility:hidden!important;pointer-events:none!important}
html.pl-full body .shell{display:block!important;width:100%;max-width:980px;margin:0 auto;padding:10px clamp(12px,3vw,24px) 28px!important}
html.pl-full body main{padding-bottom:0!important}
.pl-home{position:sticky;top:0;z-index:15;display:flex;align-items:center;gap:10px;margin:0 0 14px;padding:8px 0;background:linear-gradient(var(--bg,#f5eee4) 75%,transparent)}
.pl-home button{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border:1.5px solid var(--line);border-radius:14px;background:var(--white,#fff);color:var(--deep);font:800 14px/1 inherit;cursor:pointer;box-shadow:var(--shadow-sm);transition:.18s}
.pl-home button:hover{transform:translateX(3px)}.pl-home button svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}.pl-home span{font-size:15px;font-weight:900;color:var(--deep)}
.pl-buzz{margin:0 0 14px;padding:14px;border-radius:18px;background:var(--cream);border:1.5px dashed var(--line);text-align:center;animation:plPop .4s}.pl-buzz p{margin:0 0 10px;font-size:13.5px;font-weight:800;color:var(--deep)}.pl-buzz .row{display:flex;gap:10px}.pl-buzz .pl-btn{flex:1}
.pl-opt:disabled.lock,.pl-chip:disabled.lock{opacity:.55}.pl-mode+.pl-mode{margin-top:-6px}
@keyframes plGrad{50%{background-position:100% 50%}}@keyframes plFloat{50%{transform:translate(18px,14px) scale(1.12)}}
@keyframes plIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}
@keyframes plSlide{from{opacity:0;transform:translateX(-26px)}to{opacity:1;transform:none}}
@keyframes plPop{0%{transform:scale(.92)}55%{transform:scale(1.05)}100%{transform:scale(1)}}
@keyframes plBump{40%{transform:scale(1.25) rotate(-3deg)}}
@keyframes plShake{20%,60%{transform:translateX(-7px)}40%,80%{transform:translateX(7px)}}
@keyframes plFlip{from{opacity:0;transform:perspective(500px) rotateX(-70deg) scale(.9)}to{opacity:1;transform:none}}
@keyframes plShine{to{transform:translateX(-120%)}}@keyframes plPulse{50%{opacity:.35}}
@keyframes plRing{to{stroke-dashoffset:var(--off)}}
@keyframes plFall{to{transform:translateY(420px) rotate(560deg);opacity:0}}
body.dark .pl-opt,body.dark .pl-chip{background:#ffffff0d}
@media(max-width:820px){.pl-layout{grid-template-columns:1fr}.pl-hero{padding:22px}.pl-hero h2{font-size:21px}.pl-q{font-size:19px}.pl-card{padding:18px;border-radius:22px}}
@media(prefers-reduced-motion:reduce){.pl-wrap *,.pl-wrap *:before,.pl-wrap *:after{animation-duration:.01ms!important;animation-iteration-count:1!important;transition-duration:.01ms!important}}
`;
const styleEl=document.createElement("style");styleEl.textContent=css;document.head.appendChild(styleEl);

const SV={
 check:'<svg viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>',
 x:'<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg>',
 next:'<svg viewBox="0 0 24 24"><path d="M19 12H5m6-6-6 6 6 6"/></svg>',
 back:'<svg viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>',
 eye:'<svg viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
 bulb:'<svg viewBox="0 0 24 24"><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/></svg>',
 replay:'<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5"/></svg>',
 flame:'<svg viewBox="0 0 24 24"><path d="M12 2c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-4-1-6 1-10z"/></svg>'
};
function setupHTML(){
  const saved=set||loadSaved();
  return '<div class="pl-wrap"><section class="pl-hero"><i class="pl-orb a"></i><i class="pl-orb b"></i><i class="pl-orb c"></i><span class="pl-eyebrow">MIDAD · PLAY</span><h2>حوّل أي مصدر إلى ألعاب تعليمية</h2><p>ضع نصاً أو ملفاً أو صورة، واختر مستوى الصعوبة، وسيجهّز مِداد أربع ألعاب مراجعة يجيب عنها الطلبة مباشرة.</p>'+
  '<div class="pl-pills">'+GAMES.map(x=>'<span>'+esc(x.name)+'</span>').join("")+'</div></section>'+
  '<div class="pl-layout"><div>'+
  '<section class="pl-card"><h3>١ · المصدر</h3><p class="pl-sub">نص الدرس أو ملف أو صورة منه</p>'+
  '<div class="pl-seg" role="tablist"><button type="button" data-s="text" class="on" onclick="midadPlay(\'src\',\'text\')">نص</button><button type="button" data-s="file" onclick="midadPlay(\'src\',\'file\')">ملف</button><button type="button" data-s="image" onclick="midadPlay(\'src\',\'image\')">صورة</button></div>'+
  '<div id="plSrcText" class="pl-field"><label for="plText">نص الدرس</label><textarea id="plText" oninput="midadPlay(\'meter\')" placeholder="الصق نص الدرس هنا..."></textarea></div>'+
  '<div id="plSrcFile" class="pl-field" style="display:none"><label for="plFile">رفع ملف (PDF أو Word)</label><input id="plFile" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onchange="midadPlay(\'file\',this)"><label for="plFileText" style="margin-top:12px">النص المستخرج</label><textarea id="plFileText" oninput="midadPlay(\'meter\')" placeholder="سيظهر النص المستخرج هنا..."></textarea></div>'+
  '<div id="plSrcImage" class="pl-field" style="display:none"><label for="plImg">صورة من الدرس (PNG أو JPG أو WebP)</label><input id="plImg" type="file" accept="image/png,image/jpeg,image/webp" onchange="midadPlay(\'image\',this)"><div class="pl-prev" id="plPrev"><img id="plPrevImg" alt="معاينة الصورة"><span id="plPrevName" class="pl-hint"></span></div><p class="pl-hint">اختر صورة واضحة للنص. يقرأها الذكاء الاصطناعي مباشرة.</p></div>'+
  '<p class="pl-hint" id="plMeter">0 / '+MIN_CHARS+' حرفاً كحدّ أدنى</p></section>'+
  '<section class="pl-card"><h3>٢ · الإعداد</h3><p class="pl-sub">الصعوبة وعدد العناصر في كل لعبة</p>'+
  '<span class="pl-lbl">الصعوبة</span><div class="pl-row" id="plDiff">'+["سهل","متوسط","صعب"].map(d=>'<button type="button" data-d="'+d+'" class="'+(st.diff===d?"on":"")+'" onclick="midadPlay(\'diff\',\''+d+'\')">'+d+'</button>').join("")+'</div>'+
  '<span class="pl-lbl">عدد العناصر لكل لعبة</span><div class="pl-row" id="plCount">'+[5,8,10].map(n=>'<button type="button" data-n="'+n+'" class="'+(st.count===n?"on":"")+'" onclick="midadPlay(\'count\','+n+')">'+n+'</button>').join("")+'</div>'+
  '<button type="button" class="pl-btn main" id="plGo" onclick="midadPlay(\'generate\')">أنشئ الألعاب ←</button><p class="pl-notice" id="plNotice"></p></section></div>'+
  '<aside><section class="pl-card"><h3>جاهز للعرض؟</h3><p class="pl-sub">لا تحتاج إلى مصدر أو إنترنت</p><button type="button" class="pl-btn gold block" onclick="midadPlay(\'demo\')">جرّب بأسئلة تجريبية</button>'+
  libHTML()+'</section></aside></div></div>';
}
function hubHTML(){
  const b=bests();
  return '<div class="pl-wrap"><div class="pl-top"><div><h2>'+esc(set.title)+'</h2><span class="pl-tag">'+(set.demo?"أسئلة تجريبية":"مستوى "+esc(set.difficulty||"—"))+'</span></div><button type="button" class="pl-btn ghost" onclick="midadPlay(\'setup\')">مصدر جديد</button></div>'+
  '<div class="pl-seg pl-mode" id="plMode"><button type="button" data-m="solo" class="'+(st.mode==="solo"?"on":"")+'" onclick="midadPlay(\'mode\',\'solo\')">فريق واحد</button><button type="button" data-m="teams" class="'+(st.mode==="teams"?"on":"")+'" onclick="midadPlay(\'mode\',\'teams\')">فريقان</button></div><div class="pl-seg pl-mode" id="plTurn" style="display:'+(st.mode==="teams"?"":"none")+'"><button type="button" data-t="fast" class="'+(st.turnMode==="fast"?"on":"")+'" onclick="midadPlay(\'tmode\',\'fast\')">الأسرع</button><button type="button" data-t="turns" class="'+(st.turnMode==="turns"?"on":"")+'" onclick="midadPlay(\'tmode\',\'turns\')">دور بدور</button></div><div class="pl-tiles">'+GAMES.map(x=>{const n=arr(set[x.id]).length;return '<button type="button" class="pl-tile" style="--c:'+x.color+'" '+(n?"":"disabled")+' onclick="midadPlay(\'start\',\''+x.id+'\')"><span class="ic">'+icon(x,28)+'</span><b>'+esc(x.name)+'</b><p>'+esc(x.desc)+'</p><small><span>'+(n?n+" عنصراً"+(b[x.id]!=null?" · أفضل نتيجة "+b[x.id]+"%":""):"لا توجد عناصر لهذه اللعبة")+'</span>'+(n?'<span class="go">'+SV.back+'</span>':'')+'</small></button>'}).join("")+'</div></div>';
}
function cur(){return g.items[g.i]}
function feedback(ok,title,body){return '<div class="pl-fb '+(ok?"ok":"bad")+'" role="status"><span class="fi">'+(ok?SV.check:SV.x)+'</span><div><b>'+esc(title)+'</b>'+body+'</div></div>'}
function nextBtn(){return '<div class="pl-actions"><button type="button" class="pl-btn main" onclick="midadPlay(\'next\')">'+(g.i+1>=g.items.length?"عرض النتيجة":"التالي")+' '+SV.next+'</button></div>'}
const isTeams=()=>g.mode==="teams";
const isFast=()=>isTeams()&&g.turnMode==="fast";
const activeTeam=()=>!isTeams()||g.id==="who"&&isFast()?null:isFast()?g.buzzed:g.turn;
const teamName=c=>c==="red"?"الأحمر":"الأزرق";
function buzzHTML(){
  if(!(isFast()&&g.id!=="who"&&!g.buzzed&&!g.revealed))return"";
  return '<div class="pl-buzz"><p>من ضغط أولاً؟ اختر الفريق الأسرع ليجيب</p><div class="row"><button type="button" class="pl-btn red" onclick="midadPlay(\'buzz\',\'red\')">الفريق الأحمر</button><button type="button" class="pl-btn blue" onclick="midadPlay(\'buzz\',\'blue\')">الفريق الأزرق</button></div></div>';
}
function questionBody(){
  const it=cur();
  const locked=isFast()&&g.id!=="who"&&!g.buzzed&&!g.revealed;
  if(g.id==="who"){
    /* الكشف المباشر: لا تُعرض أي تلميحات جديدة، فقط ما ظهر سابقاً ثم الجواب */
    const clues=it.clues,shown=g.shown;
    let h='<ol class="pl-clues">'+clues.slice(0,shown).map((c,i)=>'<li class="'+(i===g.newClue?"new":"")+'"><b>'+(i+1)+'</b><span>'+esc(c)+'</span></li>').join("")+'</ol>';
    if(!g.revealed){
      h+='<div class="pl-actions">'+(g.shown<clues.length?'<button type="button" class="pl-btn ghost" onclick="midadPlay(\'clue\')">'+SV.bulb+'تلميح إضافي</button>':'')+'<button type="button" class="pl-btn main" style="width:auto" onclick="midadPlay(\'reveal\')">'+SV.eye+'اكشف الجواب</button></div>';
    }else{
      const pts=whoPoints(clues.length,g.shown);
      h+='<div class="pl-answer">'+esc(it.answer)+'</div><p class="pl-hint" style="text-align:center">'+(g.mode==="teams"?'النقاط للفريق الذي عرفها: ':'إن عرفتها قبل الكشف فلك ')+pts+' '+(pts===1?"نقطة":"نقاط")+'.</p>'+(g.mode==="teams"&&g.turnMode==="turns"?'<div class="pl-actions"><button type="button" class="pl-btn '+g.turn+'" onclick="midadPlay(\'win\',\''+g.turn+'\')">'+SV.check+'عرفها الفريق '+teamName(g.turn)+'</button><button type="button" class="pl-btn dont" onclick="midadPlay(\'win\',\'none\')">'+SV.x+'لم يعرفوها</button></div>':g.mode==="teams"?'<div class="pl-actions"><button type="button" class="pl-btn red" onclick="midadPlay(\'win\',\'red\')">الفريق الأحمر</button><button type="button" class="pl-btn blue" onclick="midadPlay(\'win\',\'blue\')">الفريق الأزرق</button><button type="button" class="pl-btn dont" onclick="midadPlay(\'win\',\'none\')">'+SV.x+'لم يعرفها أحد</button></div>':'<div class="pl-actions"><button type="button" class="pl-btn know" onclick="midadPlay(\'know\',1)">'+SV.check+'عرفتها</button><button type="button" class="pl-btn dont" onclick="midadPlay(\'know\',0)">'+SV.x+'لم أعرفها</button></div>');
    }
    return '<p class="pl-q">من أنا؟</p>'+h;
  }
  if(g.id==="spot"){
    const toks=splitWords(it.sentence);
    let h='<p class="pl-q">هل في الجملة كلمة خاطئة؟ اضغط عليها، أو اختر «الجملة كلها صحيحة».</p><div class="pl-sentence">'+toks.map((t,i)=>{
      let c="pl-chip"+(locked?" lock":"");
      if(g.revealed){const w=isWrongToken(it,t);if(w)c+=(g.picked===i?" ok":" mark");else if(g.picked===i)c+=" bad"}
      return '<button type="button" class="'+c+'" style="animation-delay:'+Math.min(i*.04,.5)+'s" '+(g.revealed||locked?"disabled":"")+' onclick="midadPlay(\'pick\','+i+')">'+esc(t)+'</button>';
    }).join("")+'</div>';
    let bc="pl-btn ghost";if(g.revealed){if(it.scope==="correct")bc="pl-btn know";else if(g.picked==="correct")bc="pl-btn dont"}
    h+=buzzHTML()+'<button type="button" class="'+bc+'" '+(g.revealed||locked?"disabled":"")+' onclick="midadPlay(\'pick\',\'correct\')">'+SV.check+'الجملة كلها صحيحة</button>';
    if(g.revealed){
      const ok=g.correct,lead=ok?"أحسنت!":"ليست الإجابة الصحيحة.";
      const fix=it.scope==="correct"?"الجملة صحيحة ولا خطأ فيها.":"الكلمة الخاطئة «"+esc(it.wrong)+"» والصحيح «"+esc(it.correction)+"».";
      h+=feedback(ok,lead,fix+(it.explanation?" "+esc(it.explanation):""))+nextBtn();
    }
    return h;
  }
  if(g.id==="odd"){
    let h='<p class="pl-q">أي كلمة من هذه لا تنتمي إلى الباقي؟</p>'+buzzHTML()+'<div class="pl-opts cols">'+it.words.map((w,i)=>{
      let c="pl-opt";if(locked)c+=" lock";if(g.revealed){if(i===it.oddIndex)c+=" ok";else if(g.picked===i)c+=" bad";else c+=" dim"}
      return '<button type="button" class="'+c+'" '+(g.revealed||locked?"disabled":"")+' onclick="midadPlay(\'pick\','+i+')">'+esc(w)+'</button>';
    }).join("")+'</div>';
    if(g.revealed)h+=feedback(g.correct,g.correct?"أحسنت!":"ليست الإجابة الصحيحة.","الدخيلة هي «"+esc(it.odd)+"»، وباقي الكلمات من مجال: "+esc(it.theme)+"."+(it.explanation?" "+esc(it.explanation):""))+nextBtn();
    return h;
  }
  let h='<p class="pl-q">'+esc(it.question)+'</p>'+buzzHTML()+'<div class="pl-opts">'+it.options.map((o,i)=>{
    let c="pl-opt";if(locked)c+=" lock";if(g.revealed){if(i===it.correctIndex)c+=" ok";else if(g.picked===i)c+=" bad";else c+=" dim"}
    return '<button type="button" class="'+c+'" '+(g.revealed||locked?"disabled":"")+' onclick="midadPlay(\'pick\','+i+')"><span class="lt">'+["أ","ب","ج","د"][i]+'</span><span>'+esc(o)+'</span></button>';
  }).join("")+'</div>';
  if(g.revealed)h+=feedback(g.correct,g.correct?"إجابة صحيحة!":"إجابة خاطئة.",it.explanation?esc(it.explanation):"")+nextBtn();
  return h;
}
function confetti(){const cs=["#5b3fa8","#1f8f7a","#f2b134","#c8553d","#3b6fb6","#7a5cc0"];let h='<div class="pl-conf" aria-hidden="true">';for(let i=0;i<40;i++){const r1=(i*37%100),r2=((i*53)%90)/100,r3=2+((i*29)%16)/10;h+='<i style="left:'+r1+'%;background:'+cs[i%cs.length]+';animation-delay:'+r2.toFixed(2)+'s;animation-duration:'+r3.toFixed(2)+'s"></i>'}return h+'</div>'}
function gameHTML(){
  const m=gameMeta(g.id);
  const head='<div class="pl-top"><button type="button" class="pl-btn ghost" onclick="midadPlay(\'hub\')">‹ الألعاب</button><h2>'+esc(m.name)+'</h2>'+(g.mode==="teams"?'<div class="pl-teams"><span class="pl-team red'+(!g.done&&activeTeam()==="red"?" turn":"")+(g.bump==="red"?" bump":"")+'">أحمر '+g.red+'</span><span class="pl-team blue'+(!g.done&&activeTeam()==="blue"?" turn":"")+(g.bump==="blue"?" bump":"")+'">أزرق '+g.blue+'</span></div>':'<span class="pl-score'+(g.bump?" bump":"")+'" style="--c:'+m.color+'">النقاط: '+g.score+' / '+g.max+'</span>')+'</div>';
  if(g.done&&g.mode==="teams"){
    const w=g.red>g.blue?"red":g.blue>g.red?"blue":"tie";
    const title=w==="tie"?"تعادل!":w==="red"?"فاز الفريق الأحمر":"فاز الفريق الأزرق";
    return '<div class="pl-wrap"><div class="pl-game" style="--c:'+m.color+'">'+head+'<section class="pl-card enter"><div class="pl-end">'+confetti()+'<div class="pl-win '+w+'"><b>'+title+'</b><span>الأحمر '+g.red+' · الأزرق '+g.blue+'</span></div></div><div class="pl-actions"><button type="button" class="pl-btn main" style="background:'+m.color+'" onclick="midadPlay(\'restart\')">'+SV.replay+'العب من جديد</button><button type="button" class="pl-btn ghost" onclick="midadPlay(\'hub\')">لعبة أخرى</button></div></section></div></div>';
  }
  if(g.done){
    const pct=Math.round(g.score/Math.max(1,g.max)*100),msg=pct>=90?"ممتاز! أتقنت المحتوى.":pct>=60?"جيد. راجع ما أخطأت فيه وأعد المحاولة.":"حاول مرة أخرى بعد مراجعة المصدر.";
    const off=Math.round(314*(1-pct/100));
    return '<div class="pl-wrap"><div class="pl-game" style="--c:'+m.color+'">'+head+'<section class="pl-card enter"><div class="pl-end">'+(pct>=60?confetti():"")+'<div class="pl-ring" style="--off:'+off+'"><svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="50"/><circle class="fg" cx="60" cy="60" r="50"/></svg><div class="big" id="plBig" data-pct="'+pct+'">0%</div></div><h3>'+msg+'</h3><p><b>'+g.score+' من '+g.max+' نقطة</b></p></div><div class="pl-actions"><button type="button" class="pl-btn main" style="background:'+m.color+'" onclick="midadPlay(\'restart\')">'+SV.replay+'العب من جديد</button><button type="button" class="pl-btn ghost" onclick="midadPlay(\'hub\')">لعبة أخرى</button></div></section></div></div>';
  }
  const prog='<div class="pl-prog" aria-hidden="true">'+g.items.map((_,i)=>'<i class="'+(i<g.i?"done":i===g.i?"now":"")+'"></i>').join("")+'</div>';
  const streak=g.streak>=2?'<span class="pl-streak">'+SV.flame+g.streak+' متتالية</span>':'';
  return '<div class="pl-wrap"><div class="pl-game" style="--c:'+m.color+'">'+head+prog+'<section class="pl-card'+(g.fresh?" enter":"")+'"><div class="pl-meta"><span class="n">السؤال '+(g.i+1)+' من '+g.items.length+'</span>'+(g.mode==="teams"?(isFast()?(g.id==="who"?'':g.buzzed?'<span class="pl-turn '+g.buzzed+'">الفريق '+teamName(g.buzzed)+' يجيب</span>':'<span class="pl-turn" style="background:#6b5aa8">الأسرع يجيب</span>'):'<span class="pl-turn '+g.turn+'">دور الفريق '+teamName(g.turn)+'</span>'):streak)+'</div>'+questionBody()+'</section></div></div>';
}
function playPage(){
  const head='<div class="pl-home"><button type="button" onclick="midadPlay(\'home\')">'+SV.back+'الرئيسية</button><span>ألعاب المراجعة</span></div>';
  return head+(view==="setup"?setupHTML():view==="hub"?hubHTML():gameHTML());
}
function readImage(file){
  return new Promise((res,rej)=>{
    if(!/^image\/(png|jpe?g|webp)$/i.test(file.type))return rej(new Error("الصيغ المدعومة: PNG أو JPG أو WebP."));
    const fr=new FileReader();fr.onerror=()=>rej(new Error("تعذرت قراءة الصورة."));
    fr.onload=()=>{const img=new Image();img.onerror=()=>rej(new Error("ملف الصورة تالف."));img.onload=()=>{
      const s=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);
      const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(img,0,0,c.width,c.height);
      let out=c.toDataURL("image/jpeg",.82);if(out.length>2400000)out=c.toDataURL("image/jpeg",.6);
      out.length>2400000?rej(new Error("الصورة كبيرة جداً. اختر صورة أصغر.")):res(out)};img.src=fr.result};
    fr.readAsDataURL(file);
  });
}
function srcText(){return(st.src==="file"?$("plFileText"):$("plText"))?.value||""}
function meter(){const el=$("plMeter");if(!el)return;if(st.src==="image"){el.textContent=st.image?"الصورة جاهزة.":"لم تُختر صورة بعد.";return}const n=srcText().trim().length;el.textContent=n+" / "+MIN_CHARS+" حرفاً كحدّ أدنى"}
async function generate(){
  if(busy)return;
  const endpoint=(typeof db!=="undefined"&&db&&db.aiEndpoint)||"",notice=$("plNotice"),btn=$("plGo");
  let content="";
  if(st.src==="image"){if(!st.image){say("اختر صورة أولاً.");return}}
  else{content=srcText().trim();if(content.length<MIN_CHARS){say("أدخل نصاً لا يقل عن "+MIN_CHARS+" حرفاً.");return}if(content.length>MAX_CHARS){content=content.slice(0,MAX_CHARS);say("قُصّ المصدر إلى أول "+MAX_CHARS+" حرفاً.")}}
  if(!endpoint){if(notice)notice.textContent="لم يُضبط رابط خدمة الذكاء الاصطناعي في الإعدادات. يمكنك تجربة الأسئلة التجريبية.";say("لم يُضبط رابط خدمة الذكاء الاصطناعي.");return}
  busy=true;if(btn){btn.disabled=true;btn.textContent="جارٍ إنشاء الألعاب..."}if(notice)notice.textContent="يجري تحليل المصدر وإنشاء الألعاب، قد يستغرق ذلك دقيقة...";
  const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),90000);
  try{
    const res=await fetch(endpoint,{method:"POST",signal:ctl.signal,headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:"play",lessonTitle:"المصدر التعليمي",difficulty:st.diff,questionCount:st.count,content,image:st.src==="image"?st.image:"",sourceType:st.src})});
    const payload=await res.json().catch(()=>({}));
    if(!res.ok){let m=payload.error||"تعذر إنشاء الألعاب.";if(/تحديد نوع المخرج/.test(m))m+=" حدّث ملف gemini-worker.js على Cloudflare ثم أعد المحاولة.";throw new Error(m)}
    set=normalizeSet(payload.result||payload);set.difficulty=set.difficulty||st.diff;saveSet(set);libAdd(set);view="hub";g=null;render();
  }catch(e){const m=e&&e.name==="AbortError"?"انتهت مهلة الطلب. أعد المحاولة.":(e.message||"تعذر إنشاء الألعاب.");if(notice)notice.textContent="تعذر التوليد: "+m;say(m)}
  finally{clearTimeout(timer);busy=false;if(btn){btn.disabled=false;btn.textContent="أنشئ الألعاب ←"}}
}
function nextItem(){
  if(g.i+1>=g.items.length){g.done=true;if(!g.saved){g.saved=true;if(g.mode!=="teams")saveBest(g.id,Math.round(g.score/Math.max(1,g.max)*100))}}
  else{g.i++;g.shown=1;g.revealed=false;g.picked=null;g.correct=null;g.fresh=true;g.newClue=-1;g.buzzed=null;g.turn=g.turn==="red"?"blue":"red"}
}
function newGame(id){const x=makeGame(id,set);x.mode=st.mode;x.red=0;x.blue=0;x.turn="red";x.turnMode=st.turnMode;x.buzzed=null;return x}
window.midadPlay=function(action,arg){
  switch(action){
    case "src":{st.src=arg;document.querySelectorAll(".pl-seg button").forEach(b=>b.classList.toggle("on",b.dataset.s===arg));[["text","plSrcText"],["file","plSrcFile"],["image","plSrcImage"]].forEach(([k,id])=>{const el=$(id);if(el)el.style.display=k===arg?"":"none"});meter();return}
    case "meter":meter();return;
    case "diff":st.diff=arg;document.querySelectorAll("#plDiff button").forEach(b=>b.classList.toggle("on",b.dataset.d===arg));return;
    case "count":st.count=Number(arg);document.querySelectorAll("#plCount button").forEach(b=>b.classList.toggle("on",Number(b.dataset.n)===st.count));return;
    case "file":{const f=arg&&arg.files&&arg.files[0],out=$("plFileText");if(!f||!out)return;out.value="جارٍ استخراج النص من الملف...";
      Promise.resolve().then(()=>window.midadExtractDocumentText(f)).then(t=>{out.value=t;say("تم استخراج النص من الملف.");meter()}).catch(e=>{out.value="";say(e.message||"تعذرت قراءة الملف.");meter()});return}
    case "image":{const f=arg&&arg.files&&arg.files[0];if(!f)return;
      readImage(f).then(url=>{st.image=url;st.imageName=f.name;const p=$("plPrev");if(p){p.classList.add("on");$("plPrevImg").src=url;$("plPrevName").textContent=f.name}meter()}).catch(e=>{st.image="";say(e.message||"تعذرت قراءة الصورة.")});return}
    case "generate":generate();return;
    case "demo":set=normalizeSet(DEMO);view="hub";g=null;render();return;
    case "last":{const s=set||loadSaved();if(!s){say("لا توجد مجموعة محفوظة.");return}set=s;view="hub";g=null;render();return}
    case "open":{const e=libLoad().find(x=>x.id===arg);if(!e){say("المجموعة غير موجودة.");return}set=e.set;saveSet(set);view="hub";g=null;render();return}
    case "del":{if(!confirm("حذف هذه المجموعة نهائياً؟"))return;libDel(arg);render();return}
    case "setup":view="setup";g=null;render();return;
    case "hub":view="hub";g=null;render();return;
    case "home":document.documentElement.classList.remove("pl-full","pl-wait");clearUI();g=null;window.navigate("home");return;
    case "buzz":if(g&&isFast()&&!g.buzzed&&!g.revealed&&(arg==="red"||arg==="blue")){g.buzzed=arg;g.turn=arg;render()}return;
    case "tmode":st.turnMode=arg==="turns"?"turns":"fast";try{localStorage.setItem("midad_play_turn",st.turnMode)}catch(_){}document.querySelectorAll("#plTurn button").forEach(b=>b.classList.toggle("on",b.dataset.t===st.turnMode));return;
    case "mode":st.mode=arg==="teams"?"teams":"solo";try{localStorage.setItem(MODE,st.mode)}catch(_){}document.querySelectorAll("#plMode button").forEach(b=>b.classList.toggle("on",b.dataset.m===st.mode));{const tt=$("plTurn");if(tt)tt.style.display=st.mode==="teams"?"":"none"}return;
    case "start":if(!set||!arr(set[arg]).length)return;g=newGame(arg);view="game";render();return;
    case "restart":if(g){g=newGame(g.id);render()}return;
  }
  if(!g||g.done)return;
  const it=cur();
  if(action==="clue"){g.shown=Math.min(g.shown+1,it.clues.length);g.newClue=g.shown-1}
  else if(action==="reveal"){g.revealed=true}
  else if(action==="win"){if(!g.revealed||g.mode!=="teams")return;if(arg==="red"||arg==="blue"){g[arg]+=whoPoints(it.clues.length,g.shown);g.bump=arg}nextItem()}
  else if(action==="know"){if(!g.revealed)return;if(arg){g.score+=whoPoints(it.clues.length,g.shown);g.right++;g.streak++;g.bump=true}else g.streak=0;nextItem()}
  else if(action==="pick"){
    if(g.revealed)return;
    if(isFast()&&!g.buzzed)return;
    let ok=false;
    if(g.id==="spot")ok=arg==="correct"?it.scope==="correct":isWrongToken(it,splitWords(it.sentence)[arg]);
    else if(g.id==="odd")ok=arg===it.oddIndex;
    else if(g.id==="mcq")ok=arg===it.correctIndex;
    else return;
    g.picked=arg;g.correct=ok;g.revealed=true;if(ok){g.score++;g.right++;g.streak++;g.bump=true;if(g.mode==="teams"){const tm=activeTeam();if(tm){g[tm]++;g.bump=tm}}}else{g.streak=0;try{navigator.vibrate&&navigator.vibrate(60)}catch(_){}}
  }
  else if(action==="next"){if(!g.revealed)return;nextItem()}
  render();
};

function afterRender(){
  if(g){g.fresh=false;g.newClue=-1;g.bump=false}
  const big=$("plBig");if(big){const to=Number(big.dataset.pct)||0,t0=performance.now();(function step(n){const k=Math.min(1,(n-t0)/1200);big.textContent=Math.round(to*(1-Math.pow(1-k,3)))+"%";if(k<1)requestAnimationFrame(step)})(t0)}
}
const UI="midad_play_ui";let restored=false;
function persistUI(){try{sessionStorage.setItem(UI,JSON.stringify({view,g:view==="game"?g:null,demo:set&&set.demo?set:null}))}catch(_){}}
function clearUI(){try{sessionStorage.removeItem(UI)}catch(_){}}
function restoreUI(){
  if(restored)return;restored=true;
  try{
    const o=JSON.parse(sessionStorage.getItem(UI)||"null");if(!o)return;
    if(o.demo&&!set)set=normalizeSet(o.demo);
    if(!set)set=loadSaved();
    if(o.view==="setup"||!set){view="setup";g=null;return}
    const gg=o.g;
    if(o.view==="game"&&gg&&gameMeta(gg.id)&&Array.isArray(gg.items)&&gg.items.length&&arr(set[gg.id]).length&&Number.isInteger(gg.i)&&gg.i>=0&&gg.i<=gg.items.length){g=gg;g.fresh=false;g.bump=false;g.newClue=-1;view="game";return}
    view="hub";g=null;
  }catch(_){}
}
const oldRender=window.render,oldNavigate=window.navigate;
window.render=function(){
  if(page==="play"){
    const H=document.documentElement,mainEl=document.getElementById("main"),html=playPage();
    H.classList.add("pl-full");
    /* لا نعيد رسم المحتوى إذا لم يتغير (يمنع الرعشة وضياع النص المكتوب عند استدعاء render من سكربتات أخرى) */
    if(!(mainEl.dataset.plSig===html&&mainEl.querySelector(".pl-wrap")))mainEl.innerHTML=html;
    mainEl.dataset.plSig=html;afterRender();persistUI();H.classList.remove("pl-wait");
    document.querySelectorAll("[data-page]").forEach(b=>b.classList.remove("active"));
    if($("teacherName"))$("teacherName").textContent=(typeof db!=="undefined"&&db&&db.teacher)||"الأستاذ";
  }else{document.documentElement.classList.remove("pl-full","pl-wait");const m0=document.getElementById("main");if(m0)delete m0.dataset.plSig;oldRender()}
};
window.navigate=function(p){
  if(p==="play"){page="play";const first=!restored;if(!set)set=loadSaved();view=set?"hub":"setup";g=null;restoreUI();if(first&&view==="game"){}render();window.scrollTo({top:0,behavior:"smooth"})}
  else{document.documentElement.classList.remove("pl-full","pl-wait");clearUI();oldNavigate(p)}
};
})();
