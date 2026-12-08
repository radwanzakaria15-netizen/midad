/* كلمة مرور اختيارية لحساب الطالب.
   GET ?code=  → {locked}
   POST {action:'unlock'|'set'|'remove', code, password, current}
   POST {action:'reset', code} + Authorization (الأستاذ، عند نسيان الطالب كلمته) */
import {ensureLocks,findStudent,identity,findLock,sessionKey,googleUser} from './_middleware.js';
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const hex=bytes=>Array.from(new Uint8Array(bytes)).map(b=>b.toString(16).padStart(2,'0')).join('');
async function derive(password,salt){
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:100000},key,256));
}
const teacherId=async(request,env)=>(await googleUser(request,env))?.id||null;
/* خمس محاولات خاطئة توقف الحساب 15 دقيقة. */
async function checkPassword(env,s,lock,password){
  if(lock.blocked_until>Date.now())return J({error:'محاولات خاطئة كثيرة. انتظر 15 دقيقة.'},429);
  if(await derive(String(password||''),lock.salt)===lock.hash){
    await env.DB.prepare('UPDATE midad_student_locks SET fails=0 WHERE owner_id=? AND student_id=?').bind(s.owner_id,s.student_id).run();
    return null;
  }
  const fails=lock.fails+1,blocked=fails>=5;
  await env.DB.prepare('UPDATE midad_student_locks SET fails=?,blocked_until=? WHERE owner_id=? AND student_id=?').bind(blocked?0:fails,blocked?Date.now()+15*60000:0,s.owner_id,s.student_id).run();
  return J({error:'كلمة المرور غير صحيحة.'},403);
}
export async function onRequestGet({request,env}){
  try{
    await ensureLocks(env);
    const s=await identity(env,new URL(request.url).searchParams.get('code'));
    if(!s)return J({error:'معرّف غير صالح'},401);
    return J({locked:!!await findLock(env,s)});
  }catch(e){console.error(e);return J({error:'تعذر تحميل البيانات'},500)}
}
export async function onRequestPost({request,env}){
  try{
    await ensureLocks(env);
    const b=await request.json().catch(()=>({})),s=await identity(env,b.code);
    if(!s)return J({error:'معرّف غير صالح'},401);
    const lock=await findLock(env,s),drop=()=>env.DB.prepare('DELETE FROM midad_student_locks WHERE owner_id=? AND student_id=?').bind(s.owner_id,s.student_id).run();
    const registered=s.owner_id==='@account'&&await env.DB.prepare('SELECT 1 x FROM midad_logins WHERE account_code=?').bind(s.student_id).first();
    if(registered&&b.action!=='reset')return J({error:'هذا الحساب يُدار من شاشة دخول الطالب.'},403);
    if(b.action==='reset'){
      if(await teacherId(request,env)!==(await findStudent(env,b.code))?.owner_id)return J({error:'غير مصرّح'},401);
      await drop();
      if(registered)await env.DB.prepare('DELETE FROM midad_logins WHERE account_code=?').bind(s.student_id).run();
      return J({ok:true});
    }
    if(b.action==='unlock'){
      if(!lock)return J({ok:true,key:''});
      return await checkPassword(env,s,lock,b.password)||J({ok:true,key:await sessionKey(lock.hash)});
    }
    if(b.action==='set'||b.action==='remove'){
      if(lock){const bad=await checkPassword(env,s,lock,b.current);if(bad)return bad}
      if(b.action==='remove'){await drop();return J({ok:true,key:''})}
      const password=String(b.password||'');
      if(password.length<4||password.length>64)return J({error:'كلمة المرور من 4 إلى 64 حرفاً.'},400);
      const salt=hex(crypto.getRandomValues(new Uint8Array(16))),hash=await derive(password,salt);
      await env.DB.prepare('INSERT OR REPLACE INTO midad_student_locks(owner_id,student_id,salt,hash,fails,blocked_until) VALUES(?,?,?,?,0,0)').bind(s.owner_id,s.student_id,salt,hash).run();
      return J({ok:true,key:await sessionKey(hash)});
    }
    return J({error:'طلب غير صالح'},400);
  }catch(e){console.error(e);return J({error:'حدث خطأ غير متوقع'},500)}
}
