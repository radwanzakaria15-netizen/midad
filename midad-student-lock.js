/* يرفق مفتاح جلسة الطالب بطلباته. */
(()=>{
  const orig=window.fetch.bind(window);
  const digits=v=>String(v??'').replace(/\D/g,'');
  function codeOf(url,options){
    const fromUrl=new URL(url,location.href).searchParams.get('code');if(fromUrl)return digits(fromUrl);
    try{const b=JSON.parse(options?.body||'{}');return digits(b.code||b.passkey?.code||b.google?.code)}catch{return''}
  }
  window.fetch=function(url,options){
    if(typeof url!=='string'||!/^\/api\/(student(-action|-auth|-classes)?|push)([?]|$)/.test(url))return orig(url,options);
    const code=codeOf(url,options),key=code&&sessionStorage.getItem('midad_skey_'+code);
    return orig(url,key?{...options,headers:{...(options?.headers||{}),'X-Student-Key':key}}:options);
  };
})();
