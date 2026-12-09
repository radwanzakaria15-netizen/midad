const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const source=fs.readFileSync(require("node:path").join(__dirname,"..","desk-dash.js"),"utf8");
function load(){const window={};vm.runInNewContext(source,{window});return window.MidadDeskDash}
const seq=()=>{let i=0;return()=>((i++*0.37)%1)};
test("builds a 3-lane multiple-choice item with exactly one correct lane",()=>{
 const D=load();
 const pool=D.buildPool({questions:[{type:"mcq",question:"س؟",options:["أ","ب","ج","د"],correctIndex:2,explanation:"لأن"}]},{rnd:seq()});
 assert.equal(pool.length,1);
 const it=pool[0];
 assert.equal(it.kind,"mcq");
 assert.equal(it.lanes.length,3);
 assert.ok(it.lanes.every(Boolean));
 assert.equal(it.lanes.filter(l=>l.correct).length,1);
 assert.equal(it.lanes.find(l=>l.correct).text,"ج");
 assert.equal(it.explanation,"لأن");
});
test("true/false questions use the outer lanes and block the middle one",()=>{
 const D=load();
 const [it]=D.buildPool({questions:[{type:"tf",question:"صح أم خطأ؟",options:["صح","خطأ"],correctIndex:1}]});
 assert.equal(it.kind,"tf");
 assert.equal(it.lanes[1],null);
 assert.equal(it.lanes[2].text,"صح");assert.equal(it.lanes[2].correct,false);
 assert.equal(it.lanes[0].text,"خطأ");assert.equal(it.lanes[0].correct,true);
});
test("skips malformed questions and duplicates",()=>{
 const D=load();
 const pool=D.buildPool({questions:[
  {question:"",options:["أ","ب","ج"],correctIndex:0},
  {question:"ناقص",options:["أ"],correctIndex:0},
  {question:"فهرس خاطئ",options:["أ","ب","ج"],correctIndex:7},
  {question:"خيار فارغ",options:["أ","","ج"],correctIndex:0},
  {question:"سليم",options:["أ","ب","ج"],correctIndex:1},
  {question:"سليم",options:["أ","ب","ج"],correctIndex:1}
 ]});
 assert.equal(pool.length,1);
 assert.equal(pool[0].question,"سليم");
});
test("turns flashcards, blanks and matching pairs into questions with distractors",()=>{
 const D=load();
 const pool=D.buildPool({flashcards:[{front:"ف1",back:"ج1"},{front:"ف2",back:"ج2"},{front:"ف3",back:"ج3"}],
  fillBlanks:[{sentence:"عاصمة ____ هي الجزائر",answer:"البلد"},{sentence:"س ____",answer:"ص"},{sentence:"ك ____",answer:"ل"}],
  matchPairs:[{left:"أ",right:"1"},{left:"ب",right:"2"},{left:"ج",right:"3"}]},{max:20});
 assert.equal(pool.length,9);
 pool.forEach(it=>{assert.equal(it.lanes.length,3);assert.equal(it.lanes.filter(l=>l&&l.correct).length,1);assert.equal(new Set(it.lanes.map(l=>l.text)).size,3)});
 assert.ok(pool.some(p=>/أكمل: عاصمة ……/.test(p.question)));
});
test("too few distinct answers cannot make a 3-lane question",()=>{
 const D=load();
 assert.equal(D.buildPool({flashcards:[{front:"أ",back:"س"},{front:"ب",back:"س"},{front:"ج",back:"ص"}]}).length,0);
});
test("caps the pool size and ships a usable demo set",()=>{
 const D=load();
 const pool=D.buildPool(D.demoData,{max:5});
 assert.equal(pool.length,5);
 assert.ok(D.buildPool(D.demoData,{max:50}).length>=8);
 assert.equal(D.open({data:{questions:[]}}),false);
});
test("art() returns a self-contained svg",()=>{
 const D=load();const svg=D.art();
 assert.match(svg,/^<svg /);assert.match(svg,/<\/svg>$/);assert.doesNotMatch(svg,/<svg[^>]*>.*<svg/s);
});
