(function(){
  "use strict";
  const escapeHtml=value=>String(value??"").replace(/[&<>\"']/g,char=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[char]));
  function summaryMetadataText(metadata={}){
    const details=[];
    const original=Number(metadata.originalLength),length=Number(metadata.summaryLength),passes=Number(metadata.passes),chunks=Number(metadata.chunks),lastChunks=Number(metadata.lastPassChunks);
    if(Number.isFinite(original)&&original>0)details.push("حجم المصدر: "+original+" حرف");
    if(Number.isFinite(length)&&length>=0)details.push("حجم الملخص: "+length+" حرف");
    if(Number.isFinite(passes)&&passes>0)details.push("مراحل التلخيص: "+passes);
    if(Number.isFinite(chunks)&&chunks>0)details.push("أجزاء عولجت: "+chunks);
    if(Number.isFinite(lastChunks)&&lastChunks>0)details.push("أجزاء المرحلة الأخيرة: "+lastChunks);
    return escapeHtml(details.join(" · "));
  }
  window.midadBuildSourceSummaryHtml=function(summary,metadata={}){
    const text=String(summary??"").trim();
    if(!text)return '<p class="muted">لا يوجد ملخص محفوظ لهذا النشاط.</p>';
    return '<section class="source-summary-review"><p class="muted">'+summaryMetadataText(metadata)+'</p><pre style="white-space:pre-wrap;overflow-wrap:anywhere;direction:rtl;font:inherit;line-height:1.8">'+escapeHtml(text)+'</pre></section>';
  };
  window.midadBuildSourceSummaryReviewHtml=function(summary,metadata={}){
    const text=String(summary??"").trim();
    if(!text)return '<p class="muted">لا يوجد ملخص قابل للمراجعة. أُلغي التوليد حفاظاً على المصدر.</p>';
    return '<section class="source-summary-review"><p class="muted">'+summaryMetadataText(metadata)+'</p><label for="taskSummaryDraft">الملخص المقترح — يمكنك تعديله قبل إنشاء الأسئلة</label><textarea id="taskSummaryDraft" rows="14" maxlength="16000" style="width:100%;box-sizing:border-box;white-space:pre-wrap;direction:rtl;line-height:1.8">'+escapeHtml(text)+'</textarea><p class="muted">لن تُرسل الأسئلة إلى المحرك إلا بعد اعتماد هذا الملخص. يجب أن يكون بين 80 و16000 حرفاً.</p><div class="modal-actions"><button class="btn primary" type="button" onclick="midadApproveTaskSummary()">اعتماد الملخص ومتابعة إنشاء النشاط</button><button class="btn light" type="button" onclick="midadCancelTaskSummary()">إلغاء التوليد</button></div></section>';
  };
})();
