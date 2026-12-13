/* functions/qr.js — بوابة رمز QR المطبوع.
   /qr        : يحوّل إلى المنصة إن كان الرمز مفعّلاً.
   /qr?admin  : صفحة التفعيل والإيقاف (بكلمة السر QR_ADMIN_PASSWORD).
   الرمز متوقف افتراضياً. */
const TARGET='https://radwanzakaria15-netizen.github.io/midad/';

const page=(body,status=200)=>new Response(
  '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>مِداد</title>'+
  '<body style="font-family:Tahoma,sans-serif;text-align:center;padding:60px 20px;background:#f3f8f7;color:#0b4f4a">'+body,
  {status,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});

const ensure=env=>env.DB.prepare('CREATE TABLE IF NOT EXISTS midad_flags(k TEXT PRIMARY KEY, v TEXT)').run();
const isOn=async env=>(await env.DB.prepare("SELECT v FROM midad_flags WHERE k='qr'").first())?.v==='on';

const adminForm=(on,msg='')=>'<h2>التحكم في رمز QR</h2><p>الحالة: <b>'+(on?'مفعّل ✅':'متوقف ⛔')+'</b></p><p>'+msg+'</p>'+
  '<form method="post"><input type="password" name="password" placeholder="كلمة السر" required style="padding:12px;font-size:16px"><br><br>'+
  '<button name="state" value="on" style="padding:12px 28px;font-size:16px">تفعيل</button> '+
  '<button name="state" value="off" style="padding:12px 28px;font-size:16px">إيقاف</button></form>';

export async function onRequestGet({request,env}){
  await ensure(env);
  const on=await isOn(env);
  if(new URL(request.url).searchParams.has('admin'))return page(adminForm(on));
  if(on)return new Response(null,{status:302,headers:{Location:TARGET,'Cache-Control':'no-store'}});
  return page('<h2 onclick="this.n=(this.n||0)+1;if(this.n>4)location.href=location.pathname+\'?admin\'" style="user-select:none">المنصة غير مفعّلة بعد</h2><p>أعد مسح الرمز لاحقاً.</p>');
}

export async function onRequestPost({request,env}){
  await ensure(env);
  const form=await request.formData(),secret=String(env.QR_ADMIN_PASSWORD||'').trim();
  if(!secret||String(form.get('password')||'').trim()!==secret){
    await new Promise(r=>setTimeout(r,1500));
    return page(adminForm(await isOn(env),secret?'السرّ موجود، لكن الكلمة التي كتبتها لا تطابقه.':'السرّ QR_ADMIN_PASSWORD لم يصل إلى المنصة: تأكد من الاسم ثم أعد النشر.'),401);
  }
  const state=form.get('state')==='on'?'on':'off';
  await env.DB.prepare("INSERT INTO midad_flags(k,v) VALUES('qr',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v").bind(state).run();
  return page(adminForm(state==='on','تم الحفظ.'));
}
