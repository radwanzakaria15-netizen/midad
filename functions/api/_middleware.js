const cors={
  'Access-Control-Allow-Origin':'https://radwanzakaria15-netizen.github.io',
  'Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers':'Content-Type,Authorization,X-Student-Key',
  'Access-Control-Max-Age':'86400'
};
const GUARDED=/^\/api\/(student|student-action|student-auth)\/?$/;
const digits=v=>String(v??'').replace(/\D/g,'');
export const sha256=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))).map(b=>b.toString(16).padStart(2,'0')).join('');
export const sessionKey=hash=>sha256('session:'+hash);
let ready=null;
export const ensureLocks=env=>ready||(ready=env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_student_locks(owner_id TEXT NOT NULL, student_id TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, fails INTEGER NOT NULL DEFAULT 0, blocked_until INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(owner_id,student_id))').run().catch(e=>{ready=null;throw e}));
export async function findStudent(env,code){
  code=digits(code);if(!/^\d{6}$/.test(code))return null;
  return env.DB.prepare('SELECT owner_id,student_id FROM midad_students WHERE student_code=?').bind(code).first();
}
export const findLock=(env,s)=>env.DB.prepare('SELECT * FROM midad_student_locks WHERE owner_id=? AND student_id=?').bind(s.owner_id,s.student_id).first();

/* كل طلب يحمل معرّف طالب محمي بكلمة مرور يجب أن يحمل مفتاح الجلسة أيضاً. */
async function guard(request,env){
  const url=new URL(request.url);
  if(!GUARDED.test(url.pathname))return null;
  const codes=[url.searchParams.get('code')];
  if(request.method==='POST'){
    const b=await request.clone().json().catch(()=>null);
    codes.push(b?.code,b?.passkey?.code,b?.google?.code);
  }
  for(const code of codes.filter(Boolean)){
    await ensureLocks(env);
    const student=await findStudent(env,code);if(!student)continue;
    const lock=await findLock(env,student);
    if(lock&&request.headers.get('X-Student-Key')!==await sessionKey(lock.hash))
      return new Response(JSON.stringify({error:'هذا الحساب محمي بكلمة مرور.',locked:true}),{status:401,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
  }
  return null;
}
export async function onRequest(ctx){
  if(ctx.request.method==='OPTIONS')return new Response(null,{status:204,headers:cors});
  const res=await guard(ctx.request,ctx.env)||await ctx.next();
  const r=new Response(res.body,res);
  Object.entries(cors).forEach(([k,v])=>r.headers.set(k,v));
  return r;
}
