/* إشعارات Web Push للطلبة: مفاتيح VAPID تُولَّد تلقائياً وتُحفظ في D1. */
import {ensureLocks} from './_middleware.js';
const te=new TextEncoder();
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const un=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const join=(...a)=>{const o=new Uint8Array(a.reduce((n,x)=>n+x.length,0));let i=0;for(const x of a){o.set(x,i);i+=x.length}return o};
const EC={name:'ECDSA',namedCurve:'P-256'},DH={name:'ECDH',namedCurve:'P-256'};
const hkdf=async(salt,ikm,info,len)=>new Uint8Array(await crypto.subtle.deriveBits({name:'HKDF',hash:'SHA-256',salt,info},await crypto.subtle.importKey('raw',ikm,'HKDF',false,['deriveBits']),len*8));

export async function ensurePush(env){
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_push(endpoint TEXT NOT NULL, code TEXT NOT NULL, sub_json TEXT NOT NULL, PRIMARY KEY(endpoint,code))'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_vapid(id INTEGER PRIMARY KEY, keys_json TEXT NOT NULL)')]);
}
export async function vapid(env){
  const get=()=>env.DB.prepare('SELECT keys_json FROM midad_vapid WHERE id=1').first();
  let row=await get();
  if(!row){
    const k=await crypto.subtle.generateKey(EC,true,['sign','verify']);
    const v={pub:b64(await crypto.subtle.exportKey('raw',k.publicKey)),jwk:await crypto.subtle.exportKey('jwk',k.privateKey)};
    await env.DB.prepare('INSERT OR IGNORE INTO midad_vapid(id,keys_json) VALUES(1,?)').bind(JSON.stringify(v)).run();
    row=await get();
  }
  return JSON.parse(row.keys_json);
}
export async function encrypt(sub,text){
  const ua=un(sub.keys.p256dh),k=await crypto.subtle.generateKey(DH,true,['deriveBits']);
  const as=new Uint8Array(await crypto.subtle.exportKey('raw',k.publicKey));
  const secret=await crypto.subtle.deriveBits({name:'ECDH',public:await crypto.subtle.importKey('raw',ua,DH,false,[])},k.privateKey,256);
  const ikm=await hkdf(un(sub.keys.auth),secret,join(te.encode('WebPush: info\0'),ua,as),32);
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const cek=await hkdf(salt,ikm,te.encode('Content-Encoding: aes128gcm\0'),16),iv=await hkdf(salt,ikm,te.encode('Content-Encoding: nonce\0'),12);
  const key=await crypto.subtle.importKey('raw',cek,'AES-GCM',false,['encrypt']);
  const body=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,join(te.encode(text),new Uint8Array([2]))));
  return join(salt,new Uint8Array([0,0,16,0,as.length]),as,body);
}
async function send(env,v,row,text){
  const sub=JSON.parse(row.sub_json);
  const head=o=>b64(te.encode(JSON.stringify(o)));
  const data=head({typ:'JWT',alg:'ES256'})+'.'+head({aud:new URL(sub.endpoint).origin,exp:Math.floor(Date.now()/1000)+43200,sub:'https://midad2.pages.dev'});
  const key=await crypto.subtle.importKey('jwk',v.jwk,EC,false,['sign']);
  const sig=b64(await crypto.subtle.sign({name:'ECDSA',hash:'SHA-256'},key,te.encode(data)));
  const r=await fetch(sub.endpoint,{method:'POST',headers:{TTL:'86400',Urgency:'high','Content-Encoding':'aes128gcm',Authorization:`vapid t=${data}.${sig}, k=${v.pub}`},body:await encrypt(sub,text)});
  if(r.status===404||r.status===410)await env.DB.prepare('DELETE FROM midad_push WHERE endpoint=?').bind(sub.endpoint).run();
}
/* messageFor(code) يعيد نص الإشعار أو null. فشل الإشعار لا يُفشل النشر. */
export async function notify(env,messageFor){
  try{
    await ensurePush(env);await ensureLocks(env);
    /* الاشتراك بمعرّف الحساب يشمل كل أقسام الطالب */
    const {results}=await env.DB.prepare('SELECT p.endpoint,p.sub_json,COALESCE(s.student_code,p.code) code FROM midad_push p LEFT JOIN midad_memberships m ON m.account_code=p.code LEFT JOIN midad_students s ON s.owner_id=m.owner_id AND s.student_id=m.student_id').all();
    const jobs=[],seen=new Set();
    for(const row of results){
      const text=messageFor(row.code);
      if(text&&!seen.has(row.endpoint)&&jobs.length<40){seen.add(row.endpoint);jobs.push([row,text])}
    }
    if(!jobs.length)return;
    const v=await vapid(env);
    await Promise.allSettled(jobs.map(([row,text])=>send(env,v,row,text)));
  }catch(e){console.error('Midad push failed:',e)}
}
