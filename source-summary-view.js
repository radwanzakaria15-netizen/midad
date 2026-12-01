(function(){
  "use strict";
  const escapeHtml=value=>String(value??"").replace(/[&<>\"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[char]));
  window.midadBuildSourceSummaryHtml=function(summary,metadata={}){
    const text=String(summary??"").trim();
    if(!text)return '<p class="muted">لا يوجد ملخص محفوظ لهذا النشاط.</p>';
    const details=[];
    const original=Number(metadata.originalLength),length=Number(metadata.summaryLength),passes=Number(metadata.passes),chunks=Number(metadata.chunks),lastChunks=Number(metadata.lastPassChunks);
    if(Number.isFinite(original)&&original>0)details.push("حجم المصدر: "+original+" حرف");
    if(Number.isFinite(length)&&length>=0)details.push("حجم الملخص: "+length+" حرف");
    if(Number.isFinite(passes)&&passes>0)details.push("مراحل التلخيص: "+passes);
    if(Number.isFinite(chunks)&&chunks>0)details.push("أجزاء عولجت: "+chunks);
    if(Number.isFinite(lastChunks)&&lastChunks>0)details.push("أجزاء المرحلة الأخيرة: "+lastChunks);
    return '<section class="source-summary-review"><p class="muted">'+escapeHtml(details.join(" · "))+'</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere;direction:rtl;font:inherit;line-height:1.8">'+escapeHtml(text)+'</pre></section>';
  };
})();
