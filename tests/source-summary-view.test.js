const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const source=fs.readFileSync(require("node:path").join(__dirname,"..","source-summary-view.js"),"utf8");
function makeRenderer(){const window={};vm.runInNewContext(source,{window});return window.midadBuildSourceSummaryHtml;}
test("renders summary metadata and escapes source text",()=>{
 const render=makeRenderer();
 const html=render("ملخص آمن\\n<script>alert(1)</script>",{originalLength:42000,summaryLength:14000,passes:2,chunks:3,lastPassChunks:2});
 assert.match(html,/حجم المصدر: 42000 حرف/);
 assert.match(html,/حجم الملخص: 14000 حرف/);
 assert.match(html,/مراحل التلخيص: 2/);
 assert.match(html,/أجزاء عولجت: 3/);
 assert.match(html,/أجزاء المرحلة الأخيرة: 2/);
 assert.match(html,/&lt;script&gt;/);
 assert.doesNotMatch(html,/<script>/);
});
test("shows a clear empty-summary state",()=>{
 const render=makeRenderer();
 assert.match(render("   ",{}),/لا يوجد ملخص محفوظ لهذا النشاط/);
});
