const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const readerSource = fs.readFileSync(path.join(__dirname, "..", "document-reader.js"), "utf8");
function makeReader(pageItems) {
  const window = {};
  const document = {
    createElement(tag) { return { tagName: tag, src: "", async: false, onload: null, onerror: null }; },
    head: {
      appendChild(script) {
        if (script.src.includes("pdf.min.js")) {
          window.pdfjsLib = {
            GlobalWorkerOptions: {},
            getDocument() {
              return { promise: Promise.resolve({
                numPages: pageItems.length,
                getPage: async pageNumber => ({ getTextContent: async () => ({ items: pageItems[pageNumber - 1] }) })
              }) };
            }
          };
        }
        queueMicrotask(() => script.onload?.());
      }
    }
  };
  vm.runInNewContext(readerSource, { window, document, Uint8Array, Promise });
  return window.midadExtractDocumentText;
}
const pdfFile = { name: "sample.pdf", type: "application/pdf", size: 100, arrayBuffer: async () => new ArrayBuffer(1) };

function makeWordReader(messages) {
  const window = {};
  const document = {
    createElement(tag) { return { tagName: tag, src: "", async: false, onload: null, onerror: null }; },
    head: {
      appendChild(script) {
        window.mammoth = {
          extractRawText: async () => ({ value: "Extracted Word text", messages })
        };
        queueMicrotask(() => script.onload?.());
      }
    }
  };
  vm.runInNewContext(readerSource, { window, document, Uint8Array, Promise });
  return window.midadExtractDocumentText;
}
const wordFile = {
  name: "sample.docx",
  type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  size: 100,
  arrayBuffer: async () => new ArrayBuffer(1)
};

test("warns about pages without extractable text while preserving other pages", async () => {
  const extract = makeReader([[{ str: "Page one text" }], [], [{ str: "Page three text" }]]);
  const progress = [];
  const text = await extract(pdfFile, event => progress.push(event));
  const warning = progress.find(event => event.type === "warning");
  assert.ok(text.includes("Page one text"));
  assert.ok(text.includes("Page three text"));
  assert.ok(text.indexOf("Page one text") < text.indexOf("Page three text"));
  assert.deepEqual(Array.from(warning.pages), [2]);
  assert.match(warning.message, /OCR/);
});

test("does not issue a missing-text warning when every page has text", async () => {
  const extract = makeReader([[{ str: "Page one" }], [{ str: "Page two" }]]);
  const progress = [];
  await extract(pdfFile, event => progress.push(event));
  assert.equal(progress.some(event => event.type === "warning"), false);
});

test("still rejects PDFs with no extractable text on any page", async () => {
  const extract = makeReader([[], []]);
  await assert.rejects(extract(pdfFile), /OCR/);
});
test("reports Mammoth Word conversion warnings without discarding extracted text", async () => {
  const extract = makeWordReader([{ type: "warning", message: "unsupported style" }]);
  const progress = [];
  const text = await extract(wordFile, event => progress.push(event));
  assert.equal(text, "Extracted Word text");
  const warning = progress.find(event => event.type === "warning");
  assert.ok(warning);
  assert.match(warning.message, /1 ملاحظة/);
  assert.deepEqual(Array.from(warning.details), ["unsupported style"]);
});

test("includes at most three concise Word warning details", async () => {
  const messages = Array.from({ length: 5 }, (_, index) => ({ type: "warning", message: "notice-" + index + " ".repeat(200) }));
  const extract = makeWordReader(messages);
  const progress = [];
  await extract(wordFile, event => progress.push(event));
  const warning = progress.find(event => event.type === "warning");
  assert.equal(warning.details.length, 3);
  assert.ok(warning.details.every(detail => detail.length <= 180));
});

test("does not issue a Word warning when Mammoth reports no notices", async () => {
  const extract = makeWordReader([]);
  const progress = [];
  const text = await extract(wordFile, event => progress.push(event));
  assert.equal(text, "Extracted Word text");
  assert.equal(progress.some(event => event.type === "warning"), false);
});

const chunkerSource=fs.readFileSync(path.join(__dirname,"..","source-chunker.js"),"utf8");
function makeSourceChunker(){
  const window={};
  vm.runInNewContext(chunkerSource,{window});
  return window.midadSplitSourceChunks;
}
const normalizeSource=text=>String(text).replace(/\s+/g," ").trim();

test("source chunks stay within the requested size and preserve content order",()=>{
  const split=makeSourceChunker();
  const input="الفكرة الأولى تتعلق بتعريف المفهوم وخصائصه. الفكرة الثانية تشرح تطبيقه في الحياة.\n\nفقرة أخرى تضيف مثالاً تعليمياً ومعلومة مرتبطة.";
  const chunks=split(input,64);
  assert.ok(chunks.length>1);
  assert.ok(chunks.every(chunk=>chunk.length<=64));
  assert.equal(normalizeSource(chunks.join(" ")),normalizeSource(input));
});

test("source chunker prefers sentence boundaries over cutting sentences",()=>{
  const split=makeSourceChunker();
  const first="تشرح الجملة الأولى المفهوم الأساسي بطريقة واضحة ومباشرة.";
  const second="ثم تعرض الجملة الثانية تطبيقاً تعليمياً مناسباً.";
  const input=first+" "+second;
  const chunks=split(input,72);
  assert.ok(chunks.length>1);
  assert.ok(chunks[0].endsWith("."));
  assert.equal(normalizeSource(chunks.join(" ")),normalizeSource(input));
});

test("source chunker handles long unbroken tokens without looping",()=>{
  const split=makeSourceChunker();
  const input="ABCDEFGHIJKLMNOPQRSTUVWXYZ".repeat(7);
  const chunks=split(input,25);
  assert.ok(chunks.length>1);
  assert.ok(chunks.every(chunk=>chunk.length<=25));
  assert.equal(chunks.join(""),input);
});
