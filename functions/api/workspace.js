import {googleUser} from './_middleware.js';
import {tasksForStudent,answerKey} from './_activities.js';
import {notify} from './_push.js';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
let joinReady=null;
const ensureJoinTables=env=>joinReady||(joinReady=env.DB.batch([
  env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_class_joins(token TEXT PRIMARY KEY NOT NULL, owner_id TEXT NOT NULL, class_id TEXT NOT NULL, updated_at TEXT NOT NULL)'),
  env.DB.prepare('CREATE INDEX IF NOT EXISTS idx_midad_joins_owner ON midad_class_joins(owner_id)'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_join_inbox(owner_id TEXT NOT NULL, student_id TEXT NOT NULL, class_id TEXT NOT NULL, student_json TEXT NOT NULL, created_at TEXT NOT NULL, PRIMARY KEY(owner_id,student_id))'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_activity_keys(owner_id TEXT NOT NULL, task_id TEXT NOT NULL, key_json TEXT NOT NULL, updated_at TEXT NOT NULL, PRIMARY KEY(owner_id,task_id))')
]).catch(e=>{joinReady=null;throw e}));
const teacherId=async(request,env)=>(await googleUser(request,env))?.id||null;
function publicStudentRecord(student){
  return {id:String(student?.id||''),name:String(student?.name||''),studentCode:String(student?.studentCode||''),classId:String(student?.classId||'')};
}
function publicStudentWorkspace(w,student){
  const safeStudent=publicStudentRecord(student);
  const classId=safeStudent.classId||'';
  const klass=(w.classes||[]).find(x=>x.id===classId)||null;
  /* المنشور فقط يصل إلى الطالب، وبلا الإجابات النموذجية */
  const tasks=tasksForStudent(w,student);
  const grades=(w.grades||[]).filter(x=>x.studentId===student.id&&x.published);
  const lessons=(w.lessons||[]).filter(x=>!x.classId||x.classId===classId);
  const classNotes=(w.classNotes||[]).filter(x=>x.classId===classId);
  const schedule=(w.schedule||[]).filter(x=>!x.classId||x.classId===classId);
  return {
    teacher:w.teacher||'الأستاذ',
    school:w.school||'',
    year:w.year||'',
    students:[safeStudent],
    classes:klass?[klass]:[],
    lessons,activities:tasks,grades,classNotes,schedule,
    attendance:(w.attendance||[]).filter(x=>x.studentId===student.id),
    notificationReads:[]
  };
}
export async function onRequest(context){
  const {request,env}=context;
  if(request.method!=='GET'&&request.method!=='PUT'&&request.method!=='POST')return json({error:'طريقة الطلب غير مدعومة.'},405);
  let owner;
  try{owner=await teacherId(request,env);}catch(e){return json({error:e.message},500);}
  if(!owner)return json({error:'يلزم تسجيل دخول الأستاذ أو أن الجلسة انتهت.'},401);
  if(request.method==='GET'){
    try{
      const row=await env.DB.prepare('SELECT workspace_json, updated_at FROM midad_workspaces WHERE owner_id=?').bind(owner).first();
      if(!row)return json({error:'لا توجد مساحة سحابية بعد.'},404);
      let workspace;
      try{workspace=JSON.parse(row.workspace_json);}catch{return json({error:'تعذر قراءة بيانات مساحة العمل.'},500);}
      return json({workspace,updatedAt:row.updated_at});
    }catch(error){
      console.error('Midad workspace GET failed:',error);
      return json({error:'تعذر تحميل مساحة العمل من قاعدة البيانات. تحقق من سجل وظائف Cloudflare.'},500);
    }
  }
  let body;
  try{body=await request.json();}catch{return json({error:'صيغة البيانات غير صحيحة.'},400);}
  const workspace=body?.workspace;
  if(!workspace||typeof workspace!=='object'||!Array.isArray(workspace.students)||!Array.isArray(workspace.classes))return json({error:'بيانات مساحة العمل ناقصة.'},400);
  const serialized=JSON.stringify(workspace);
  if(serialized.length>850000)return json({error:'حجم مساحة العمل يتجاوز الحد المسموح حالياً.'},413);
  const now=new Date().toISOString();
  try{
    await env.DB.prepare('INSERT INTO midad_workspaces(owner_id,workspace_json,updated_at) VALUES(?,?,?) ON CONFLICT(owner_id) DO UPDATE SET workspace_json=excluded.workspace_json,updated_at=excluded.updated_at').bind(owner,serialized,now).run();
    await ensureJoinTables(env);
    /* لا نحذف الطلاب المنضمّين عبر QR الذين لم تستلمهم مساحة الأستاذ بعد */
    const statements=[env.DB.prepare('DELETE FROM midad_students WHERE owner_id=? AND student_id NOT IN (SELECT student_id FROM midad_join_inbox WHERE owner_id=?)').bind(owner,owner)];
    /* تسجيل رموز انضمام الأقسام (QR) */
    statements.push(env.DB.prepare('DELETE FROM midad_class_joins WHERE owner_id=?').bind(owner));
    for(const c of workspace.classes){
      const tk=String(c?.joinToken||'');
      if(c?.id&&/^[A-Za-z0-9]{16,40}$/.test(tk)&&c.joinEnabled!==false)statements.push(env.DB.prepare('INSERT INTO midad_class_joins(token,owner_id,class_id,updated_at) VALUES(?,?,?,?) ON CONFLICT(token) DO NOTHING').bind(tk,owner,String(c.id),now));
    }
    /* مفاتيح التصحيح الآلي للأنشطة التفاعلية: على الخادم فقط */
    statements.push(env.DB.prepare('DELETE FROM midad_activity_keys WHERE owner_id=?').bind(owner));
    for(const t of (workspace.activities||[])){
      if(!t||t.kind!=='task'||!t.id)continue;
      const key=answerKey(t);
      if(key)statements.push(env.DB.prepare('INSERT OR REPLACE INTO midad_activity_keys(owner_id,task_id,key_json,updated_at) VALUES(?,?,?,?)').bind(owner,String(t.id),JSON.stringify(key),now));
    }
    const baseCount=statements.length;
    for(const student of workspace.students){
      const code=String(student?.studentCode||'');
      if(!/^\d{6}$/.test(code)||!student?.id)continue;
      const payload=publicStudentWorkspace(workspace,student);
      statements.push(env.DB.prepare('INSERT OR REPLACE INTO midad_students(student_code,owner_id,student_id,payload_json,updated_at) VALUES(?,?,?,?,?)').bind(code,owner,String(student.id),JSON.stringify(payload),now));
    }
    const before=(await env.DB.prepare('SELECT student_code,payload_json FROM midad_students WHERE owner_id=?').bind(owner).all()).results;
    await env.DB.batch(statements);
    const news=new Map();
    for(const row of before){
      const student=workspace.students.find(s=>String(s?.studentCode||'')===row.student_code);if(!student)continue;
      const old=JSON.parse(row.payload_json),now2=publicStudentWorkspace(workspace,student),msgs=[];
      for(const [list,label] of [['lessons','درس جديد'],['activities','نشاط جديد']]){
        const ids=new Set((old[list]||[]).map(x=>x.id));
        for(const x of now2[list]||[])if(!ids.has(x.id))msgs.push(label+': '+String(x.title||x.category||'').slice(0,100));
      }
      if(msgs.length)news.set(row.student_code,msgs.length===1?msgs[0]:'لديك '+msgs.length+' مستجدات في مِداد');
    }
    if(news.size)await notify(env,code=>news.get(code));
    return json({ok:true,updatedAt:now,studentsPublished:statements.length-baseCount});
  }catch(error){
    if(String(error?.message||'').includes('UNIQUE'))return json({error:'يوجد تكرار في معرّف طالب من ستة أرقام. غيّر المعرّف المكرر ثم أعد الحفظ.'},409);
    return json({error:'تعذر حفظ مساحة العمل في قاعدة البيانات.'},500);
  }
}