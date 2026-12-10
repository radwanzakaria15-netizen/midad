const cors={
  'Access-Control-Allow-Origin':'https://radwanzakaria15-netizen.github.io',
  'Access-Control-Allow-Methods':'GET,POST,PUT,OPTIONS',
  'Access-Control-Allow-Headers':'Content-Type,Authorization,X-Student-Key',
  'Access-Control-Max-Age':'86400'
};
const GUARDED=/^\/api\/(student|student-action|student-auth|student-classes|push)\/?$/;
const digits=v=>String(v??'').replace(/\D/g,'');
export const sha256=async text=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))).map(b=>b.toString(16).padStart(2,'0')).join('');
export const sessionKey=hash=>sha256('session:'+hash);
let ready=null;
export const ensureLocks=env=>ready||(ready=env.DB.batch([
  env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_student_locks(owner_id TEXT NOT NULL, student_id TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, fails INTEGER NOT NULL DEFAULT 0, blocked_until INTEGER NOT NULL DEFAULT 0, PRIMARY KEY(owner_id,student_id))'),
  /* حساب الطالب في المنصة، والأقسام (سجلات الأساتذة) المضمومة إليه. */
  env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_accounts(code TEXT PRIMARY KEY NOT NULL, name TEXT NOT NULL)'),
  env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_memberships(owner_id TEXT NOT NULL, student_id TEXT NOT NULL, account_code TEXT NOT NULL, PRIMARY KEY(owner_id,student_id))'),
  /* وسائل دخول الطالب: u:اسم_أو_بريد (بكلمة مرور) أو g:معرّف_حساب_Google */
  env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_logins(login TEXT PRIMARY KEY NOT NULL, account_code TEXT NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL, fails INTEGER NOT NULL DEFAULT 0, blocked_until INTEGER NOT NULL DEFAULT 0)')
]).catch(e=>{ready=null;throw e}));
/* مستخدم Supabase بشرط أن يكون حسابه مرتبطاً بـ Google، وإلا null. */
export async function googleUser(request,env){
  const t=(request.headers.get('Authorization')||'').match(/^Bearer\s+(.+)$/i);
  if(!t)return null;
  if(!env.SUPABASE_URL||!env.SUPABASE_ANON_KEY)throw new Error('إعدادات التحقق من الحساب غير مكتملة في Cloudflare.');
  const r=await fetch(env.SUPABASE_URL.replace(/\/$/,'')+'/auth/v1/user',{headers:{apikey:env.SUPABASE_ANON_KEY,Authorization:'Bearer '+t[1]}});
  if(!r.ok)return null;
  const u=await r.json(),meta=u?.app_metadata||{};
  return u?.id&&(meta.providers||[meta.provider]).includes('google')?u:null;
}
/* هوية القفل: الحساب إن وُجد، وإلا سجل الطالب نفسه. */
export async function identity(env,code){
  code=digits(code);if(!/^\d{6}$/.test(code))return null;
  const account=a=>({owner_id:'@account',student_id:a});
  if(await env.DB.prepare('SELECT 1 x FROM midad_accounts WHERE code=?').bind(code).first())return account(code);
  const student=await findStudent(env,code);if(!student)return null;
  const m=await env.DB.prepare('SELECT account_code FROM midad_memberships WHERE owner_id=? AND student_id=?').bind(student.owner_id,student.student_id).first();
  return m?account(m.account_code):student;
}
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
    const student=await identity(env,code);if(!student)continue;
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
