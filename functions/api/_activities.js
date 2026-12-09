/* منطق الأنشطة المشترك بين وظائف Cloudflare (ليس مساراً بحد ذاته).
   - published: النشاط لا يصل إلى الطلبة حتى يرفعه الأستاذ (الأنشطة القديمة بلا الحقل تُعدّ مرفوعة).
   - activityType: normal | tf | match | mc | mixed. الأنواع التفاعلية تُصحَّح آلياً على الخادم،
     ومفاتيح الإجابة تُحفظ في جدول منفصل ولا تصل أبداً إلى الطالب. */
export const TYPED_TYPES=['tf','mc','match','mixed'];
export const isTyped=t=>!!t&&TYPED_TYPES.includes(t.activityType);
export const isPublished=t=>!!t&&t.published!==false;
const cut=(v,n)=>String(v==null?'':v).slice(0,n);
const norm=s=>String(s==null?'':s).replace(/\s+/g,' ').trim().toLowerCase();
const round2=n=>Math.round(n*100)/100;

export function qType(t,q){
  if(q&&['tf','mc','match','open'].includes(q.type))return q.type;
  return ['tf','mc','match'].includes(t&&t.activityType)?t.activityType:'open';
}
function seedOf(str){let h=2166136261;for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0}
function shuffled(arr,seed){
  const a=arr.map((v,i)=>({v,i}));let s=seed||1;
  const rnd=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296};
  for(let i=a.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
  /* لا نترك الترتيب مطابقاً للأصل (يكشف الأزواج) */
  if(a.length>1&&a.every((x,i)=>x.i===i))a.push(a.shift());
  return a.map(x=>x.v);
}
/* نسخة النشاط التي تصل إلى الطالب: بلا أي إجابات نموذجية */
export function studentTask(t){
  const d=t.generatedData;
  if(!d||!Array.isArray(d.questions))return t;
  if(isTyped(t)){
    const questions=d.questions.map((q,i)=>{
      const type=qType(t,q),base={type,question:cut(q.question,700),points:Number(q.points)||0};
      if(type==='mc')return{...base,options:(Array.isArray(q.options)?q.options:[]).map(o=>cut(o,200))};
      if(type==='match'){
        const pairs=Array.isArray(q.pairs)?q.pairs:[];
        return{...base,left:pairs.map(p=>cut(p.left,200)),right:shuffled(pairs.map(p=>cut(p.right,200)),seedOf(String(t.id)+':'+i))};
      }
      return base;
    });
    return{...t,generatedData:{...d,questions}};
  }
  if(t.category==='استجواب')return{...t,generatedData:{...d,questions:d.questions.map(q=>({question:q.question,points:q.points}))}};
  return{...t,generatedData:{...d,questions:d.questions.map(q=>{if(!q||typeof q!=='object')return q;const{answer,a,...rest}=q;return rest})}};
}
export function tasksForStudent(w,student){
  const classId=String(student&&student.classId||'');
  return(w.activities||[]).filter(x=>x&&x.kind==='task'&&isPublished(x)&&x.assignment&&((x.assignment.scope==='student'&&x.assignment.studentId===student.id)||(x.assignment.scope!=='student'&&x.assignment.classId===classId))).map(studentTask);
}
/* مفتاح التصحيح الآلي (يُحفظ على الخادم فقط) */
export function answerKey(t){
  if(!isTyped(t)||!t.generatedData||!Array.isArray(t.generatedData.questions))return null;
  return t.generatedData.questions.map(q=>{
    const type=qType(t,q),points=Number(q.points)||0;
    if(type==='tf')return{type,points,answer:q.answer===true||q.answer==='true'};
    if(type==='mc')return{type,points,answer:Number.isInteger(Number(q.answer))?Number(q.answer):-1,n:(q.options||[]).length};
    if(type==='match')return{type,points,rights:(Array.isArray(q.pairs)?q.pairs:[]).map(p=>cut(p.right,200))};
    return{type:'open',points};
  });
}
const readTf=v=>v===true||v==='true'||v===1||v==='1'?true:(v===false||v==='false'||v===0||v==='0'?false:null);
/* يصحّح إجابات الطالب. يعيد null إن كانت الإجابات غير صالحة. */
export function gradeAnswers(key,rawAnswers){
  const ans=Array.isArray(rawAnswers)?rawAnswers:[];
  const answers=[],result=[];
  let score=0,autoTotal=0,total=0,hasOpen=false;
  key.forEach((k,i)=>{
    const a=ans[i];total+=k.points;
    if(k.type==='tf'){
      const v=readTf(a);answers.push(v);autoTotal+=k.points;
      const ok=v===null?false:v===k.answer,earned=ok?k.points:0;score+=earned;
      result.push({type:'tf',ok,earned:round2(earned),max:k.points,correct:k.answer});
    }else if(k.type==='mc'){
      const n=Number(a),v=Number.isInteger(n)&&n>=0&&n<k.n?n:-1;answers.push(v);autoTotal+=k.points;
      const ok=v===k.answer,earned=ok?k.points:0;score+=earned;
      result.push({type:'mc',ok,earned:round2(earned),max:k.points,correct:k.answer});
    }else if(k.type==='match'){
      const arr=(Array.isArray(a)?a:[]).slice(0,k.rights.length).map(x=>cut(x,200));
      while(arr.length<k.rights.length)arr.push('');
      answers.push(arr);autoTotal+=k.points;
      const good=arr.filter((x,j)=>x&&norm(x)===norm(k.rights[j])).length,n=k.rights.length||1;
      const earned=k.points*good/n;score+=earned;
      result.push({type:'match',ok:good===k.rights.length&&good>0,earned:round2(earned),max:k.points,good,correct:k.rights});
    }else{
      hasOpen=true;answers.push(cut(a,3000));
      result.push({type:'open',ok:null,earned:0,max:k.points});
    }
  });
  return{answers,result,score:round2(score),autoTotal:round2(autoTotal),total:round2(total),hasOpen};
}
