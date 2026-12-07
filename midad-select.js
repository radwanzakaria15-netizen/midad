(() => {
"use strict";
/* نافذة اختيار مصممة بدل قائمة المتصفح الأصلية لكل عناصر <select> */

const dlg = document.createElement("dialog");
dlg.id = "midadSelectDialog";
dlg.className = "midad-select-dialog";
dlg.dir = "rtl";
dlg.innerHTML = '<section class="midad-select-card"><header class="midad-select-head"><h3 id="midadSelectTitle">اختر</h3><button type="button" class="midad-select-close" aria-label="إغلاق">×</button></header><div class="midad-select-list" role="listbox" id="midadSelectList"></div></section>';
document.body.appendChild(dlg);

const style = document.createElement("style");
style.textContent = `
.midad-select-dialog{width:min(420px,calc(100vw - 28px));max-width:420px;padding:0;border:1px solid var(--line,#dfe8df);border-radius:24px;background:var(--paper,#fff);color:var(--ink,#1f3a2f);box-shadow:0 26px 90px rgba(10,30,20,.3);font-family:Tajawal,Cairo,system-ui,sans-serif;overflow:hidden;margin:auto}
.midad-select-dialog::backdrop{background:rgba(14,28,20,.45);backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px)}
.midad-select-card{display:flex;flex-direction:column;max-height:min(70vh,520px)}
.midad-select-head{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:16px 18px 10px}
.midad-select-head h3{margin:0;font-size:17px;font-weight:800;color:var(--deep,#0f4c3f)}
.midad-select-close{width:34px;height:34px;border-radius:11px;border:1px solid var(--line,#dfe8df);background:var(--cream,#f4f7f3);color:inherit;font-size:20px;line-height:1;cursor:pointer}
.midad-select-list{overflow:auto;padding:4px 10px 14px;display:grid;gap:6px;-webkit-overflow-scrolling:touch}
.midad-select-group{padding:8px 10px 2px;font-size:12px;font-weight:800;color:var(--muted,#7a8b80)}
.midad-select-opt{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;text-align:right;padding:13px 14px;border:1px solid transparent;border-radius:14px;background:transparent;color:inherit;font:600 15px Tajawal,Cairo,system-ui,sans-serif;cursor:pointer;min-height:48px}
.midad-select-opt:hover,.midad-select-opt:focus-visible{background:rgba(20,120,95,.08);outline:none}
.midad-select-opt[aria-selected="true"]{background:rgba(20,120,95,.12);border-color:rgba(20,120,95,.35);color:var(--deep,#0f4c3f);font-weight:800}
.midad-select-opt[aria-selected="true"]::after{content:"✓";font-weight:900;color:#14785f}
.midad-select-opt[disabled]{opacity:.45;cursor:not-allowed}
.midad-select-empty{padding:18px;text-align:center;color:var(--muted,#7a8b80);font-size:14px}
@media(max-width:600px){.midad-select-dialog{margin:auto auto 0;width:100vw;max-width:100vw;border-radius:26px 26px 0 0;border-bottom:0}.midad-select-card{max-height:72vh}}
.midad-night .midad-select-dialog{background:#1f2e27;border-color:#3a4d3d;color:#edf4ec}
.midad-night .midad-select-head h3{color:#d9e6d7}
.midad-night .midad-select-close{background:#2c3f33;border-color:#3a4d3d}
.midad-night .midad-select-opt:hover{background:rgba(255,255,255,.07)}
@media(prefers-reduced-motion:no-preference){.midad-select-dialog[open]{animation:midadSelIn .18s ease-out}@keyframes midadSelIn{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}}
`;
document.head.appendChild(style);

const list = dlg.querySelector("#midadSelectList");
const titleEl = dlg.querySelector("#midadSelectTitle");
let current = null;

const eligible = el => el instanceof HTMLSelectElement && !el.multiple && !(el.size > 1) && !el.disabled && !el.hasAttribute("data-native");

function titleFor(sel) {
  const aria = sel.getAttribute("aria-label") || sel.dataset.title;
  if (aria) return aria;
  let label = sel.id ? document.querySelector('label[for="' + CSS.escape(sel.id) + '"]') : null;
  if (!label) label = sel.closest("label") || sel.closest(".form-field, .attendance-field")?.querySelector("label, span");
  const text = (label?.textContent || "").trim();
  return text && text.length < 60 ? text : "اختر";
}

function close() { if (dlg.open) dlg.close(); current = null; }

function choose(index) {
  const sel = current;
  if (!sel) return;
  close();
  if (sel.selectedIndex !== index) {
    sel.selectedIndex = index;
    sel.dispatchEvent(new Event("input", { bubbles: true }));
    sel.dispatchEvent(new Event("change", { bubbles: true }));
  }
  try { sel.focus({ preventScroll: true }); } catch {}
}

function open(sel) {
  if (!eligible(sel) || dlg.open) return;
  current = sel;
  titleEl.textContent = titleFor(sel);
  list.innerHTML = "";
  let lastGroup = null, count = 0;
  Array.from(sel.options).forEach((opt, i) => {
    if (opt.hidden) return;
    const group = opt.parentElement instanceof HTMLOptGroupElement ? opt.parentElement : null;
    if (group && group !== lastGroup) {
      const g = document.createElement("div");
      g.className = "midad-select-group";
      g.textContent = group.label;
      list.appendChild(g);
    }
    lastGroup = group;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "midad-select-opt";
    b.setAttribute("role", "option");
    b.setAttribute("aria-selected", i === sel.selectedIndex ? "true" : "false");
    b.disabled = opt.disabled || (group && group.disabled);
    b.textContent = opt.textContent.trim() || "—";
    b.addEventListener("click", () => choose(i));
    list.appendChild(b);
    count++;
  });
  if (!count) { const e = document.createElement("div"); e.className = "midad-select-empty"; e.textContent = "لا توجد خيارات متاحة"; list.appendChild(e); }
  dlg.showModal();
  requestAnimationFrame(() => list.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "center" }));
}

dlg.addEventListener("click", e => { if (e.target === dlg) close(); });
dlg.querySelector(".midad-select-close").addEventListener("click", close);
dlg.addEventListener("close", () => { current = null; });

/* منع قائمة المتصفح الأصلية */
document.addEventListener("mousedown", e => { const s = e.target.closest?.("select"); if (eligible(s)) { e.preventDefault(); s.focus({ preventScroll: true }); } }, true);
document.addEventListener("click", e => {
  const s = e.target.closest?.("select");
  if (!eligible(s)) return;
  e.preventDefault(); e.stopPropagation();
  open(s);
}, true);
document.addEventListener("keydown", e => {
  const s = e.target;
  if (!eligible(s) || dlg.open) return;
  if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(s); }
}, true);
})();
