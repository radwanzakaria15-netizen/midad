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

test("builds an editable approval step and escapes untrusted summary text",()=>{
 const window={};vm.runInNewContext(source,{window});
 const html=window.midadBuildSourceSummaryReviewHtml("ملخص قابل للمراجعة\\n<script>alert(1)</script>",{originalLength:30000,summaryLength:9000,passes:2,chunks:4,lastPassChunks:2});
 assert.match(html,/taskSummaryDraft/);
 assert.match(html,/maxlength="16000"/);
 assert.match(html,/اعتماد الملخص ومتابعة إنشاء النشاط/);
 assert.match(html,/midadCancelTaskSummary/);
 assert.match(html,/&lt;script&gt;/);
 assert.doesNotMatch(html,/<script>/);
 assert.match(html,/أجزاء عولجت: 4/);
});
test("does not offer approval when the summary is empty",()=>{
 const window={};vm.runInNewContext(source,{window});
 assert.match(window.midadBuildSourceSummaryReviewHtml("   ",{}),/لا يوجد ملخص قابل للمراجعة/);
});
