import {ensurePush,vapid} from './_push.js';
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});
const HOSTS=/(^|\.)(googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
export async function onRequestGet({env}){await ensurePush(env);return J({key:(await vapid(env)).pub})}
export async function onRequestPost({request,env}){
  const b=await request.json().catch(()=>null),code=String(b?.code||''),s=b?.subscription;
  let host='';try{const u=new URL(s.endpoint);if(u.protocol==='https:')host=u.hostname}catch{}
  if(!/^\d{6}$/.test(code)||!HOSTS.test(host)||!s.keys?.p256dh||!s.keys?.auth)return J({error:'طلب غير صالح'},400);
  await ensurePush(env);
  if(!await env.DB.prepare('SELECT 1 x FROM midad_students WHERE student_code=?').bind(code).first())return J({error:'معرّف غير صالح'},401);
  await env.DB.prepare('INSERT OR REPLACE INTO midad_push(endpoint,code,sub_json) VALUES(?,?,?)').bind(s.endpoint,code,JSON.stringify(s)).run();
  return J({ok:true});
}
