/* حساب الطالب (مثل Classroom).
   POST {action:'register', name, login, password}
   POST {action:'login', login, password}
   POST {action:'google'} + Authorization (رمز جلسة Google من Supabase)
   الرد: {code, name, key}، و key يُرسل لاحقاً في X-Student-Key. */
import {ensureLocks,findLock,sessionKey,googleUser} from './_middleware.js';
import {ensureJoin,freeCode} from './join.js';
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const Q=(env,sql,...a)=>env.DB.prepare(sql).bind(...a);
const hex=bytes=>Array.from(new Uint8Array(bytes)).map(b=>b.toString(16).padStart(2,'0')).join('');
const random=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
async function derive(password,salt){
  const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:new TextEncoder().encode(salt),iterations:100000},key,256));
}
const cleanName=n=>String(n||'').normalize('NFKC').replace(/[\u0000-\u001F\u007F<>]/g,'').replace(/\s+/g,' ').trim().slice(0,70);
const cleanLogin=v=>String(v||'').normalize('NFKC').trim().toLowerCase();
const attempts=new Map();
function limited(request){
  const ip=request.headers.get('CF-Connecting-IP')||'x',now=Date.now();
  let e=attempts.get(ip);if(!e||now-e.start>600000)e={start:now,count:0};
  e.count++;attempts.set(ip,e);if(attempts.size>3000)attempts.clear();
  return e.count>80; /* قسم كامل قد يشترك في عنوان واحد */
}
/* مفتاح الجلسة مبني على سر عشوائي للحساب، فلا يكفي معرفة المعرّف للدخول. */
async function session(env,code){
  const account=await Q(env,'SELECT code,name FROM midad_accounts WHERE code=?',code).first();
  if(!account)return J({error:'لم يعد هذا الحساب موجوداً.'},404);
  const id={owner_id:'@account',student_id:code};
  await Q(env,"INSERT OR IGNORE INTO midad_student_locks(owner_id,student_id,salt,hash,fails,blocked_until) VALUES('@account',?,'',?,0,0)",code,random(32)).run();
  return J({code,name:account.name,key:await sessionKey((await findLock(env,id)).hash)});
}
async function create(env,name,login,salt,hash){
  const code=await freeCode(env);
  await env.DB.batch([
    Q(env,'INSERT INTO midad_logins(login,account_code,salt,hash) VALUES(?,?,?,?)',login,code,salt,hash),
    Q(env,'INSERT INTO midad_accounts(code,name) VALUES(?,?)',code,name)
  ]);
  return session(env,code);
}
export async function onRequestPost({request,env}){
  try{
    await ensureLocks(env);await ensureJoin(env);
    if(limited(request))return J({error:'محاولات كثيرة. انتظر بضع دقائق.'},429);
    const b=await request.json().catch(()=>({}));
    if(b.action==='google'){
      const user=await googleUser(request,env);
      if(!user)return J({error:'تعذر التحقق من حساب Google.'},401);
      const found=await Q(env,'SELECT account_code FROM midad_logins WHERE login=?','g:'+user.id).first();
      if(found)return session(env,found.account_code);
      const meta=user.user_metadata||{};
      return create(env,cleanName(meta.full_name||meta.name||String(user.email||'').split('@')[0])||'طالب','g:'+user.id,'','');
    }
    const login=cleanLogin(b.login),password=String(b.password||'');
    if(login.length<3||login.length>80||/\s/.test(login))return J({error:'اكتب اسم مستخدم (3 أحرف على الأقل، دون فراغات) أو بريدك.'},400);
    if(password.length<6||password.length>64)return J({error:'كلمة المرور من 6 إلى 64 حرفاً.'},400);
    const row=await Q(env,'SELECT * FROM midad_logins WHERE login=?','u:'+login).first();
    if(b.action==='register'){
      const name=cleanName(b.name);
      if(name.length<3||!name.includes(' '))return J({error:'اكتب اسمك الكامل (الاسم واللقب).'},400);
      if(row)return J({error:'اسم المستخدم أو البريد مسجّل مسبقاً.'},409);
      const salt=random(16);
      return create(env,name,'u:'+login,salt,await derive(password,salt));
    }
    if(b.action!=='login')return J({error:'طلب غير صالح'},400);
    const wrong=()=>J({error:'اسم المستخدم أو كلمة المرور غير صحيحة.'},403);
    if(!row)return wrong();
    if(row.blocked_until>Date.now())return J({error:'محاولات خاطئة كثيرة. انتظر 15 دقيقة.'},429);
    if(await derive(password,row.salt)!==row.hash){
      const fails=row.fails+1,blocked=fails>=5;
      await Q(env,'UPDATE midad_logins SET fails=?,blocked_until=? WHERE login=?',blocked?0:fails,blocked?Date.now()+900000:0,row.login).run();
      return wrong();
    }
    await Q(env,'UPDATE midad_logins SET fails=0 WHERE login=?',row.login).run();
    return session(env,row.account_code);
  }catch(e){console.error('student account',e);return J({error:'تعذر إتمام العملية. حاول مجدداً.'},500)}
}
