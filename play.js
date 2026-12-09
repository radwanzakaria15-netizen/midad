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
    const sentence=str(x.sentence,400),wrong=str(x.wrong||x.wrongWord,120),correction=str(x.correction||x.correct,300);
    let scope=(x.scope==="all"||x.allWrong===true||!wrong)?"all":"word";
    if(scope==="word"){
      const toks=splitWords(sentence).map(cleanToken),w=splitWords(wrong).map(cleanToken);
      if(!w.length||!w.every(t=>t&&toks.includes(t)))scope="invalid";
    }
    return {sentence,scope,wrong:scope==="word"?wrong:"",correction,explanation:str(x.explanation,400)};
  }).filter(x=>x.sentence&&x.scope!=="invalid"&&x.correction);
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
  return {id,items,i:0,score:0,max,right:0,shown:1,revealed:false,picked:null,correct:null,done:false,saved:false};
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
  {sentence:"الذكاء الاصطناعي كائن حي يفكر بعقل بيولوجي مثل الإنسان.",scope:"all",wrong:"",correction:"الذكاء الاصطناعي أنظمة وبرمجيات من صنع الإنسان تحاكي قدرات العقل.",explanation:"ليس كائناً حياً ولا يملك عقلاً بيولوجياً."},
  {sentence:"كلمة Pre-trained تعني أن النموذج لم يتدرب على أي بيانات.",scope:"all",wrong:"",correction:"Pre-trained تعني أنه تدرب مسبقاً على كمّ هائل من النصوص.",explanation:"المعنى معكوس تماماً."}],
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
 {id:"spot",name:"اكتشف الخطأ",desc:"جملة فيها كلمة خاطئة، أو جملة خاطئة كلها. اضغط على الخطأ.",color:"#c8553d",ico:'<circle cx="11" cy="11" r="6"/><path d="m20 20-4.2-4.2M9 9l4 4M13 9l-4 4"/>'},
 {id:"odd",name:"برا الحوار",desc:"كلمات من مجال واحد إلا واحدة دخيلة. اعثر على الغريبة.",color:"#1f8f7a",ico:'<circle cx="7" cy="8" r="2.5"/><circle cx="17" cy="8" r="2.5"/><circle cx="7" cy="17" r="2.5"/><rect x="14.5" y="14.5" width="5" height="5" rx="1"/>'},
 {id:"mcq",name:"اختر الإجابة الصحيحة",desc:"أسئلة متعددة الخيارات، لكل سؤال أربع إجابات محتملة.",color:"#3b6fb6",ico:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>'}
];
const gameMeta=id=>GAMES.find(x=>x.id===id);
const icon=(g,size)=>'<svg viewBox="0 0 24 24" width="'+(size||26)+'" height="'+(size||26)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+g.ico+'</svg>';
let st={src:"text",diff:"سهل",count:8,image:"",imageName:""},set=null,view="setup",g=null,busy=false;

function loadSaved(){try{const t=localStorage.getItem(KEY);return t?normalizeSet(JSON.parse(t)):null}catch(_){return null}}
function saveSet(s){try{localStorage.setItem(KEY,JSON.stringify(s))}catch(_){}}
function bests(){try{return JSON.parse(localStorage.getItem(BEST)||"{}")||{}}catch(_){return {}}}
function saveBest(id,pct){try{const b=bests();if(!(b[id]>=pct)){b[id]=pct;localStorage.setItem(BEST,JSON.stringify(b))}}catch(_){}}
const say=m=>{try{window.toast(m)}catch(_){}};

const css=`
.pl-hero{position:relative;overflow:hidden;margin-bottom:18px;padding:26px 28px;border-radius:26px;color:#fff;background:linear-gradient(125deg,#2c2160 0%,#5b3fa8 55%,#1f8f7a 100%);box-shadow:var(--shadow)}
.pl-hero h2{margin:10px 0 8px;font-size:26px;line-height:1.5;color:#fff}.pl-hero p{margin:0;max-width:560px;line-height:1.9;font-size:14px;color:#ffffffd9}
.pl-eyebrow{display:inline-block;padding:5px 12px;border-radius:999px;background:#ffffff1f;border:1px solid #ffffff33;font-size:12px;font-weight:800}
.pl-pills{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}.pl-pills span{padding:5px 12px;border-radius:999px;background:#ffffff1a;font-size:12.5px;font-weight:700}
.pl-layout{display:grid;grid-template-columns:minmax(0,1.5fr) minmax(280px,.9fr);gap:16px;align-items:start}
.pl-card{background:var(--white,#fff);border:1px solid var(--line,#e5e0d8);border-radius:22px;padding:20px;box-shadow:var(--shadow-sm)}
.pl-card+.pl-card{margin-top:16px}.pl-card h3{margin:0 0 4px;font-size:16.5px;color:var(--deep)}.pl-card .pl-sub{margin:0 0 14px;font-size:12.5px;color:var(--muted)}
.pl-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;margin-bottom:14px;background:var(--cream);border:1px solid var(--line);border-radius:15px}
.pl-seg button{padding:10px 6px;border:0;border-radius:11px;background:transparent;color:var(--muted);font:800 13px/1.2 inherit;cursor:pointer}
.pl-seg button.on{background:var(--white,#fff);color:var(--deep);box-shadow:var(--shadow-sm)}.pl-seg button:focus-visible,.pl-opt:focus-visible,.pl-btn:focus-visible,.pl-chip:focus-visible,.pl-tile:focus-visible{outline:3px solid #f2b134;outline-offset:2px}
.pl-field label{display:block;margin:0 0 7px;font-size:12.5px;font-weight:800;color:var(--deep)}
.pl-field textarea,.pl-field input[type=file]{width:100%;border:1.5px solid var(--line);border-radius:14px;background:var(--cream);color:var(--ink);padding:13px;font:inherit;line-height:1.9}
.pl-field textarea{min-height:180px;resize:vertical}.pl-field textarea:focus{outline:0;border-color:#5b3fa8;background:var(--white,#fff)}.pl-field+.pl-field{margin-top:12px}
.pl-hint{margin:10px 0 0;font-size:12.5px;line-height:1.8;color:var(--muted)}
.pl-prev{display:none;margin-top:12px;align-items:center;gap:12px}.pl-prev.on{display:flex}.pl-prev img{width:92px;height:68px;object-fit:cover;border-radius:12px;border:1px solid var(--line)}
.pl-row{display:flex;flex-wrap:wrap;gap:8px;margin:2px 0 14px}.pl-row button{min-width:58px;padding:10px 16px;border:1.5px solid var(--line);border-radius:12px;background:var(--cream);color:var(--ink);font:800 13px/1 inherit;cursor:pointer}
.pl-row button.on{border-color:#5b3fa8;background:#5b3fa8;color:#fff}.pl-lbl{display:block;margin:0 0 8px;font-size:12.5px;font-weight:800;color:var(--deep)}
.pl-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 18px;border:0;border-radius:14px;font:800 14px/1.2 inherit;cursor:pointer;background:var(--latte);color:var(--deep);transition:transform .15s}
.pl-btn:hover{transform:translateY(-1px)}.pl-btn.main{width:100%;padding:15px;font-size:16px;color:#fff;background:linear-gradient(135deg,#5b3fa8,#1f8f7a)}.pl-btn.main:disabled{opacity:.65;cursor:wait}
.pl-btn.gold{background:#f2b134;color:#3b2a05}.pl-btn.ghost{background:transparent;border:1.5px solid var(--line)}.pl-btn.block{width:100%;margin-top:10px}
.pl-notice{margin:12px 0 0;font-size:12.5px;line-height:1.8;color:var(--muted)}
.pl-top{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;margin-bottom:14px}.pl-top h2{margin:0;font-size:20px;color:var(--deep)}
.pl-tag{display:inline-block;padding:4px 11px;border-radius:999px;background:var(--latte);color:var(--deep);font-size:12px;font-weight:800}
.pl-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:14px}
.pl-tile{display:flex;flex-direction:column;gap:10px;text-align:right;padding:18px;border:2px solid color-mix(in srgb,var(--c) 38%,var(--line));border-radius:20px;background:color-mix(in srgb,var(--c) 7%,var(--white,#fff));cursor:pointer;font:inherit;color:var(--ink);transition:transform .15s,box-shadow .15s}
.pl-tile:hover:not(:disabled){transform:translateY(-3px);box-shadow:0 14px 26px -16px var(--c)}.pl-tile:disabled{opacity:.5;cursor:not-allowed}
.pl-tile .ic{display:grid;place-items:center;width:50px;height:50px;border-radius:16px;background:var(--c);color:#fff}
.pl-tile b{font-size:17px;color:var(--deep)}.pl-tile p{margin:0;font-size:12.5px;line-height:1.8;color:var(--muted)}.pl-tile small{font-weight:800;color:var(--c)}
.pl-bar{height:8px;border-radius:9px;background:var(--latte);overflow:hidden;margin:10px 0 16px}.pl-bar span{display:block;height:100%;border-radius:9px;background:var(--c,#5b3fa8);transition:width .3s}
.pl-game{--c:#5b3fa8}.pl-q{margin:0 0 18px;font-size:21px;line-height:1.9;font-weight:800;color:var(--deep)}
.pl-score{padding:5px 13px;border-radius:999px;background:var(--c);color:#fff;font-size:13px;font-weight:900}
.pl-opts{display:grid;gap:10px}.pl-opts.cols{grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.pl-opt{display:block;width:100%;text-align:right;padding:14px 16px;border:2px solid var(--line);border-radius:15px;background:var(--cream);color:var(--ink);font:700 16px/1.7 inherit;cursor:pointer;transition:.15s}
.pl-opt:hover:not(:disabled){border-color:var(--c)}.pl-opt:disabled{cursor:default}.pl-opt.ok{border-color:#2f9e7a;background:#e1f2ea;color:#1b5e46}.pl-opt.bad{border-color:#c0504a;background:#f8e6e3;color:#8c2e29}
.pl-sentence{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}.pl-chip{padding:9px 14px;border:2px solid var(--line);border-radius:12px;background:var(--cream);color:var(--ink);font:700 17px/1.5 inherit;cursor:pointer}
.pl-chip:hover:not(:disabled){border-color:var(--c)}.pl-chip:disabled{cursor:default}.pl-chip.ok{border-color:#2f9e7a;background:#e1f2ea}.pl-chip.bad{border-color:#c0504a;background:#f8e6e3}.pl-chip.mark{border-color:#2f9e7a;background:#e1f2ea}
.pl-clues{margin:0 0 16px;padding:0;list-style:none;display:grid;gap:10px}.pl-clues li{display:flex;gap:12px;align-items:flex-start;padding:13px 15px;border-radius:15px;background:color-mix(in srgb,var(--c) 9%,var(--white,#fff));border:1.5px solid color-mix(in srgb,var(--c) 30%,var(--line));font-size:16px;line-height:1.8;font-weight:700}
.pl-clues li b{flex:none;display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--c);color:#fff;font-size:13px}
.pl-answer{margin:0 0 14px;padding:16px;border-radius:16px;text-align:center;font-size:24px;font-weight:900;color:var(--c);background:color-mix(in srgb,var(--c) 12%,var(--white,#fff));border:2px dashed var(--c)}
.pl-fb{margin:16px 0 0;padding:14px 16px;border-radius:15px;line-height:1.9;font-size:14.5px}.pl-fb.ok{background:#e1f2ea;color:#1b5e46}.pl-fb.bad{background:#f8e6e3;color:#8c2e29}.pl-fb b{display:block;margin-bottom:2px}
.pl-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}.pl-actions .pl-btn{flex:1;min-width:140px}
.pl-end{text-align:center;padding:10px 0 4px}.pl-end .big{font-size:54px;font-weight:900;color:var(--c)}.pl-end p{margin:6px 0 0;color:var(--muted);line-height:1.9}
body.dark .pl-opt,body.dark .pl-chip{background:#ffffff0d}
@media(max-width:820px){.pl-layout{grid-template-columns:1fr}.pl-hero{padding:20px}.pl-hero h2{font-size:21px}.pl-q{font-size:18px}}
`;
const styleEl=document.createElement("style");styleEl.textContent=css;document.head.appendChild(styleEl);

function setupHTML(){
  const saved=set||loadSaved();
  return '<section class="pl-hero"><span class="pl-eyebrow">MIDAD · PLAY</span><h2>حوّل أي مصدر إلى ألعاب تعليمية</h2><p>ضع نصاً أو ملفاً أو صورة، واختر مستوى الصعوبة، وسيجهّز مِداد أربع ألعاب مراجعة يجيب عنها الطلبة مباشرة.</p>'+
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
  (saved?'<button type="button" class="pl-btn ghost block" onclick="midadPlay(\'last\')">افتح آخر مجموعة: '+esc(saved.title)+'</button>':'')+'</section></aside></div>';
}
function hubHTML(){
  const b=bests();
  return '<div class="pl-top"><div><h2>'+esc(set.title)+'</h2><span class="pl-tag">'+(set.demo?"أسئلة تجريبية":"مستوى "+esc(set.difficulty||"—"))+'</span></div><button type="button" class="pl-btn ghost" onclick="midadPlay(\'setup\')">مصدر جديد</button></div>'+
  '<div class="pl-tiles">'+GAMES.map(x=>{const n=arr(set[x.id]).length;return '<button type="button" class="pl-tile" style="--c:'+x.color+'" '+(n?"":"disabled")+' onclick="midadPlay(\'start\',\''+x.id+'\')"><span class="ic">'+icon(x,28)+'</span><b>'+esc(x.name)+'</b><p>'+esc(x.desc)+'</p><small>'+(n?n+" عنصراً"+(b[x.id]!=null?" · أفضل نتيجة "+b[x.id]+"%":""):"لا توجد عناصر لهذه اللعبة")+'</small></button>'}).join("")+'</div>';
}
function cur(){return g.items[g.i]}
function feedback(ok,title,body){return '<div class="pl-fb '+(ok?"ok":"bad")+'" role="status"><b>'+esc(title)+'</b>'+body+'</div>'}
function nextBtn(){return '<div class="pl-actions"><button type="button" class="pl-btn main" onclick="midadPlay(\'next\')">'+(g.i+1>=g.items.length?"عرض النتيجة":"التالي ←")+'</button></div>'}
function questionBody(){
  const it=cur();
  if(g.id==="who"){
    const clues=it.clues,shown=g.revealed?clues.length:g.shown;
    let h='<ol class="pl-clues">'+clues.slice(0,shown).map((c,i)=>'<li><b>'+(i+1)+'</b><span>'+esc(c)+'</span></li>').join("")+'</ol>';
    if(!g.revealed){
      h+='<div class="pl-actions">'+(g.shown<clues.length?'<button type="button" class="pl-btn ghost" onclick="midadPlay(\'clue\')">تلميح إضافي</button>':'')+'<button type="button" class="pl-btn main" style="width:auto" onclick="midadPlay(\'reveal\')">اكشف الجواب</button></div>';
    }else{
      const pts=whoPoints(clues.length,g.shown);
      h+='<div class="pl-answer">'+esc(it.answer)+'</div><p class="pl-hint" style="text-align:center">إن عرفتها قبل الكشف فلك '+pts+' '+(pts===1?"نقطة":"نقاط")+'.</p><div class="pl-actions"><button type="button" class="pl-btn" style="background:#e1f2ea;color:#1b5e46" onclick="midadPlay(\'know\',1)">✓ عرفتها</button><button type="button" class="pl-btn" style="background:#f8e6e3;color:#8c2e29" onclick="midadPlay(\'know\',0)">✗ لم أعرفها</button></div>';
    }
    return '<p class="pl-q">من أنا؟</p>'+h;
  }
  if(g.id==="spot"){
    const toks=splitWords(it.sentence);
    let h='<p class="pl-q">اضغط على الكلمة الخاطئة، أو على «الجملة كلها خاطئة».</p><div class="pl-sentence">'+toks.map((t,i)=>{
      let c="pl-chip";
      if(g.revealed){const w=isWrongToken(it,t);if(w)c+=(g.picked===i?" ok":" mark");else if(g.picked===i)c+=" bad"}
      return '<button type="button" class="'+c+'" '+(g.revealed?"disabled":"")+' onclick="midadPlay(\'pick\','+i+')">'+esc(t)+'</button>';
    }).join("")+'</div>';
    h+='<button type="button" class="pl-btn ghost" '+(g.revealed?"disabled":"")+' onclick="midadPlay(\'pick\',\'all\')">الجملة كلها خاطئة</button>';
    if(g.revealed){
      const ok=g.correct,lead=ok?"أحسنت!":"ليست الإجابة الصحيحة.";
      const fix=it.scope==="all"?"الجملة خاطئة كلها. الصيغة الصحيحة: "+esc(it.correction):"الكلمة الخاطئة «"+esc(it.wrong)+"» والصحيح «"+esc(it.correction)+"».";
      h+=feedback(ok,lead,fix+(it.explanation?" "+esc(it.explanation):""))+nextBtn();
    }
    return h;
  }
  if(g.id==="odd"){
    let h='<p class="pl-q">أي كلمة من هذه لا تنتمي إلى الباقي؟</p><div class="pl-opts cols">'+it.words.map((w,i)=>{
      let c="pl-opt";if(g.revealed){if(i===it.oddIndex)c+=" ok";else if(g.picked===i)c+=" bad"}
      return '<button type="button" class="'+c+'" '+(g.revealed?"disabled":"")+' onclick="midadPlay(\'pick\','+i+')">'+esc(w)+'</button>';
    }).join("")+'</div>';
    if(g.revealed)h+=feedback(g.correct,g.correct?"أحسنت!":"ليست الإجابة الصحيحة.","الدخيلة هي «"+esc(it.odd)+"»، وباقي الكلمات من مجال: "+esc(it.theme)+"."+(it.explanation?" "+esc(it.explanation):""))+nextBtn();
    return h;
  }
  let h='<p class="pl-q">'+esc(it.question)+'</p><div class="pl-opts">'+it.options.map((o,i)=>{
    let c="pl-opt";if(g.revealed){if(i===it.correctIndex)c+=" ok";else if(g.picked===i)c+=" bad"}
    return '<button type="button" class="'+c+'" '+(g.revealed?"disabled":"")+' onclick="midadPlay(\'pick\','+i+')"><b style="margin-left:8px">'+["أ","ب","ج","د"][i]+'.</b>'+esc(o)+'</button>';
  }).join("")+'</div>';
  if(g.revealed)h+=feedback(g.correct,g.correct?"إجابة صحيحة!":"إجابة خاطئة.",it.explanation?esc(it.explanation):"")+nextBtn();
  return h;
}
function gameHTML(){
  const m=gameMeta(g.id);
  const head='<div class="pl-top"><button type="button" class="pl-btn ghost" onclick="midadPlay(\'hub\')">‹ الألعاب</button><h2>'+esc(m.name)+'</h2><span class="pl-score" style="--c:'+m.color+'">النقاط: '+g.score+' / '+g.max+'</span></div>';
  if(g.done){
    const pct=Math.round(g.score/Math.max(1,g.max)*100),msg=pct>=90?"ممتاز! أتقنت المحتوى.":pct>=60?"جيد. راجع ما أخطأت فيه وأعد المحاولة.":"حاول مرة أخرى بعد مراجعة المصدر.";
    return '<div class="pl-game" style="--c:'+m.color+'">'+head+'<section class="pl-card"><div class="pl-end"><div class="big">'+pct+'%</div><p><b>'+g.score+' من '+g.max+' نقطة</b><br>'+msg+'</p></div><div class="pl-actions"><button type="button" class="pl-btn main" style="background:'+m.color+'" onclick="midadPlay(\'restart\')">العب من جديد</button><button type="button" class="pl-btn ghost" onclick="midadPlay(\'hub\')">لعبة أخرى</button></div></section></div>';
  }
  return '<div class="pl-game" style="--c:'+m.color+'">'+head+'<div class="pl-bar"><span style="width:'+Math.round(g.i/g.items.length*100)+'%"></span></div><section class="pl-card"><p class="pl-hint" style="margin:0 0 12px">السؤال '+(g.i+1)+' من '+g.items.length+'</p>'+questionBody()+'</section></div>';
}
function playPage(){
  const head=window.pageHead?window.pageHead("لعب","ألعاب المراجعة","أربع ألعاب تُبنى من أي نص أو ملف أو صورة، بثلاثة مستويات صعوبة."):"";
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
    set=normalizeSet(payload.result||payload);set.difficulty=set.difficulty||st.diff;saveSet(set);view="hub";g=null;render();
  }catch(e){const m=e&&e.name==="AbortError"?"انتهت مهلة الطلب. أعد المحاولة.":(e.message||"تعذر إنشاء الألعاب.");if(notice)notice.textContent="تعذر التوليد: "+m;say(m)}
  finally{clearTimeout(timer);busy=false;if(btn){btn.disabled=false;btn.textContent="أنشئ الألعاب ←"}}
}
function nextItem(){
  if(g.i+1>=g.items.length){g.done=true;if(!g.saved){g.saved=true;saveBest(g.id,Math.round(g.score/Math.max(1,g.max)*100))}}
  else{g.i++;g.shown=1;g.revealed=false;g.picked=null;g.correct=null}
}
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
    case "setup":view="setup";g=null;render();return;
    case "hub":view="hub";g=null;render();return;
    case "start":if(!set||!arr(set[arg]).length)return;g=makeGame(arg,set);view="game";render();return;
    case "restart":if(g){g=makeGame(g.id,set);render()}return;
  }
  if(!g||g.done)return;
  const it=cur();
  if(action==="clue"){g.shown=Math.min(g.shown+1,it.clues.length)}
  else if(action==="reveal"){g.revealed=true}
  else if(action==="know"){if(!g.revealed)return;if(arg){g.score+=whoPoints(it.clues.length,g.shown);g.right++}nextItem()}
  else if(action==="pick"){
    if(g.revealed)return;
    let ok=false;
    if(g.id==="spot")ok=arg==="all"?it.scope==="all":isWrongToken(it,splitWords(it.sentence)[arg]);
    else if(g.id==="odd")ok=arg===it.oddIndex;
    else if(g.id==="mcq")ok=arg===it.correctIndex;
    else return;
    g.picked=arg;g.correct=ok;g.revealed=true;if(ok){g.score++;g.right++}
  }
  else if(action==="next"){if(!g.revealed)return;nextItem()}
  render();
};

const oldRender=window.render,oldNavigate=window.navigate;
window.render=function(){
  if(page==="play"){
    document.getElementById("main").innerHTML=playPage();
    document.querySelectorAll("[data-page]").forEach(b=>b.classList.remove("active"));
    if($("teacherName"))$("teacherName").textContent=(typeof db!=="undefined"&&db&&db.teacher)||"الأستاذ";
  }else oldRender();
};
window.navigate=function(p){
  if(p==="play"){page="play";if(!set)set=loadSaved();view=set?"hub":"setup";g=null;render();window.scrollTo({top:0,behavior:"smooth"})}
  else oldNavigate(p);
};
})();
