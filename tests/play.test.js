const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const source=fs.readFileSync(require("node:path").join(__dirname,"..","play.js"),"utf8");
function load(){const window={};vm.runInNewContext(source,{window});return window.MidadPlay}
const seq=()=>{let i=0;return()=>((i++*0.37)%1)};
test("demo set contains all four games",()=>{
  const s=load().demo();
  assert.ok(s.who.length>=3&&s.spot.length>=3&&s.odd.length>=3&&s.mcq.length>=3);
});
test("normalize drops invalid items and keeps valid ones",()=>{
  const P=load();
  const s=P.normalizeSet({whoAmI:[{answer:"س",clues:["واحد"]},{answer:"ص",clues:["أ","ب"]}],
    spotError:[{sentence:"هذه جملة فيها خطأ",wrong:"غير موجودة",correction:"x"},{sentence:"هذه جملة فيها خطأ",wrong:"خطأ",correction:"صواب"},{sentence:"جملة خاطئة كلها",scope:"all",correction:"جملة صحيحة"}],
    oddOne:[{theme:"ت",words:["أ","ب","ج","د"],odd:"هـ"},{theme:"ت",words:["أ","ب","ج","د","هـ"],odd:"هـ"}],
    mcq:[{question:"س",options:["أ","ب","ج","د"],correctIndex:9},{question:"س",options:["أ","ب","ج","د"],correctIndex:2}]});
  assert.equal(s.who.length,1);
  assert.equal(s.spot.length,2);
  assert.equal(s.spot[0].scope,"word");
  assert.equal(s.spot[1].scope,"correct");
  assert.equal(s.spot[1].sentence,"جملة صحيحة");
  assert.equal(s.odd.length,1);
  assert.equal(s.mcq.length,1);
});
test("normalize throws when nothing is usable",()=>{
  assert.throws(()=>load().normalizeSet({mcq:[]}),/ألعاباً صالحة/);
});
test("wrong word matching ignores punctuation and case",()=>{
  const P=load();
  const item={scope:"word",wrong:"Transformer"};
  assert.equal(P.isWrongToken(item,"transformer."),true);
  assert.equal(P.isWrongToken(item,"HTML"),false);
  assert.equal(P.isWrongToken({scope:"all",wrong:""},"أي"),false);
});
test("odd-one-out keeps the odd index after shuffling",()=>{
  const P=load();
  const it=P.buildOdd({theme:"ت",words:["أ","ب","ج","د","هـ"],odd:"ج",explanation:""},seq());
  assert.equal(it.words[it.oddIndex],"ج");
});
test("multiple choice keeps exactly one correct option after shuffling",()=>{
  const P=load();
  const it=P.buildMcq({question:"س",options:["أ","ب","ج","د"],correctIndex:1,explanation:""},seq());
  assert.equal(it.options[it.correctIndex],"ب");
  assert.equal(it.options.length,4);
});
test("who-am-I scoring rewards early answers",()=>{
  const P=load();
  assert.equal(P.whoPoints(3,1),3);
  assert.equal(P.whoPoints(3,3),1);
  assert.equal(P.whoPoints(3,9),1);
});
test("makeGame computes the maximum score per game",()=>{
  const P=load(),s=P.demo();
  assert.equal(P.makeGame("who",s,seq()).max,s.who.reduce((n,x)=>n+x.clues.length,0));
  assert.equal(P.makeGame("mcq",s,seq()).max,s.mcq.length);
});
