/* مِداد — تقويم الطالب: يُبنى كلياً من ملاحظات المتابعة ونقاطه وواجباته وإجاباته */
(function(){
"use strict";
const E=v=>window.esc?window.esc(v==null?"":String(v)):String(v==null?"":v);
const pct=(a,b)=>b>0?Math.round(a*100/b):null;
const mean=l=>l.length?Math.round(l.reduce((n,x)=>n+x,0)/l.length):null;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const ST={cid:"",sid:"",res:null};

/* ---------- جمع المعطيات وحسابها ---------- */
async function compute(sid){
 const st=(db.students||[]).find(x=>x.id===sid);if(!st)return null;
 const src=(window.midadStudentEvalSource&&await window.midadStudentEvalSource(sid))||{tasks:[],quizzes:[]};

 /* 1) النقاط */
 const grades=(db.grades||[]).filter(g=>g.studentId===sid&&Number(g.outOf)>0).slice()
  .sort((a,b)=>String(a.publishedAt||a.createdAt||"").localeCompare(String(b.publishedAt||b.createdAt||"")));
 const gp=g=>Number(g.score)/Number(g.outOf)*100;
 const bySubject={};grades.forEach(g=>{const k=g.subject||"مواد أخرى";(bySubject[k]=bySubject[k]||[]).push(gp(g))});
 const subjects=Object.entries(bySubject).map(([name,l])=>({name,avg:mean(l),n:l.length})).sort((a,b)=>b.avg-a.avg);
 const gradesAvg=mean(grades.map(gp));
 /* الاتجاه يُقاس داخل المادة الواحدة فقط حتى لا يُخلط بين مادتين مختلفتين */
 const trends=[];
 Object.entries(bySubject).forEach(([name,l])=>{if(l.length>=3){const h=Math.floor(l.length/2),d=mean(l.slice(h))-mean(l.slice(0,h));if(Math.abs(d)>=8)trends.push({name,d})}});

 /* 2) الواجبات */
 const tasks=src.tasks,submitted=tasks.filter(t=>t.sub),late=submitted.filter(t=>t.sub.data&&t.sub.data.late).length;
 const taskRate=tasks.length?pct(submitted.length,tasks.length):null;
 const lateRate=submitted.length?pct(late,submitted.length):null;
 const missing=tasks.filter(t=>!t.sub).map(t=>t.task.title||t.task.category||"واجب");

 /* 3) الإجابات: تصحيح الأستاذ، أو التصحيح الآلي، أو اختبارات المراجعة */
 const answers=[];
 tasks.forEach(t=>{
  const f=t.fb&&t.fb.data,s=t.sub&&t.sub.data;
  if(f&&f.score!=null&&Number(f.max)>0)answers.push({title:t.task.title||t.task.category||"واجب",p:Number(f.score)/Number(f.max)*100,src:"صحّحه الأستاذ"});
  else if(s&&s.interactive&&!s.hasOpen&&Number(s.autoTotal||s.total)>0)answers.push({title:t.task.title||t.task.category||"واجب",p:Number(s.score)/Number(s.autoTotal||s.total)*100,src:"تصحيح آلي"});
 });
 src.quizzes.forEach(q=>answers.push({title:q.data.title||((db.activities||[]).find(x=>x.id===q.refId)||{}).title||"اختبار مراجعة",p:Number(q.data.score)/Number(q.data.total)*100,src:"اختبار مراجعة"}));
 const answersAvg=mean(answers.map(a=>a.p));
 const weakAnswers=answers.filter(a=>a.p<50).slice(0,4),strongAnswers=answers.filter(a=>a.p>=85).slice(0,3);

 /* 4) ملاحظات المتابعة */
 const notes=(db.attendanceNotes||[]).filter(n=>n.studentId===sid).slice().sort((a,b)=>String(b.date||"").localeCompare(String(a.date||"")));
 const pos=notes.filter(n=>Number(n.value)>0),neg=notes.filter(n=>Number(n.value)<0),net=notes.reduce((n,x)=>n+(Number(x.value)||0),0);
 const notesScore=notes.length?clamp(50+net*5,0,100):null;
 const recentNotes=notes.filter(n=>n.text).slice(0,3);

 /* 5) الحضور (سياق فقط، لا يدخل في الدرجة) */
 const att=(db.attendance||[]).filter(a=>a.studentId===sid);
 const attend={present:att.filter(a=>a.status==="حاضر").length,absent:att.filter(a=>a.status==="غائب").length,late:att.filter(a=>a.status==="متأخر").length};

 /* الدرجة الكلية: متوسط موزون للأبعاد المتوفرة فقط */
 const dims=[
  {key:"grades",label:"النقاط",w:35,v:gradesAvg,detail:grades.length?grades.length+" نقطة مسجّلة":"لا نقاط بعد"},
  {key:"answers",label:"الإجابات",w:25,v:answersAvg,detail:answers.length?"معدل "+answers.length+" إجابة مصحَّحة":"لا إجابات مصحَّحة بعد"},
  {key:"tasks",label:"الواجبات",w:25,v:taskRate==null?null:clamp(taskRate-Math.round((lateRate||0)*0.2),0,100),detail:tasks.length?submitted.length+" من "+tasks.length+" سلّمها"+(late?" · "+late+" متأخراً":""):"لا واجبات مسندة"},
  {key:"notes",label:"ملاحظات المتابعة",w:15,v:notesScore,detail:notes.length?pos.length+" إيجابية · "+neg.length+" سلبية":"لا ملاحظات"}
 ];
 const used=dims.filter(d=>d.v!=null),wsum=used.reduce((n,d)=>n+d.w,0);
 const overall=wsum?Math.round(used.reduce((n,d)=>n+d.v*d.w,0)/wsum):null;

 /* ---------- الخلاصة النصية ---------- */
 const level=overall==null?"":overall>=85?"متميّز":overall>=70?"جيّد":overall>=50?"متوسّط":"يحتاج إلى دعم";
 const strengths=[],weaknesses=[],advice=[];
 subjects.filter(s=>s.avg>=75).slice(0,3).forEach(s=>strengths.push("تفوّق في "+s.name+" بمعدل "+s.avg+"%"));
 subjects.filter(s=>s.avg<50).slice(-3).forEach(s=>{weaknesses.push("ضعف في "+s.name+" بمعدل "+s.avg+"%");advice.push("تدريبات علاجية قصيرة في "+s.name+" مع إعادة شرح الأفكار الأساسية.")});
 if(taskRate!=null){
  if(taskRate>=90)strengths.push("انتظام في تسليم الواجبات ("+taskRate+"%)");
  else if(taskRate<60){weaknesses.push("تسليم الواجبات ضعيف ("+submitted.length+" من "+tasks.length+")");advice.push("متابعة الواجبات غير المسلَّمة وتحديد موعد قريب لتسليمها"+(missing.length?": "+missing.slice(0,3).join("، "):"")+".")}
 }
 if(lateRate!=null&&lateRate>=40){weaknesses.push("يتأخر في التسليم ("+late+" من "+submitted.length+")");advice.push("تنبيه التلميذ إلى مواعيد التسليم وتجزئة الواجب على أيام.")}
 if(answersAvg!=null){
  if(answersAvg>=80)strengths.push("إجابات دقيقة بمعدل "+answersAvg+"%");
  else if(answersAvg<50){weaknesses.push("إجاباته تحتاج تحسيناً (معدل "+answersAvg+"%)");advice.push("مراجعة أخطائه في الإجابات مع الأستاذ، وإعادة المحاولة بعد المراجعة.")}
 }
 weakAnswers.forEach(a=>weaknesses.push("أجاب بضعف في «"+a.title+"» ("+Math.round(a.p)+"%)"));
 if(notes.length){
  if(net>=3)strengths.push("سلوك ومشاركة إيجابيان (صافي "+net+" نقطة متابعة)");
  if(net<=-3){weaknesses.push("ملاحظات سلبية متكررة (صافي "+net+")");advice.push("حديث فردي مع التلميذ حول سلوكه، ومتابعة ولي أمره عند الحاجة.")}
 }
 trends.forEach(t=>{
  if(t.d>0)strengths.push("تحسّن في "+t.name+" (+"+t.d+" نقطة مئوية في آخر نقاطه)");
  else{weaknesses.push("تراجع في "+t.name+" ("+t.d+" نقطة مئوية في آخر نقاطه)");advice.push("معرفة سبب التراجع في "+t.name+" ومتابعته عن قرب.")}
 });
 if(attend.absent>=3)advice.push("التحقق من غياباته ("+attend.absent+" أيام) لأنها قد تفسّر النقص.");
 if(!advice.length&&overall!=null)advice.push(overall>=85?"تكليفه بأنشطة إثرائية وإشراكه في مساعدة زملائه.":"مواصلة المتابعة الحالية وتنويع التدريبات.");

 const parts=[];
 if(overall!=null){
  parts.push("بلغ التقويم العام للتلميذ "+st.name+" "+overall+"% (مستوى "+level+").");
  if(gradesAvg!=null)parts.push("معدل نقاطه "+gradesAvg+"%"+(subjects.length>1?"، وأعلى مادة عنده "+subjects[0].name+" وأضعفها "+subjects[subjects.length-1].name:"")+".");
  if(tasks.length)parts.push("سلّم "+submitted.length+" من "+tasks.length+" واجباً"+(late?"، منها "+late+" متأخراً":"")+".");
  if(answersAvg!=null)parts.push("وبلغ معدل إجاباته المصحَّحة "+answersAvg+"%.");
  if(notes.length)parts.push("وسجّل له الأستاذ "+pos.length+" ملاحظة إيجابية و"+neg.length+" سلبية.");
 }
 const weakTopics=weakAnswers.map(a=>a.title).concat(missing.slice(0,3));
 return{st,weakTopics,overall,level,dims,subjects,grades,tasks,submitted,missing,late,answers,notes,recentNotes,net,attend,strengths,weaknesses,advice,summary:parts.join(" "),date:new Date()};
}

/* ---------- العرض ---------- */
const tone=v=>v==null?"#9a8b80":v>=85?"#3f8a5a":v>=70?"#5a8f6b":v>=50?"#c08a3e":"#c0564d";
function bar(d){
 return '<div class="se-dim"><div class="se-dim-top"><b>'+E(d.label)+'</b><span style="color:'+tone(d.v)+'">'+(d.v==null?"—":d.v+"%")+'</span></div><div class="se-bar"><i style="width:'+(d.v||0)+'%;background:'+tone(d.v)+'"></i></div><small>'+E(d.detail)+(d.v==null?"":" · وزنها "+d.w+"%")+'</small></div>';
}
function list(title,items,cls){
 return '<section class="se-box '+cls+'"><h4>'+title+'</h4>'+(items.length?'<ul>'+items.map(x=>'<li>'+E(x)+'</li>').join("")+'</ul>':'<p class="muted">لا يوجد ما يكفي من المعطيات.</p>')+'</section>';
}
function resultHtml(r){
 if(!r)return"";
 if(r.overall==null){
  return '<div class="se-result"><div class="empty"><strong>لا معطيات كافية بعد</strong><span>لم تُسجَّل لـ«'+E(r.st.name)+'» نقاط ولا واجبات مُسلَّمة ولا ملاحظات متابعة. سجّل شيئاً منها ثم أعد المحاولة.</span></div></div>';
 }
 const ring='<div class="se-ring" style="--p:'+r.overall+';--c:'+tone(r.overall)+'"><div><b>'+r.overall+'%</b><small>'+E(r.level)+'</small></div></div>';
 const subj=r.subjects.length?'<section class="se-box"><h4>النقاط حسب المادة</h4>'+r.subjects.map(s=>'<div class="se-row"><span>'+E(s.name)+' <small>('+s.n+')</small></span><b style="color:'+tone(s.avg)+'">'+s.avg+'%</b></div>').join("")+'</section>':"";
 const ans=r.answers.length?'<section class="se-box"><h4>إجاباته</h4>'+r.answers.slice(0,8).map(a=>'<div class="se-row"><span>'+E(a.title)+' <small>'+E(a.src)+'</small></span><b style="color:'+tone(a.p)+'">'+Math.round(a.p)+'%</b></div>').join("")+'</section>':"";
 const nts=r.recentNotes.length?'<section class="se-box"><h4>آخر ملاحظاته</h4>'+r.recentNotes.map(n=>'<div class="se-row"><span>'+E(n.text)+'</span><b style="color:'+(Number(n.value)>=0?"#3f8a5a":"#c0564d")+'">'+(Number(n.value)>0?"+":"")+E(n.value)+'</b></div>').join("")+'</section>':"";
 return '<div class="se-result" id="seSheet">'+
  '<div class="se-head">'+ring+'<div class="se-head-t"><small>تقويم الطالب</small><h3>'+E(r.st.name)+'</h3><p>'+E(r.summary)+'</p></div></div>'+
  '<div class="se-dims">'+r.dims.map(bar).join("")+'</div>'+
  '<div class="se-grid">'+list("نقاط القوة",r.strengths,"good")+list("ما يحتاج إلى تحسين",r.weaknesses,"warn")+'</div>'+
  '<div class="se-grid">'+subj+ans+'</div>'+nts+
  list("توصيات للأستاذ",r.advice,"tip")+
  '<details class="se-how"><summary>كيف حُسب هذا التقويم؟</summary><p>الدرجة الكلية متوسط موزون لما توفّر من: النقاط 35% · الإجابات المصحَّحة 25% · الواجبات 25% · ملاحظات المتابعة 15%. الأبعاد الفارغة تُستبعد ويُعاد توزيع الأوزان. درجة الواجبات = نسبة التسليم مع خصم بسيط للتأخر. درجة الملاحظات = 50 + (صافي نقاط المتابعة × 5) ضمن 0–100. لا شيء هنا يُخمَّن: كل رقم مأخوذ من بيانات التلميذ المسجَّلة.</p></details>'+
  '<div class="modal-actions se-actions"><button class="btn primary" onclick="midadStudentEvalPrint()">طباعة / حفظ PDF</button><button class="btn secondary" onclick="midadStudentEvalCopy()">نسخ الملخص</button>'+(r.weaknesses.length?'<button class="btn light" id="seRemBtn" onclick="midadStudentRemedial()">✦ تمارين علاجية بالذكاء</button>':'')+'</div></div>';
}

/* ---------- الصفحة ---------- */
function section(){
 const cls=db.classes||[];
 if(!cls.length)return"";
 if(!ST.cid||!cls.some(c=>c.id===ST.cid))ST.cid=cls[0].id;
 const sts=(db.students||[]).filter(s=>s.classId===ST.cid);
 if(ST.sid&&!sts.some(s=>s.id===ST.sid)){ST.sid="";ST.res=null}
 return '<section class="card se-card"><div class="section-title"><div><h3>تقويم الطالب</h3><p>يُنجَز تلقائياً من ملاحظات المتابعة المقدَّمة له، ونقاطه، وواجباته، وإجاباته.</p></div></div>'+
  '<div class="se-pick"><div class="form-field"><label>القسم</label><select id="seClass" onchange="midadStudentEvalClass(this.value)">'+cls.map(c=>'<option value="'+E(c.id)+'"'+(c.id===ST.cid?" selected":"")+'>'+E(c.name)+'</option>').join("")+'</select></div>'+
  '<div class="form-field"><label>التلميذ</label><select id="seStudent" onchange="midadStudentEvalRun(this.value)"><option value="">اختر التلميذ…</option>'+sts.map(s=>'<option value="'+E(s.id)+'"'+(s.id===ST.sid?" selected":"")+'>'+E(s.name)+'</option>').join("")+'</select></div></div>'+
  '<div id="seOut">'+(ST.res?resultHtml(ST.res):(sts.length?'<p class="muted se-hint">اختر تلميذاً لإنجاز تقويمه من معطياته.</p>':'<p class="muted se-hint">لا تلاميذ في هذا القسم بعد.</p>'))+'</div></section>';
}
const origPage=window.assessmentsPage;
window.assessmentsPage=function(){
 const html=origPage?origPage():"";
 const sec=section();
 if(!sec)return html;
 /* يوضع قسم تقويم الطالب بعد ترويسة الصفحة مباشرة */
 const i=html.indexOf('<div class="toolbar">');
 return i>0?html.slice(0,i)+sec+html.slice(i):sec+html;
};
window.midadStudentEvalClass=function(cid){ST.cid=cid;ST.sid="";ST.res=null;render()};
window.midadStudentEvalRun=async function(sid){
 ST.sid=sid;ST.res=null;
 const out=document.getElementById("seOut");if(!sid){if(out)out.innerHTML='<p class="muted se-hint">اختر تلميذاً لإنجاز تقويمه من معطياته.</p>';return}
 if(out)out.innerHTML='<p class="muted se-hint">جارٍ جمع الملاحظات والنقاط والواجبات والإجابات…</p>';
 const r=await compute(sid);
 if(ST.sid!==sid)return;
 ST.res=r;const o=document.getElementById("seOut");if(o)o.innerHTML=resultHtml(r);
};
function plain(r){
 return ["تقويم الطالب: "+r.st.name,"التقويم العام: "+r.overall+"% ("+r.level+")","",r.summary,"",
  "الأبعاد:",...r.dims.map(d=>"- "+d.label+": "+(d.v==null?"—":d.v+"%")+" ("+d.detail+")"),"",
  "نقاط القوة:",...(r.strengths.length?r.strengths.map(x=>"- "+x):["- —"]),"",
  "ما يحتاج إلى تحسين:",...(r.weaknesses.length?r.weaknesses.map(x=>"- "+x):["- —"]),"",
  "توصيات:",...r.advice.map(x=>"- "+x)].join("\n");
}
window.midadStudentEvalCopy=async function(){
 const r=ST.res;if(!r||r.overall==null)return;
 try{await navigator.clipboard.writeText(plain(r));toast("تم نسخ ملخص التقويم.")}catch(e){toast("تعذّر النسخ من هذا المتصفح.")}
};
window.midadStudentEvalPrint=function(){
 const r=ST.res;if(!r||r.overall==null)return;
 const cl=(db.classes||[]).find(c=>c.id===r.st.classId),w=window.open("","_blank");if(!w){toast("اسمح بالنوافذ المنبثقة للطباعة.");return}
 const li=a=>a.length?'<ul>'+a.map(x=>'<li>'+E(x)+'</li>').join("")+'</ul>':'<p>—</p>';
 w.document.write('<html dir="rtl" lang="ar"><meta charset="utf-8"><title>تقويم '+E(r.st.name)+'</title><style>body{font-family:Tahoma,Arial,sans-serif;padding:34px;line-height:1.9;color:#222}h1{margin:0 0 4px}h2{margin:22px 0 6px;font-size:17px;border-bottom:1px solid #ccc;padding-bottom:4px}.big{font-size:42px;font-weight:800}table{width:100%;border-collapse:collapse}td{padding:6px 8px;border-bottom:1px solid #eee}small{color:#777}</style><h1>تقويم الطالب: '+E(r.st.name)+'</h1><small>'+E(cl?cl.name:"")+' · '+E(db.teacher||"")+' · '+r.date.toLocaleDateString("ar-DZ")+'</small><p><span class="big">'+r.overall+'%</span> — '+E(r.level)+'</p><p>'+E(r.summary)+'</p><h2>الأبعاد</h2><table>'+r.dims.map(d=>'<tr><td><b>'+E(d.label)+'</b></td><td>'+(d.v==null?"—":d.v+"%")+'</td><td><small>'+E(d.detail)+'</small></td></tr>').join("")+'</table><h2>نقاط القوة</h2>'+li(r.strengths)+'<h2>ما يحتاج إلى تحسين</h2>'+li(r.weaknesses)+'<h2>توصيات</h2>'+li(r.advice)+'<script>setTimeout(function(){print()},300)<\/script></html>');
 w.document.close();
};

/* ---------- تمارين علاجية بالذكاء الاصطناعي ---------- */
let REM=null;
function remView(r,d){
 return '<div class="se-rem"><p class="muted">مبنية على نقاط ضعف «'+E(r.st.name)+'» المسجَّلة. راجعها قبل اعتمادها.</p>'+(d.tip?'<div class="se-box tip"><h4>نصيحة للأستاذ</h4><p style="margin:0;font-size:13px;line-height:1.9">'+E(d.tip)+'</p></div>':'')+
  d.exercises.map((x,i)=>'<div class="se-box"><h4>'+(i+1)+'. '+E(x.skill||"تمرين")+'</h4><p style="margin:0 0 6px;line-height:1.9">'+E(x.q)+'</p><details><summary style="cursor:pointer;color:var(--cocoa);font-weight:800;font-size:12px">الإجابة النموذجية</summary><p style="margin:6px 0 0;line-height:1.9">'+E(x.a)+'</p></details></div>').join("")+
  '<div class="modal-actions"><button class="btn primary" onclick="midadStudentRemedialSave()">حفظ في التقويمات</button><button class="btn secondary" onclick="midadStudentRemedialPrint()">طباعة</button><button class="btn light" onclick="midadStudentRemedial()">إعادة التوليد</button><button class="btn light" onclick="closeModal()">إغلاق</button></div></div>';
}
window.midadStudentRemedial=async function(){
 const r=ST.res;if(!r||!r.weaknesses.length)return;
 if(!db.aiEndpoint){toast("أضف رابط Gemini الآمن من صفحة الإعدادات أولاً.");return}
 const cl=(db.classes||[]).find(c=>c.id===r.st.classId)||{};
 const btn=document.getElementById("seRemBtn");if(btn){btn.disabled=true;btn.dataset.t=btn.textContent;btn.textContent="جارٍ التوليد..."}
 const ctl=new AbortController(),timer=setTimeout(()=>ctl.abort(),90000);
 try{
  const res=await fetch(db.aiEndpoint,{method:"POST",headers:{"Content-Type":"application/json"},signal:ctl.signal,body:JSON.stringify({kind:"remedial",level:cl.level||"",weaknesses:r.weaknesses,weakSubjects:r.subjects.filter(s=>s.avg<60).map(s=>s.name),weakTopics:r.weakTopics,questionCount:6})});
  const raw=await res.text();let p={};try{p=raw?JSON.parse(raw):{}}catch(_){throw new Error("استجابة الخادم غير مفهومة. انشر gemini-worker.js المحدّث على Cloudflare.")}
  if(!res.ok)throw new Error(/نوع المخرج/.test(p.error||"")?"حدّث gemini-worker.js على Cloudflare ليدعم التمارين العلاجية.":(p.error||"فشل الطلب برمز "+res.status));
  const d=p.result||p;if(!Array.isArray(d.exercises)||!d.exercises.length)throw new Error("لم تُرجَع تمارين صالحة.");
  REM={r,d};
  openModal("تمارين علاجية: "+E(r.st.name),E(d.title||"مبنية على نقاط الضعف"),remView(r,d),true);
 }catch(e){toast(e.name==="AbortError"?"انتهت مهلة التوليد. أعد المحاولة.":(e.message||"تعذّر توليد التمارين."))}
 finally{clearTimeout(timer);const b=document.getElementById("seRemBtn");if(b){b.disabled=false;b.textContent=b.dataset.t||"✦ تمارين علاجية بالذكاء"}}
};
window.midadStudentRemedialSave=function(){
 if(!REM)return;const{r,d}=REM,cl=(db.classes||[]).find(c=>c.id===r.st.classId)||{};
 db.assessments=db.assessments||[];
 db.assessments.push({id:id(),title:"تمارين علاجية: "+r.st.name,subject:r.subjects.filter(s=>s.avg<60).map(s=>s.name).join("، "),level:cl.level||"",kind:"تمارين علاجية",duration:20,questions:d.exercises.map(x=>({q:x.q,a:x.a}))});
 save();closeModal();render();toast("حُفظت التمارين العلاجية ضمن التقويمات.");
};
window.midadStudentRemedialPrint=function(){
 if(!REM)return;const{r,d}=REM,w=window.open("","_blank");if(!w){toast("اسمح بالنوافذ المنبثقة للطباعة.");return}
 w.document.write('<html dir="rtl" lang="ar"><meta charset="utf-8"><title>تمارين علاجية</title><style>body{font-family:Tahoma,Arial,sans-serif;padding:34px;line-height:2}.k{border-top:1px dashed #999;margin-top:18px;padding-top:6px}</style><h2>'+E(d.title)+'</h2><p>الاسم: '+E(r.st.name)+'　　التاريخ: ........</p>'+d.exercises.map((x,i)=>'<p><b>'+(i+1)+'. '+E(x.q)+'</b><br>................................................................</p>').join("")+'<div class="k"><b>مفتاح الإجابة للأستاذ</b><br>'+d.exercises.map((x,i)=>(i+1)+'. '+E(x.a)).join('<br>')+'</div><script>setTimeout(function(){print()},300)<\/script></html>');w.document.close();
};

const css=document.createElement("style");
css.textContent=`
.se-card{margin-bottom:20px}.se-pick{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:6px}.se-hint{padding:14px 2px;margin:0}
.se-head{display:flex;gap:20px;align-items:center;padding:18px 0 6px}.se-head-t{min-width:0}.se-head-t small{color:var(--muted);font-weight:800;font-size:11px}.se-head-t h3{margin:2px 0 6px;color:var(--deep);font-size:22px}.se-head-t p{margin:0;color:var(--ink);font-size:13px;line-height:1.9}
.se-ring{flex:none;width:112px;height:112px;border-radius:50%;background:conic-gradient(var(--c) calc(var(--p)*1%),var(--line) 0);display:grid;place-items:center}.se-ring>div{width:88px;height:88px;border-radius:50%;background:var(--paper);display:grid;place-content:center;text-align:center}.se-ring b{font-size:26px;color:var(--deep);line-height:1.1}.se-ring small{font-size:11px;color:var(--muted);font-weight:800}
.se-dims{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:14px 0}.se-dim{padding:12px 14px;border:1px solid var(--line);border-radius:16px;background:var(--cream)}.se-dim-top{display:flex;justify-content:space-between;font-size:14px;color:var(--deep)}.se-dim-top span{font-weight:900}.se-bar{height:8px;border-radius:99px;background:var(--line);margin:8px 0 6px;overflow:hidden}.se-bar i{display:block;height:100%;border-radius:99px}.se-dim small{color:var(--muted);font-size:11px}
.se-grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:12px}.se-box{padding:14px 16px;border:1px solid var(--line);border-radius:16px;background:var(--white);margin-bottom:12px}.se-grid .se-box{margin:0}.se-box h4{margin:0 0 8px;color:var(--deep);font-size:14px}.se-box ul{margin:0;padding:0 18px 0 0;font-size:13px;line-height:2}.se-box.good{border-color:#bcd9c3;background:#f2f9f3}.se-box.warn{border-color:#ecd0b4;background:#fcf5ec}.se-box.tip{border-color:#c9d6e2;background:#f3f7fb}
.se-row{display:flex;justify-content:space-between;gap:10px;padding:6px 0;border-bottom:1px dashed var(--line);font-size:13px}.se-row:last-child{border:0}.se-row small{color:var(--muted)}
.se-how{margin:10px 0;font-size:12px;color:var(--muted)}.se-how summary{cursor:pointer;font-weight:800}.se-how p{line-height:1.9}.se-actions{margin-top:8px}
@media(max-width:700px){.se-pick,.se-dims,.se-grid{grid-template-columns:1fr}.se-head{flex-direction:column;text-align:center}}
body.midad-night .se-ring>div{background:var(--n-card,#17261f)}body.midad-night .se-ring b,body.midad-night .se-head-t h3,body.midad-night .se-box h4,body.midad-night .se-dim-top{color:var(--n-text,#e8f3ef)!important}
body.midad-night .se-head-t p,body.midad-night .se-box li,body.midad-night .se-row{color:var(--n-soft,#b4c9c1)!important}
body.midad-night .se-dim,body.midad-night .se-box,body.midad-night .se-box.good,body.midad-night .se-box.warn,body.midad-night .se-box.tip{background:var(--n-card2,#1d2f27)!important;border-color:var(--n-line,#2f473e)!important}
body.midad-night .se-bar{background:var(--n-line,#2f473e)}
`;
document.head.appendChild(css);
})();
