/* مِداد — تسليم الأنشطة + الإعلانات والتصويت والتعليقات + عرض ملفات التوقيت/البرنامج */
(function(){
"use strict";
const API="/api/student-action",LK="midad_local_actions",MAXF=4*1024*1024,SRV_DATA=900000,SHRINK_AT=640000;
const $=s=>document.querySelector(s),E=v=>esc(v==null?"":String(v)),stu=()=>document.body.classList.contains("student-mode");
const day=d=>d?new Date(d).toLocaleDateString("ar-DZ"):"";
const isImg=f=>/^image\//.test(f.type||"")||/\.(png|jpe?g|webp|gif)$/i.test(f.name||"");
const ICON='<svg viewBox="0 0 24 24"><path d="M3 11v2a1 1 0 0 0 1 1h3l7 4V6L7 10H4a1 1 0 0 0-1 1z"/><path d="M17.5 8.5a5 5 0 0 1 0 7"/></svg>';
let lastPull=0,pulling=null,code="",remote=[],srvAnn=[],srvOk=false,srvSched=null,srvErr="",srvGarden=null;
/* رمز الطالب: قد يضيع عند استعادة الجلسة أو الدخول بالبصمة/Google فيبقى كل شيء فارغاً، لذا نستنتجه من أكثر من مصدر */
const guessCode=()=>{
 const i=$("#studentLoginCode"),v=i&&String(i.value||"").replace(/\D/g,"");if(/^\d{6}$/.test(v||""))return v;
 for(const S of [sessionStorage,localStorage]){try{for(let n=0;n<S.length;n++){const k=S.key(n)||"";
  if(!/student|portal|code/i.test(k)||/^midad_(local_actions|pk|sched)/.test(k))continue;
  const raw=S.getItem(k)||"",m=raw.match(/^\s*"?(\d{6})"?\s*$/)||raw.match(/"studentCode"\s*:\s*"(\d{6})"/)||raw.match(/"code"\s*:\s*"(\d{6})"/);if(m)return m[1]}}catch(e){}}
 return"";
};
const getCode=()=>code||(stu()?(code=guessCode()):"");
window.midadSetStudentCode=c=>{code=String(c||"").replace(/\D/g,"");srvOk=false};
window.midadGetStudentCode=getCode;
const loc=()=>{try{return JSON.parse(localStorage.getItem(LK)||"[]")}catch(e){return[]}};
const kOf=a=>a.type==="comment"?a.id:a.type+":"+a.studentId+":"+a.refId;
const all=()=>{const m=new Map();remote.concat(loc()).forEach(a=>m.set(a.k,a));return[...m.values()].sort((a,b)=>(a.created||"").localeCompare(b.created||""))};
const of=(t,r)=>all().filter(a=>a.type===t&&a.refId===r);
const me=()=>{const c=getCode();return c?(db.students||[]).find(s=>String(s.studentCode)===c):null};
const tasksOf=st=>(db.activities||[]).filter(x=>x.kind==="task"&&x.published!==false&&x.assignment&&((x.assignment.scope==="student"&&x.assignment.studentId===st.id)||(x.assignment.scope!=="student"&&x.assignment.classId===st.classId))).sort((a,b)=>(b.created||"").localeCompare(a.created||""));
const tok=async()=>(await window.midadSupabase.auth.getSession()).data.session.access_token;

/* ===== النقل ===== */
async function pull(){
 if(pulling)return pulling;
 return pulling=pull0().finally(()=>{pulling=null;lastPull=Date.now()});
}
async function pull0(){
 try{
  let r;
  if(stu()){const c=getCode();if(!c)return;r=await fetch(API+"?code="+c,{cache:"no-store"})}
  else r=await fetch(API,{headers:{Authorization:"Bearer "+await tok()},cache:"no-store"});
  if(r.ok){const j=await r.json();remote=j.actions||[];if(stu()){srvAnn=j.announcements||[];srvSched=j.schedule||null;srvGarden=j.garden||null;srvOk=true;srvErr=""}}
  else if(stu()){const p=await r.json().catch(()=>({}));srvErr=p.error||("خطأ "+r.status)}
 }catch(e){if(stu())srvErr="تعذر الاتصال بالخادم"}
}
async function send(a){
 a.k=kOf(a);
 try{
  const r=await fetch(API,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code:getCode(),action:a})});
  if(r.ok){const j=await r.json(),x=j.action||a;remote=remote.filter(y=>y.k!==x.k);remote.push(x);return true}
  if(r.status!==404&&r.status<500){const p=await r.json().catch(()=>({}));toast(p.error||"رُفض الطلب.");return false}
 }catch(e){}
 const l=loc().filter(x=>x.k!==a.k);l.push(a);
 try{localStorage.setItem(LK,JSON.stringify(l))}catch(e){toast("الملف كبير جداً للحفظ على هذا الجهاز.");return false}
 toast("تعذر الاتصال بالخادم: حُفظ على هذا الجهاز فقط ولن يصل إلى الأستاذ.");return true;
}
async function publish(op,a,quiet){
 try{
  const item=op==="delete"?{id:a.id}:{id:a.id,classId:a.classId,kind:a.kind,title:a.title,body:a.body,options:a.options,commentsOpen:a.commentsOpen,attachment:a.attachment||null,created:a.scheduledAt||a.created,topic:a.topic||"",scheduledAt:a.scheduledAt||"",audience:a.audience||[],questions:a.questions||[],audio:a.audio||null};
  const r=await fetch(API,{method:"POST",headers:{"content-type":"application/json",Authorization:"Bearer "+await tok()},body:JSON.stringify({announce:{op,item}})});
  if(r.ok)return true;
  const p=await r.json().catch(()=>({}));if(!quiet)toast((p.error||"تعذر النشر")+" — لم يصل إلى الطلبة.");return false;
 }catch(e){if(!quiet)toast("تعذر الاتصال بالخادم: الإعلان محفوظ لديك ولم يصل إلى الطلبة بعد.");return false}
}
async function pub(a,quiet){const ok=await publish("upsert",a,quiet);if(a.published!==ok){a.published=ok;save()}return ok}
async function syncPending(){for(const a of (db.announcements||[]).filter(x=>x.published!==true&&!x.draft))await pub(a,true)}

/* ===== مرفقات ===== */
function attHtml(at,small){
 if(!at)return"";
 const src=at.url||at.data||"";
 if(src&&isImg(at))return '<a href="'+E(src)+'" target="_blank" rel="noopener"><img src="'+E(src)+'" alt="'+E(at.name||"")+'" style="max-width:100%;'+(small?"max-height:140px;":"")+'border-radius:12px;margin:8px 0;border:1px solid var(--line)"></a>';
 let h="";
 if(src)h+='<a class="btn light small" target="_blank" rel="noopener" href="'+E(src)+'" download="'+E(at.name||"file")+'">تحميل: '+E(at.name||"ملف")+'</a> ';
 if(at.link)h+='<a class="btn light small" target="_blank" rel="noopener" href="'+E(at.link)+'">فتح الرابط ↗</a>';
 return '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:8px 0">'+h+'</div>';
}

/* ===== واجهة الطالب ===== */
const tile='<button class="student-home-tile tile-announce" onclick="midadOpenAnn(\'stream\')"><span class="student-tile-icon"><svg viewBox="0 0 48 48"><path d="M8 20v8a2 2 0 0 0 2 2h6l14 8V10l-14 8h-6a2 2 0 0 0-2 2z"/><path d="M37 17a9 9 0 0 1 0 14"/></svg></span><strong>الإعلانات</strong><small>إعلانات الأستاذ وأسئلته ومواده</small></button>';
const tile2='<button class="student-home-tile tile-portfolio" onclick="midadOpenAnn(\'portfolio\')"><span class="student-tile-icon"><svg viewBox="0 0 48 48"><path d="M24 8l4.6 9.4L39 19l-7.5 7.3 1.8 10.4L24 31.6l-9.3 5.1 1.8-10.4L9 19l10.4-1.6z"/></svg></span><strong>ملف إنجازي</strong><small>أعمالي ونقاطي وتطوري</small></button>';
const css=document.createElement("style");
css.textContent="@keyframes mdIn{from{opacity:0;transform:translateY(16px) scale(.96)}to{opacity:1;transform:none}}@keyframes mdFade{from{opacity:0}to{opacity:1}}.mdreveal{animation:mdIn .7s cubic-bezier(.2,.8,.2,1) both}@media(prefers-reduced-motion:reduce){.mdreveal{animation:none}}body.student-mode .tile-announce .student-tile-icon{background:#f3e8e4;color:#a46e65}.mdvote{justify-content:space-between!important;width:100%}.mobile-nav button svg{width:21px;height:21px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}@media(max-width:760px){.mobile-nav{grid-auto-flow:column!important;grid-template-columns:none!important;grid-auto-columns:minmax(0,1fr)!important}.mobile-nav button{font-size:9px!important}}";
css.textContent+="body.student-mode .tile-portfolio .student-tile-icon{background:#f6ecd2;color:#a58a3a}.tile-announce{position:relative}.mdbadge{position:absolute;top:8px;left:8px;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:#d94a4a;color:#fff;font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center}";
css.textContent+=".student-detail-shell.mdwait>*:not(.student-detail-actions){display:none!important}.student-detail-shell.mdwait::after{content:\"جارٍ تحميل التوقيت…\";display:block;text-align:center;padding:36px 0;color:var(--muted)}";
css.textContent+="html body.student-mode.md-ready #main .student-detail-shell article,html body.student-mode.md-ready #main .student-detail-shell .card,html body.student-mode.md-ready #main .student-detail-shell .empty,html body.student-mode.md-ready #main .student-detail-shell .student-task-card,html body.student-mode #main .student-detail-shell .mdreveal{animation:none!important}html body.student-mode #main .student-detail-shell .student-task-card:hover{transform:none!important}.mdsub.mddone{color:#2f7d4f!important;border-color:#a9d3b8!important;background:#eaf6ee!important}";
document.head.appendChild(css);
const when=a=>a.scheduledAt||a.created||"";
const annsFor=st=>{
 const now=new Date().toISOString();
 const base=srvOk?srvAnn:(db.announcements||[]).filter(a=>a.classId===st.classId&&!a.draft&&(!a.scheduledAt||a.scheduledAt<=now)&&(!(a.audience&&a.audience.length)||a.audience.includes(st.id)));
 return base.slice().sort((a,b)=>when(b).localeCompare(when(a)));
};
let curTopic="";
const KL={notice:"إعلان",poll:"تصويت",question:"سؤال",material:"مادة",quiz:"اختبار"},KC={notice:"",poll:"blue",question:"rose",material:"green",quiz:"blue"};
window.midadTopic=function(t){curTopic=t||"";const b=$("#annBox"),st=me();if(b&&st)b.innerHTML=annHtml(st)};
function quizPost(st,a){
 const qs=a.questions||[],r=of("quiz",a.id).find(x=>x.studentId===st.id),d=r&&r.data||null;
 const head='<span class="pill blue">اختبار</span> '+(a.topic?'<span class="pill">'+E(a.topic)+'</span> ':"")+(d&&d.total?'<span class="pill green">نتيجتك: '+d.score+' / '+d.total+'</span> ':"")+'<small class="muted">'+day(when(a))+'</small><h3 style="margin:8px 0">'+E(a.title)+'</h3>'+(a.body?'<p style="white-space:pre-wrap;line-height:1.9">'+E(a.body)+'</p>':"")+attHtml(a.attachment)+audioHtml(a.audio);
 const box="padding:6px 10px;margin-top:4px;border-radius:10px;border:1px solid var(--line);";
 const body=d&&d.key?qs.map((x,i)=>'<div style="margin:10px 0"><b>'+(i+1)+'. '+E(x.q)+'</b>'+x.options.map((o,j)=>{const ok=j===d.key[i],mine=j===(d.answers||[])[i];return '<div style="'+box+(ok?"background:rgba(60,160,90,.18);":(mine?"background:rgba(220,80,80,.18);":""))+'">'+E(o)+(ok?" ✓":(mine?" ✗":""))+'</div>'}).join("")+'</div>').join(""):
  qs.map((x,i)=>'<div style="margin:10px 0"><b>'+(i+1)+'. '+E(x.q)+'</b>'+x.options.map((o,j)=>'<label style="display:flex;gap:8px;align-items:center;'+box+'"><input type="radio" style="width:auto" name="qz_'+a.id+'_'+i+'" value="'+j+'"> '+E(o)+'</label>').join("")+'</div>').join("")+'<button class="btn primary" onclick="midadQuizSend(\''+a.id+'\')">إرسال الإجابات</button><small class="muted" style="display:block;margin-top:6px">يمكنك الإجابة مرة واحدة فقط.</small>';
 return '<article class="card" id="post_'+a.id+'" style="margin-bottom:14px">'+head+body+'</article>';
}
window.midadQuizSend=async function(aid){
 const st=me();if(!st)return;const a=annsFor(st).find(x=>x.id===aid);if(!a)return;
 const answers=(a.questions||[]).map((_,i)=>{const c=document.querySelector('input[name="qz_'+aid+'_'+i+'"]:checked');return c?+c.value:-1});
 if(answers.includes(-1)){toast("أجب عن كل الأسئلة قبل الإرسال.");return}
 try{
  const r=await fetch(API,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({code:getCode(),action:{type:"quiz",refId:aid,data:{answers}}})});
  const j=await r.json().catch(()=>({}));
  if(r.ok&&j.action){remote=remote.filter(y=>y.k!==j.action.k);remote.push(j.action);draw();toast("صُحّح اختبارك: "+j.action.data.score+" من "+j.action.data.total)}
  else toast(j.error||"تعذر إرسال الإجابات.");
 }catch(e){toast("تعذر الاتصال بالخادم. أعد المحاولة.")}
};
function postHtml(st,a){
 if(a.kind==="quiz")return quizPost(st,a);
 const votes=of("vote",a.id),mine=votes.find(v=>v.studentId===st.id),cm=of("comment",a.id),q=a.kind==="question";
 const poll=a.kind==="poll"?'<div style="display:grid;gap:8px;margin:12px 0">'+(a.options||[]).map(o=>{const n=votes.filter(v=>v.data.optionId===o.id).length,p=votes.length?Math.round(n*100/votes.length):0;return '<button class="btn mdvote '+(mine&&mine.data.optionId===o.id?"primary":"light")+'" onclick="midadVote(\''+a.id+'\',\''+o.id+'\')"><span>'+E(o.text)+'</span><b>'+n+' · '+p+'%</b></button>'}).join("")+'<small class="muted">'+votes.length+' صوت'+(mine?" · يمكنك تغيير صوتك":"")+'</small></div>':"";
 const cbox=a.commentsOpen===false?'<p class="muted" style="font-size:12px;margin:8px 0 0">التعليقات مغلقة لهذا المنشور.</p>':'<div style="display:flex;gap:8px;margin-top:8px;align-items:center;max-width:100%"><input class="field-search" style="flex:1 1 auto;min-width:0;width:auto" id="cm_'+a.id+'" maxlength="500" placeholder="'+(q?"اكتب إجابتك...":"اكتب تعليقاً...")+'"><button class="btn primary small" style="flex:none" onclick="midadComment(\''+a.id+'\')">'+(q?"أجب":"إرسال")+'</button></div>';
 return '<article class="card" style="margin-bottom:14px"><span class="pill '+(KC[a.kind]||"")+'">'+(KL[a.kind]||"إعلان")+'</span> '+(a.topic?'<span class="pill">'+E(a.topic)+'</span> ':"")+'<small class="muted">'+day(when(a))+'</small><h3 style="margin:8px 0">'+E(a.title)+'</h3>'+(a.body?'<p style="white-space:pre-wrap;line-height:1.9">'+E(a.body)+'</p>':"")+attHtml(a.attachment)+audioHtml(a.audio)+poll+cm.map(c=>'<p style="padding:8px 0;border-top:1px solid var(--line);margin:0"><b>'+E(c.studentName)+':</b> '+E(c.data.text)+'</p>').join("")+cbox+'</article>';
}
function taskCard(st,t){
 const s=of("submission",t.id).find(x=>x.studentId===st.id),d=t.description||t.instructions||t.body||"",fb=of("feedback",t.id).find(x=>x.studentId===st.id);
 return '<article class="card" style="margin-bottom:14px"><span class="pill rose">'+(t.category==="استجواب"?"استجواب":"واجب")+'</span> <small class="muted">'+day(t.created)+'</small>'+(t.dueDate?' <span class="pill">آخر أجل: '+E(t.dueDate)+'</span>':"")+'<h3 style="margin:8px 0">'+E(t.title||t.category)+'</h3>'+(d?'<p style="white-space:pre-wrap;line-height:1.9">'+E(d)+'</p>':"")+(fb?'<div style="margin:10px 0;padding:10px 12px;border-radius:12px;background:var(--line)"><b>ملاحظة الأستاذ'+(fb.data.score!=null?" · "+E(fb.data.score)+" / "+E(fb.data.max):"")+'</b>'+(fb.data.note?'<p style="margin:6px 0 0;white-space:pre-wrap;line-height:1.8">'+E(fb.data.note)+'</p>':"")+audioHtml(fb.data.audio)+'</div>':"")+'<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="pill '+(fb?"green":(s?"blue":""))+'">'+(fb?"أُرجع إليك":(s?"سُلّم":"لم يُسلَّم بعد"))+'</span><button class="btn secondary small" onclick="midadSubmitOpen(\''+t.id+'\')">'+(t.category==="استجواب"?(s?"تعديل الإجابة":"أجب الآن"):(s?"إعادة التسليم":"تسليم"))+'</button></div></article>';
}
/* ساحة موحّدة: الإعلانات والمواد والأسئلة والتصويت والواجبات في خلاصة واحدة مرتبة بالزمن */
/* ===== المطلوب مني + المستجدات ===== */
const dueInfo=d=>{
 if(!d)return null;const t0=new Date();t0.setHours(0,0,0,0);
 const n=Math.round((new Date(d+"T00:00:00")-t0)/864e5);
 if(isNaN(n))return null;
 return n<0?{n,txt:"متأخر "+(-n)+(-n===1?" يوم":" أيام"),c:"rose"}:n===0?{n,txt:"اليوم",c:"rose"}:n===1?{n,txt:"غداً",c:"blue"}:{n,txt:"بعد "+n+" أيام",c:""};
};
window.midadGoto=function(id){const e=document.getElementById("post_"+id);if(e)e.scrollIntoView({behavior:"smooth",block:"start"})};
window.midadNotifyOn=function(){try{Notification.requestPermission().then(()=>{const b=$("#annBox"),st=me();if(b&&st)b.innerHTML=annHtml(st)})}catch(e){toast("المتصفح لا يدعم التنبيهات.")}};
function todoItems(st){
 const subDone=id=>of("submission",id).some(x=>x.studentId===st.id);
 const a=tasksOf(st).filter(t=>!subDone(t.id)).map(t=>({id:t.id,kind:"واجب",title:t.title||t.category||"واجب",due:t.dueDate||"",t:t.created||"",go:"midadSubmitOpen('"+t.id+"')",btn:isTyped(t)?"ابدأ":"تسليم"}));
 const q=annsFor(st).filter(x=>x.kind==="quiz"&&!of("quiz",x.id).some(r=>r.studentId===st.id)).map(x=>({id:x.id,kind:"اختبار",title:x.title,due:"",t:when(x),go:"midadGoto('"+x.id+"')",btn:"ابدأ"}));
 return a.concat(q).sort((x,y)=>(x.due&&y.due)?x.due.localeCompare(y.due):x.due?-1:y.due?1:y.t.localeCompare(x.t));
}
function todoHtml(st){
 const L=todoItems(st),canN=typeof Notification!=="undefined"&&Notification.permission==="default";
 const nb=canN?'<button class="btn light small" onclick="midadNotifyOn()">🔔 فعّل التنبيهات</button>':"";
 if(!L.length)return '<section class="card" style="margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><b>المطلوب مني</b><span class="muted" style="font-size:13px">لا يوجد شيء مطلوب منك الآن، أحسنت.</span>'+nb+'</section>';
 return '<section class="card" style="margin-bottom:14px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><h3 style="margin:0">المطلوب مني ('+L.length+')</h3>'+nb+'</div>'+L.map(x=>{const di=dueInfo(x.due);return '<div style="display:flex;justify-content:space-between;align-items:center;gap:8px;padding:10px 0;border-top:1px solid var(--line)"><div style="min-width:0"><span class="pill '+(x.kind==="اختبار"?"blue":"rose")+'">'+x.kind+'</span> '+(di?'<span class="pill '+di.c+'">'+di.txt+'</span>':"")+'<div style="margin-top:4px;font-weight:600">'+E(x.title)+'</div></div><button class="btn secondary small" style="flex:none" onclick="'+x.go+'">'+x.btn+'</button></div>'}).join("")+'</section>';
}
const seenKey=()=>"midad_seen_"+((me()||{}).id||"");
const seenAt=()=>{try{return localStorage.getItem(seenKey())||""}catch(e){return""}};
const markSeen=()=>{try{localStorage.setItem(seenKey(),new Date().toISOString())}catch(e){}};
let lastBadge=0,notified=new Set(),firstTick=true;
function badge(n){
 lastBadge=n;
 document.querySelectorAll(".tile-announce").forEach(t=>{let b=t.querySelector(".mdbadge");if(!n){if(b)b.remove();return}if(!b){b=document.createElement("span");b.className="mdbadge";t.appendChild(b)}b.textContent=n>99?"99+":n});
 document.title=(n?"("+n+") ":"")+document.title.replace(/^\(\d+\)\s*/,"");
}
function news(st){
 const s=seenAt();if(!s)return[];
 return annsFor(st).filter(a=>when(a)>s).map(a=>({id:a.id,t:(KL[a.kind]||"إعلان")+" جديد: "+a.title}))
  .concat(all().filter(a=>a.type==="feedback"&&a.studentId===st.id&&(a.created||"")>s).map(a=>({id:a.k,t:"أُرجع إليك تسليمك مع ملاحظة"})))
  .concat(tasksOf(st).filter(t=>(t.created||"")>s).map(t=>({id:t.id,t:"واجب جديد: "+(t.title||t.category||"")})));
}
async function notify(list){
 const text=list.length===1?list[0].t:"لديك "+list.length+" مستجدات في ساحة القسم";
 toast(text);try{navigator.vibrate&&navigator.vibrate([300,120,300])}catch(e){}
 try{
  if(typeof Notification==="undefined"||Notification.permission!=="granted")return;
  const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();
  if(reg&&reg.showNotification)reg.showNotification("مِداد",{body:text,dir:"rtl",lang:"ar"});else new Notification("مِداد",{body:text,dir:"rtl",lang:"ar"});
 }catch(e){}
}
async function tick(){
 if(!stu()||!getCode())return;
 await pull();const st=me();if(!st)return;
 const ahl=$("#annHomeList");if(ahl){setHtml(ahl,homeAnn(st));markSeen()}
 if(!seenAt()){markSeen();return}
 const ab=$("#actBox");
 if(ab){const busyA=ab.contains(document.activeElement)||[...ab.querySelectorAll("input")].some(i=>(i.type==="radio"?i.checked:i.value));if(!busyA)setHtml(ab,actHtml(st));markSubs()}
 const box=$("#annBox");
 if(box){
  const busy=box.contains(document.activeElement)||[...box.querySelectorAll("input")].some(i=>(i.type==="radio"?i.checked:i.value));
  if(!busy)setHtml(box,annHtml(st));
  markSeen();badge(0);return;
 }
 const n=news(st);badge(n.length);
 const fresh=n.filter(x=>!notified.has(x.id));fresh.forEach(x=>notified.add(x.id));
 if(firstTick){firstTick=false;return}
 if(fresh.length)notify(fresh);
}
/* ===== ملف الإنجاز (الطالب) ===== */
let viewMode="stream";
const setHtml=(el,h)=>{if(!el||el.__h===h)return false;el.__h=h;el.innerHTML=h;return true};
const actHtml=st=>{
 const qz=annsFor(st).filter(a=>a.kind==="quiz");
 return (qz.length?'<h3 style="margin:16px 0 8px">الاختبارات</h3>'+qz.map(a=>quizPost(st,a)).join(""):"");
};
const redraw=()=>{const b=$("#annBox"),st=me();if(!st)return;if(b)setHtml(b,annHtml(st));const c=$("#actBox");if(c)setHtml(c,actHtml(st));markSubs()};
/* حالة زر التسليم في بطاقات الأنشطة: تسليم ← ✓ تم التسليم */
function markSubs(){
 const st=me();if(!st)return;const cards=document.querySelectorAll("#main .student-task-card");if(!cards.length)return;
 const ts=tasksOf(st);
 cards.forEach((c,i)=>{
  const t=ts[i],box=c.querySelector(".item-actions");if(!t||!box)return;
  const sub=of("submission",t.id).some(x=>x.studentId===st.id),fb=of("feedback",t.id).some(x=>x.studentId===st.id);
  let b=box.querySelector(".mdsub");
  if(!b){b=document.createElement("button");b.className="btn small mdsub";b.setAttribute("onclick","midadSubmitOpen('"+t.id+"')");box.appendChild(b)}
  const q=t.category==="استجواب",ty=isTyped(t),label=fb?(ty?"✓ عرض نتيجتي":"✓ أُرجع إليك"):sub?(ty?"✓ تم التسليم":q?"✓ تمت الإجابة":"✓ تم التسليم"):(ty?"ابدأ الإجابة":q?"أجب الآن":"تسليم"),cls="btn small mdsub "+(sub||fb?"light mddone":"secondary");
  if(b.textContent!==label)b.textContent=label;if(b.className!==cls)b.className=cls;
 });
}
const draw=redraw;
window.midadView=function(m){viewMode=m;const h=$("#main .page-head h1");if(h)h.textContent="الإعلانات";redraw()};
/* ===== إعلانات الأستاذ في الصفحة الرئيسية: الأحدث مميز ===== */
function dayLabel(d){
 if(!d)return"";const t=new Date(d);if(isNaN(t))return"";
 const a=new Date();a.setHours(0,0,0,0);const b=new Date(t);b.setHours(0,0,0,0);
 const n=Math.round((a-b)/864e5);
 return n<=0?"اليوم":n===1?"أمس":day(d);
}
function homeAnn(st){
 const list=annsFor(st).filter(a=>a.kind!=="quiz").slice(0,4);
 if(!list.length)return'<p class="muted student-ann-empty">'+(srvErr&&!srvOk?"تعذر تحميل الإعلانات: "+E(srvErr):"لا توجد إعلانات بعد. ستظهر هنا إعلانات الأستاذ.")+'</p>';
 return list.map((a,n)=>{
  const body=String(a.body||"").trim()||(a.kind==="poll"?"تصويت جديد من الأستاذ.":a.kind==="question"?"سؤال من الأستاذ.":a.kind==="material"?"مادة جديدة.":"");
  return '<button type="button" class="ann-item'+(n===0?" latest":"")+'" onclick="midadOpenAnn()"><span class="ann-top"><b>'+E(a.title||KL[a.kind]||"إعلان")+'</b><small>'+E(dayLabel(when(a)))+'</small></span>'+(body?'<span class="ann-body">'+E(body.slice(0,220))+'</span>':"")+'</button>';
 }).join("");
}
window.midadOpenAnn=function(m){viewMode="stream";window.midadStudentTab("announcements")};
const favKey=()=>"midad_fav_"+((me()||{}).id||"");
const favs=()=>{try{return JSON.parse(localStorage.getItem(favKey())||"[]")}catch(e){return[]}};
window.midadFav=function(k){let f=favs();f=f.includes(k)?f.filter(x=>x!==k):f.concat(k);try{localStorage.setItem(favKey(),JSON.stringify(f))}catch(e){}redraw()};
function portItems(st){
 const fbBy={};all().filter(a=>a.type==="feedback"&&a.studentId===st.id).forEach(a=>{fbBy[a.refId]=a});
 const subs=all().filter(a=>a.type==="submission"&&a.studentId===st.id).map(s=>{
  const t=(db.activities||[]).find(x=>x.id===s.refId),f=fbBy[s.refId];
  return{key:"s:"+s.refId,kind:"واجب",title:t?(t.title||t.category||"واجب"):"واجب",t:s.created||"",data:s.data||{},fb:f?f.data:null,pct:f&&f.data.score!=null&&f.data.max?Math.round(f.data.score*100/f.data.max):null};
 });
 const qz=all().filter(a=>a.type==="quiz"&&a.studentId===st.id&&a.data&&a.data.total).map(q=>{
  const a=annsFor(st).find(x=>x.id===q.refId);
  return{key:"q:"+q.refId,kind:"اختبار",title:a?a.title:"اختبار",t:q.created||"",quiz:q.data,pct:Math.round(q.data.score*100/q.data.total)};
 });
 return subs.concat(qz).sort((a,b)=>b.t.localeCompare(a.t));
}
function progChart(d){ /* d: من الأقدم إلى الأحدث؛ الأقدم على اليمين */
 const W=320,H=130,bw=W/d.length,bars=d.map((x,i)=>{const h=Math.max(3,x.pct*88/100),bx=W-(i+1)*bw+6,w=bw-12;return '<rect x="'+bx+'" y="'+(108-h)+'" width="'+w+'" height="'+h+'" rx="6" fill="#c9824f"/><text x="'+(bx+w/2)+'" y="'+(102-h)+'" text-anchor="middle" font-size="11" fill="currentColor">'+x.pct+'</text>'}).join("");
 return '<svg viewBox="0 0 '+W+' '+H+'" style="width:100%;max-width:420px;display:block;margin:8px auto"><line x1="0" y1="108" x2="'+W+'" y2="108" stroke="currentColor" opacity=".25"/>'+bars+'</svg>';
}
function workCard(x,on){
 let body="";
 if(x.quiz)body='<p style="margin:4px 0">نتيجتي: <b>'+x.quiz.score+' من '+x.quiz.total+'</b></p>';
 else{
  const d=x.data,f=d.file;
  body=(d.text?'<p style="white-space:pre-wrap;line-height:1.9;margin:6px 0">'+E(d.text)+'</p>':"")+audioHtml(d.audio)+
   (f&&f.data?(isImg(f)?'<img src="'+E(f.data)+'" alt="'+E(f.name||"")+'" style="max-width:100%;border-radius:12px;margin:6px 0;border:1px solid var(--line)">':'<span class="pill">'+E(f.name||"ملف")+'</span>'):"")+
   (x.fb?'<div style="margin-top:8px;padding:10px 12px;border-radius:12px;background:var(--line)"><b>ملاحظة الأستاذ'+(x.fb.score!=null?" · "+E(x.fb.score)+" / "+E(x.fb.max):"")+'</b>'+(x.fb.note?'<p style="margin:6px 0 0;white-space:pre-wrap;line-height:1.8">'+E(x.fb.note)+'</p>':"")+audioHtml(x.fb.audio)+'</div>':"");
 }
 return '<article class="card" style="margin-bottom:12px"><div style="display:flex;justify-content:space-between;gap:8px;align-items:flex-start"><div><span class="pill '+(x.quiz?"blue":"rose")+'">'+x.kind+'</span> '+(x.pct!=null?'<span class="pill green">'+x.pct+'%</span> ':"")+'<small class="muted">'+day(x.t)+'</small><h3 style="margin:6px 0">'+E(x.title)+'</h3></div><button class="btn light small" style="flex:none" data-k="'+E(x.key)+'" onclick="midadFav(this.dataset.k)" aria-label="أفخر بهذا العمل">'+(on?"★":"☆")+'</button></div>'+body+'</article>';
}

/* ===== التحفيز: شارات وسلاسل مواظبة وحديقة القسم ===== */
const dkey=iso=>{const d=new Date(iso);return isNaN(d)?"":d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
function activityDays(st){
 return new Set(all().filter(a=>a.studentId===st.id&&["submission","quiz","comment","vote"].includes(a.type)).map(a=>dkey(a.created)).filter(Boolean));
}
function streakOf(st){
 const days=activityDays(st),d=new Date();d.setHours(12,0,0,0);
 let cur=0;
 if(!days.has(dkey(d)))d.setDate(d.getDate()-1); /* لا تنكسر السلسلة قبل نهاية اليوم */
 while(days.has(dkey(d))){cur++;d.setDate(d.getDate()-1)}
 let best=0,run=0;const sorted=[...days].sort();
 sorted.forEach((k,i)=>{const p=sorted[i-1],ok=p&&Math.round((new Date(k+"T12:00:00")-new Date(p+"T12:00:00"))/864e5)===1;run=ok?run+1:1;if(run>best)best=run});
 return{cur,best};
}
function badgesOf(st,L){
 const sk=streakOf(st),mine=all().filter(a=>a.studentId===st.id),
  quizzes=mine.filter(a=>a.type==="quiz"&&a.data&&a.data.total),
  comments=mine.filter(a=>a.type==="comment").length,
  voice=mine.some(a=>a.type==="submission"&&a.data&&a.data.audio),
  fb=mine.some(a=>a.type==="feedback"),
  perfect=quizzes.some(q=>q.data.score===q.data.total),
  great=quizzes.some(q=>q.data.score*100/q.data.total>=90),
  best=Math.max(sk.best,sk.cur);
 return[
  {i:"🌱",t:"البداية",d:"أنجزت أول عمل",on:L.length>=1},
  {i:"🌿",t:"مجتهد",d:"أنجزت 5 أعمال",on:L.length>=5},
  {i:"🌳",t:"مثابر",d:"أنجزت 10 أعمال",on:L.length>=10},
  {i:"🔥",t:"ثلاثة أيام",d:"نشطت 3 أيام متتالية",on:best>=3},
  {i:"⚡",t:"أسبوع كامل",d:"نشطت 7 أيام متتالية",on:best>=7},
  {i:"⭐",t:"نتيجة ممتازة",d:"90٪ أو أكثر في اختبار",on:great},
  {i:"🏆",t:"العلامة الكاملة",d:"أجبت عن كل أسئلة اختبار بصواب",on:perfect},
  {i:"🎙",t:"صوتي مسموع",d:"سلّمت إجابة بصوتك",on:voice},
  {i:"💬",t:"مشارك",d:"شاركت في 3 نقاشات",on:comments>=3},
  {i:"💌",t:"وصلتني ملاحظة",d:"أرجع إليك الأستاذ عملاً",on:fb}
 ];
}
const GARDEN=[["🌰","بذرة تنتظر الماء"],["🌱","أنبتت أول ورقة"],["🌿","تنمو بسرعة"],["🪴","شجيرة جميلة"],["🌳","شجرة قوية"],["🌸","أزهرت حديقتنا"]];
function gardenHtml(){
 return""; /* حُذفت حديقة القسم */
 const g=srvGarden;if(!g||!g.students)return"";
 const goal=Math.max(3,g.students*2),pct=Math.min(1,g.week/goal),stage=Math.min(GARDEN.length-1,Math.floor(pct*(GARDEN.length-1)+(pct>=1?1:0))),[ic,tx]=GARDEN[stage];
 const left=Math.max(0,goal-g.week);
 return '<section class="card" style="margin-bottom:14px;text-align:center"><div style="font-size:64px;line-height:1.2" aria-hidden="true">'+ic+'</div><h3 style="margin:4px 0">حديقة القسم: '+tx+'</h3><div style="height:10px;background:var(--line);border-radius:9px;overflow:hidden;margin:10px auto;max-width:360px"><div style="height:100%;width:'+Math.round(pct*100)+'%;background:var(--green);border-radius:9px;transition:width .6s"></div></div><p class="muted" style="margin:0;font-size:13px;line-height:1.8">'+(left?"كل واجب أو اختبار يسلّمه أحدنا يسقي الحديقة. بقي "+(left===1?"إنجاز واحد":left===2?"إنجازان":left<=10?left+" إنجازات":left+" إنجازاً")+" هذا الأسبوع لتزهر.":"أزهرت الحديقة هذا الأسبوع بجهدنا جميعاً. شكراً لكم!")+'</p></section>';
}
function motiveHtml(st,L){
 const sk=streakOf(st),bs=badgesOf(st,L),got=bs.filter(b=>b.on).length;
 const streak='<div style="display:flex;align-items:center;gap:10px;margin-bottom:12px"><span style="font-size:34px" aria-hidden="true">'+(sk.cur?"🔥":"✨")+'</span><div><b style="font-size:17px">'+(sk.cur?"مواظب منذ "+sk.cur+(sk.cur===1?" يوم":sk.cur<=10?" أيام":" يوماً"):"ابدأ سلسلتك اليوم")+'</b><div class="muted" style="font-size:12px">'+(sk.best>1?"أطول سلسلة لك: "+sk.best+" أيام":"أنجز شيئاً اليوم لتبدأ السلسلة")+'</div></div></div>';
 const grid='<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:8px">'+bs.map(b=>'<div title="'+E(b.d)+'" style="text-align:center;padding:10px 4px;border-radius:14px;background:'+(b.on?"var(--line)":"transparent")+';border:1px dashed var(--line);'+(b.on?"":"opacity:.45;filter:grayscale(1)")+'"><div style="font-size:28px" aria-hidden="true">'+b.i+'</div><div style="font-size:12px;font-weight:700;margin-top:2px">'+E(b.t)+'</div><div class="muted" style="font-size:10px;line-height:1.5">'+E(b.d)+'</div></div>').join("")+'</div>';
 return gardenHtml()+'<section class="card" style="margin-bottom:14px">'+streak+'<h3 style="margin:0 0 8px">شاراتي ('+got+' من '+bs.length+')</h3>'+grid+'</section>';
}
function portHtml(st){
 const L=portItems(st),fv=favs(),sc=L.filter(x=>x.pct!=null),chron=sc.slice().reverse();
 const avg=sc.length?Math.round(sc.reduce((n,x)=>n+x.pct,0)/sc.length):null;
 const att=(db.attendance||[]).filter(a=>a.studentId===st.id),pres=att.filter(a=>a.status!=="غائب").length;
 const cls=((db.classes||[]).find(c=>c.id===st.classId)||{}).name||"";
 const stat=(v,l)=>'<div style="flex:1 1 80px;text-align:center;padding:12px 6px;border-radius:14px;background:var(--line)"><div style="font-size:24px;font-weight:800">'+v+'</div><small class="muted">'+l+'</small></div>';
 const head='<section class="card" style="margin-bottom:14px"><h3 style="margin:0 0 2px">'+E(st.name)+'</h3><small class="muted">'+E(cls)+'</small><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">'+stat(L.length,"عملاً مُنجزاً")+stat(avg!=null?avg+"%":"—","معدل نتائجي")+(att.length?stat(pres,"يوم حضور"):"")+stat(fv.filter(k=>L.some(x=>x.key===k)).length,"أفخر بها")+'</div></section>';
 let msg="كلما أنجزت أكثر ظهر تطورك هنا.";
 if(chron.length>=4){const h=Math.floor(chron.length/2),m=a=>a.reduce((n,x)=>n+x.pct,0)/a.length,dl=Math.round(m(chron.slice(h))-m(chron.slice(0,h)));msg=dl>0?"تحسّنت نتائجك بمقدار "+dl+" نقطة. استمر!":"كل محاولة تقرّبك أكثر. واصل!"}
 const prog='<section class="card" style="margin-bottom:14px"><h3 style="margin:0">تطوّري</h3>'+(chron.length?progChart(chron.slice(-10)):"")+'<p class="muted" style="text-align:center;margin:4px 0 0">'+msg+'</p></section>';
 if(!L.length)return head+motiveHtml(st,L)+prog+empty("لا أعمال بعد","ستظهر هنا واجباتك واختباراتك بعد تسليمها.");
 const fav=L.filter(x=>fv.includes(x.key)),rest=L.filter(x=>!fv.includes(x.key));
 return head+motiveHtml(st,L)+prog+(fav.length?'<h3 style="margin:16px 0 8px">★ أعمال أفخر بها</h3>'+fav.map(x=>workCard(x,true)).join(""):"")+'<h3 style="margin:16px 0 8px">أعمالي</h3>'+(rest.length?rest.map(x=>workCard(x,false)).join(""):'<p class="muted">كل أعمالك ضمن المفضلة.</p>');
}
function annHtml(st){return streamHtml(st)}
function streamHtml(st){
 const anns=annsFor(st).filter(a=>a.kind!=="quiz");
 let items=anns.map(a=>({t:when(a),topic:a.topic||"",h:()=>postHtml(st,a)}));
 const topics=[...new Set(anns.map(a=>a.topic).filter(Boolean))];
 if(curTopic&&!topics.includes(curTopic))curTopic="";
 if(curTopic)items=items.filter(x=>x.topic===curTopic);
 items.sort((a,b)=>b.t.localeCompare(a.t));
 const chips=topics.length?'<div style="display:flex;gap:8px;overflow-x:auto;padding:4px 0 12px">'+[""].concat(topics).map(t=>'<button class="btn '+(curTopic===t?"primary":"light")+' small" style="flex:none" data-t="'+E(t)+'" onclick="midadTopic(this.dataset.t)">'+(t?E(t):"الكل")+'</button>').join("")+'</div>':"";
 if(!items.length)return chips+(srvErr?'<p class="muted" style="font-size:12px;text-align:center">تعذر تحميل المنشورات: '+E(srvErr)+'</p>':"")+empty("لا توجد إعلانات","ستظهر هنا إعلانات الأستاذ.");
 return chips+items.map(x=>x.h()).join("");
}

async function annView(){
 const st=me();let shell=$(".student-detail-shell");
 if(!shell&&$("#main")){shell=document.createElement("div");shell.className="student-detail-shell";$("#main").appendChild(shell)}
 if(!st||!shell)return;
 if($("#annBox"))$("#annBox").remove();
 const h=$("#main .page-head h1");if(h)h.textContent="الإعلانات";
 const box=document.createElement("div");box.id="annBox";
 const act=shell.querySelector(".student-detail-actions");if(act)act.after(box);else shell.appendChild(box);
 setHtml(box,annHtml(st));await pull();draw();markSeen();badge(0);
}
window.midadVote=async function(aid,oid){const st=me();if(!st)return;if(await send({type:"vote",studentId:st.id,studentName:st.name,classId:st.classId,refId:aid,data:{optionId:oid},created:new Date().toISOString()}))draw()};
window.midadComment=async function(aid){
 const st=me(),i=$("#cm_"+aid),t=(i&&i.value||"").trim();if(!st||!t)return;
 if(await send({type:"comment",id:"c"+Date.now().toString(36)+Math.random().toString(36).slice(2,5),studentId:st.id,studentName:st.name,classId:st.classId,refId:aid,data:{text:t},created:new Date().toISOString()}))draw();
};
window.midadSubmitOpen=async function(tid){
 const st=me(),t=(db.activities||[]).find(x=>x.id===tid);if(!st||!t)return;
 await pull();const old=of("submission",tid).find(s=>s.studentId===st.id);
 REC.sub={ex:old&&old.data.audio||null};setTimeout(()=>renderRec("sub"),0);
 openModal("تسليم: "+E(t.title||t.category),t.dueDate?"آخر أجل: "+E(t.dueDate):"أرسل إجابتك إلى الأستاذ",
  (old?'<p class="pill green">سُلّم في '+day(old.created)+(old.data.file?" · "+E(old.data.file.name):"")+' — يمكنك إعادة التسليم لاستبداله.</p>':"")+
  '<div class="form-field full"><label>إجابتك (اختياري إن رفعت ملفاً)</label><textarea id="subText" rows="6">'+E(old?old.data.text:"")+'</textarea></div><div class="form-field full"><label>أو سجّل إجابتك بصوتك</label><div id="rec_sub"></div></div><div class="form-field full"><label>ملف (صورة أو PDF أو Word)</label><input id="subFile" type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"><small class="muted">الحد الأقصى 4 ميغابايت (تُضغط الصور تلقائياً).</small></div><div class="modal-actions"><button class="btn primary" id="subGo" onclick="midadSubmitGo(\''+tid+'\')">تسليم</button><button class="btn light" onclick="closeModal()">إلغاء</button></div>');
};
const shrinkImg=f=>new Promise((ok,no)=>{const u=URL.createObjectURL(f),im=new Image();im.onload=()=>{let sc=Math.min(1,1600/Math.max(im.naturalWidth,im.naturalHeight)),q=.8,out="";for(let k=0;k<10;k++){const c=document.createElement("canvas");c.width=Math.max(1,Math.round(im.naturalWidth*sc));c.height=Math.max(1,Math.round(im.naturalHeight*sc));const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);out=c.toDataURL("image/jpeg",q);if(out.length<=SRV_DATA-20000)break;if(q>.5)q-=.1;else sc*=.8}URL.revokeObjectURL(u);ok(out)};im.onerror=()=>{URL.revokeObjectURL(u);no()};im.src=u});
window.midadSubmitGo=async function(tid){
 const st=me(),text=($("#subText")?.value||"").trim(),f=$("#subFile")?.files?.[0],old=of("submission",tid).find(s=>s.studentId===st.id);
 const hasAud=!!(REC.sub&&(REC.sub.blob||(REC.sub.ex&&!REC.sub.removed)));
 if(!text&&!f&&!hasAud&&!(old&&old.data.file)){toast("اكتب إجابة أو سجّل صوتك أو ارفع ملفاً.");return}
 if(f&&f.size>MAXF){toast("الملف أكبر من 4 ميغابايت.");return}
 const b=$("#subGo");b.disabled=true;
 const audio=await packAudio("sub",null);if(audio===false){b.disabled=false;return}let file=old?old.data.file||null:null;
 if(f){const isImg=/^image\//.test(f.type);if(isImg&&f.size>SHRINK_AT){const d=await shrinkImg(f).catch(()=>null);file=d?{name:f.name.replace(/\.[^.]+$/,"")+".jpg",type:"image/jpeg",data:d}:null}else file=await new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok({name:f.name,type:f.type,data:r.result});r.onerror=no;r.readAsDataURL(f)}).catch(()=>null);if(!file){toast("تعذرت قراءة الملف.");b.disabled=false;return}if(file.data.length>SRV_DATA){toast("ملف PDF أو Word كبير على الخادم (الحد نحو 0.65 ميغابايت). أرسله كصورة أو قلّص حجمه.");b.disabled=false;return}}
 const ok=await send({type:"submission",studentId:st.id,studentName:st.name,classId:st.classId,refId:tid,data:{text,file,audio},created:new Date().toISOString()});
 b.disabled=false;if(ok){closeModal();toast("تم تسليم النشاط.");markSubs()}
};
/* ===== الاستجواب: الطالب يجيب داخل المنصة ويرسل مباشرة ===== */
const OSO=window.midadSubmitOpen;
window.midadSubmitOpen=async function(tid){
 const t=(db.activities||[]).find(x=>x.id===tid);
 if(isTyped(t))return window.midadActOpen(tid);
 if(!t||t.category!=="استجواب")return OSO.apply(this,arguments);
 const st=me();if(!st)return;await pull();
 const old=of("submission",tid).find(s=>s.studentId===st.id),qs=(t.generatedData&&t.generatedData.questions)||[],prev=(old&&old.data&&old.data.answers)||[];
 if(!qs.length){toast("لا توجد أسئلة في هذا الاستجواب بعد.");return}
 openModal("استجواب: "+E(t.title||t.category),t.dueDate?"آخر أجل: "+E(t.dueDate):"أجب عن الأسئلة ثم اضغط إرسال",
  (old?'<p class="pill green">أُرسلت إجابتك في '+day(old.created)+' — يمكنك تعديلها وإعادة الإرسال.</p>':"")+
  qs.map((q,i)=>'<div class="form-field full"><label><b>'+(i+1)+'.</b> '+E(q.question)+' <small class="muted">('+E(q.points)+' ن)</small></label><textarea id="intA'+i+'" rows="4" maxlength="3000" placeholder="اكتب إجابتك هنا">'+E(prev[i]||"")+'</textarea></div>').join("")+
  '<div class="modal-actions"><button class="btn primary" id="intGo" onclick="midadInterSend(\''+tid+'\')">إرسال الإجابات</button><button class="btn light" onclick="closeModal()">إلغاء</button></div>',true);
};
window.midadInterSend=async function(tid){
 const st=me(),t=(db.activities||[]).find(x=>x.id===tid);if(!st||!t)return;
 const qs=(t.generatedData&&t.generatedData.questions)||[],answers=qs.map((q,i)=>($("#intA"+i)?.value||"").trim());
 if(!answers.some(Boolean)){toast("اكتب إجابتك عن سؤال واحد على الأقل.");return}
 const empty=answers.filter(a=>!a).length;
 if(empty&&window.ui&&ui.confirm&&!await ui.confirm("لم تجب عن "+empty+(empty===1?" سؤال":" أسئلة")+". هل تريد الإرسال هكذا؟",{title:"إرسال الإجابات",okText:"أرسل"}))return;
 const text=qs.map((q,i)=>"س"+(i+1)+": "+q.question+"\nالإجابة: "+(answers[i]||"— لم يُجب —")).join("\n\n"),b=$("#intGo");if(b)b.disabled=true;
 const ok=await send({type:"submission",studentId:st.id,studentName:st.name,classId:st.classId,refId:tid,data:{text,answers,file:null,interrogation:true},created:new Date().toISOString()});
 if(b)b.disabled=false;if(ok){closeModal();toast("تم إرسال إجاباتك إلى الأستاذ.");markSubs()}
};
/* ===== الأنشطة التفاعلية: صح/خطأ · ربط بسهم · اختيار من متعدد · مختلط ===== */
const TYPED_T=["tf","mc","match","mixed"];
const isTyped=t=>!!t&&TYPED_T.includes(t.activityType);
const qTy=(t,q)=>["tf","mc","match","open"].includes(q&&q.type)?q.type:(["tf","mc","match"].includes(t&&t.activityType)?t.activityType:"open");
const ACTL={tf:"صح أو خطأ",match:"ربط بسهم",mc:"اختيار من متعدد",mixed:"مختلط"};
const QTL={tf:"صح أم خطأ؟",mc:"اختر الإجابة الصحيحة",match:"صِل بسهم",open:"أجب كتابةً"};
const MCOL=["#d9822b","#17806f","#5579a8","#806aa0","#b0643e","#4c8a5a","#a35f57","#7a8f2a"];
const nrm=s=>String(s==null?"":s).replace(/\s+/g," ").trim().toLowerCase();
let ACT=null;
function actMatchHtml(q,i){
 const m=ACT.ans[i],sel=ACT.sel[i];
 return '<div class="act-match" id="actm'+i+'"><svg class="act-lines" aria-hidden="true"></svg><div class="act-col">'+(q.left||[]).map((l,j)=>'<button type="button" class="act-it'+(sel===j?" sel":"")+(m[j]>=0?" done":"")+'" data-l="'+j+'" onclick="midadActPickL('+i+','+j+')"'+(m[j]>=0?' style="--c:'+MCOL[j%8]+'"':"")+'><span>'+E(l)+'</span><i class="act-dot"></i></button>').join("")+'</div><div class="act-col">'+(q.right||[]).map((r,k)=>{const u=m.indexOf(k);return '<button type="button" class="act-it'+(u>=0?" done":"")+'" data-r="'+k+'" onclick="midadActPickR('+i+','+k+')"'+(u>=0?' style="--c:'+MCOL[u%8]+'"':"")+'><i class="act-dot"></i><span>'+E(r)+'</span></button>'}).join("")+'</div></div><p class="muted act-hint">'+(sel!==undefined?"اختر الآن ما يناسبه من العمود الآخر.":"اضغط عنصراً ثم ما يناسبه ليُرسم السهم. اضغط عنصراً مربوطاً لتغيير ربطه.")+'</p>';
}
function actQBody(t,q,i){
 const ty=qTy(t,q),a=ACT.ans[i];
 if(ty==="tf")return '<div class="act-choices two"><button type="button" class="act-choice'+(a===true?" on":"")+'" onclick="midadActSet('+i+',true)">✓ صح</button><button type="button" class="act-choice'+(a===false?" on":"")+'" onclick="midadActSet('+i+',false)">✗ خطأ</button></div>';
 if(ty==="mc")return '<div class="act-choices">'+(q.options||[]).map((o,j)=>'<button type="button" class="act-choice'+(a===j?" on":"")+'" onclick="midadActSet('+i+','+j+')"><b>'+["أ","ب","ج","د","هـ"][j]+'</b><span>'+E(o)+'</span></button>').join("")+'</div>';
 if(ty==="match")return actMatchHtml(q,i);
 return '<textarea rows="4" maxlength="3000" placeholder="اكتب إجابتك هنا" oninput="midadActText('+i+',this.value)">'+E(a)+'</textarea>';
}
function actLines(i){
 const box=document.getElementById("actm"+i);if(!box||!ACT)return;
 const svg=box.querySelector("svg"),br=box.getBoundingClientRect(),m=ACT.ans[i];
 svg.setAttribute("width",br.width);svg.setAttribute("height",br.height);svg.setAttribute("viewBox","0 0 "+br.width+" "+br.height);
 let defs="",ln="";const used={};
 m.forEach((r,j)=>{
  if(r<0)return;const a=box.querySelector('[data-l="'+j+'"] .act-dot'),b=box.querySelector('[data-r="'+r+'"] .act-dot');if(!a||!b)return;
  const ra=a.getBoundingClientRect(),rb=b.getBoundingClientRect(),k=j%8,c=MCOL[k];
  const x1=ra.left+ra.width/2-br.left,y1=ra.top+ra.height/2-br.top,x2=rb.left+rb.width/2-br.left,y2=rb.top+rb.height/2-br.top;
  if(!used[k]){used[k]=1;defs+='<marker id="act'+i+'m'+k+'" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="'+c+'"/></marker>'}
  ln+='<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-width="2.5" stroke-linecap="round" marker-end="url(#act'+i+'m'+k+')"/>';
 });
 svg.innerHTML='<defs>'+defs+'</defs>'+ln;
}
function actDraw(i){
 const t=ACT&&(db.activities||[]).find(x=>x.id===ACT.tid),q=t&&t.generatedData.questions[i],el=document.getElementById("actq"+i);
 if(!q||!el)return;el.querySelector(".act-body").innerHTML=actQBody(t,q,i);
 el.classList.toggle("answered",actAnswered(t,q,i));
 if(qTy(t,q)==="match")requestAnimationFrame(()=>actLines(i));
}
function actAnswered(t,q,i){const ty=qTy(t,q),a=ACT.ans[i];return ty==="tf"?a!==null:ty==="mc"?a>=0:ty==="match"?a.every(r=>r>=0):!!String(a).trim()}
window.addEventListener("resize",()=>{if(ACT)document.querySelectorAll(".act-match").forEach(b=>actLines(+b.id.slice(4)))});
window.midadActSet=function(i,v){if(!ACT)return;ACT.ans[i]=v;actDraw(i)};
window.midadActText=function(i,v){if(!ACT)return;ACT.ans[i]=v;const t=(db.activities||[]).find(x=>x.id===ACT.tid),el=document.getElementById("actq"+i);if(el&&t)el.classList.toggle("answered",!!String(v).trim())};
window.midadActPickL=function(i,j){if(!ACT)return;ACT.sel[i]=j;actDraw(i)};
window.midadActPickR=function(i,r){
 if(!ACT)return;const m=ACT.ans[i],j=ACT.sel[i];
 if(j===undefined){const k=m.indexOf(r);if(k>=0){m[k]=-1;ACT.sel[i]=k;actDraw(i)}return}
 const prev=m.indexOf(r);if(prev>=0)m[prev]=-1;
 m[j]=r;const nx=m.findIndex(v=>v<0);ACT.sel[i]=nx>=0?nx:undefined;actDraw(i);
};
window.midadActOpen=async function(tid){
 const st=me(),t=(db.activities||[]).find(x=>x.id===tid);if(!st||!t)return;
 await pull();
 const old=of("submission",tid).find(s=>s.studentId===st.id);
 if(old)return window.midadActResult(tid);
 const qs=(t.generatedData&&t.generatedData.questions)||[];
 if(!qs.length){toast("لا توجد أسئلة في هذا النشاط بعد.");return}
 ACT={tid,sel:{},ans:qs.map(q=>{const ty=qTy(t,q);return ty==="tf"?null:ty==="mc"?-1:ty==="match"?(q.left||[]).map(()=>-1):""})};
 openModal(E(t.title||t.category),(ACTL[t.activityType]||"نشاط")+(t.dueDate?" · آخر أجل: "+E(t.dueDate):"")+" · لن تستطيع تعديل إجاباتك بعد التسليم",
  '<div class="act-list">'+qs.map((q,i)=>{const ty=qTy(t,q);return '<section class="act-q" id="actq'+i+'"><div class="act-q-head"><span class="sub-n">'+(i+1)+'</span><div><p>'+E(q.question)+'</p><small>'+QTL[ty]+' · '+E(q.points)+' ن</small></div></div><div class="act-body">'+actQBody(t,q,i)+'</div></section>'}).join("")+'</div><div class="modal-actions"><button class="btn primary" id="actGo" onclick="midadActSend(\''+tid+'\')">تسليم الإجابات</button><button class="btn light" onclick="midadActClose()">إغلاق</button></div>',true);
 requestAnimationFrame(()=>qs.forEach((q,i)=>{if(qTy(t,q)==="match")actLines(i)}));
};
window.midadActClose=function(){ACT=null;closeModal()};
window.midadActSend=async function(tid){
 const st=me(),t=(db.activities||[]).find(x=>x.id===tid);if(!st||!t||!ACT||ACT.tid!==tid)return;
 const qs=(t.generatedData&&t.generatedData.questions)||[];
 const answers=qs.map((q,i)=>{const a=ACT.ans[i];return qTy(t,q)==="match"?a.map(r=>r>=0?String((q.right||[])[r]||""):""):a});
 const left=qs.filter((q,i)=>!actAnswered(t,q,i)).length;
 if(left===qs.length){toast("أجب عن سؤال واحد على الأقل.");return}
 if(left&&window.ui&&ui.confirm&&!await ui.confirm("لم تُكمل "+left+(left===1?" سؤالاً":" أسئلة")+"، ولن تستطيع التعديل بعد التسليم. هل تريد التسليم هكذا؟",{title:"تسليم النشاط",okText:"سلّم"}))return;
 const b=$("#actGo");if(b)b.disabled=true;
 const ok=await send({type:"submission",studentId:st.id,studentName:st.name,classId:st.classId,refId:tid,data:{answers},created:new Date().toISOString()});
 if(b&&b.isConnected)b.disabled=false;
 if(ok){ACT=null;markSubs();window.midadActResult(tid)}
};
/* قبل إرسال الأستاذ للنتيجة: الطالب يرى إجاباته فقط */
function actAnswersOnly(t,x){
 const A=(x.data||{}).answers||[],qs=(t.generatedData&&t.generatedData.questions)||[];
 return '<div class="sub-qa-list">'+qs.map((q,i)=>{
  const ty=qTy(t,q),a=A[i];
  const s=ty==="tf"?(a===true?"صحيحة":a===false?"خاطئة":""):ty==="mc"?(a>=0?(q.options||[])[a]:""):ty==="match"?(q.left||[]).map((l,j)=>l+" ← "+((a||[])[j]||"—")).join("\n"):String(a||"").trim();
  return '<section class="sub-qa"><div class="sub-q"><span class="sub-n">'+(i+1)+'</span><p>'+E(q.question)+'</p><small>'+E(q.points)+' ن</small></div><div class="sub-a'+(s?"":" none")+'"><span class="sub-a-label">إجابتك</span><p style="white-space:pre-wrap">'+E(s||"لم يُجب عن هذا السؤال")+'</p></div></section>';
 }).join("")+'</div>';
}
/* عرض نتيجة نشاط تفاعلي (للطالب بعد إرسال الأستاذ لها وللأستاذ في التسليمات) */
function actReview(t,x,who){
 const d=x.data||{},qs=(t.generatedData&&t.generatedData.questions)||[],R=d.result||[],A=d.answers||[],lbl=who==="teacher"?"إجابة الطالب":"إجابتك";
 return '<div class="sub-qa-list">'+qs.map((q,i)=>{
  const ty=qTy(t,q),r=R[i]||{},a=A[i],lefts=q.left||(q.pairs||[]).map(p=>p.left);
  let inner="",cls="";
  if(ty==="tf"){const s=a===true?"صحيحة":a===false?"خاطئة":"";cls=!s?"none":r.ok?"ok":"bad";inner='<p>'+E(s||"لم يُجب عن هذا السؤال")+'</p>'+(s&&!r.ok?'<p class="act-correct">الصواب: '+(r.correct===false?"خاطئة":"صحيحة")+'</p>':"")}
  else if(ty==="mc"){const s=a>=0?(q.options||[])[a]:"";cls=!s?"none":r.ok?"ok":"bad";inner='<p>'+E(s||"لم يُجب عن هذا السؤال")+'</p>'+(s&&!r.ok?'<p class="act-correct">الصواب: '+E((q.options||[])[r.correct]||"")+'</p>':"")}
  else if(ty==="match"){cls=r.ok?"ok":(r.good>0?"part":"bad");inner=lefts.map((l,j)=>{const ch=(a||[])[j]||"",good=ch&&r.correct&&nrm(ch)===nrm(r.correct[j]);return '<div class="act-pairrow '+(good?"ok":"bad")+'">'+E(l)+' <b>←</b> '+E(ch||"—")+(good?" ✓":" ✗"+(r.correct?" (الصواب: "+E(r.correct[j])+")":""))+'</div>'}).join("")}
  else{const none=!String(a||"").trim();cls=none?"none":"";inner='<p>'+E(none?"لم يُجب عن هذا السؤال":a)+'</p>'+(none?"":'<p class="act-correct" style="color:#6c7a72">'+(who==="teacher"?"يُصحَّح يدوياً":"يصحّحها الأستاذ")+'</p>')}
  return '<section class="sub-qa"><div class="sub-q"><span class="sub-n">'+(i+1)+'</span><p>'+E(q.question)+'</p><small>'+(ty==="open"?"":E(r.earned!=null?r.earned:0)+" / ")+E(q.points)+' ن</small></div><div class="sub-a '+cls+'"><span class="sub-a-label">'+lbl+'</span>'+inner+'</div></section>';
 }).join("")+'</div>';
}
window.midadActResult=function(tid){
 const st=me(),t=(db.activities||[]).find(x=>x.id===tid),x=st&&of("submission",tid).find(s=>s.studentId===st.id);
 if(!t||!x)return;const d=x.data||{};
 if(!d.interactive){toast("حُفظت إجابتك لكن لم تصل نتيجة التصحيح بعد. أعد فتح النشاط بعد قليل.");return}
 const fb=of("feedback",tid).find(s=>s.studentId===st.id),close='<div class="modal-actions"><button class="btn light" onclick="closeModal()">إغلاق</button></div>';
 if(!fb||!d.result){openModal("إجاباتي: "+E(t.title||t.category),"سُلّم "+day(x.created),'<p class="pill blue">تم التسليم. تظهر النتيجة والتصحيح بعد أن يرسلها الأستاذ.</p>'+actAnswersOnly(t,x)+close,true);return}
 const given=fb.data.score!=null;
 openModal("نتيجتي: "+E(t.title||t.category),"سُلّم "+day(x.created),'<div class="act-score"><b>'+E(given?fb.data.score:d.score)+' / '+E(given?fb.data.max:d.autoTotal)+'</b><span>'+(!given&&d.hasOpen?"نتيجة الأسئلة المصحَّحة آلياً.":"نتيجتك في هذا النشاط")+'</span></div>'+((fb.data.note||fb.data.audio)?'<div style="margin:10px 0;padding:10px 12px;border-radius:12px;background:var(--line)"><b>ملاحظة الأستاذ</b>'+(fb.data.note?'<p style="margin:6px 0 0;white-space:pre-wrap;line-height:1.8">'+E(fb.data.note)+'</p>':"")+audioHtml(fb.data.audio)+'</div>':"")+actReview(t,x,"student")+close,true);
};
const SW=window.midadStudentTab;
window.midadStudentTab=function(v){SW.apply(this,arguments);if(v==="announcements")annView()};
const LG=window.midadStudentLogin;
window.midadStudentLogin=function(member){code=String(member||"").replace(/\D/g,"");srvOk=false;return LG.apply(this,arguments)};
const SS=window.midadStudentSelect;
window.midadStudentSelect=function(v){if(!v){code="";remote=[];srvAnn=[];srvOk=false}return SS.apply(this,arguments)};

/* عرض ملفات التوقيت/البرنامج عند الطالب: الصورة مباشرة، وغيرها بزر تحميل */
async function fixSchedule(){
 const shell=$(".student-detail-shell");if(!shell||shell.dataset.mdfix)return;shell.dataset.mdfix="1";
 const sa=db.scheduleAssets||{},files=[...(sa.timetableFiles||[]),...(sa.programFiles||[]),...(db.classes||[]).flatMap(c=>[c.timetableFile,c.programFile].filter(Boolean))];
 for(const row of [...shell.querySelectorAll(".schedule-entry")]){
  const b=row.querySelector("button[onclick*=midadOpenStoredFile]");if(!b)continue;
  const m=(b.getAttribute("onclick")||"").match(/midadOpenStoredFile\('([^']*)','([^']*)'/);if(!m)continue;
  const f=files.find(x=>x&&x.key===m[1])||{key:m[1],name:m[2]},name=f.name||m[2];
  let src=f.url||f.data||f.fileUrl||f.publicUrl||"";
  if(!src&&window.midadGetFile){try{const bl=await midadGetFile(f.key);if(bl)src=URL.createObjectURL(bl)}catch(e){}}
  if(!src)continue;
  const d=document.createElement("div");d.className="mdfile";
  d.innerHTML=isImg({type:f.type,name})?'<img src="'+E(src)+'" alt="'+E(name)+'" style="width:100%;border-radius:14px;border:1px solid var(--line);margin:8px 0">':'<div class="schedule-entry"><b>'+E(name)+'</b><a class="btn primary small" href="'+E(src)+'" download="'+E(name)+'" target="_blank" rel="noopener">تحميل</a></div>';
  row.replaceWith(d);
 }
 shell.querySelectorAll("h3").forEach(h=>{
  const sib=[];for(let n=h.nextElementSibling;n&&n.tagName!=="H3";n=n.nextElementSibling)sib.push(n);
  if(sib.some(n=>n.classList.contains("mdfile")))sib.filter(n=>n.classList.contains("empty")).forEach(n=>n.remove());
 });
}
/* ===== نشر التوقيت والبرنامج للطلبة =====
   كان الملف يُحفظ في متصفح الأستاذ فقط (IndexedDB) ولا يصل للطلبة. الآن يُرفع للسحابة ويُنشر عبر الخادم لقسمه. */
const SIG="midad_sched_sig",SV=window.save;
const hash=t=>{let h=5381;for(let i=0;i<t.length;i++)h=((h<<5)+h+t.charCodeAt(i))|0;return String(h)};
const sigs=()=>{try{return JSON.parse(localStorage.getItem(SIG)||"{}")}catch(e){return{}}};
const allSched=()=>{const sa=db.scheduleAssets||{};return[...(sa.timetableFiles||[]),...(sa.programFiles||[]),...(db.classes||[]).flatMap(c=>[c.timetableFile,c.programFile,...(c.timetableFiles||[]),...(c.programFiles||[])])].filter(Boolean)};
const filesOf=(c,kind)=>{
 const sa=db.scheduleAssets||{},seen=new Set();
 return[c[kind+"File"],...(c[kind+"Files"]||[]),...(sa[kind+"Files"]||[]).filter(x=>x&&(x.classId===c.id||(x.classIds||[]).includes(c.id)))]
  .filter(x=>x&&!seen.has(x.key||x.name)&&seen.add(x.key||x.name));
};
const pubFile=f=>({name:f.name,type:f.type||"",url:f.url||"",link:f.link||"",data:f.data||""});
const schedBody=c=>({classId:c.id,
 timetable:c.timetablePublished?{rows:c.timetableRows||[],files:filesOf(c,"timetable").map(pubFile)}:null,
 program:c.programPublished?{rows:[],files:filesOf(c,"program").map(pubFile)}:null});
async function pushSched(body,quiet){
 try{
  const r=await fetch(API,{method:"POST",headers:{"content-type":"application/json",Authorization:"Bearer "+await tok()},body:JSON.stringify({schedule:body})});
  if(r.ok)return true;
  const p=await r.json().catch(()=>({}));if(!quiet)toast((p.error||"تعذر نشر التوقيت")+" — لم يصل إلى الطلبة.");return false;
 }catch(e){if(!quiet)toast("تعذر الاتصال بالخادم: لم يصل التوقيت إلى الطلبة بعد.");return false}
}
async function syncOne(c,quiet,force){
 const b=schedBody(c),h=hash(JSON.stringify(b)),sg=sigs();
 if(!force&&sg[c.id]===h)return true;
 if(!await pushSched(b,quiet))return false;
 sg[c.id]=h;try{localStorage.setItem(SIG,JSON.stringify(sg))}catch(e){}return true;
}
const tried=new Set();
const readURL=f=>new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>ok("");r.readAsDataURL(f)});
async function healFiles(){ /* ملفات رُفعت سابقاً وبقيت في جهاز الأستاذ فقط: نرفعها الآن للسحابة */
 if(typeof midadGetFile!=="function")return false;let ch=false;
 for(const f of allSched()){
  if(f.url||f.data||f.link||!f.key||tried.has(f.key))continue;tried.add(f.key);
  let bl=null;try{bl=await midadGetFile(f.key)}catch(e){}
  if(!bl)continue;
  const file=new File([bl],f.name||"file",{type:f.type||bl.type||""});let up=null;
  try{if(window.midadUploadToCloud)up=await midadUploadToCloud(file,"schedule")}catch(e){console.error(e)}
  if(up){f.url=up.url;ch=true}
  else if(file.size<=600000){const d=await readURL(file);if(d){f.data=d;ch=true}}
  else toast("تعذر رفع «"+(f.name||"ملف")+"» للسحابة فلن يراه الطلبة. أعد رفعه بعد التحقق من الحاوية midad-files.");
 }
 return ch;
}
let schedBusy=false,stm=0;
async function syncSchedules(){
 if(stu()||schedBusy||!window.midadSupabase||!(db.classes||[]).length)return;
 schedBusy=true;
 try{
  let changed=await healFiles();
  for(const c of db.classes){ /* وجود محتوى ولم يُضبط خيار النشر قط = ننشره (الأستاذ يستطيع إخفاءه بإلغاء التحديد) */
   if(c.timetablePublished===undefined&&((c.timetableRows||[]).length||filesOf(c,"timetable").length)){c.timetablePublished=true;changed=true}
   if(c.programPublished===undefined&&filesOf(c,"program").length){c.programPublished=true;changed=true}
  }
  if(changed&&SV)SV();
  const sg=sigs();
  for(const c of db.classes){
   const b=schedBody(c);if(!b.timetable&&!b.program&&sg[c.id]===undefined)continue;
   await syncOne(c,true,false);
  }
 }finally{schedBusy=false}
}
if(typeof SV==="function")window.save=function(){const r=SV.apply(this,arguments);clearTimeout(stm);stm=setTimeout(syncSchedules,1800);return r};

/* رفع ملف التوقيت/البرنامج إلى التخزين السحابي ليصل إلى هواتف الطلبة */
const SU=window.midadScheduleUpload;
if(SU)window.midadScheduleUpload=async function(kind,input){
 const file=input.files&&input.files[0],cid=window.scheduleFocusClass;
 await SU.apply(this,arguments);
 if(!file)return;
 const mine=()=>allSched().filter(x=>x.name===file.name&&!x.url&&!x.data);
 if(!mine().length)return;
 let up=null,err="";
 try{if(window.midadUploadToCloud)up=await midadUploadToCloud(file,"schedule")}catch(e){err=(e&&e.message)||"";console.error(e)}
 if(up)mine().forEach(x=>{x.url=up.url;x.classId=x.classId||cid});
 else if(file.size<=600000){
  const d=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=()=>ok("");r.readAsDataURL(file)});
  if(!d){toast("تعذرت قراءة الملف.");return}
  mine().forEach(x=>{x.data=d;x.classId=x.classId||cid});
 }else{toast("تعذر رفع الملف إلى التخزين السحابي"+(err?" ("+err+")":"")+" فلن يراه الطلبة. تحقق من الحاوية midad-files وصلاحيات الرفع، أو استخدم ملفاً أصغر من 600 كيلوبايت.");return}
 const c=(db.classes||[]).find(x=>x.id===cid);if(!c){if(SV)SV();return}
 c[kind+"Published"]=true;if(SV)SV();render();
 if(await syncOne(c,false,true))toast("رُفع الملف ونُشر لطلبة القسم.");
};

/* عرض التوقيت/البرنامج عند الطالب من الخادم */
function fileHtml(f){
 const src=f.url||f.data||"",nm=E(f.name||"ملف");let h="";
 if(src&&isImg(f))h+='<img class="mdreveal" src="'+E(src)+'" alt="'+nm+'" decoding="async" onclick="midadZoom(this.src)" style="display:block;width:100%;border-radius:14px;border:1px solid var(--line);margin:8px 0;cursor:zoom-in">';
 else if(src)h+='<div class="schedule-entry"><b>'+nm+'</b><a class="btn primary small" href="'+E(src)+'" download="'+nm+'" target="_blank" rel="noopener">تحميل</a></div>';
 if(f.link)h+='<a class="btn light small" target="_blank" rel="noopener" href="'+E(f.link)+'">فتح الرابط ↗</a>';
 return h;
}
window.midadZoom=function(src){
 const o=document.createElement("div");
 o.style.cssText="position:fixed;inset:0;z-index:99999;background:rgba(10,18,24,.9);display:flex;align-items:center;justify-content:center;padding:12px;animation:mdFade .25s ease both";
 o.innerHTML='<img src="'+E(src)+'" style="max-width:100%;max-height:100%;border-radius:12px;animation:mdIn .4s ease both">';
 o.onclick=()=>o.remove();document.body.appendChild(o);
};
function secHtml(title,sec){
 if(!sec)return"";
 const rows=sec.rows&&sec.rows.length?'<div class="table-wrap"><table><thead><tr><th>اليوم</th><th>من</th><th>إلى</th><th>المادة</th></tr></thead><tbody>'+sec.rows.map(r=>'<tr><td>'+E(r.day)+'</td><td>'+E(r.from)+'</td><td>'+E(r.to)+'</td><td>'+E(r.subject)+'</td></tr>').join("")+'</tbody></table></div>':"";
 const files=(sec.files||[]).length?'<div class="mdsec-files">'+(sec.files||[]).map(f=>'<div class="mdfile-card">'+fileHtml(f)+'</div>').join("")+'</div>':"";
 return(rows||files)?'<section class="card'+(title==="البرنامج"?" sched-program":" sched-timetable")+'" style="margin-bottom:14px"><h3 style="margin:0 0 8px">'+title+'</h3>'+rows+files+'</section>':"";
}
async function schedView(){
 const shell=$(".student-detail-shell");if(!shell||shell.dataset.mdsched)return"skip";shell.dataset.mdsched="1";
 if(!srvOk||Date.now()-lastPull>15000)await pull();
 if(!srvSched)return false;
 const act=shell.querySelector(".student-detail-actions");
 let box=$("#schedBox");if(!box){box=document.createElement("div");box.id="schedBox"}
 box.innerHTML=secHtml("التوقيت",srvSched.timetable)+secHtml("البرنامج",srvSched.program)||empty("لا يوجد توقيت أو برنامج منشور","سيظهر هنا عندما ينشره الأستاذ.");
 [...shell.children].forEach(n=>{if(n!==box&&n!==act)n.style.display="none"});
 act?act.after(box):shell.appendChild(box);
 return true;
}

/* ===== واجهة الأستاذ ===== */
const fdt=d=>new Date(d).toLocaleString("ar-DZ",{dateStyle:"short",timeStyle:"short"});
const stateOf=a=>a.draft?'<span class="pill rose">مسودة</span>':(a.scheduledAt&&a.scheduledAt>new Date().toISOString()?'<span class="pill blue">مجدول: '+E(fdt(a.scheduledAt))+'</span>':"");
/* ===== تقرير الأولياء الأسبوعي (صورة للمشاركة عبر واتساب) ===== */
const pad2=n=>String(n).padStart(2,"0");
const ymd=d=>d.getFullYear()+"-"+pad2(d.getMonth()+1)+"-"+pad2(d.getDate());
const fmtD=s=>new Date(s+"T12:00:00").toLocaleDateString("ar-DZ",{day:"numeric",month:"short"});
let REPNOTE={},REPLAST=null;
function repData(st,from,to){
 const inR=iso=>{const d=String(iso||"").slice(0,10);return d>=from&&d<=to};
 const att=(db.attendance||[]).filter(a=>a.studentId===st.id&&a.date>=from&&a.date<=to),cnt=v=>att.filter(a=>a.status===v).length;
 const tasks=tasksOf(st).filter(t=>inR(t.created)),done=tasks.filter(t=>of("submission",t.id).some(x=>x.studentId===st.id));
 const qr=all().filter(a=>a.type==="quiz"&&a.studentId===st.id&&inR(a.created)&&a.data&&a.data.total);
 const fb=all().filter(a=>a.type==="feedback"&&a.studentId===st.id&&inR(a.created)&&a.data&&a.data.score!=null&&a.data.max);
 const avg=(L,f)=>L.length?Math.round(L.reduce((n,r)=>n+f(r),0)*100/L.length):null;
 return{marked:att.length,present:cnt("حاضر"),absent:cnt("غائب"),late:cnt("متأخر"),tasks:tasks.length,done:done.length,quizN:qr.length,qAvg:avg(qr,r=>r.data.score/r.data.total),fbN:fb.length,fAvg:avg(fb,r=>r.data.score/r.data.max)};
}
function rr(x,a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath()}
function wrapTxt(x,t,maxW){const out=[];let line="";for(const w of String(t).split(/\s+/)){const n=line?line+" "+w:w;if(x.measureText(n).width>maxW&&line){out.push(line);line=w}else line=n}if(line)out.push(line);return out}
async function drawReport(st,d,from,to,note){
 try{await document.fonts.ready}catch(e){}
 const W=1080,H=1350,cv=document.createElement("canvas");cv.width=W;cv.height=H;const x=cv.getContext("2d");
 const F='"Segoe UI",Tahoma,"Noto Naskh Arabic","Noto Sans Arabic",Arial,sans-serif',R=W-70;
 const school=typeof db.school==="string"?db.school:((db.school&&db.school.name)||""),cls=((db.classes||[]).find(c=>c.id===st.classId)||{}).name||"";
 x.direction="rtl";x.textAlign="right";x.textBaseline="alphabetic";
 x.fillStyle="#fbf4ea";x.fillRect(0,0,W,H);
 x.fillStyle="#5a3a29";x.fillRect(0,0,W,290);
 x.fillStyle="#f3dcc3";x.font="600 34px "+F;x.fillText(school||"مِداد",R,80);
 x.fillStyle="#fff";x.font="800 62px "+F;x.fillText("التقرير الأسبوعي",R,170);
 x.fillStyle="#f3dcc3";x.font="500 34px "+F;x.fillText("من "+fmtD(from)+" إلى "+fmtD(to),R,232);
 x.fillStyle="#3b2418";x.font="800 56px "+F;x.fillText(st.name,R,375);
 x.fillStyle="#8a6a55";x.font="500 32px "+F;if(cls)x.fillText(cls,R,424);
 const rows=[
  ["الحضور",d.marked?d.present+" حاضر":"لا سجل",d.marked?"غياب "+d.absent+" · تأخر "+d.late:"لم يُسجَّل حضور هذا الأسبوع",d.marked&&!d.absent?"#4c8a5a":"#c9824f"],
  ["الواجبات",d.tasks?d.done+" / "+d.tasks:"—",d.tasks?"واجبات سلّمها هذا الأسبوع":"لا واجبات هذا الأسبوع",d.tasks&&d.done===d.tasks?"#4c8a5a":"#c9824f"],
  ["الاختبارات",d.qAvg!=null?d.qAvg+"%":"—",d.quizN?"معدل "+d.quizN+(d.quizN===1?" اختبار":" اختبارات"):"لا اختبارات هذا الأسبوع","#c9824f"],
  ["التقويمات",d.fAvg!=null?d.fAvg+"%":"—",d.fbN?"معدل "+d.fbN+" تقويمات أُرجعت إليه":"لا تقويمات مُرجعة","#c9824f"]
 ];
 let y=470;
 for(const r of rows){
  x.fillStyle="#fff";rr(x,45,y,W-90,140,26);x.fill();x.strokeStyle="#ead9c6";x.lineWidth=2;x.stroke();
  x.fillStyle="#5a3a29";x.font="700 38px "+F;x.textAlign="right";x.fillText(r[0],R-20,y+62);
  x.fillStyle="#8a6a55";x.font="500 29px "+F;x.fillText(r[2],R-20,y+108);
  x.fillStyle=r[3];x.font="800 58px "+F;x.textAlign="left";x.fillText(r[1],90,y+86);x.textAlign="right";
  y+=158;
 }
 if(note){
  x.fillStyle="#f3e6d3";rr(x,45,y+6,W-90,170,26);x.fill();
  x.fillStyle="#5a3a29";x.font="700 30px "+F;x.fillText("ملاحظة الأستاذ",R-20,y+52);
  x.fillStyle="#3b2418";x.font="500 31px "+F;
  wrapTxt(x,note,W-170).slice(0,3).forEach((l,i)=>x.fillText(l,R-20,y+98+i*44));
 }
 x.fillStyle="#8a6a55";x.font="500 28px "+F;x.textAlign="center";x.fillText((db.teacher?"الأستاذ: "+db.teacher+" · ":"")+"مِداد",W/2,H-40);
 return cv.toDataURL("image/png");
}
window.midadRepNote=function(i){REPNOTE[i.dataset.id]=i.value};
window.midadRepList=function(){
 const cid=$("#rpClass").value,sts=(db.students||[]).filter(s=>s.classId===cid);
 $("#rpList").innerHTML=sts.length?sts.map(s=>'<div class="list-row" style="gap:8px;align-items:center;flex-wrap:wrap"><b style="flex:1 1 120px;min-width:0">'+E(s.name)+'</b><input class="field-search" data-id="'+E(s.id)+'" value="'+E(REPNOTE[s.id]||"")+'" oninput="midadRepNote(this)" maxlength="140" placeholder="ملاحظة قصيرة (اختياري)" style="flex:2 1 180px;min-width:0"><button class="btn secondary small" style="flex:none" data-id="'+E(s.id)+'" onclick="midadRepMake(this.dataset.id)">إنشاء</button></div>').join(""):'<p class="muted">لا يوجد تلاميذ في هذا القسم.</p>';
};
window.midadReport=async function(){
 if(!(db.classes||[]).length){toast("أنشئ قسماً أولاً.");return}
 openModal("تقرير الأولياء الأسبوعي","اختر القسم وآخر يوم في الأسبوع، ثم أنشئ صورة لكل تلميذ لترسلها عبر واتساب.",'<div class="form-grid"><div class="form-field"><label>القسم</label><select id="rpClass" onchange="midadRepList()">'+db.classes.map(c=>'<option value="'+E(c.id)+'">'+E(c.name)+'</option>').join("")+'</select></div><div class="form-field"><label>آخر يوم في الأسبوع</label><input id="rpTo" type="date" value="'+ymd(new Date())+'"></div></div><div id="rpList" class="list" style="margin-top:10px"></div><div class="modal-actions"><button class="btn light" onclick="closeModal()">إغلاق</button></div>',true);
 midadRepList();await pull();
};
window.midadRepMake=async function(sid){
 const st=(db.students||[]).find(x=>x.id===sid);if(!st)return;
 const to=$("#rpTo")?.value||ymd(new Date()),dt=new Date(to+"T12:00:00");dt.setDate(dt.getDate()-6);const from=ymd(dt);
 const url=await drawReport(st,repData(st,from,to),from,to,(REPNOTE[sid]||"").trim());
 REPLAST={url,name:st.name};
 openModal("تقرير: "+E(st.name),"معاينة الصورة قبل المشاركة.",'<img src="'+url+'" alt="" style="width:100%;border-radius:14px;border:1px solid var(--line)"><div class="modal-actions"><button class="btn primary" onclick="midadRepShare()">مشاركة</button><button class="btn secondary" onclick="midadRepSave()">تنزيل الصورة</button><button class="btn light" onclick="midadReport()">رجوع</button></div>');
};
window.midadRepSave=function(){const L=REPLAST;if(!L)return;const a=document.createElement("a");a.href=L.url;a.download="تقرير-"+L.name+".png";document.body.appendChild(a);a.click();a.remove()};
window.midadRepShare=async function(){
 const L=REPLAST;if(!L)return;
 try{
  const b=await(await fetch(L.url)).blob(),f=new File([b],"تقرير-"+L.name+".png",{type:"image/png"});
  if(navigator.canShare&&navigator.canShare({files:[f]})){await navigator.share({files:[f],title:"تقرير "+L.name});return}
 }catch(e){if(e&&e.name==="AbortError")return}
 midadRepSave();toast("المشاركة المباشرة غير متاحة هنا، نُزّلت الصورة لترسلها يدوياً.");
};

/* ===== تسجيل صوتي ===== */
const REC={};
const audioHtml=au=>{const src=au&&(au.url||au.data);return src?'<audio controls preload="none" src="'+E(src)+'" style="width:100%;margin:8px 0"></audio>':""};
function initRec(slot,ex){const o=REC[slot];if(o&&o.rec){try{o.rec.stop()}catch(e){}}clearInterval(o&&o.tm);REC[slot]={ex:ex||null}}
function renderRec(slot){
 const el=$("#rec_"+slot);if(!el)return;const s=REC[slot]||(REC[slot]={});
 const src=s.blob?s.url:(s.ex&&!s.removed?(s.ex.url||s.ex.data):"");
 if(s.rec){el.innerHTML='<button type="button" class="btn danger small" onclick="midadRecStop(\''+slot+'\')">■ إيقاف</button> <span class="muted" id="rect_'+slot+'">0:00</span>';return}
 el.innerHTML=(src?'<audio controls src="'+E(src)+'" style="width:100%;margin:4px 0"></audio><br><button type="button" class="btn light small" onclick="midadRecClear(\''+slot+'\')">حذف التسجيل</button> ':"")+'<button type="button" class="btn secondary small" onclick="midadRecStart(\''+slot+'\')">🎙 '+(src?"إعادة التسجيل":"تسجيل")+'</button> <small class="muted">حتى 90 ثانية</small>';
}
window.midadRecStart=async function(slot){
 const s=REC[slot]||(REC[slot]={});
 if(!navigator.mediaDevices||!window.MediaRecorder){toast("هذا المتصفح لا يدعم التسجيل الصوتي.");return}
 try{
  const stream=await navigator.mediaDevices.getUserMedia({audio:true});
  const mt=["audio/webm;codecs=opus","audio/webm","audio/mp4"].find(t=>MediaRecorder.isTypeSupported(t))||"";
  const mr=new MediaRecorder(stream,mt?{mimeType:mt,audioBitsPerSecond:24000}:{audioBitsPerSecond:24000}),ch=[];
  mr.ondataavailable=e=>{if(e.data&&e.data.size)ch.push(e.data)};
  mr.onstop=()=>{stream.getTracks().forEach(t=>t.stop());clearInterval(s.tm);s.dur=Math.round((Date.now()-s.t0)/1000);s.blob=new Blob(ch,{type:mr.mimeType||mt||"audio/webm"});if(s.url)URL.revokeObjectURL(s.url);s.url=URL.createObjectURL(s.blob);s.rec=null;s.removed=false;renderRec(slot)};
  s.rec=mr;s.t0=Date.now();mr.start();renderRec(slot);
  s.tm=setInterval(()=>{const sec=Math.floor((Date.now()-s.t0)/1000),e=$("#rect_"+slot);if(e)e.textContent=Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0");if(sec>=90)midadRecStop(slot)},500);
 }catch(e){toast("تعذر الوصول إلى الميكروفون. اسمح به من إعدادات المتصفح.")}
};
window.midadRecStop=function(slot){const s=REC[slot];if(s&&s.rec&&s.rec.state!=="inactive")s.rec.stop()};
window.midadRecClear=function(slot){const s=REC[slot]||(REC[slot]={});s.blob=null;s.removed=true;renderRec(slot)};
/* يعيد: كائن التسجيل، أو null إن لم يوجد، أو false عند فشل (وقد أُظهرت رسالة) */
async function packAudio(slot,folder){
 const s=REC[slot]||{};
 if(s.rec){midadRecStop(slot);await new Promise(r=>setTimeout(r,500))}
 if(!s.blob)return(s.ex&&!s.removed)?s.ex:null;
 const type=(s.blob.type||"audio/webm").split(";")[0],name="voice-"+Date.now()+"."+(/mp4/.test(type)?"m4a":"webm"),out={type:s.blob.type||type,name,dur:s.dur||0};
 if(folder&&window.midadUploadToCloud){try{const up=await midadUploadToCloud(new File([s.blob],name,{type}),folder);if(up&&up.url){out.url=up.url;return out}}catch(e){console.error(e)}}
 if(s.blob.size>650000){toast("التسجيل طويل جداً. اختصره (الحد 90 ثانية).");return false}
 out.data=await readURL(s.blob);if(!out.data){toast("تعذرت قراءة التسجيل.");return false}
 return out;
}
function quizStats(a){
 if(a.kind!=="quiz")return"";
 const qs=a.questions||[],rs=of("quiz",a.id);
 if(!rs.length)return '<p class="muted" style="font-size:12px;margin:8px 0">'+qs.length+' أسئلة · لم يجب أحد بعد.</p>';
 const avg=(rs.reduce((n,r)=>n+(r.data.score||0),0)/rs.length).toFixed(1);
 const hard=qs.map((x,i)=>({i,w:rs.filter(r=>r.data.result&&r.data.result[i]===false).length})).filter(x=>x.w>0).sort((x,y)=>y.w-x.w).slice(0,3);
 return '<div style="font-size:12px;margin:8px 0;line-height:1.9"><b>'+rs.length+' أجابوا · المعدل '+avg+' / '+qs.length+'</b>'+(hard.length?'<br>أكثر الأخطاء: '+hard.map(h=>'سؤال '+(h.i+1)+' ('+h.w+' من '+rs.length+')').join("، "):"")+'<div style="max-height:90px;overflow:auto;margin-top:4px">'+rs.map(r=>'<div>'+E(r.studentName)+': '+r.data.score+' / '+r.data.total+'</div>').join("")+'</div></div>';
}

/* ===== تنبيه الأستاذ بما يصله من الطلبة ===== */
const TSK="midad_tseen";
const tSeen=()=>{try{return localStorage.getItem(TSK)||""}catch(e){return""}};
const tMark=()=>{try{localStorage.setItem(TSK,new Date().toISOString())}catch(e){}};
let tNotified=new Set(),tFirst=true;
const TL={submission:"تسليم جديد",quiz:"إجابة اختبار",comment:"تعليق جديد",vote:"صوت جديد"};
function tNews(){
 const s=tSeen();if(!s)return[];
 return all().filter(a=>TL[a.type]&&(a.created||"")>s).map(a=>({id:a.k,type:a.type,who:a.studentName||"طالب"}));
}
function tBadge(n){
 document.querySelectorAll('.sidebar .nav button[data-page="announce"],.mobile-nav button[data-page="announce"]').forEach(b=>{let x=b.querySelector(".mdbadge2");if(!n){if(x)x.remove();return}if(!x){x=document.createElement("i");x.className="mdbadge2";const mob=!!b.closest(".mobile-nav");x.style.cssText=mob?"font-style:normal;position:absolute;top:1px;left:calc(50% + 3px);min-width:17px;height:17px;padding:0 4px;border-radius:9px;background:#d94a4a;color:#fff;font-size:10px;line-height:1;font-weight:800;display:inline-flex;align-items:center;justify-content:center;box-shadow:0 0 0 2px #fff;pointer-events:none;z-index:2":"margin-inline-start:auto;min-width:20px;height:20px;padding:0 6px;border-radius:10px;background:#d94a4a;color:#fff;font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center";b.appendChild(x)}x.textContent=n>99?"99+":n});
 document.title=(n?"("+n+") ":"")+document.title.replace(/^\(\d+\)\s*/,"");
}
function tText(list){
 if(list.length===1){const x=list[0];return TL[x.type]+" من "+x.who}
 const c={};list.forEach(x=>c[x.type]=(c[x.type]||0)+1);
 return"وصلك "+list.length+" مستجدات: "+Object.keys(c).map(k=>c[k]+" "+TL[k]).join("، ");
}
async function tTick(){
 if(stu()||!window.midadSupabase)return;
 await pull();
 if(!tSeen()){tMark();return}
 if(typeof page!=="undefined"&&page==="announce"){tMark();tBadge(0);return}
 const n=tNews();tBadge(n.length);
 const fresh=n.filter(x=>!tNotified.has(x.id));fresh.forEach(x=>tNotified.add(x.id));
 if(tFirst){tFirst=false;return}
 if(!fresh.length)return;
 const text=tText(fresh);toast(text);
 try{
  if(typeof Notification==="undefined"||Notification.permission!=="granted")return;
  const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();
  if(reg&&reg.showNotification)reg.showNotification("مِداد",{body:text,dir:"rtl",lang:"ar"});else new Notification("مِداد",{body:text,dir:"rtl",lang:"ar"});
 }catch(e){}
}
window.midadTeacherNotifyOn=function(){
 try{Notification.requestPermission().then(p=>{toast(p==="granted"?"فُعّلت تنبيهات النظام. تعمل والصفحة مفتوحة.":"لم تُفعَّل التنبيهات. تبقى الشارة داخل المنصة.");if(page==="announce")render()})}
 catch(e){toast("المتصفح لا يدعم التنبيهات.")}
};
function tPage(){
 const cn=id=>(db.classes.find(c=>c.id===id)||{}).name||"—",list=(db.announcements||[]).slice().reverse();
 return pageHead("ساحة القسم","المنشورات","انشر إعلاناً أو سؤالاً أو مادة أو تصويتاً، وجدوله أو احفظه كمسودة. الواجبات تظهر للطالب في الساحة تلقائياً.",btn("＋ منشور","midadAnnPick()")+(typeof Notification!=="undefined"&&Notification.permission==="default"?" "+btn("🔔 فعّل التنبيهات","midadTeacherNotifyOn()","light"):""))+
 (list.length?'<div class="cards" style="grid-template-columns:repeat(auto-fill,minmax(280px,1fr))">'+list.map(a=>{
  const votes=of("vote",a.id),cm=of("comment",a.id),pend=a.draft||(a.scheduledAt&&a.scheduledAt>new Date().toISOString());
  const res=a.kind==="poll"?'<div style="display:grid;gap:6px;margin:10px 0">'+(a.options||[]).map(o=>{const n=votes.filter(v=>v.data.optionId===o.id).length,p=votes.length?Math.round(n*100/votes.length):0;return '<div><div style="display:flex;justify-content:space-between;font-size:12px"><span>'+E(o.text)+'</span><b>'+n+' · '+p+'%</b></div><div style="height:7px;background:var(--line);border-radius:9px"><div style="height:100%;width:'+p+'%;background:var(--cocoa);border-radius:9px"></div></div></div>'}).join("")+'<small class="muted">'+votes.length+' صوت</small></div>':"";
  const aud=a.audience&&a.audience.length?'<span class="pill">'+a.audience.length+' طلاب محددون</span>':"";
  return '<article class="item-card anc-card anc-'+(KL[a.kind]?a.kind:"notice")+(pend?" is-pending":"")+'"><div class="item-top anc-tags"><span class="pill anc-kind">'+(KL[a.kind]||"إعلان")+'</span><span class="pill green">'+E(cn(a.classId))+'</span>'+(a.topic?'<span class="pill">'+E(a.topic)+'</span>':"")+stateOf(a)+aud+'</div><h3>'+E(a.title)+'</h3>'+(a.body?'<p class="anc-text" style="white-space:pre-wrap">'+E(a.body)+'</p>':"")+attHtml(a.attachment,true)+audioHtml(a.audio)+res+quizStats(a)+(cm.length?'<div class="anc-comments">'+cm.map(c=>'<div class="anc-comment"><b>'+E(c.studentName)+'</b><span>'+E(c.data.text)+'</span></div>').join("")+'</div>':"")+'<div class="item-meta"><span class="pill">'+cm.length+(a.kind==="question"?' إجابة':' تعليق')+'</span>'+(a.draft?"":'<span class="pill '+(a.published?"green":"rose")+'">'+(a.published?(pend?"محفوظ في الخادم":"وصل للطلبة"):"لم يصل للطلبة")+'</span>')+'</div><div class="item-actions anc-actions">'+(pend?btn("نشر الآن","midadAnnNow('"+a.id+"')","primary small anc-main"):"")+(!pend&&!a.published?btn("إعادة النشر","midadAnnRepub('"+a.id+"')","primary small anc-main"):"")+btn("تعديل","midadAnnForm('"+a.kind+"','"+a.id+"')","light small anc-ghost")+btn("إعادة استخدام","midadAnnReuse('"+a.id+"')","light small anc-ghost")+(a.kind==="question"||a.kind==="quiz"?"":btn(a.commentsOpen===false?"فتح التعليقات":"إقفال التعليقات","midadAnnToggle('"+a.id+"')","light small anc-ghost"))+btn("حذف","midadAnnDel('"+a.id+"')","danger small anc-ghost anc-del")+'</div></article>';
 }).join("")+'</div>':empty("لا توجد منشورات بعد","انشر أول منشور لقسمك.",btn("＋ منشور","midadAnnPick()")));
}
window.midadAnnPick=function(){
 const T=[["notice","إعلان","خبر أو تنبيه للقسم"],["question","سؤال","اطرح سؤالاً ليجيب عنه الطلبة"],["material","مادة","درس أو ملف أو رابط للمراجعة"],["quiz","اختبار تلقائي","أسئلة اختيار من متعدد تُصحَّح فوراً","✨"],["poll","صندوق تصويت","اجمع آراء الطلبة"]];
 openModal("إنشاء منشور","اختر نوع المنشور",'<div class="list">'+T.map(t=>'<button class="btn light" style="width:100%;justify-content:flex-start;flex-direction:column;align-items:flex-start;gap:2px;padding:12px 14px" onclick="closeModal();midadAnnForm(\''+t[0]+'\')"><b>'+t[1]+'</b><small class="muted">'+t[2]+'</small></button>').join("")+'</div><p class="muted" style="font-size:12px;margin:10px 0 0">الواجبات والاختبارات تُنشأ من صفحة الأنشطة وتظهر للطالب هنا تلقائياً.</p><div class="modal-actions"><button class="btn light" onclick="closeModal()">إغلاق</button></div>');
};
const KT={notice:["إعلان","نص الإعلان"],poll:["صندوق تصويت","السؤال / تفاصيل (اختياري)"],quiz:["اختبار","تعليمات الاختبار (اختياري)"],question:["سؤال","نص السؤال"],material:["مادة","وصف المادة"]};
const qsToText=qs=>(qs||[]).map(x=>x.q+"\n"+x.options.map((o,i)=>"- "+(i===x.answer?"*":"")+o).join("\n")).join("\n\n");
function parseQs(t){
 const out=[],blocks=t.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean);
 for(let n=0;n<blocks.length;n++){
  const L=blocks[n].split("\n").map(x=>x.trim()).filter(Boolean),q=L.shift(),opts=[];let ans=-1;
  for(const l of L){let s=l.replace(/^[-•]\s*/,""),ok=false;if(s.startsWith("*")){ok=true;s=s.slice(1).trim()}if(!s)continue;if(ok){if(ans>=0)return{err:"السؤال "+(n+1)+": أكثر من خيار صحيح."};ans=opts.length}opts.push(s)}
  if(opts.length<2)return{err:"السؤال "+(n+1)+": أضف خيارين على الأقل (سطر لكل خيار)."};
  if(opts.length>5)return{err:"السؤال "+(n+1)+": الحد الأقصى 5 خيارات."};
  if(ans<0)return{err:"السؤال "+(n+1)+": ضع * قبل الخيار الصحيح."};
  out.push({q,options:opts,answer:ans});
 }
 return out.length?{qs:out}:{err:"أضف سؤالاً واحداً على الأقل."};
}
window.midadQuizAI=async function(){
 const title=($("#anTitle")?.value||"").trim();if(!title){toast("اكتب عنوان الاختبار أولاً ليكون موضوع الأسئلة.");return}
 if(!db.aiEndpoint){toast("أضف رابط Gemini الآمن من صفحة الإعدادات أولاً.");return}
 const b=$("#anAi"),old=b.textContent;b.disabled=true;b.textContent="جارٍ التوليد...";
 const ctl=new AbortController(),tm=setTimeout(()=>ctl.abort(),90000);
 try{
  const cl=(db.classes||[]).find(x=>x.id===$("#anClass")?.value)||{};
  const r=await fetch(db.aiEndpoint,{method:"POST",headers:{"Content-Type":"application/json"},signal:ctl.signal,body:JSON.stringify({kind:"quiz",outputType:"quiz",lessonTitle:title,title,level:cl.level||cl.name||"",count:5,format:"mcq"})});
  const p=await r.json().catch(()=>({}));if(!r.ok)throw new Error(p.error||"فشل الطلب");
  const d=p.result||p,qs=(d.questions||[]).map(x=>({q:String(x.q||x.question||""),options:(x.options||x.choices||[]).map(String),answer:Number.isInteger(+x.answer)?+x.answer:-1})).filter(x=>x.q&&x.options.length>=2&&x.answer>=0&&x.answer<x.options.length);
  if(!qs.length)throw new Error("لم تصل أسئلة اختيار من متعدد. يلزم تحديث gemini-worker ليدعم النوع quiz.");
  $("#anQs").value=qsToText(qs);toast("وُلّدت "+qs.length+" أسئلة. راجعها قبل النشر.");
 }catch(e){toast(e.name==="AbortError"?"انتهت مهلة التوليد.":(e.message||"تعذر التوليد."))}
 finally{clearTimeout(tm);b.disabled=false;b.textContent=old}
};
const toLocal=iso=>{if(!iso)return"";const d=new Date(iso),p=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())+"T"+p(d.getHours())+":"+p(d.getMinutes())};
const audBox=(cid,sel)=>{const sts=(db.students||[]).filter(s=>s.classId===cid);return sts.length?sts.map(s=>'<label style="display:flex;gap:6px;align-items:center;font-size:13px"><input type="checkbox" class="anSt" value="'+E(s.id)+'" '+(sel.includes(s.id)?"checked":"")+' style="width:auto"> '+E(s.name)+'</label>').join(""):'<small class="muted">لا يوجد طلبة في هذا القسم.</small>'};
window.midadAnnCls=function(){const l=$("#anAudList");if(l)l.innerHTML=audBox($("#anClass").value,[])};
window.midadAnnAud=function(){const l=$("#anAudList");if(l)l.style.display=$("#anAud").value==="some"?"grid":"none"};
let formTpl=null;
window.midadAnnForm=function(kind,editId,fromId){
 if(!(db.classes||[]).length){toast("أنشئ قسماً أولاً.");return}
 const old=editId?(db.announcements||[]).find(x=>x.id===editId):null,tpl=!old&&fromId?(db.announcements||[]).find(x=>x.id===fromId):null,src=old||tpl;
 formTpl=tpl;initRec("ann",src&&src.audio);setTimeout(()=>renderRec("ann"),0);const poll=kind==="poll",q=kind==="question",at=src&&src.attachment,kt=KT[kind]||KT.notice;
 const cid=old?old.classId:(tpl?((db.classes.find(c=>c.id!==tpl.classId)||db.classes[0]).id):db.classes[0].id);
 const topics=[...new Set((db.announcements||[]).map(a=>a.topic).filter(Boolean))],sel=src&&src.audience||[],some=!!sel.length&&!tpl;
 openModal((old?"تعديل ":(tpl?"إعادة استخدام: ":""))+kt[0],tpl?"اختر القسم الذي سيُنشر فيه نسخة من المنشور.":"سيظهر للطلبة في «ساحة القسم».",
 '<div class="form-grid"><div class="form-field full"><label>القسم</label><select id="anClass" onchange="midadAnnCls()">'+db.classes.map(c=>'<option value="'+E(c.id)+'"'+(c.id===cid?" selected":"")+'>'+E(c.name)+'</option>').join("")+'</select></div>'+
 '<div class="form-field full"><label>العنوان</label><input id="anTitle" maxlength="150" value="'+E(src?src.title:"")+'"></div>'+
 '<div class="form-field full"><label>'+kt[1]+'</label><textarea id="anBody" rows="4">'+E(src?src.body:"")+'</textarea></div>'+
 (kind==="quiz"?'<div class="form-field full"><label>الأسئلة — سطر فارغ بين كل سؤال وآخر، وضع * قبل الخيار الصحيح</label><textarea id="anQs" rows="10" placeholder="ما عاصمة الجزائر؟&#10;- وهران&#10;- *الجزائر&#10;- قسنطينة">'+E(src?qsToText(src.questions):"")+'</textarea><button class="btn light small" id="anAi" type="button" style="margin-top:6px" onclick="midadQuizAI()">✨ توليد بالذكاء الاصطناعي</button><small class="muted">يُستخدم عنوان الاختبار موضوعاً. راجع الأسئلة قبل النشر.</small></div>':"")+
 (poll?'<div class="form-field full"><label>خيارات التصويت — خيار في كل سطر</label><textarea id="anOpts" rows="4" placeholder="نعم&#10;لا">'+E(src?(src.options||[]).map(o=>o.text).join("\n"):"")+'</textarea></div>':"")+
 '<div class="form-field full"><label>الموضوع (اختياري) — مثل: الوحدة 1، الفصل الثاني</label><input id="anTopic" list="anTopics" maxlength="60" value="'+E(src?src.topic||"":"")+'"><datalist id="anTopics">'+topics.map(t=>'<option value="'+E(t)+'">').join("")+'</datalist></div>'+
 '<div class="form-field full"><label>موجّه إلى</label><select id="anAud" onchange="midadAnnAud()"><option value="all">كل طلاب القسم</option><option value="some"'+(some?" selected":"")+'>طلاب محددون</option></select><div id="anAudList" style="display:'+(some?"grid":"none")+';gap:6px;margin-top:8px;max-height:150px;overflow:auto">'+audBox(cid,sel)+'</div></div>'+
 '<div class="form-field full"><label>رسالة صوتية (اختياري)</label><div id="rec_ann"></div></div>'+
 '<div class="form-field full"><label>مرفق: صورة أو PDF أو Word (اختياري)</label><input id="anFile" type="file" accept=".png,.jpg,.jpeg,.webp,.pdf,.doc,.docx">'+(at&&(at.url||at.data)?'<label style="display:flex;gap:6px;align-items:center;font-size:12px"><input type="checkbox" id="anRm" style="width:auto"> إزالة المرفق الحالي ('+E(at.name||"ملف")+')</label>':"")+'</div>'+
 '<div class="form-field full"><label>أو رابط (Google Drive أو غيره)</label><input id="anLink" type="url" placeholder="https://drive.google.com/..." value="'+E(at&&at.link||"")+'"></div>'+
 '<div class="form-field full"><label>موعد النشر (اتركه فارغاً للنشر الآن)</label><input id="anAt" type="datetime-local" value="'+E(toLocal(old?old.scheduledAt:""))+'" oninput="var g=document.getElementById(\'anGo\');if(g&&!g.dataset.edit)g.textContent=this.value?\'جدولة\':\'نشر\'"></div>'+
 (kind==="quiz"?'<p class="muted" style="font-size:12px;margin:0">يُصحَّح الاختبار تلقائياً، وتظهر النتيجة للطالب فور الإرسال. لكل طالب محاولة واحدة.</p>':q?'<p class="muted" style="font-size:12px;margin:0">تُفتح الإجابات تلقائياً لأن الطلبة يجيبون عبر التعليقات.</p>':'<label class="form-field full" style="display:flex;flex-direction:row;align-items:center;gap:8px"><input type="checkbox" id="anCm" '+(!src||src.commentsOpen!==false?"checked":"")+' style="width:auto"> السماح للطلبة بالتعليق</label>')+
 '</div><div class="modal-actions"><button class="btn primary" id="anGo"'+(old&&!old.draft?' data-edit="1"':"")+' onclick="midadAnnSave(\''+kind+'\',\''+(editId||"")+'\')">'+(old&&!old.draft?"حفظ التعديل":(old&&old.scheduledAt?"جدولة":"نشر"))+'</button>'+(!old||old.draft?'<button class="btn secondary" onclick="midadAnnSave(\''+kind+'\',\''+(editId||"")+'\',true)">حفظ كمسودة</button>':"")+'<button class="btn light" onclick="closeModal()">إلغاء</button></div>');
};
window.midadAnnReuse=function(aid){const a=(db.announcements||[]).find(x=>x.id===aid);if(a)midadAnnForm(a.kind,"",aid)};
window.midadAnnNow=async function(aid){
 const a=(db.announcements||[]).find(x=>x.id===aid);if(!a)return;
 a.draft=false;a.scheduledAt="";a.created=new Date().toISOString();a.published=false;if(!save())return;render();
 if(await pub(a)){toast("نُشر الآن وسيراه الطلبة.");render()}
};
window.midadAnnSave=async function(kind,editId,asDraft){
 const title=($("#anTitle")?.value||"").trim(),classId=$("#anClass")?.value||"",old=editId?(db.announcements||[]).find(x=>x.id===editId):null,tpl=old?null:formTpl;
 if(!title||!classId){toast("اكتب العنوان واختر القسم.");return}
 let options=[];
 if(kind==="poll"){
  const lines=[...new Set(($("#anOpts")?.value||"").split("\n").map(x=>x.trim()).filter(Boolean))];
  if(lines.length<2){toast("أضف خيارين على الأقل.");return}
  const prev=old?old.options||[]:[];options=lines.map((t,i)=>({id:(prev.find(o=>o.text===t)||{}).id||"o"+Date.now().toString(36)+i,text:t}));
 }
 let questions=[];
 if(kind==="quiz"){const p=parseQs($("#anQs")?.value||"");if(p.err){toast(p.err);return}questions=p.qs}
 let audience=[];
 if($("#anAud")?.value==="some"){audience=[...document.querySelectorAll(".anSt:checked")].map(x=>x.value);if(!audience.length){toast("اختر طالباً واحداً على الأقل.");return}}
 const av=$("#anAt")?.value||"",scheduledAt=av?new Date(av).toISOString():"";
 if(scheduledAt&&!asDraft&&scheduledAt<=new Date().toISOString()){toast("اختر موعداً في المستقبل أو اترك الحقل فارغاً.");return}
 const f=$("#anFile")?.files?.[0],link=($("#anLink")?.value||"").trim();
 if(link&&!/^https:\/\//i.test(link)){toast("الرابط يجب أن يبدأ بـ https://");return}
 const base=old||tpl;
 let at=base&&base.attachment&&!$("#anRm")?.checked?{...base.attachment}:{};
 const go=$("#anGo");go.disabled=true;go.textContent="جارٍ الحفظ...";
 const reset=()=>{go.disabled=false;go.textContent="نشر"};
 if(f){
  if(f.size>10*1024*1024){toast("الملف أكبر من 10 ميغابايت.");reset();return}
  at={name:f.name,type:f.type||""};
  let up=null;try{up=await midadUploadToCloud(f,"announcements")}catch(e){console.error(e)}
  if(up)at.url=up.url;
  else if(f.size<=600000)at.data=await new Promise(ok=>{const r=new FileReader();r.onload=()=>ok(r.result);r.readAsDataURL(f)});
  else{toast("تعذر رفع الملف إلى التخزين السحابي (حاوية midad-files). استخدم رابط Drive بدلاً منه.");reset();return}
 }
 if(link)at.link=link;else delete at.link;
 const attachment=(at.url||at.data||at.link)?at:null;
 const audio=await packAudio("ann","announcements");if(audio===false){reset();return}
 db.announcements=db.announcements||[];
 const a=old||{id:"an-"+id(),kind,created:new Date().toISOString()};
 Object.assign(a,{classId,title,body:($("#anBody")?.value||"").trim(),options,commentsOpen:kind==="question"?true:!!$("#anCm")?.checked,attachment,audio,questions,topic:($("#anTopic")?.value||"").trim().slice(0,60),audience,scheduledAt,draft:!!asDraft,published:false});
 if(!old)db.announcements.push(a);
 formTpl=null;
 if(!save())return;
 closeModal();render();
 if(asDraft){toast("حُفظ كمسودة ولن يراه الطلبة حتى تنشره.");return}
 if(await pub(a)){toast(scheduledAt?"تمت الجدولة، وسيظهر للطلبة في "+fdt(scheduledAt)+".":(old?"تم حفظ التعديل وإرساله للطلبة.":"تم النشر، وسيراه الطلبة المستهدفون."));if(page==="announce")render()}
};
window.midadAnnRepub=async function(aid){const a=(db.announcements||[]).find(x=>x.id===aid);if(a&&await pub(a)){toast("وصل الإعلان إلى الطلبة.");render()}};
window.midadAnnToggle=async function(aid){const a=(db.announcements||[]).find(x=>x.id===aid);if(!a)return;a.commentsOpen=a.commentsOpen===false;a.published=false;save();render();if(await pub(a)){toast(a.commentsOpen?"فُتحت التعليقات.":"أُقفلت التعليقات.");render()}};
window.midadAnnDel=async function(aid){
 const a=(db.announcements||[]).find(x=>x.id===aid);if(!a)return;
 if(!await ui.confirm("حذف هذا الإعلان؟",{title:"حذف الإعلان",icon:"!",okText:"حذف",danger:true}))return;
 if(a.published!==false&&!await publish("delete",a)){return}
 db.announcements=db.announcements.filter(x=>x.id!==aid);save();render();
};
/* ===== تصحيح التسليمات بالذكاء الاصطناعي (مقترح يراجعه الأستاذ قبل الإرجاع) ===== */
const aiDrafts={};
const aiTaskQs=t=>((t.generatedData&&t.generatedData.questions)||[]).map(q=>({question:q.question||q.q||"",answer:q.answer||q.a||"",points:q.points}));
const aiSubImg=x=>{const f=x&&x.data&&x.data.file;return f&&isImg(f)&&/^data:image\//.test(f.data||"")?f.data:""};
async function aiGradeOne(t,sub){
 const ep=String(db.aiEndpoint||"").trim();
 if(!ep)throw Error("اربط خدمة الذكاء الاصطناعي من الإعدادات أولاً.");
 const text=String((sub.data&&sub.data.text)||"").trim(),img=aiSubImg(sub);
 if(!text&&!img)throw Error("لا يوجد في التسليم نص ولا صورة يمكن تصحيحها (الملفات غير الصور لا تُقرأ).");
 const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),60000);
 try{
  const r=await fetch(ep,{method:"POST",headers:{"Content-Type":"application/json"},signal:ctrl.signal,body:JSON.stringify({kind:"grade",taskTitle:t.title||t.category||"",subject:t.subject||"",level:t.level||"",maxScore:t.maxScore||20,instructions:t.description||t.instructions||t.body||(t.generatedData&&t.generatedData.instructions)||"",questions:aiTaskQs(t),studentText:text,studentImage:img})});
  const j=await r.json().catch(()=>({}));
  if(!r.ok||!j.result){if(/تعذر تحديد نوع المخرج/.test(j.error||""))throw Error("خدمة الذكاء المرتبطة نسخة قديمة لا تدعم التصحيح. انسخ gemini-worker.js المحدّث إلى Cloudflare Worker واضغط Deploy.");throw Error(j.error||"تعذر التصحيح بالذكاء الاصطناعي.")}
  return j.result;
 }catch(e){throw e.name==="AbortError"?Error("انتهت مهلة التصحيح. أعد المحاولة."):e}
 finally{clearTimeout(timer)}
}
window.midadAiOne=async function(tid,sid,force){
 const t=(db.activities||[]).find(x=>x.id===tid),sub=of("submission",tid).find(x=>x.studentId===sid);
 if(!t||!sub){toast("لا يوجد تسليم لهذا الطالب.");return}
 const key=tid+":"+sid;if(force)delete aiDrafts[key];
 if(!aiDrafts[key]){
  const ev=window.event,b=ev&&ev.target&&ev.target.closest?ev.target.closest("button"):null,old=b?b.textContent:"";
  if(b){b.disabled=true;b.textContent="جارٍ التصحيح…"}
  try{aiDrafts[key]=await aiGradeOne(t,sub)}
  catch(e){toast(e.message||"تعذر التصحيح.");if(b&&b.isConnected){b.disabled=false;b.textContent=old}return}
 }
 midadFb(tid,sid);
};
window.midadAiAll=async function(tid){
 const t=(db.activities||[]).find(x=>x.id===tid);if(!t)return;
 const a=t.assignment||{},sts=db.students.filter(s=>a.scope==="student"?s.id===a.studentId:s.classId===a.classId),subs=of("submission",tid),fbs=of("feedback",tid);
 const todo=sts.filter(s=>subs.some(y=>y.studentId===s.id)&&!fbs.some(y=>y.studentId===s.id)&&!aiDrafts[tid+":"+s.id]);
 if(!todo.length){toast("لا توجد تسليمات جديدة لم تُصحَّح بعد.");return}
 if(!await ui.confirm("سيُصحَّح "+todo.length+" تسليماً بالذكاء الاصطناعي. تظهر النتائج مقترحات تراجعها بنفسك، ولا يصل شيء إلى الطلبة قبل أن تُرجعه.",{title:"تصحيح بالذكاء الاصطناعي",okText:"ابدأ التصحيح"}))return;
 let ok=0,fail=0,last="";
 for(let i=0;i<todo.length;i++){
  toast("جارٍ تصحيح "+(i+1)+" من "+todo.length+"…");
  try{aiDrafts[tid+":"+todo[i].id]=await aiGradeOne(t,subs.find(y=>y.studentId===todo[i].id));ok++}catch(e){fail++;last=e.message||""}
 }
 toast("اكتمل التصحيح: "+ok+" مقترح"+(fail?" · تعذّر "+fail+(last?" ("+last+")":""):"")+".");
 midadSubs(tid);
};
/* عرض تسليم الطالب: السؤال في كتلة والإجابة في كتلة مميزة */
function subBody(x,t){
 if(!x||!x.data)return"";
 if(x.data.interactive&&t)return actReview(t,x,"teacher");
 const txt=String(x.data.text||""),qs=(t&&t.generatedData&&t.generatedData.questions)||[];
 let items=[];const re=/(?:^|\n\n)س(\d+):\s*([\s\S]*?)\nالإجابة:\s*([\s\S]*?)(?=\n\nس\d+:|$)/g;let m;
 while((m=re.exec(txt)))items.push({n:+m[1],q:m[2].trim(),a:m[3].trim()});
 if(!items.length&&Array.isArray(x.data.answers)&&qs.length)items=qs.map((q,i)=>({n:i+1,q:q.question||"",a:String(x.data.answers[i]||"").trim()}));
 if(!items.length)return txt?'<p class="sub-plain">'+E(txt)+'</p>':"";
 return '<div class="sub-qa-list">'+items.map(it=>{
  const none=!it.a||/^[—–-]\s*لم يُجب\s*[—–-]$/.test(it.a),pt=qs[it.n-1]&&qs[it.n-1].points;
  return '<section class="sub-qa"><div class="sub-q"><span class="sub-n">'+E(it.n)+'</span><p>'+E(it.q)+'</p>'+(pt!=null?'<small>'+E(pt)+' ن</small>':"")+'</div><div class="sub-a'+(none?" none":"")+'"><span class="sub-a-label">إجابة الطالب</span><p>'+E(none?"لم يُجب عن هذا السؤال":it.a)+'</p></div></section>';
 }).join("")+'</div>';
}
/* ===== بطاقة الطالب (تظهر عند الضغط على اسمه في التسليمات) ===== */
function nameBtn(s,tid){return '<b class="sub-name" role="button" tabindex="0" title="عرض بطاقة الطالب" onclick="event.preventDefault();midadStudentCard(\''+E(s.id)+'\',\''+E(tid||"")+'\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();this.click()}">'+E(s.name)+'</b>'}
window.midadStudentCard=async function(sid,backTid){
 const s=(db.students||[]).find(x=>x.id===sid);if(!s)return;
 await pull();
 const cl=(db.classes||[]).find(c=>c.id===s.classId),att=(db.attendance||[]).filter(a=>a.studentId===sid);
 const present=att.filter(a=>a.status==="حاضر").length,absent=att.filter(a=>a.status==="غائب").length;
 const tasks=(db.activities||[]).filter(t=>t.kind==="task"&&t.published!==false&&t.assignment&&(t.assignment.scope==="student"?t.assignment.studentId===sid:t.assignment.classId===s.classId)).slice().sort((a,b)=>(b.created||"").localeCompare(a.created||""));
 const subOf=t=>of("submission",t.id).find(x=>x.studentId===sid),fbOf=t=>of("feedback",t.id).find(x=>x.studentId===sid);
 const done=tasks.filter(t=>subOf(t)).length;
 const grades=(db.grades||[]).filter(g=>g.studentId===sid&&g.published&&Number(g.outOf)>0);
 const avg=grades.length?Math.round(grades.reduce((n,g)=>n+Number(g.score)/Number(g.outOf),0)/grades.length*100):null;
 const notes=(db.attendanceNotes||[]).filter(n=>n.studentId===sid).slice().sort((a,b)=>(b.date||"").localeCompare(a.date||"")),pts=notes.reduce((n,x)=>n+(Number(x.value)||0),0);
 const stat=(v,l)=>'<div class="scard-stat"><b>'+E(v)+'</b><small>'+l+'</small></div>';
 const rows=tasks.slice(0,12).map(t=>{const x=subOf(t),f=fbOf(t);
  const pill=f?'<span class="pill green">أُرجع'+(f.data.score!=null?" · "+E(f.data.score)+" / "+E(f.data.max):"")+'</span>':x?(x.data&&x.data.interactive?'<span class="pill blue">سُلّم · '+E(x.data.score)+' / '+E(x.data.autoTotal)+'</span>':'<span class="pill blue">سُلّم</span>'):'<span class="pill">لم يُسلَّم</span>';
  return '<div class="scard-row"><span>'+E(t.title||t.category)+'</span>'+pill+'</div>'}).join("");
 openModal("بطاقة الطالب",E(cl?cl.name:"بلا قسم"),
  '<div class="scard"><div class="scard-top"><span class="scard-av">'+E(String(s.name||"?").trim().charAt(0).toUpperCase())+'</span><div><h3>'+E(s.name)+'</h3><small>'+E(cl?cl.name:"بلا قسم")+(s.studentCode?' · المعرّف #'+E(s.studentCode):"")+'</small></div></div>'+
  '<div class="scard-stats">'+stat(present,"أيام حضور")+stat(absent,"أيام غياب")+stat(tasks.length?done+" / "+tasks.length:"—","أنشطة سلّمها")+stat(avg==null?"—":avg+"%","معدل النقاط")+'</div>'+
  '<div class="scard-line"><span>نقاط المتابعة</span><b class="'+(pts>0?"pos":pts<0?"neg":"")+'">'+(pts>0?"+":"")+E(pts)+'</b></div>'+
  (notes[0]&&notes[0].text?'<div class="scard-line"><span>آخر ملاحظة</span><em>'+E(notes[0].text)+'</em></div>':"")+
  (s.notes?'<div class="scard-line"><span>ملاحظات السلوك</span><em>'+E(s.notes)+'</em></div>':"")+
  '<h4 class="scard-h">الأنشطة المسندة إليه</h4>'+(rows?'<div class="scard-rows">'+rows+'</div>':'<p class="muted">لا توجد أنشطة مرفوعة لقسمه بعد.</p>')+'</div>'+
  '<div class="modal-actions">'+(backTid?'<button class="btn secondary" onclick="midadSubs(\''+E(backTid)+'\')">رجوع إلى التسليمات</button>':"")+'<button class="btn light" onclick="closeModal();window.midadOpenGradeForStudent&&midadOpenGradeForStudent(\''+E(sid)+'\')">إرسال نقطة</button><button class="btn light" onclick="closeModal()">إغلاق</button></div>',true);
};
/* بطاقات التسليم مطويّة؛ نتذكّر المفتوحة حتى تبقى كذلك بعد الإرجاع أو الرجوع */
const openSubs=new Set();
window.midadSubToggle=function(el){el.open?openSubs.add(el.dataset.k):openSubs.delete(el.dataset.k)};
window.midadSubs=async function(tid){
 const t=(db.activities||[]).find(x=>x.id===tid);if(!t)return;
 if(!lastPull)await pull();
 const sig=()=>JSON.stringify(of("submission",tid).concat(of("feedback",tid)).map(x=>[x.k,x.created]));
 const draw=()=>{
 const a=t.assignment||{},sts=db.students.filter(s=>a.scope==="student"?s.id===a.studentId:s.classId===a.classId),subs=of("submission",tid),fbs=of("feedback",tid);
 const rows=sts.map(s=>{const x=subs.find(y=>y.studentId===s.id),f=fbs.find(y=>y.studentId===s.id),dr=aiDrafts[tid+":"+s.id];
  if(!x)return '<article class="sub-card sub-empty"><div class="sub-head"><div>'+nameBtn(s,tid)+'<small>لم يسلّم بعد</small></div></div></article>';
  const pills=(x.data.late?'<span class="pill rose">متأخر</span>':"")+(x.data.interactive?'<span class="pill blue">تصحيح آلي · '+E(x.data.score)+' / '+E(x.data.autoTotal)+'</span>':"")+(f?'<span class="pill green">أُرجع'+(f.data.score!=null?" · "+E(f.data.score)+" / "+E(f.data.max):"")+'</span>':"")+(!f&&dr?'<span class="pill blue">مقترح الذكاء · '+E(dr.score)+" / "+E(dr.max)+'</span>':"");
  const k=tid+":"+s.id;
  return '<details class="sub-card sub-fold" data-k="'+E(k)+'" ontoggle="midadSubToggle(this)"'+(openSubs.has(k)?" open":"")+'><summary class="sub-head"><div>'+nameBtn(s,tid)+'<small>سُلّم '+day(x.created)+'</small></div><i class="sub-arrow" aria-hidden="true"></i><div class="sub-pills">'+pills+'</div></summary><div class="sub-fold-body">'+subBody(x,t)+(x.data.audio?audioHtml(x.data.audio):"")+'<div class="sub-actions">'+(x.data.file?'<a class="btn light small" download="'+E(x.data.file.name)+'" href="'+E(x.data.file.data)+'">تنزيل الملف</a>':"")+((x.data.interactive&&!x.data.hasOpen)?"":'<button class="btn light small" onclick="midadAiOne(\''+tid+'\',\''+E(s.id)+'\')">'+(dr?"مراجعة تصحيح الذكاء":"✦ تصحيح بالذكاء")+'</button>')+'<button class="btn secondary small" onclick="midadFb(\''+tid+'\',\''+E(s.id)+'\')">'+(f?"تعديل الملاحظة":"إرجاع بنقطة وملاحظة")+'</button></div></div></details>'}).join("");
 openModal("تسليمات: "+E(t.title||t.category),subs.length+" من "+sts.length+" سلّموا",'<div class="list">'+(rows||'<p class="muted">لا يوجد طلبة مستهدفون.</p>')+'</div><div class="modal-actions">'+(subs.length?'<button class="btn secondary" onclick="midadAiAll(\''+tid+'\')">✦ تصحيح الكل بالذكاء</button>':"")+(unsent(tid).length?'<button class="btn primary" id="sendAllGo" onclick="midadSendAll(\''+tid+'\')">إرسال النتائج للطلبة ('+unsent(tid).length+')</button>':"")+(window.midadOpenGradePublisher?'<button class="btn primary" onclick="closeModal();midadOpenGradePublisher(\''+tid+'\')">تصحيح وإرسال النقاط</button>':"")+'<button class="btn light" onclick="closeModal()">إغلاق</button></div>',true);
 };
 /* تُعرض النافذة فوراً من البيانات المحفوظة، ثم تُحدَّث بصمت إن وصل جديد من الخادم */
 const before=sig();draw();
 pull().then(()=>{const h=document.querySelector("#modal h2");if(sig()!==before&&h&&h.textContent.indexOf("تسليمات")===0&&document.getElementById("modalBackdrop").classList.contains("show"))draw()});
};
/* تسليمات مصحَّحة آلياً بالكامل ولم تُرسل نتيجتها بعد */
function unsent(tid){const f=of("feedback",tid);return of("submission",tid).filter(x=>x.data.interactive&&!x.data.hasOpen&&!f.some(y=>y.studentId===x.studentId))}
window.midadSendAll=async function(tid){
 const list=unsent(tid);if(!list.length)return;
 if(!await ui.confirm("ستصل النتيجة والتصحيح إلى "+list.length+" من الطلبة. هل تريد الإرسال؟",{title:"إرسال النتائج",okText:"أرسل"}))return;
 const b=$("#sendAllGo");if(b)b.disabled=true;
 let fail=0;
 for(const x of list){
  try{
   const r=await fetch(API,{method:"POST",headers:{"content-type":"application/json",Authorization:"Bearer "+await tok()},body:JSON.stringify({feedback:{studentId:x.studentId,refId:tid,score:x.data.score,max:x.data.total,note:""}})});
   const j=await r.json().catch(()=>({}));
   if(r.ok&&j.action){remote=remote.filter(y=>y.k!==j.action.k);remote.push(j.action)}else fail++;
  }catch(e){fail++}
 }
 toast(fail?"أُرسلت "+(list.length-fail)+" وتعذّر إرسال "+fail+". أعد المحاولة.":"أُرسلت النتائج إلى الطلبة.");
 midadSubs(tid);
};
window.midadFb=function(tid,sid){
 const s=(db.students||[]).find(x=>x.id===sid),f=of("feedback",tid).find(x=>x.studentId===sid),dr=aiDrafts[tid+":"+sid],sub0=of("submission",tid).find(x=>x.studentId===sid),d=dr?{score:dr.score,max:dr.max,note:dr.note}:(f?f.data:(sub0&&sub0.data&&sub0.data.interactive&&!sub0.data.hasOpen?{score:sub0.data.score,max:sub0.data.total,note:""}:{}));
 const aiBox=dr?'<div style="margin-bottom:12px;padding:10px 12px;border-radius:12px;background:var(--line)"><b>✦ مقترح الذكاء الاصطناعي — راجعه وعدّله قبل الإرجاع</b>'+(dr.confidence==="low"?' <span class="pill rose">ثقة منخفضة</span>':"")+(dr.review?'<p style="margin:6px 0 0;font-size:12px;line-height:1.8">'+E(dr.review)+'</p>':"")+((dr.breakdown||[]).length?'<div style="margin-top:6px;font-size:12px;line-height:1.9">'+dr.breakdown.map(b=>'<div>س'+E(b.n)+': <b>'+E(b.awarded)+' / '+E(b.max)+'</b>'+(b.comment?' — '+E(b.comment):"")+'</div>').join("")+'</div>':"")+'<button class="btn light small" style="margin-top:8px" onclick="midadAiOne(\''+tid+'\',\''+E(sid)+'\',true)">إعادة التصحيح</button></div>':"";
 initRec("fb",(f?f.data:{}).audio);setTimeout(()=>renderRec("fb"),0);
 openModal("إرجاع التسليم: "+E(s?s.name:""),"تظهر النقطة والملاحظة للطالب في ساحة القسم.",aiBox+'<div class="form-grid"><div class="form-field"><label>النقطة (اختيارية)</label><input id="fbScore" type="number" min="0" step="0.25" value="'+E(d.score==null?"":d.score)+'"></div><div class="form-field"><label>من</label><input id="fbMax" type="number" min="1" value="'+E(d.max||20)+'"></div><div class="form-field full"><label>ملاحظة للطالب</label><textarea id="fbNote" rows="4" maxlength="1000">'+E(d.note||"")+'</textarea></div><div class="form-field full"><label>أو ملاحظة صوتية</label><div id="rec_fb"></div></div></div><div class="modal-actions"><button class="btn primary" id="fbGo" onclick="midadFbSave(\''+tid+'\',\''+E(sid)+'\')">إرجاع</button><button class="btn light" onclick="midadSubs(\''+tid+'\')">رجوع</button></div>');
};
window.midadFbSave=async function(tid,sid){
 const score=$("#fbScore").value,max=$("#fbMax").value,note=$("#fbNote").value;
 const b=$("#fbGo");b.disabled=true;
 const audio=await packAudio("fb","feedback");if(audio===false){b.disabled=false;return}
 if(score===""&&!note.trim()&&!audio){toast("اكتب نقطة أو ملاحظة أو سجّل صوتاً.");b.disabled=false;return}
 try{
  const r=await fetch(API,{method:"POST",headers:{"content-type":"application/json",Authorization:"Bearer "+await tok()},body:JSON.stringify({feedback:{studentId:sid,refId:tid,score,max,note,audio}})});
  const j=await r.json().catch(()=>({}));
  if(r.ok&&j.action){remote=remote.filter(y=>y.k!==j.action.k);remote.push(j.action);delete aiDrafts[tid+":"+sid];toast("أُرجع التسليم إلى الطالب.");midadSubs(tid);return}
  toast(j.error||"تعذر الإرجاع.");
 }catch(e){toast("تعذر الاتصال بالخادم.")}
 b.disabled=false;
};
const R=window.render;
window.render=function(){
 if(page==="announce"&&!stu()){
  const m=$("#main"),first=tPage();m.innerHTML=first;
  /* لا نعيد رسم الصفحة بعد الجلب إلا إذا تغيّر المحتوى فعلاً، وإلا ظهرت رعشة بعد ثانيتين */
  pull().then(syncPending).then(()=>{if(page==="announce"&&!stu()){const next=tPage();if(next!==first){const y=window.scrollY;m.innerHTML=next;window.scrollTo(0,y)}tMark();tBadge(0)}});return;
 }
 return R.apply(this,arguments);
};

/* الوصول من القائمة الجانبية + شريط الهاتف + قائمة «المزيد» + الرئيسية */
const navs=document.querySelectorAll(".sidebar .nav"),last=navs[navs.length-1];
if(last){const b=document.createElement("button");b.dataset.page="announce";b.onclick=()=>window.navigate("announce");b.innerHTML='<span class="ni">'+ICON+'</span>الإعلانات والتصويت';last.appendChild(b)}
const mn=$(".mobile-nav");
if(mn){const b=document.createElement("button");b.dataset.page="announce";b.onclick=()=>window.navigate("announce");b.innerHTML='<span>'+ICON+'</span>إعلانات';mn.appendChild(b)}

const main=$("#main");
setTimeout(tick,4000);setInterval(tick,60000);setTimeout(tTick,6000);setInterval(tTick,60000);
const boot=()=>{if(!stu()){syncPending();syncSchedules()}};
setTimeout(boot,5000);
try{window.midadSupabase&&window.midadSupabase.auth.onAuthStateChange((ev,ss)=>{if(ss)setTimeout(boot,4000)})}catch(e){}
new MutationObserver(()=>{
 if(stu()){
  const ah=main.querySelector("#annHomeList");
  if(ah&&me()){setHtml(ah,homeAnn(me()));if(!ah.dataset.mdpull){ah.dataset.mdpull="1";pull().then(()=>{const c=$("#annHomeList"),s=me();if(c&&s){setHtml(c,homeAnn(s));markSeen()}})}}
  const st=me(),cards=main.querySelectorAll(".student-task-card");
  if(st&&cards.length){markSubs();const sh0=$(".student-detail-shell");if(sh0&&!sh0.dataset.mdsubpull){sh0.dataset.mdsubpull="1";pull().then(markSubs)}}
  if(getCode()&&!srvOk&&!pulling)pull(); /* تحميل مسبق حتى لا يتأخر التوقيت */
  const h1=(($("#main .page-head h1")||{}).textContent||"").trim();
  if(/البرنامج|التوقيت|الجدول/.test(h1)){const sh=$(".student-detail-shell");const first=sh&&!sh.dataset.mdsched;if(first)sh.classList.add("mdwait");const done=schedView();if(sh)Promise.resolve(done).then(ok=>{if(ok==="skip")return;sh.classList.remove("mdwait");if(ok===false){sh.dataset.mdfix="";fixSchedule()}})}
  else if(h1==="الأنشطة"&&st&&!$("#actBox")){const hs=[...main.querySelectorAll("h3")].find(x=>/واجباتي وأنشطتي/.test(x.textContent));if(hs){const b=document.createElement("div");b.id="actBox";b.innerHTML=actHtml(st);hs.before(b);pull().then(()=>{const c=$("#actBox");if(c&&!c.contains(document.activeElement))setHtml(c,actHtml(st));markSubs()})}}
 }else{
  const q=main.querySelector("#midadQuickGrid");
  if(q&&!q.querySelector(".mdq"))q.insertAdjacentHTML("beforeend",'<button class="quick mdq" data-custom-item="announce" onclick="navigate(\'announce\')"><div class="qico">'+ICON+'</div><b>الإعلانات والتصويت</b><small>انشر للطلبة وتابع التفاعل</small></button>');if(window.midadApplyLayout)window.midadApplyLayout();
  main.querySelectorAll(".task-saved-card").forEach(c=>{
   const m=(c.querySelector("[onclick*=viewTask]")?.getAttribute("onclick")||"").match(/viewTask\('([^']+)'/),box=c.querySelector(".item-actions");
   if(m&&box&&!box.querySelector(".mdsubs"))box.insertAdjacentHTML("afterbegin",'<button class="btn secondary small mdsubs" onclick="midadSubs(\''+m[1]+'\')"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5.1 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.5-6.9A2 2 0 0 0 16.8 4H7.2a2 2 0 0 0-1.7 1.1z"/></svg><span>التسليمات</span></button>');
  });
 }
}).observe(main,{childList:true});
/* مصدر بيانات «تقويم الطالب»: الواجبات وتسليماته وما أُرجع إليه ونتائج اختباراته (يستعمله midad-student-eval.js) */
window.midadStudentEvalSource=async function(sid,refresh){
 const st=(db.students||[]).find(x=>x.id===sid);if(!st)return null;
 if(refresh!==false){try{await pull()}catch(e){}}
 const tasks=tasksOf(st).map(t=>({task:t,sub:of("submission",t.id).find(x=>x.studentId===sid)||null,fb:of("feedback",t.id).find(x=>x.studentId===sid)||null}));
 const quizzes=all().filter(a=>a.type==="quiz"&&a.studentId===sid&&a.data&&a.data.total);
 return{tasks,quizzes};
};
})();
