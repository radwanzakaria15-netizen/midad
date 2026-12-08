/* أقسام الطالب (مثل Classroom).
   POST {action:'list', code}
   POST {action:'join', code, classCode | token}
   POST {action:'link', code, memberCode}   ← ضم معرّف قديم أعطاه أستاذ
   POST {action:'leave', code, memberCode}  ← إلغاء التسجيل من قسم */
import {ensureLocks,findStudent,findLock,sha256} from './_middleware.js';
import {ensureJoin,resolveToken,publicPayload,freeCode} from './join.js';
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const Q=(env,sql,...a)=>env.DB.prepare(sql).bind(...a);
const digits=v=>String(v??'').replace(/\D/g,'');
const norm=n=>String(n||'').normalize('NFKC').replace(/[ً-ٰٟـ]/g,'').replace(/\s+/g,' ').trim().toLowerCase();
/* رمز القسم القصير مشتق من رمز QR، وتحسبه واجهة الأستاذ بالطريقة نفسها. */
const ALPHABET='abcdefghjkmnpqrstuvwxyz23456789';
const classCodeOf=async token=>(await sha256('class:'+token)).slice(0,14).match(/../g).map(h=>ALPHABET[parseInt(h,16)%ALPHABET.length]).join('');
const attempts=new Map();
function limited(request){
  const ip=request.headers.get('CF-Connecting-IP')||'x',now=Date.now();
  let e=attempts.get(ip);if(!e||now-e.start>600000)e={start:now,count:0};
  e.count++;attempts.set(ip,e);if(attempts.size>3000)attempts.clear();
  return e.count>30;
}
const parse=row=>{try{return JSON.parse(row.payload_json)}catch{return null}};
async function recordsOf(env,account){
  const rows=(await Q(env,'SELECT s.student_code,s.owner_id,s.student_id,s.payload_json FROM midad_memberships m JOIN midad_students s ON s.owner_id=m.owner_id AND s.student_id=m.student_id WHERE m.account_code=?',account).all()).results||[];
  return rows.map(r=>{
    const w=parse(r),student=w?.students?.find(x=>String(x.id)===r.student_id);if(!student)return null;
    const klass=(w.classes||[]).find(c=>c.id===student.classId)||{};
    return{owner:r.owner_id,studentId:r.student_id,classId:String(student.classId),code:r.student_code,className:klass.name||'القسم',level:klass.level||'',teacher:w.teacher||'الأستاذ',look:{theme:klass.cardTheme??'',art:klass.cardArt??''}};
  }).filter(Boolean);
}
/* يعيد الحساب، وينشئه عند أول دخول بمعرّف قديم. */
async function openAccount(env,code){
  const found=await Q(env,'SELECT code,name FROM midad_accounts WHERE code=?',code).first();
  if(found)return{account:found};
  const record=await findStudent(env,code);if(!record)return{error:J({error:'المعرّف غير صحيح أو غير متاح.'},401)};
  if(await Q(env,'SELECT 1 x FROM midad_memberships WHERE owner_id=? AND student_id=?',record.owner_id,record.student_id).first())
    return{error:J({error:'هذا المعرّف مضموم إلى معرّفك الرئيسي. ادخل بالمعرّف الرئيسي.'},409)};
  const w=parse(await Q(env,'SELECT payload_json FROM midad_students WHERE student_code=?',code).first());
  const name=w?.students?.find(x=>String(x.id)===record.student_id)?.name||'طالب';
  const statements=[
    Q(env,'INSERT INTO midad_accounts(code,name) VALUES(?,?)',code,name),
    Q(env,'INSERT INTO midad_memberships(owner_id,student_id,account_code) VALUES(?,?,?)',record.owner_id,record.student_id,code)
  ];
  /* كلمة مرور وُضعت قبل إنشاء الحساب تنتقل إليه. */
  statements.push(Q(env,"UPDATE midad_student_locks SET owner_id='@account',student_id=? WHERE owner_id=? AND student_id=?",code,record.owner_id,record.student_id));
  await env.DB.batch(statements);
  return{account:{code,name}};
}
async function listing(env,account){
  const classes=(await recordsOf(env,account.code)).map(({code,className,level,teacher,look})=>({code,className,level,teacher,look}));
  return J({account,classes});
}
async function findClass(env,body){
  let token=String(body.token||'');
  if(!token){
    const wanted=String(body.classCode||'').trim().toLowerCase();
    if(wanted.length!==7)return null;
    for(const row of (await env.DB.prepare('SELECT token FROM midad_class_joins').all()).results||[])
      if(await classCodeOf(row.token)===wanted){token=row.token;break}
  }
  return token?resolveToken(env,token):null;
}
export async function onRequestPost({request,env}){
  try{
    await ensureLocks(env);await ensureJoin(env);
    if(limited(request))return J({error:'محاولات كثيرة. انتظر بضع دقائق.'},429);
    const body=await request.json().catch(()=>({})),code=digits(body.code);
    if(code.length!==6)return J({error:'أدخل معرّفاً من ستة أرقام.'},400);
    const {account,error}=await openAccount(env,code);if(error)return error;
    if(body.action==='join'){
      const target=await findClass(env,body);
      if(!target)return J({error:'رمز القسم غير صحيح أو أوقفه الأستاذ.'},404);
      if((await recordsOf(env,account.code)).some(r=>r.owner===target.owner&&r.classId===target.classId))return listing(env,account);
      const student={id:'s'+crypto.randomUUID().replace(/-/g,'').slice(0,16),name:account.name,classId:target.classId,studentCode:await freeCode(env),joinedVia:'code',joinedAt:new Date().toISOString()};
      const now=student.joinedAt;
      await env.DB.batch([
        Q(env,'INSERT INTO midad_join_inbox(owner_id,student_id,class_id,student_json,created_at) VALUES(?,?,?,?,?)',target.owner,student.id,target.classId,JSON.stringify(student),now),
        Q(env,'INSERT INTO midad_students(student_code,owner_id,student_id,payload_json,updated_at) VALUES(?,?,?,?,?)',student.studentCode,target.owner,student.id,JSON.stringify(publicPayload(target.workspace,student)),now),
        Q(env,'INSERT INTO midad_memberships(owner_id,student_id,account_code) VALUES(?,?,?)',target.owner,student.id,account.code)
      ]);
      return listing(env,account);
    }
    if(body.action==='leave'){
      const rec=(await recordsOf(env,account.code)).find(r=>r.code===digits(body.memberCode));
      if(!rec)return listing(env,account);
      await env.DB.batch([
        Q(env,'DELETE FROM midad_memberships WHERE owner_id=? AND student_id=? AND account_code=?',rec.owner,rec.studentId,account.code),
        Q(env,'DELETE FROM midad_students WHERE owner_id=? AND student_id=?',rec.owner,rec.studentId),
        Q(env,'INSERT OR REPLACE INTO midad_leave_inbox(owner_id,student_id,class_id,created_at) VALUES(?,?,?,?)',rec.owner,rec.studentId,rec.classId,new Date().toISOString())
      ]);
      return listing(env,account);
    }
    if(body.action==='link'){
      const other=digits(body.memberCode),record=await findStudent(env,other);
      if(!record||other===account.code)return J({error:'المعرّف الآخر غير صحيح.'},404);
      const m=await Q(env,'SELECT account_code FROM midad_memberships WHERE owner_id=? AND student_id=?',record.owner_id,record.student_id).first();
      if(m?.account_code===account.code)return listing(env,account);
      const lockId=m?{owner_id:'@account',student_id:m.account_code}:record;
      if(await findLock(env,lockId))return J({error:'هذا المعرّف مرتبط بحساب آخر. اطلب من الأستاذ إعادة تعيينه.'},403);
      if(m){
        await env.DB.batch([Q(env,'UPDATE midad_memberships SET account_code=? WHERE account_code=?',account.code,m.account_code),Q(env,'DELETE FROM midad_accounts WHERE code=?',m.account_code)]);
      }else await Q(env,'INSERT INTO midad_memberships(owner_id,student_id,account_code) VALUES(?,?,?)',record.owner_id,record.student_id,account.code).run();
      return listing(env,account);
    }
    return listing(env,account);
  }catch(e){console.error('student classes',e);return J({error:'تعذر تحميل أقسامك.'},500)}
}
