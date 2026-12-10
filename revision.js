(function(){
"use strict";
let active=null,answers={},flashIndex=0,flashSide=false,blankAnswers={},blankChecked=false,matchAnswers={},matchChecked=false,matchOrder=[];
const $=id=>document.getElementById(id), arr=v=>Array.isArray(v)?v:[];
const esc=v=>window.esc?window.esc(v==null?"":String(v)):String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const LET=["أ","ب","ج","د","هـ","و"],MIN_CHARS=80;
/* ===== حفظ المراجعات محلياً: لا تُحذف عند التحديث أو لعب Desk Dash، ولا يحذفها إلا زر «حذف» ===== */
const SAVE_KEY="midad_revision_saved_",MAX_SAVED=20;
let loadedFor=null;
const modeKey=()=>document.body.classList.contains("student-mode")?"student":"teacher";
function readStore(k){try{const s=JSON.parse(localStorage.getItem(SAVE_KEY+(k||modeKey()))||"null");return s&&Array.isArray(s.list)?s:{list:[],cur:""}}catch(_){return{list:[],cur:""}}}
function writeStore(s,key){const k=SAVE_KEY+(key||modeKey());try{localStorage.setItem(k,JSON.stringify(s))}catch(_){try{s.list=s.list.slice(0,3);localStorage.setItem(k,JSON.stringify(s))}catch(__){}}}
function snapshot(){return{answers,blankAnswers,blankChecked,matchAnswers,matchChecked,matchOrder,flashIndex,flashSide}}
function resetState(){answers={};blankAnswers={};blankChecked=false;matchAnswers={};matchChecked=false;matchOrder=[];flashIndex=0;flashSide=false}
function applyEntry(e){
  active=e.rev;const s=e.state||{};resetState();
  answers=s.answers||{};blankAnswers=s.blankAnswers||{};blankChecked=!!s.blankChecked;matchAnswers=s.matchAnswers||{};matchChecked=!!s.matchChecked;
  matchOrder=Array.isArray(s.matchOrder)&&s.matchOrder.length?s.matchOrder:arr(e.rev&&e.rev.data&&e.rev.data.matchPairs).map((_,i)=>i);
  flashIndex=Number(s.flashIndex)||0;flashSide=!!s.flashSide;
}
function ensureLoaded(){
  const k=modeKey();if(loadedFor===k)return;
  if(loadedFor!==null)save();
  loadedFor=k;const s=readStore(),e=s.list.find(x=>x&&x.rev&&x.rev.id===s.cur)||s.list[0];
  if(e&&e.rev&&e.rev.data&&Array.isArray(e.rev.data.questions))applyEntry(e);else{active=null;resetState()}
}
function save(){
  if(!active||loadedFor===null)return;
  const s=readStore(loadedFor),entry={rev:active,state:snapshot(),updated:Date.now()},i=s.list.findIndex(x=>x&&x.rev&&x.rev.id===active.id);
  if(i>=0)s.list[i]=entry;else s.list.unshift(entry);
  s.cur=active.id;s.list=s.list.slice(0,MAX_SAVED);writeStore(s,loadedFor);
}
function savedCard(){
  const s=readStore();if(!s.list.length)return"";
  return '<section class="rv-card"><div class="rv-card-h"><div><h3>مراجعاتي المحفوظة</h3><p>تبقى على هذا الجهاز حتى تحذفها بنفسك</p></div></div>'+
  s.list.map(x=>{const r=x.rev,qs=r.data.questions.length,done=Object.keys((x.state&&x.state.answers)||{}).length;
    return '<div class="rv-hist rv-saved'+(r.id===s.cur&&active&&active.id===r.id?" is-cur":"")+'"><div><b>'+esc(r.title)+'</b><small>'+new Date(r.created).toLocaleDateString("ar-DZ")+' · '+done+'/'+qs+' سؤال</small></div><span class="rv-saved-acts"><button type="button" class="rv-btn soft" onclick="revisionOpenSaved(\''+esc(r.id)+'\')">فتح</button><button type="button" class="rv-btn gold" onclick="revisionOpenSaved(\''+esc(r.id)+'\',true)">'+ico.play+'Dash</button><button type="button" class="rv-btn soft" aria-label="حذف المراجعة" onclick="revisionDeleteSaved(\''+esc(r.id)+'\')">حذف</button></span></div>'}).join("")+'</section>'}
const css=`
.rv-hero{--rv-a:#0d3b36;--rv-b:#14a394;position:relative;display:grid;grid-template-columns:1.3fr .7fr;gap:22px;align-items:center;padding:28px 30px;margin-bottom:18px;border-radius:28px;color:#fff;overflow:hidden;background:linear-gradient(125deg,var(--rv-a) 0%,color-mix(in srgb,var(--rv-a) 45%,var(--rv-b)) 52%,var(--rv-b) 100%);box-shadow:var(--shadow)}
body.student-mode .rv-hero,body.student-mode .rv-dash{--rv-a:#17365c;--rv-b:#4a8fd6}
.rv-hero::after{content:"";position:absolute;inset:auto -40px -70px auto;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,#ffffff22,transparent 70%)}
.rv-eyebrow{display:inline-block;padding:5px 12px;border-radius:999px;background:#ffffff1f;border:1px solid #ffffff33;font-size:12px;font-weight:800;letter-spacing:.3px}
.rv-hero h2{margin:12px 0 8px;font-size:27px;line-height:1.45;color:#fff}
.rv-hero p{margin:0;color:#ffffffd9;line-height:1.9;font-size:14px;max-width:520px}
.rv-steps{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 0;padding:0;list-style:none}
.rv-steps li{display:flex;align-items:center;gap:8px;padding:6px 13px 6px 8px;border-radius:999px;background:#ffffff1a;font-size:12.5px;font-weight:700}
.rv-steps b{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#fff;color:var(--rv-a);font-size:12px}
.rv-hero-cta{margin-top:18px;display:flex;gap:10px;flex-wrap:wrap}
.rv-hero-art{position:relative;z-index:1;display:grid;place-items:center}.rv-hero-art svg{width:min(100%,250px);height:auto;filter:drop-shadow(0 18px 24px #0004)}
.rv-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:12px 18px;border:0;border-radius:14px;font:800 14px/1.2 inherit;cursor:pointer;transition:transform .15s,box-shadow .15s,background .15s}
.rv-btn:hover{transform:translateY(-1px)}.rv-btn:focus-visible{outline:3px solid #f2b134;outline-offset:2px}
.rv-btn.gold{background:#f2b134;color:#3b2a05;box-shadow:0 10px 22px -12px #f2b134}.rv-btn.glass{background:#ffffff1f;color:#fff;border:1px solid #ffffff47}.rv-btn.block{width:100%}
.rv-btn svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.rv-layout{display:grid;grid-template-columns:minmax(0,1.55fr) minmax(290px,.85fr);gap:16px;align-items:start}
.rv-main{display:grid;gap:16px;min-width:0}.rv-side{display:grid;gap:16px;position:sticky;top:14px}
.rv-card{background:var(--white);border:1px solid var(--line);border-radius:22px;padding:20px;box-shadow:var(--shadow-sm)}
.rv-card-h{display:flex;align-items:center;gap:11px;margin-bottom:15px}.rv-card-h h3{margin:0;font-size:16.5px;color:var(--deep)}.rv-card-h p{margin:2px 0 0;font-size:12.5px;color:var(--muted)}
.rv-n{flex:none;display:grid;place-items:center;width:32px;height:32px;border-radius:11px;background:color-mix(in srgb,var(--cocoa) 14%,var(--white));color:var(--cocoa);font-weight:900}
.rv-seg{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:4px;margin-bottom:14px;background:var(--cream);border:1px solid var(--line);border-radius:15px}
.rv-seg button{display:flex;align-items:center;justify-content:center;gap:7px;padding:10px 6px;border:0;border-radius:11px;background:transparent;color:var(--muted);font:800 13px/1.2 inherit;cursor:pointer;transition:.15s}
.rv-seg button svg{width:17px;height:17px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.rv-seg button.on{background:var(--white);color:var(--cocoa);box-shadow:var(--shadow-sm)}.rv-seg button:focus-visible{outline:2px solid var(--cocoa)}
.rv-lbl{display:block;margin:0 0 7px;font-size:12.5px;font-weight:800;color:var(--deep)}
.rv-field textarea,.rv-field input[type=url],.rv-field input[type=file]{width:100%;border:1.5px solid var(--line);border-radius:14px;background:var(--cream);color:var(--ink);padding:13px;font:inherit;line-height:1.9;transition:.15s}
.rv-field textarea{min-height:200px;resize:vertical}.rv-field textarea:focus,.rv-field input:focus{outline:0;border-color:var(--cocoa);background:var(--white);box-shadow:0 0 0 4px color-mix(in srgb,var(--cocoa) 16%,transparent)}
.rv-field+.rv-field{margin-top:12px}
.rv-meterbar{height:5px;margin-top:10px;border-radius:9px;background:var(--latte);overflow:hidden}.rv-meterbar span{display:block;height:100%;width:0;border-radius:9px;background:#e0a030;transition:width .2s,background .2s}.rv-meterbar.ok span{background:#2f9e7a}
.rv-meter{display:flex;justify-content:space-between;gap:10px;margin-top:6px;font-size:12px;color:var(--muted)}
.rv-hint{margin:10px 0 0;font-size:12.5px;line-height:1.8;color:var(--muted)}
.rv-types{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.rv-type{position:relative;display:flex;align-items:center;gap:10px;padding:12px;border:1.5px solid var(--line);border-radius:15px;background:var(--cream);cursor:pointer;transition:.15s;color:var(--ink);font-size:13px;font-weight:800}
.rv-type:hover{border-color:var(--sand)}.rv-type input{position:absolute;opacity:0;inset:0;margin:0;cursor:pointer}
.rv-type-ic{flex:none;display:grid;place-items:center;width:38px;height:38px;border-radius:12px;background:var(--latte);color:var(--cocoa);transition:.15s}
.rv-type-ic svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.rv-tick{position:absolute;top:8px;left:8px;width:18px;height:18px;border-radius:50%;background:var(--cocoa);color:#fff;display:grid;place-items:center;opacity:0;transform:scale(.6);transition:.15s}.rv-tick svg{width:11px;height:11px;fill:none;stroke:currentColor;stroke-width:3;stroke-linecap:round;stroke-linejoin:round}
.rv-type input:checked~.rv-type-ic{background:var(--cocoa);color:#fff}.rv-type input:checked~.rv-tick{opacity:1;transform:none}
.rv-type:has(input:checked){border-color:var(--cocoa);background:color-mix(in srgb,var(--cocoa) 8%,var(--white))}.rv-type:has(input:focus-visible){outline:2px solid var(--cocoa);outline-offset:2px}
.rv-count{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 4px}
.rv-count button{min-width:54px;padding:9px 14px;border:1.5px solid var(--line);border-radius:12px;background:var(--cream);color:var(--ink);font:800 13px/1 inherit;cursor:pointer;transition:.15s}.rv-count button.on{border-color:var(--cocoa);background:var(--cocoa);color:#fff}
.rv-cta{display:flex;width:100%;justify-content:center;margin-top:16px;padding:15px;font-size:16px;border-radius:15px;background:linear-gradient(135deg,var(--cocoa),color-mix(in srgb,var(--cocoa) 70%,#14a394));color:#fff;box-shadow:0 14px 26px -14px var(--cocoa)}
.rv-cta:disabled{opacity:.7;cursor:wait}.rv-notice{margin:12px 0 0;font-size:12.5px;line-height:1.8;color:var(--muted)}
.rv-dash{--rv-a:#0d2a30;--rv-b:#14a394;overflow:hidden;padding:0;border:0;color:#fff;background:linear-gradient(160deg,var(--rv-a),color-mix(in srgb,var(--rv-a) 60%,var(--rv-b)))}
.rv-dash-art{aspect-ratio:16/9;overflow:hidden}.rv-dash-art svg{display:block;width:100%;height:100%}
.rv-dash-body{padding:18px 20px 20px}.rv-dash h3{margin:0 0 6px;font-size:21px;direction:ltr;text-align:right;letter-spacing:.3px}.rv-dash p{margin:0 0 14px;font-size:13px;line-height:1.85;color:#ffffffd1}
.rv-dash .rv-btn+.rv-btn{margin-top:8px}.rv-best{display:inline-flex;align-items:center;gap:6px;margin-bottom:12px;padding:4px 11px;border-radius:999px;background:#ffffff1f;font-size:12px;font-weight:800;color:#ffe3a0}
.rv-dash-list{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 14px;padding:0;list-style:none}.rv-dash-list li{padding:4px 10px;border-radius:999px;background:#ffffff17;font-size:11.5px;font-weight:700;color:#ffffffd9}
.rv-empty{padding:18px 8px;text-align:center;color:var(--muted);font-size:13px;line-height:1.8}
.rv-hist{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 0;border-bottom:1px solid var(--line)}.rv-hist:last-of-type{border:0}.rv-hist b{display:block;font-size:13.5px;color:var(--deep)}.rv-hist small{color:var(--muted);font-size:11.5px}
.rv-tag{flex:none;padding:5px 10px;border-radius:999px;background:#f8e6e3;color:#a2554d;font-size:11px;font-weight:900}.rv-tag.good{background:#e1f2ea;color:#287253}
.rv-link{margin-top:8px;border:0;background:none;color:var(--cocoa);font:800 13px inherit;cursor:pointer;padding:6px 0}
.rv-dashbar{display:grid;grid-template-columns:150px 1fr auto;gap:16px;align-items:center;margin-bottom:16px;padding:14px 18px 14px 14px;border-radius:22px;color:#fff;background:linear-gradient(120deg,#0d2a30,#0f766e);box-shadow:var(--shadow-sm);overflow:hidden}
body.student-mode .rv-dashbar{background:linear-gradient(120deg,#17365c,#2f6fb0)}
.rv-dashbar-art{aspect-ratio:16/9;border-radius:14px;overflow:hidden}.rv-dashbar-art svg{width:100%;height:100%;display:block}
.rv-dashbar h3{margin:0 0 3px;font-size:16.5px;color:#fff}.rv-dashbar p{margin:0;font-size:12.5px;line-height:1.7;color:#ffffffcc}
.rv-summary{display:grid;grid-template-columns:auto 1fr;gap:20px;align-items:center;margin-bottom:16px}
.rv-ring{--pct:0;position:relative;display:grid;place-items:center;align-content:center;width:100px;height:100px;border-radius:50%;background:conic-gradient(var(--cocoa) calc(var(--pct)*1%),var(--latte) 0)}
.rv-ring::before{content:"";position:absolute;inset:9px;border-radius:50%;background:var(--white)}.rv-ring b,.rv-ring small{position:relative}.rv-ring b{font-size:23px;color:var(--deep);line-height:1.1}.rv-ring small{color:var(--muted);font-size:10.5px}
.rv-summary h3{margin:0;font-size:18px;color:var(--deep)}.rv-summary p{margin:3px 0 0;color:var(--muted);font-size:12.5px}
.rv-chips{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:13px 0 11px}.rv-chip{padding:10px 6px;border-radius:14px;background:var(--cream);text-align:center}.rv-chip b{display:block;font-size:19px;color:var(--deep)}.rv-chip small{color:var(--muted);font-size:11px}
.rv-bar{height:8px;border-radius:9px;background:var(--latte);overflow:hidden}.rv-bar span{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,var(--cocoa),#14a394);transition:width .3s}
.rv-q{margin-bottom:14px;padding:18px;background:var(--white);border:1px solid var(--line);border-radius:20px;box-shadow:var(--shadow-sm);border-right:5px solid var(--line)}
.rv-q.is-right{border-right-color:#2f9e7a}.rv-q.is-wrong{border-right-color:#d9707a}
.rv-q header{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.rv-num{display:grid;place-items:center;width:28px;height:28px;border-radius:9px;background:var(--cocoa);color:#fff;font-weight:900;font-size:13px}
.rv-kind,.rv-topic-tag{padding:4px 10px;border-radius:999px;font-size:11.5px;font-weight:800}.rv-kind{background:var(--latte);color:var(--cocoa)}.rv-topic-tag{background:var(--cream);color:var(--muted)}
.rv-q h3{margin:12px 0 12px;font-size:16.5px;line-height:1.85;color:var(--deep)}
.rv-opts{display:grid;gap:8px}.rv-opt{display:flex;align-items:center;gap:11px;width:100%;padding:11px 13px;border:1.5px solid var(--line);border-radius:14px;background:var(--cream);color:var(--ink);font:inherit;text-align:right;cursor:pointer;transition:.15s}
.rv-opt:not(:disabled):hover{border-color:var(--cocoa);background:var(--white);transform:translateX(-2px)}.rv-opt i{flex:none;display:grid;place-items:center;width:27px;height:27px;border-radius:9px;background:var(--latte);color:var(--cocoa);font-style:normal;font-weight:900;font-size:12.5px}.rv-opt span{flex:1;line-height:1.7}
.rv-opt:disabled{cursor:default}.rv-opt.correct{border-color:#2f9e7a;background:#e6f4ee;color:#16573d}.rv-opt.correct i{background:#2f9e7a;color:#fff}.rv-opt.wrong{border-color:#d9707a;background:#fbeceb;color:#8a2f37}.rv-opt.wrong i{background:#d9707a;color:#fff}
body.midad-night .rv-opt.correct{background:#173a2d;color:#bfead6}body.midad-night .rv-opt.wrong{background:#42222a;color:#f3c6cb}
.rv-fb{margin-top:12px;padding:11px 13px;border-radius:12px;background:var(--cream);font-size:13px;line-height:1.85;color:var(--muted)}.rv-fb b{color:var(--deep)}
.rv-flash{display:grid;place-items:center;min-height:210px;padding:26px;text-align:center;border:1.5px dashed var(--sand);border-radius:20px;background:linear-gradient(145deg,var(--white),var(--cream));cursor:pointer;transition:.2s}.rv-flash:hover{border-color:var(--cocoa)}
.rv-flash h2{margin:8px 0;font-size:21px;line-height:1.85;color:var(--deep)}.rv-flash small{color:var(--muted)}.rv-flash .rv-side-tag{display:inline-block;padding:3px 11px;border-radius:999px;background:var(--cocoa);color:#fff;font-size:11.5px;font-weight:800}
.rv-row{display:flex;gap:10px;flex-wrap:wrap;margin-top:14px}.rv-row .rv-btn{flex:1;min-width:140px}
.rv-btn.solid{background:var(--cocoa);color:#fff}.rv-btn.soft{background:var(--cream);color:var(--deep);border:1px solid var(--line)}
.rv-fill{padding:14px;margin:10px 0;border:1px solid var(--line);border-radius:16px;background:var(--cream)}.rv-fill input{width:100%;margin-top:10px;padding:11px 13px;border:1.5px solid var(--line);border-radius:12px;background:var(--white);color:var(--ink);font:inherit}.rv-fill input:focus{outline:0;border-color:var(--cocoa)}
.rv-match{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:12px 0;border-bottom:1px solid var(--line)}.rv-match:last-of-type{border:0}.rv-match select{max-width:56%;padding:9px 11px;border:1.5px solid var(--line);border-radius:12px;background:var(--cream);color:var(--ink);font:inherit}
.rv-topic{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:11px 0;border-bottom:1px solid var(--line)}.rv-topic:last-child{border:0}
@media(max-width:980px){.rv-layout{grid-template-columns:1fr}.rv-side{position:static}}
@media(max-width:760px){.rv-hero{grid-template-columns:1fr;padding:22px 20px}.rv-hero-art{display:none}.rv-hero h2{font-size:23px}.rv-dashbar{grid-template-columns:1fr;gap:12px;padding:14px}.rv-dashbar-art{max-width:320px;width:100%;margin:auto}.rv-summary{grid-template-columns:1fr;justify-items:center;text-align:center}.rv-summary>div:last-child{width:100%}.rv-card{padding:16px}.rv-match{flex-direction:column;align-items:stretch}.rv-match select{max-width:none}}
.rv-saved{gap:8px;flex-wrap:wrap}.rv-saved.is-cur{border-inline-start:4px solid var(--rv-b,#14a394);padding-inline-start:10px}.rv-saved-acts{display:flex;gap:6px;flex-wrap:wrap}.rv-saved-acts .rv-btn{padding:7px 12px;font-size:12px;border-radius:11px}
`;
if(!document.getElementById("midad-revision-style")){const st=document.createElement("style");st.id="midad-revision-style";st.textContent=css;document.head.appendChild(st)}
function history(){try{return JSON.parse(localStorage.getItem("midad_revision_history")||"[]")}catch(_){return []}}
const ico={
 text:'<svg viewBox="0 0 24 24"><path d="M5 5h14M5 10h14M5 15h9M5 20h6"/></svg>',
 video:'<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/></svg>',
 file:'<svg viewBox="0 0 24 24"><path d="M7 3h7l5 5v12a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
 tick:'<svg viewBox="0 0 24 24"><path d="m5 12 5 5 9-10"/></svg>',
 play:'<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12-7.5z"/></svg>',
 mcq:'<svg viewBox="0 0 24 24"><circle cx="5" cy="6" r="2"/><path d="M10 6h9M10 12h9M10 18h9"/><circle cx="5" cy="12" r="2"/><circle cx="5" cy="18" r="2"/></svg>',
 tf:'<svg viewBox="0 0 24 24"><path d="m3 7 2 2 4-4M14 7h7M16 5l4 4m0-4-4 4M3 17h7m4 0h7"/></svg>',
 cards:'<svg viewBox="0 0 24 24"><rect x="4" y="5" width="13" height="15" rx="2"/><path d="M8 3h11a2 2 0 0 1 2 2v12"/></svg>',
 blanks:'<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h5m6 0h5M4 18h8"/><path d="m14 18 5-5 2 2-5 5-2 .5z"/></svg>',
 match:'<svg viewBox="0 0 24 24"><path d="M5 7h5v4H5zM14 13h5v4h-5zM10 9h4m-2-2 2 2-2 2m0 4h-4m2-2-2 2 2 2"/></svg>'
};
function heroArt(){return '<svg viewBox="0 0 260 200" aria-hidden="true"><g transform="rotate(-8 100 100)"><rect x="40" y="38" width="130" height="150" rx="16" fill="#ffffff" opacity=".35"/></g><g transform="rotate(5 130 100)"><rect x="62" y="26" width="132" height="152" rx="16" fill="#ffffff" opacity=".6"/></g><rect x="78" y="22" width="134" height="154" rx="16" fill="#fffdf7"/><rect x="98" y="46" width="70" height="9" rx="4.5" fill="#14305f"/><rect x="98" y="66" width="94" height="6" rx="3" fill="#cfd9d8"/><rect x="98" y="80" width="82" height="6" rx="3" fill="#cfd9d8"/><g><rect x="98" y="102" width="94" height="17" rx="8" fill="#fde9e7"/><rect x="98" y="125" width="94" height="17" rx="8" fill="#dff5e8" stroke="#2f9e7a" stroke-width="1.5"/><rect x="98" y="148" width="94" height="17" rx="8" fill="#e0edfb"/></g><path d="m176 133 4 4 8-9" fill="none" stroke="#2f9e7a" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><g transform="translate(60 150) scale(26)"><path d="M0 -1.6C.25 -1.1 1 -.6 1 .1A1 1 0 0 1 -1 .1C-1 -.6 -.25 -1.1 0 -1.6Z" fill="#3b6fd6"/><circle cx="-.36" cy="-.02" r=".27" fill="#fff"/><circle cx=".36" cy="-.02" r=".27" fill="#fff"/><circle cx="-.33" cy=".02" r=".13" fill="#142a52"/><circle cx=".39" cy=".02" r=".13" fill="#142a52"/><path d="M-.22 .46Q0 .66 .22 .46" fill="none" stroke="#142a52" stroke-width=".07" stroke-linecap="round"/></g><path d="m222 44 5 11 12 1-9 8 3 12-11-6-11 6 3-12-9-8 12-1z" fill="#ffc93c"/></svg>'}
function dashArt(){return window.MidadDeskDash&&window.MidadDeskDash.art?window.MidadDeskDash.art():""}
function bestScore(){try{return window.MidadDeskDash?window.MidadDeskDash.bestScore():0}catch(_){return 0}}
function dashCard(){
 const best=bestScore();
 return '<section class="rv-card rv-dash" aria-label="لعبة Desk Dash"><div class="rv-dash-art">'+dashArt()+'</div><div class="rv-dash-body"><h3>Desk Dash</h3>'+
 '<p>'+(active?'حوّل أسئلة «'+esc(active.title)+'» إلى لعبة جري: تمرّ من البوابة الصحيحة، تجمع النجوم وتتفادى المساطر.':'لعبة جري فوق المكتب تُجيب فيها عن أسئلة مراجعتك بالمرور من البوابة الصحيحة. أنشئ مراجعة لتلعب بأسئلتها، أو جرّبها الآن.')+'</p>'+
 '<ul class="rv-dash-list"><li>٣ ممرات</li><li>٣ قلوب</li><li>نجوم ونقاط مضاعفة</li></ul>'+(best?'<div class="rv-best">أفضل نتيجة لك: '+best+'</div>':'')+
 (active?'<button class="rv-btn gold block" onclick="revisionPlayDash(\'mine\')">'+ico.play+'العب بأسئلة مراجعتك</button><button class="rv-btn glass block" onclick="revisionPlayDash(\'demo\')">جرّبها بأسئلة تجريبية</button>':'<button class="rv-btn gold block" onclick="revisionPlayDash(\'demo\')">'+ico.play+'جرّب اللعبة الآن</button>')+
 '</div></section>'}
function historyCard(){
 const h=history().slice(-3).reverse();
 return '<section class="rv-card"><div class="rv-card-h"><div><h3>آخر محاولاتك</h3><p>تُحفظ على هذا الجهاز فقط</p></div></div>'+
 (h.length?h.map(x=>'<div class="rv-hist"><div><b>'+esc(x.title)+'</b><small>'+new Date(x.created).toLocaleDateString("ar-DZ")+'</small></div><span class="rv-tag '+(x.percent>=70?"good":"")+'">'+x.percent+'%</span></div>').join("")+'<button class="rv-link" onclick="revisionShowHistory()">عرض كل السجل ←</button>':'<div class="rv-empty">لا توجد محاولات بعد. أكمل مراجعة واحفظ نتيجتها لتظهر هنا.</div>')+'</section>'}
function revisionPage(){ensureLoaded();return pageHead("التعلّم الذكي","مساعد المراجعة الذكي","اختر مصدر المراجعة ثم أنشئ اختباراً وبطاقات وأنشطة تدريبية.")+
'<section class="rv-hero"><div><span class="rv-eyebrow">MIDAD AI · SMART REVISION</span><h2>حوّل أي درس إلى مراجعة تفاعلية</h2><p>أدخل النص أو الملف الذي تريد مراجعته، فيُنشئ مِداد أسئلة وبطاقات وفراغات ومطابقة، ثم تلعب بها Desk Dash.</p>'+
'<ol class="rv-steps"><li><b>١</b>المصدر</li><li><b>٢</b>الإعداد</li><li><b>٣</b>المراجعة واللعب</li></ol>'+
'<div class="rv-hero-cta"><button class="rv-btn gold" onclick="revisionPlayDash(\''+(active?"mine":"demo")+'\')">'+ico.play+'جرّب لعبة Desk Dash</button></div></div><div class="rv-hero-art">'+heroArt()+'</div></section>'+
'<div class="rv-layout"><div class="rv-main">'+
'<section class="rv-card"><div class="rv-card-h"><span class="rv-n">١</span><div><h3>المصدر</h3><p>من أين تريد بناء المراجعة؟</p></div></div>'+
'<input type="hidden" id="revSourceType" value="text">'+
'<div class="rv-seg" role="tablist" aria-label="نوع المصدر"><button type="button" role="tab" class="on" data-src="text" aria-selected="true" onclick="midadRevSetSource(\'text\')">'+ico.text+'نص</button><button type="button" role="tab" data-src="video" aria-selected="false" onclick="midadRevSetSource(\'video\')">'+ico.video+'فيديو</button><button type="button" role="tab" data-src="file" aria-selected="false" onclick="midadRevSetSource(\'file\')">'+ico.file+'ملف</button></div>'+
'<div id="revTextSource" class="rv-field"><label class="rv-lbl" for="revSource">نص الدرس</label><textarea id="revSource" oninput="midadRevMeter()" placeholder="الصق نص الدرس هنا..."></textarea></div>'+
'<div id="revVideoSource" style="display:none"><div class="rv-field"><label class="rv-lbl" for="revUrl">رابط YouTube</label><input id="revUrl" type="url" dir="ltr" placeholder="https://www.youtube.com/..."></div><div class="rv-field"><label class="rv-lbl" for="revVideoTranscript">تفريغ الفيديو أو نصه</label><textarea id="revVideoTranscript" oninput="midadRevMeter()" placeholder="الصق تفريغ الفيديو هنا؛ الرابط وحده لا يستخرج الكلام تلقائياً."></textarea></div></div>'+
'<div id="revFileSource" style="display:none"><div class="rv-field"><label class="rv-lbl" for="revFile">رفع ملف</label><input id="revFile" type="file" accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document" onchange="midadReadRevisionFile(this)"></div><div class="rv-field"><label class="rv-lbl" for="revFileText">النص المستخرج</label><textarea id="revFileText" oninput="midadRevMeter()" placeholder="سيظهر النص المستخرج هنا..."></textarea></div></div>'+
'<div class="rv-meterbar" id="revMeterBar"><span></span></div><div class="rv-meter"><span id="revMeterText">0 / '+MIN_CHARS+' حرفاً كحدّ أدنى</span></div>'+
'<p class="rv-hint" id="revSourceHint">سيُحلّل الذكاء الاصطناعي النص الذي أدخلته فقط.</p></section>'+
'<section class="rv-card"><div class="rv-card-h"><span class="rv-n">٢</span><div><h3>إعداد المراجعة</h3><p>اختر أنواع التمارين وعدد الأسئلة</p></div></div><div class="rv-types">'+
[["revMCQ","mcq","اختيار من متعدد"],["revTF","tf","صح أو خطأ"],["revCards","cards","بطاقات مراجعة"],["revBlanks","blanks","إكمال الفراغات"],["revMatching","match","المطابقة"]].map(t=>'<label class="rv-type"><input type="checkbox" id="'+t[0]+'" checked><span class="rv-type-ic">'+ico[t[1]]+'</span><span>'+t[2]+'</span><span class="rv-tick">'+ico.tick+'</span></label>').join("")+
'</div><input type="hidden" id="revCount" value="10"><div class="rv-count" role="group" aria-label="عدد الأسئلة">'+[5,10,15,20,25,30].map(n=>'<button type="button" data-n="'+n+'" class="'+(n===10?"on":"")+'" aria-pressed="'+(n===10)+'" onclick="midadRevSetCount('+n+')">'+n+'</button>').join("")+'</div><small class="rv-hint" style="margin:0">عدد الأسئلة التقريبي</small>'+
'<button class="rv-btn rv-cta" onclick="revisionGenerate()">إنشاء المراجعة ←</button><p class="rv-notice" id="revNotice" role="status">سيُستخدم مساعد الذكاء الاصطناعي المرتبط بإعدادات مِداد.</p></section>'+
'</div><aside class="rv-side">'+dashCard()+savedCard()+historyCard()+'</aside></div>'}
function currentText(){const type=$("revSourceType")?.value||"text";return(type==="file"?$("revFileText"):type==="video"?$("revVideoTranscript"):$("revSource"))?.value||""}
window.midadRevMeter=function(){const n=currentText().trim().length,bar=$("revMeterBar"),txt=$("revMeterText");if(!bar||!txt)return;bar.firstElementChild.style.width=Math.min(100,n/MIN_CHARS*100)+"%";bar.classList.toggle("ok",n>=MIN_CHARS);txt.textContent=n>=MIN_CHARS?n+" حرفاً — يكفي لبدء المراجعة":n+" / "+MIN_CHARS+" حرفاً كحدّ أدنى"};
window.midadRevSetCount=function(n){const h=$("revCount");if(h)h.value=String(n);document.querySelectorAll(".rv-count button").forEach(b=>{const on=Number(b.dataset.n)===n;b.classList.toggle("on",on);b.setAttribute("aria-pressed",String(on))})};
window.midadRevSetSource=function(type){const h=$("revSourceType");if(h)h.value=type;document.querySelectorAll(".rv-seg button").forEach(b=>{const on=b.dataset.src===type;b.classList.toggle("on",on);b.setAttribute("aria-selected",String(on))});window.midadRevisionSourceTypeChanged()};
window.midadRevisionSourceTypeChanged=function(){const type=$("revSourceType")?.value||"text";["revTextSource","revVideoSource","revFileSource"].forEach(id=>{const el=$(id);if(el)el.style.display="none"});const target=$(type==="video"?"revVideoSource":type==="file"?"revFileSource":"revTextSource");if(target)target.style.display="";const hint=$("revSourceHint");if(hint)hint.textContent=type==="video"?"أدخل رابط YouTube وتفريغ الكلام يدوياً؛ لا نستخرج الصوت تلقائياً حالياً.":type==="file"?"تُقرأ ملفات PDF وWord (DOCX) ويُستخرج نصها قبل إرساله للتحليل.":"سيُحلّل الذكاء الاصطناعي النص الذي أدخلته فقط.";window.midadRevMeter()};
window.midadReadRevisionFile=async function(input){const file=input?.files?.[0],out=$("revFileText");if(!file||!out)return;out.value="جارٍ استخراج النص من الملف...";try{out.value=await window.midadExtractDocumentText(file);toast("تم استخراج النص من الملف بنجاح.")}catch(e){out.value="";toast(e.message||"تعذرت قراءة الملف.")}window.midadRevMeter()};
function fallback(title,source,count,mcq,tf,cards){
const sentences=source.split(/[.!؟؛\n]+/).map(x=>x.trim()).filter(x=>x.length>24),parts=sentences.slice(0,Math.max(2,Math.min(count,8))),questions=[];
if(mcq)parts.slice(0,Math.ceil(count*.65)).forEach((s,i)=>questions.push({type:"mcq",topic:"أفكار الدرس",question:"أي عبارة وردت في محتوى الدرس؟",options:[s,sentences[(i+1)%sentences.length]||"لا يذكر النص ذلك","لا شيء مما سبق"],correctIndex:0,explanation:"هذه عبارة من النص المدخل. هذا نموذج أولي محلي، وليس سؤالاً تم التحقق من دلالته بواسطة نموذج ذكاء اصطناعي."}));
if(tf)parts.slice(0,Math.max(1,count-questions.length)).forEach(s=>questions.push({type:"tf",topic:"استيعاب النص",question:"صح أم خطأ: "+s,options:["صح","خطأ"],correctIndex:0,explanation:"صياغة أولية مأخوذة من النص وليست تحليلاً دلالياً."}));
return {questions,flashcards:cards?parts.map((s,i)=>({front:"ما الفكرة الواردة في المقطع رقم "+(i+1)+"؟",back:s,topic:"أفكار الدرس"})):[],generatedLocally:true}
}
function normalize(d){
if(!d||!Array.isArray(d.questions)||!d.questions.length)throw Error("لم تُنتج الخدمة أسئلة صالحة؛ قد لا تدعم نقطة الخدمة هذا النوع من الطلبات.");
d.questions=d.questions.map(q=>({type:["tf","true_false"].includes(q.type)?"tf":"mcq",topic:String(q.topic||"مفهوم الدرس"),question:String(q.question||q.q||""),options:arr(q.options).map(String),correctIndex:Number(q.correctIndex??q.answerIndex??0),explanation:String(q.explanation||q.feedback||"راجع الفقرة المرتبطة بهذا السؤال.")})).filter(q=>q.question&&q.options.length>=2&&q.correctIndex>=0&&q.correctIndex<q.options.length);
d.flashcards=arr(d.flashcards||d.cards).map(c=>({front:String(c.front||c.question||""),back:String(c.back||c.answer||""),topic:String(c.topic||"مراجعة")})).filter(c=>c.front&&c.back);
d.fillBlanks=arr(d.fillBlanks).map(x=>({sentence:String(x.sentence||x.question||""),answer:String(x.answer||""),explanation:String(x.explanation||"")})).filter(x=>x.sentence&&x.answer);
d.matchPairs=arr(d.matchPairs).map(x=>({left:String(x.left||""),right:String(x.right||"")})).filter(x=>x.left&&x.right);
if(!d.questions.length&&!d.flashcards.length&&!d.fillBlanks.length&&!d.matchPairs.length)throw Error("صيغة المراجعة التي أعادها المساعد غير مكتملة.");return d
}
window.revisionGenerate=async function(){
ensureLoaded();
const type=$("revSourceType")?.value||"text",source=(type==="file"?$("revFileText")?.value:type==="video"?$("revVideoTranscript")?.value:$("revSource")?.value)||"",url=type==="video"?$("revUrl")?.value.trim()||"":"",title="المصدر التعليمي",subject="",level="",count=Number($("revCount")?.value||10),mcq=$("revMCQ")?.checked,tf=$("revTF")?.checked,cards=$("revCards")?.checked,blanks=$("revBlanks")?.checked,matching=$("revMatching")?.checked;
if(source.trim().length<MIN_CHARS){toast(type==="video"?"أدخل تفريغ الفيديو بما لا يقل عن 80 حرفاً.":"أدخل نصاً لا يقل عن 80 حرفاً.");return}
if(type==="video"&&!/^https:\/\/(www\.)?(youtube\.com|youtu\.be)\//i.test(url)){toast("أدخل رابط YouTube صحيحاً يبدأ بـ HTTPS.");return}
if(!mcq&&!tf&&!cards&&!blanks&&!matching){toast("اختر نوعاً واحداً على الأقل.");return}
const button=document.querySelector("#main button[onclick='revisionGenerate()']"),notice=$("revNotice");if(button){button.disabled=true;button.textContent="جارٍ إعداد المراجعة..."}if(notice)notice.textContent="يجري تحليل المصدر وإنشاء المراجعة...";
try{
const endpoint=db?.aiEndpoint||"";if(!endpoint)throw Error("لم يُضبط رابط خدمة الذكاء الاصطناعي في إعدادات مِداد.");
const res=await fetch(endpoint,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:"revision",lessonTitle:title,subject,level,content:source,sourceUrl:url,sourceType:type,questionCount:count,include:{mcq,tf,flashcards:cards,blanks,matching}})});
const payload=await res.json();if(!res.ok)throw Error(payload.error||"تعذر إنشاء المراجعة.");
const data=normalize(payload.result||payload);active={id:uid(),title:data.title||"مراجعة المصدر",subject,level,source,data,sourceUrl:url,sourceType:type,created:new Date().toISOString()};answers={};blankAnswers={};blankChecked=false;matchAnswers={};matchChecked=false;matchOrder=(data.matchPairs||[]).map((_,i)=>i).sort(()=>Math.random()-.5);flashIndex=0;flashSide=false;save();page="revision-result";render();
}catch(e){if(notice)notice.textContent="تعذر التوليد الذكي: "+e.message;toast(e.message||"تعذر إنشاء المراجعة")}
finally{if(button){button.disabled=false;button.textContent="إنشاء المراجعة ←"}}
};
window.revisionPlayDash=function(mode){
ensureLoaded();save();
const D=window.MidadDeskDash;if(!D){toast("تعذر تحميل لعبة Desk Dash.");return}
const useMine=mode==="mine"&&active&&active.data;
if(mode==="mine"&&!useMine){toast("أنشئ مراجعة أولاً، أو جرّب الأسئلة التجريبية.");return}
const ok=D.open({data:useMine?active.data:D.demoData,label:useMine?active.title:"أسئلة تجريبية",max:12});
if(!ok)toast("تحتاج اللعبة إلى سؤالين على الأقل بخيارات واضحة. أنشئ مراجعة أكبر أو جرّب الأسئلة التجريبية.")
};
function questionCard(q,i){
const a=answers[i],done=a!==undefined;
return '<article class="rv-q '+(done?(a===q.correctIndex?"is-right":"is-wrong"):"")+'"><header><span class="rv-num">'+(i+1)+'</span><span class="rv-kind">'+(q.type==="tf"?"صح أو خطأ":"اختيار من متعدد")+'</span><span class="rv-topic-tag">'+esc(q.topic)+'</span></header><h3>'+esc(q.question)+'</h3><div class="rv-opts">'+
q.options.map((o,j)=>{const cls=done?(j===q.correctIndex?"correct":a===j?"wrong":""):"";return '<button class="rv-opt '+cls+'" '+(done?"disabled":"")+' onclick="revisionAnswer('+i+','+j+')"><i>'+(LET[j]||j+1)+'</i><span>'+esc(o)+'</span></button>'}).join("")+'</div>'+
(done?'<div class="rv-fb"><b>'+(a===q.correctIndex?"أحسنت، إجابة صحيحة.":"تحتاج إلى مراجعة هذه الفكرة.")+'</b><br>'+esc(q.explanation)+'</div>':"")+'</article>'}
function resultPage(){
ensureLoaded();if(!active)return revisionPage();const qs=active.data.questions,done=Object.keys(answers).length,score=qs.filter((q,i)=>answers[i]===q.correctIndex).length,pct=done?Math.round(score/done*100):0;
let n=0;try{n=Math.min(12,window.MidadDeskDash?window.MidadDeskDash.buildPool(active.data,{max:99}).length:0)}catch(_){}
return pageHead("مراجعة مخصصة",esc(active.title),"أجب عن الأسئلة ثم راجع تفسير الإجابات واكتشف المفاهيم التي تحتاج إلى تدريب.")+
(n>=2?'<section class="rv-dashbar"><div class="rv-dashbar-art">'+dashArt()+'</div><div><h3>حوّل هذه المراجعة إلى لعبة</h3><p>'+n+' سؤالاً جاهزاً للعبة Desk Dash: اركض، اعبر البوابة الصحيحة، واجمع النقاط.</p></div><button class="rv-btn gold" onclick="revisionPlayDash(\'mine\')">'+ico.play+'العب الآن</button></section>':'')+
'<section class="rv-card rv-summary"><div class="rv-ring" style="--pct:'+pct+'" role="img" aria-label="الدقة الحالية '+pct+'%"><b>'+pct+'%</b><small>الدقة</small></div><div><h3>'+esc(active.title)+'</h3>'+((active.subject||active.level)?'<p>'+esc(active.subject)+(active.subject&&active.level?' · ':'')+esc(active.level)+'</p>':'')+
'<div class="rv-chips"><div class="rv-chip"><b>'+done+'/'+qs.length+'</b><small>أُجيب عنها</small></div><div class="rv-chip"><b>'+score+'</b><small>صحيحة</small></div><div class="rv-chip"><b>'+qs.length+'</b><small>سؤال</small></div></div><div class="rv-bar"><span style="width:'+Math.round(done/qs.length*100)+'%"></span></div></div></section>'+
qs.map(questionCard).join("")+
(done===qs.length?'<section class="rv-card" style="margin-bottom:14px"><div class="rv-card-h"><div><h3>تحليل المحاولة</h3><p>أين أصبت وأين تحتاج إلى تدريب</p></div></div><div class="rv-chips"><div class="rv-chip"><b>'+score+'</b><small>صحيح</small></div><div class="rv-chip"><b>'+(qs.length-score)+'</b><small>تحتاج إلى مراجعة</small></div><div class="rv-chip"><b>'+pct+'%</b><small>النتيجة</small></div></div>'+topicAnalysis(qs,answers)+'</section>':"")+
(active.data.flashcards.length?flashcardPanel():"")+
fillBlankPanel()+matchingPanel()+
'<div class="rv-row"><button class="rv-btn solid" onclick="revisionSaveAttempt()">حفظ النتيجة</button>'+(n>=2?'<button class="rv-btn gold" onclick="revisionPlayDash(\'mine\')">'+ico.play+'العب Desk Dash</button>':'')+'<button class="rv-btn soft" onclick="revisionBack()">العودة إلى إعداد الدرس</button></div>'
}
function topicAnalysis(qs,a){const map={};qs.forEach((q,i)=>{const k=q.topic||"مفهوم الدرس";map[k]??={total:0,wrong:0};map[k].total++;if(a[i]!==q.correctIndex)map[k].wrong++});return '<div>'+Object.entries(map).map(([k,v])=>'<div class="rv-topic"><b>'+esc(k)+'</b><span class="rv-tag '+(v.wrong===0?"good":"")+'">'+(v.wrong===0?"متقن":v.wrong+" خطأ من "+v.total)+'</span></div>').join("")+'</div>'}
function flashcardPanel(){const cards=active.data.flashcards,c=cards[flashIndex%cards.length];return '<section class="rv-card" style="margin-bottom:14px"><div class="rv-card-h"><div><h3>بطاقات المراجعة</h3><p>اضغط على البطاقة لإظهار الإجابة</p></div><span class="rv-tag good" style="margin-inline-start:auto">'+'<bdi dir="ltr">'+(flashIndex+1)+' / '+cards.length+'</bdi></span></div><div class="rv-flash" role="button" tabindex="0" onclick="revisionFlip()" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();revisionFlip()}"><div><span class="rv-side-tag">'+(flashSide?"الإجابة":"السؤال")+'</span><h2>'+esc(flashSide?c.back:c.front)+'</h2><small>اضغط للقلب</small></div></div><div class="rv-row"><button class="rv-btn soft" onclick="revisionPrevCard()">السابق</button><button class="rv-btn solid" onclick="revisionNextCard()">التالي</button></div></section>'}
function fillBlankPanel(){const items=active.data.fillBlanks||[];if(!items.length)return "";return '<section class="rv-card" style="margin-bottom:14px"><div class="rv-card-h"><div><h3>إكمال الفراغات</h3><p>اكتب الكلمة أو العبارة المناسبة في كل فراغ، ثم اضغط على التصحيح.</p></div></div>'+items.map((x,i)=>'<div class="rv-fill"><b>'+(i+1)+'. '+esc(x.sentence.replace(/_{2,}|□+/g,'……'))+'</b><input value="'+esc(blankAnswers[i]||'')+'" placeholder="اكتب الإجابة هنا" aria-label="إجابة الفراغ '+(i+1)+'" oninput="revisionBlankInput('+i+',this.value)" '+(blankChecked?'disabled':'')+'>'+(blankChecked?'<div class="rv-fb"><b>الإجابة: '+esc(x.answer)+'</b><br>'+esc(x.explanation)+'</div>':'')+'</div>').join('')+(blankChecked?'<span class="rv-tag good">تم التصحيح</span>':'<button class="rv-btn solid" onclick="revisionCheckBlanks()">تصحيح الفراغات</button>')+'</section>'}
function matchingPanel(){const items=active.data.matchPairs||[];if(!items.length)return "";return '<section class="rv-card" style="margin-bottom:14px"><div class="rv-card-h"><div><h3>نشاط المطابقة</h3><p>اختر من القائمة ما يناسب كل عنصر.</p></div></div>'+items.map((x,i)=>'<div class="rv-match"><b>'+esc(x.left)+'</b><select aria-label="مطابقة '+esc(x.left)+'" onchange="revisionMatchInput('+i+',this.value)" '+(matchChecked?'disabled':'')+'><option value="">اختر المطابقة</option>'+matchOrder.map(j=>'<option value="'+j+'" '+(String(matchAnswers[i]??'')===String(j)?'selected':'')+'>'+esc(items[j].right)+'</option>').join('')+'</select>'+(matchChecked?'<span class="rv-tag '+(Number(matchAnswers[i])===i?'good':'')+'">'+(Number(matchAnswers[i])===i?'صحيح':'الصواب: '+esc(x.right))+'</span>':'')+'</div>').join('')+(matchChecked?'<span class="rv-tag good">اكتمل التصحيح</span>':'<button class="rv-btn solid" style="margin-top:12px" onclick="revisionCheckMatching()">تصحيح المطابقة</button>')+'</section>'}
window.revisionBlankInput=(i,v)=>{blankAnswers[i]=v;save()};
window.revisionCheckBlanks=()=>{blankChecked=true;render()};
window.revisionMatchInput=(i,v)=>{matchAnswers[i]=v;save()};
window.revisionCheckMatching=()=>{matchChecked=true;render()};

window.revisionAnswer=(i,j)=>{if(answers[i]!==undefined)return;answers[i]=j;render()};
window.revisionFlip=()=>{flashSide=!flashSide;render()};
window.revisionNextCard=()=>{flashIndex=(flashIndex+1)%active.data.flashcards.length;flashSide=false;render()};
window.revisionPrevCard=()=>{flashIndex=(flashIndex-1+active.data.flashcards.length)%active.data.flashcards.length;flashSide=false;render()};
window.revisionBack=()=>{page="revision";render()};
window.revisionSaveAttempt=function(){if(!active)return;const qs=active.data.questions,correct=qs.filter((q,i)=>answers[i]===q.correctIndex).length,h=history();h.push({id:active.id,title:active.title,subject:active.subject,created:active.created,score:correct,total:qs.length,percent:Math.round(correct/qs.length*100),weak:qs.filter((q,i)=>answers[i]!==q.correctIndex).map(q=>q.topic)});try{localStorage.setItem("midad_revision_history",JSON.stringify(h.slice(-100)))}catch(_){}toast("حُفظت نتيجة المراجعة على هذا الجهاز.");revisionShowHistory()};
window.revisionShowHistory=function(){const h=history().reverse(),body=h.length?h.map(x=>'<div class="rv-hist"><div><b>'+esc(x.title)+'</b><small>'+new Date(x.created).toLocaleDateString("ar-DZ")+' · '+esc(x.subject||"")+'</small></div><span class="rv-tag '+(x.percent>=70?"good":"")+'">'+x.percent+'% ('+x.score+'/'+x.total+')</span></div>').join(""):'<div class="rv-empty"><strong>لا توجد محاولات محفوظة</strong><br>أكمل اختباراً واحفظ نتيجته لتظهر هنا.</div>';openModal("سجل المراجعة","نتائج محفوظة محلياً على هذا الجهاز.",body+'<div class="modal-actions"><button class="btn light" onclick="closeModal()">إغلاق</button></div>',true)};
window.revisionOpenSaved=function(id,dash){
  ensureLoaded();save();const s=readStore(),e=s.list.find(x=>x&&x.rev&&x.rev.id===id);if(!e){toast("تعذر العثور على المراجعة المحفوظة.");return}
  s.cur=id;writeStore(s);applyEntry(e);
  if(dash){window.revisionPlayDash("mine");page="revision";render();return}
  page="revision-result";render();window.scrollTo({top:0,behavior:"smooth"});
};
window.revisionDeleteSaved=function(id){
  ensureLoaded();if(!window.confirm("حذف هذه المراجعة المحفوظة نهائياً؟"))return;
  const s=readStore();s.list=s.list.filter(x=>!(x&&x.rev&&x.rev.id===id));
  if(active&&active.id===id){const n=s.list[0];if(n){s.cur=n.rev.id;applyEntry(n)}else{s.cur="";active=null;resetState()}}
  writeStore(s);page="revision";render();toast("حُذفت المراجعة.");
};
const oldRender=window.render,oldNavigate=window.navigate;
window.revisionPage=revisionPage;
window.render=function(){if(page==="revision"||page==="revision-result"){document.getElementById("main").innerHTML=page==="revision"?revisionPage():resultPage();if(page==="revision-result")save();document.querySelectorAll("[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page==="revision"));if($("teacherName"))$("teacherName").textContent=db?.teacher||"الأستاذ";if($("avatar"))$("avatar").textContent=(db?.teacher||"أ").trim().charAt(0)}else oldRender()};
window.navigate=function(p){if(p==="revision"){page="revision";render();window.scrollTo({top:0,behavior:"smooth"})}else oldNavigate(p)};
function addNav(root,mobile){if(!root||root.querySelector('[data-page="revision"]'))return;const b=document.createElement("button");b.dataset.page="revision";b.innerHTML=mobile?'<span>▤</span>مراجعة':'<span class="ni">▤</span>مساعد المراجعة';b.onclick=()=>navigate("revision");if(mobile){const a=root.querySelector('[data-page="activities"]');root.insertBefore(b,a||null)}else{const a=root.querySelector('[data-page="assessments"]');(a||root.lastElementChild)?.insertAdjacentElement("afterend",b)}}
addNav(document.querySelector(".sidebar .nav:nth-of-type(3)"),false);addNav(document.querySelector(".mobile-nav"),true);
})();
