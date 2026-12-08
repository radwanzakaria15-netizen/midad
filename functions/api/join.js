import {googleUser} from './_middleware.js';
/* functions/api/join.js — انضمام الطلاب إلى قسم عبر رمز QR
   • GET  /api/join?t=TOKEN        → معلومات القسم (عامة): اسم القسم والأستاذ
   • POST /api/join {token,name}   → ينشئ الطالب داخل القسم ويعيد معرّفه (6 أرقام)
   • GET  /api/join?inbox=1        → (أستاذ) الطلاب الجدد المنضمّين عبر QR
   • POST /api/join {ack:[ids]}    → (أستاذ) تأكيد استلام الطلاب في مساحته
   • GET  /api/join?leaves=1       → (أستاذ) الطلاب الذين ألغوا تسجيلهم
   • POST /api/join {ackLeaves:[ids]} → (أستاذ) تأكيد حذفهم من مساحته
   لا يعدّل هذا الملف مساحة الأستاذ مباشرةً (تفاديًا للتعارض مع حفظه)،
   بل يضع الطالب في صندوق وارد تسحبه مساحة الأستاذ تلقائيًا. */
const J=(o,s=200,h={})=>new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...h}});
const TOKEN_RE=/^[A-Za-z0-9]{16,40}$/;
const MAX_PER_CLASS=300;
let ready=null;
export const ensureJoin=env=>ready||(ready=env.DB.batch([
  env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_class_joins(token TEXT PRIMARY KEY NOT NULL, owner_id TEXT NOT NULL, class_id TEXT NOT NULL, updated_at TEXT NOT NULL)'),
  env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_midad_joins_owner ON midad_class_joins(owner_id)'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_join_inbox(owner_id TEXT NOT NULL, student_id TEXT NOT NULL, class_id TEXT NOT NULL, student_json TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY(owner_id,student_id))'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_leave_inbox(owner_id TEXT NOT NULL, student_id TEXT NOT NULL, class_id TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY(owner_id,student_id))')
]).catch(e=>{ready=null;throw e}));

/* حدّ محاولات بسيط لكل عنوان IP (على مستوى النسخة) */
const hits=new Map();
function limited(request,max=15,win=10*60*1000){
  const ip=(request.headers.get('CF-Connecting-IP')||'x').slice(0,64),now=Date.now();
  let e=hits.get(ip);if(!e||now-e.start>=win)e={start:now,count:0};
  e.count++;hits.set(ip,e);
  if(hits.size>3000)for(const[k,v]of hits)if(now-v.start>=win)hits.delete(k);
  return e.count>max;
}
const teacherId=async(request,env)=>(await googleUser(request,env))?.id||null;
const normName=n=>String(n||'').normalize('NFKC').replace(/[\u064B-\u065F\u0670\u0640]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
const cleanName=n=>String(n||'').normalize('NFKC').replace(/[\u0000-\u001F\u007F<>]/g,'').replace(/\s+/g,' ').trim();
const rid=()=>'s'+Date.now().toString(36)+Array.from(crypto.getRandomValues(new Uint8Array(5))).map(b=>b.toString(36).padStart(2,'0')).join('');

export function publicPayload(w,student){
  const classId=student.classId,klass=(w.classes||[]).find(x=>x.id===classId)||null;
  const tasks=(w.activities||[]).filter(x=>x.kind==='task'&&x.assignment&&((x.assignment.scope==='student'&&x.assignment.studentId===student.id)||(x.assignment.scope!=='student'&&x.assignment.classId===classId)));
  return{
    teacher:w.teacher||'الأستاذ',school:w.school||'',year:w.year||'',
    students:[student],classes:klass?[klass]:[],
    lessons:(w.lessons||[]).filter(x=>!x.classId||x.classId===classId),
    activities:tasks,grades:[],
    classNotes:(w.classNotes||[]).filter(x=>x.classId===classId),
    schedule:(w.schedule||[]).filter(x=>!x.classId||x.classId===classId),
    attendance:[],notificationReads:[]
  };
}
async function loadWorkspace(env,owner){
  const row=await env.DB.prepare('SELECT workspace_json FROM midad_workspaces WHERE owner_id=?').bind(owner).first();
  if(!row)return null;try{return JSON.parse(row.workspace_json)}catch{return null}
}
export async function resolveToken(env,token){
  if(!TOKEN_RE.test(token||''))return null;
  const j=await env.DB.prepare('SELECT owner_id,class_id FROM midad_class_joins WHERE token=?').bind(token).first();
  if(!j)return null;
  const w=await loadWorkspace(env,j.owner_id);if(!w)return null;
  const klass=(w.classes||[]).find(c=>String(c.id)===j.class_id&&c.joinToken===token&&c.joinEnabled!==false);
  return klass?{owner:j.owner_id,classId:j.class_id,klass,workspace:w}:null;
}
export async function freeCode(env){
  for(let i=0;i<30;i++){
    const n=String(100000+(crypto.getRandomValues(new Uint32Array(1))[0]%900000));
    const hit=await env.DB.prepare('SELECT 1 x FROM midad_students WHERE student_code=?').bind(n).first()||await env.DB.prepare('SELECT 1 x FROM midad_accounts WHERE code=?').bind(n).first().catch(()=>null);
    if(!hit)return n;
  }
  throw new Error('code');
}

export async function onRequestGet({request,env}){
  try{
    await ensureJoin(env);
    const u=new URL(request.url);
    if(u.searchParams.get('leaves')){
      const owner=await teacherId(request,env);if(!owner)return J({error:'يلزم تسجيل دخول الأستاذ.'},401);
      const rs=await env.DB.prepare('SELECT student_id FROM midad_leave_inbox WHERE owner_id=? LIMIT 200').bind(owner).all();
      return J({ids:(rs.results||[]).map(r=>r.student_id)});
    }
    if(u.searchParams.get('inbox')){
      const owner=await teacherId(request,env);if(!owner)return J({error:'يلزم تسجيل دخول الأستاذ.'},401);
      const rs=await env.DB.prepare('SELECT student_json FROM midad_join_inbox WHERE owner_id=? ORDER BY created_at LIMIT 200').bind(owner).all();
      return J({students:(rs.results||[]).map(r=>{try{return JSON.parse(r.student_json)}catch{return null}}).filter(Boolean)});
    }
    if(limited(request,40))return J({error:'محاولات كثيرة. انتظر قليلًا.'},429);
    const r=await resolveToken(env,u.searchParams.get('t')||'');
    if(!r)return J({error:'رمز الانضمام غير صالح أو أُوقف من طرف الأستاذ.'},404);
    return J({className:r.klass.name||'القسم',level:r.klass.level||'',teacher:r.workspace.teacher||'الأستاذ',school:r.workspace.school||''});
  }catch(e){console.error(e);return J({error:'تعذر تحميل البيانات.'},500)}
}

export async function onRequestPost({request,env}){
  try{
    await ensureJoin(env);
    let b;try{b=await request.json()}catch{return J({error:'طلب غير صالح.'},400)}
    if(Array.isArray(b.ackLeaves)){
      const owner=await teacherId(request,env);if(!owner)return J({error:'يلزم تسجيل دخول الأستاذ.'},401);
      const ids=b.ackLeaves.map(String).slice(0,200);
      if(ids.length)await env.DB.batch(ids.map(id=>env.DB.prepare('DELETE FROM midad_leave_inbox WHERE owner_id=? AND student_id=?').bind(owner,id)));
      return J({ok:true});
    }
    if(Array.isArray(b.ack)){
      const owner=await teacherId(request,env);if(!owner)return J({error:'يلزم تسجيل دخول الأستاذ.'},401);
      const ids=b.ack.map(String).slice(0,200);
      if(ids.length)await env.DB.batch(ids.map(id=>env.DB.prepare('DELETE FROM midad_join_inbox WHERE owner_id=? AND student_id=?').bind(owner,id)));
      return J({ok:true});
    }
    if(limited(request,12))return J({error:'محاولات كثيرة. انتظر بضع دقائق ثم حاول مجددًا.'},429);
    const name=cleanName(b.name);
    if(name.length<3||name.length>70||!name.includes(' '))return J({error:'اكتب اسمك الكامل (الاسم واللقب).'},400);
    const r=await resolveToken(env,String(b.token||''));
    if(!r)return J({error:'رمز الانضمام غير صالح أو أُوقف من طرف الأستاذ.'},404);
    const key=normName(name);
    const inClass=(r.workspace.students||[]).filter(s=>s.classId===r.classId);
    const pend=await env.DB.prepare('SELECT student_json FROM midad_join_inbox WHERE owner_id=? AND class_id=?').bind(r.owner,r.classId).all();
    const pending=(pend.results||[]).map(x=>{try{return JSON.parse(x.student_json)}catch{return null}}).filter(Boolean);
    if(inClass.length+pending.length>=MAX_PER_CLASS)return J({error:'وصل القسم إلى الحد الأقصى من الطلاب.'},409);
    if([...inClass,...pending].some(s=>normName(s.name)===key))
      return J({error:'هذا الاسم مسجّل مسبقًا في القسم. إن كنت قد انضممت من قبل فاستخدم المعرّف الذي ظهر لك، وإلا أضف لقبك أو اسمًا مميزًا.'},409);
    const student={id:rid(),name,classId:r.classId,studentCode:await freeCode(env),joinedVia:'qr',joinedAt:new Date().toISOString()};
    const now=new Date().toISOString();
    await env.DB.batch([
      env.DB.prepare('INSERT INTO midad_join_inbox(owner_id,student_id,class_id,student_json,created_at) VALUES(?,?,?,?,?)').bind(r.owner,student.id,r.classId,JSON.stringify(student),now),
      env.DB.prepare('INSERT INTO midad_students(student_code,owner_id,student_id,payload_json,updated_at) VALUES(?,?,?,?,?)').bind(student.studentCode,r.owner,student.id,JSON.stringify(publicPayload(r.workspace,student)),now)
    ]);
    return J({ok:true,student:{name:student.name,studentCode:student.studentCode},className:r.klass.name||'القسم'});
  }catch(e){console.error('join failed',e);return J({error:'تعذر إتمام الانضمام. حاول مجددًا.'},500)}
}
