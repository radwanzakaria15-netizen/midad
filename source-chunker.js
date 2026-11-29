(function(){
  "use strict";
  window.midadSplitSourceChunks=function(text,maxChars=12000){
    const requested=Number(maxChars),limit=Number.isFinite(requested)&&requested>0?Math.max(1,Math.floor(requested)):12000;
    const paragraphs=String(text||"").replace(/\r\n?/g,"\n").split(/\n{2,}/).map(value=>value.trim()).filter(Boolean);
    const chunks=[];let current="";
    function flush(){if(current){chunks.push(current);current=""}}
    function splitLongParagraph(value){
      const parts=[];let remaining=value;
      while(remaining.length>limit){
        const prefix=remaining.slice(0,limit),minimum=Math.floor(limit*.5);
        let sentenceCut=-1,match;
        const boundary=/[.!?؟؛](?:["'”’»)\]]*)\s+/g;
        while((match=boundary.exec(prefix))){
          const cut=match.index+match[0].trimEnd().length;
          if(cut>=minimum&&cut<=limit)sentenceCut=cut;
        }
        let cut=sentenceCut;
        if(cut<1){cut=prefix.lastIndexOf(" ");if(cut<1)cut=limit}
        parts.push(remaining.slice(0,cut).trim());
        remaining=remaining.slice(cut).trim();
      }
      if(remaining)parts.push(remaining);
      return parts;
    }
    for(const paragraph of paragraphs){
      if(paragraph.length>limit){
        flush();
        chunks.push(...splitLongParagraph(paragraph));
        continue;
      }
      if(current&&current.length+paragraph.length+2>limit)flush();
      current=current?current+"\n\n"+paragraph:paragraph;
    }
    flush();
    return chunks;
  };
})();