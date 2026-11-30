const RATE_LIMIT_MAX = 12;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const lookupAttempts = new Map(); // Best-effort per Pages isolate; not a global Cloudflare limit.
const json=(data,status=200,extraHeaders={})=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extraHeaders}});
function lookupRateLimit(request){
  const key=(request.headers.get('CF-Connecting-IP')||'unknown').trim().slice(0,64)||'unknown';
  const now=Date.now();
  let entry=lookupAttempts.get(key);
  if(!entry||now-entry.start>=RATE_LIMIT_WINDOW_MS)entry={start:now,count:0};
  if(entry.count>=RATE_LIMIT_MAX){
    lookupAttempts.set(key,entry);
    return Math.max(1,Math.ceil((RATE_LIMIT_WINDOW_MS-(now-entry.start))/1000));
  }
  entry.count++;
  lookupAttempts.set(key,entry);
  if(lookupAttempts.size>4000){
    for(const [ip,item] of lookupAttempts){
      if(now-item.start>=RATE_LIMIT_WINDOW_MS)lookupAttempts.delete(ip);
    }
    while(lookupAttempts.size>4000)lookupAttempts.delete(lookupAttempts.keys().next().value);
  }
  return 0;
}
function publicStudentRecord(student){
  return {id:String(student?.id||''),name:String(student?.name||''),studentCode:String(student?.studentCode||''),classId:String(student?.classId||'')};
}
async function lookupStudent(request,env,code){
  const retrySeconds=lookupRateLimit(request);
  if(retrySeconds)return json({error:'كثرت محاولات الدخول. انتظر قليلاً ثم حاول مجدداً.'},429,{'Retry-After':String(retrySeconds)});
  if(!/^\d{6}$/.test(code))return json({error:'أدخل معرّفاً صحيحاً من ستة أرقام.'},400);
  try{
    const row=await env.DB.prepare('SELECT payload_json FROM midad_students WHERE student_code=?').bind(code).first();
    if(!row)return json({error:'المعرّف غير صحيح أو غير متاح.'},401);
    const workspace=JSON.parse(row.payload_json);
    const student=Array.isArray(workspace.students)?workspace.students.find(item=>String(item.studentCode||'')===code):null;
    if(!student)return json({error:'بيانات المتعلم غير مكتملة.'},500);
    const safeStudent=publicStudentRecord(student);
    // Older published records may contain other students or teacher-only notes.
    return json({student:safeStudent,workspace:{...workspace,students:[safeStudent]}});
  }catch(error){
    console.error('Midad student lookup failed:',error);
    return json({error:'تعذر تحميل فضاء المتعلم حالياً.'},500);
  }
}
export async function onRequestGet({request,env}){
  const url=new URL(request.url);
  return lookupStudent(request,env,(url.searchParams.get('code')||'').trim());
}
export async function onRequestPost({request,env}){
  let body;
  try{body=await request.json();}catch{return json({error:'صيغة البيانات غير صحيحة.'},400);}
  return lookupStudent(request,env,typeof body?.code==='string'?body.code.trim():'');
}