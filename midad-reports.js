(() => {
"use strict";
/* قسم التقارير: تقرير الأولياء الأسبوعي + كتابة/رفع تقرير مخصص */
const E = v => esc(v == null ? "" : String(v));
const arr = () => (db.parentReports = Array.isArray(db.parentReports) ? db.parentReports : []);
const classOf = cid => (db.classes || []).find(c => c.id === cid);
const studentOf = sid => (db.students || []).find(s => s.id === sid);
const fmt = iso => { try { return new Date(iso).toLocaleDateString("ar-DZ", { day: "numeric", month: "short", year: "numeric" }); } catch { return ""; } };

const baseReportsPage = window.reportsPage;
window.reportsPage = function () {
  const html = typeof baseReportsPage === "function" ? baseReportsPage() : "";
  const list = arr().slice().sort((a, b) => (b.created || "").localeCompare(a.created || ""));
  const card = '<section class="card" style="margin-bottom:16px"><div class="section-title"><div><h3>تقارير الأولياء</h3><p>أنشئ التقرير الأسبوعي كصورة، أو اكتب تقريراً أو ارفع ملفاً جاهزاً.</p></div><span class="pill">' + list.length + ' محفوظ</span></div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 14px"><button class="btn primary" onclick="midadReport()">تقرير الأولياء الأسبوعي</button><button class="btn secondary" onclick="midadParentReportForm(\'write\')">✎ كتابة تقرير</button><button class="btn light" onclick="midadParentReportForm(\'upload\')">⬆ رفع تقرير</button></div>' +
    (list.length ? '<div class="list">' + list.map(r => {
      const st = r.studentId ? studentOf(r.studentId) : null, cl = classOf(r.classId);
      const who = st ? st.name : (cl ? "قسم " + cl.name : "عام");
      return '<div class="list-row" style="align-items:center;gap:8px;flex-wrap:wrap"><div style="min-width:0;flex:1"><b>' + E(r.title) + '</b><small class="muted"> · ' + E(who) + ' · ' + E(fmt(r.created)) + (r.file ? ' · ملف' : '') + '</small></div>' +
        '<div style="display:flex;gap:6px"><button class="btn light small" data-id="' + E(r.id) + '" onclick="midadParentReportView(this.dataset.id)">فتح</button><button class="btn light small" data-id="' + E(r.id) + '" onclick="midadParentReportShare(this.dataset.id)">مشاركة</button><button class="btn light small" style="color:#b65f59" data-id="' + E(r.id) + '" onclick="midadParentReportDelete(this.dataset.id)">حذف</button></div></div>';
    }).join("") + '</div>' : '<p class="muted">لا توجد تقارير محفوظة بعد.</p>') + '</section>';
  const i = html.indexOf('<div class="stats">');
  return i >= 0 ? html.slice(0, i) + card + html.slice(i) : html + card;
};

window.midadParentReportStudents = function () {
  const cid = document.getElementById("prClass")?.value || "", sel = document.getElementById("prStudent");
  if (!sel) return;
  sel.innerHTML = '<option value="">كل تلاميذ القسم</option>' + (db.students || []).filter(s => s.classId === cid).map(s => '<option value="' + E(s.id) + '">' + E(s.name) + '</option>').join("");
};

window.midadParentReportForm = function (mode) {
  const upload = mode === "upload";
  openModal(upload ? "رفع تقرير" : "كتابة تقرير", upload ? "ارفع ملف تقرير جاهز (PDF أو Word أو صورة)." : "اكتب تقريراً حول تلميذ أو قسم لتحتفظ به أو ترسله للأولياء.",
    '<form novalidate id="prForm"><div class="form-grid"><div class="form-field full"><label>عنوان التقرير</label><input id="prTitle" maxlength="120" placeholder="مثال: تقرير الأسبوع الثالث"></div>' +
    '<div class="form-field"><label>القسم</label><select id="prClass" onchange="midadParentReportStudents()"><option value="">بدون قسم</option>' + (db.classes || []).map(c => '<option value="' + E(c.id) + '">' + E(c.name) + '</option>').join("") + '</select></div>' +
    '<div class="form-field"><label>التلميذ</label><select id="prStudent"><option value="">كل تلاميذ القسم</option></select></div>' +
    (upload ? '<div class="form-field full"><label>ملف التقرير</label><input id="prFile" type="file" accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"><small class="muted">PDF أو Word أو صورة.</small></div><div class="form-field full"><label>ملاحظة (اختياري)</label><textarea id="prText" rows="3" placeholder="ملاحظة مختصرة مرافقة للملف"></textarea></div>'
            : '<div class="form-field full"><label>نص التقرير</label><textarea id="prText" rows="8" placeholder="اكتب التقرير هنا..."></textarea></div>') +
    '</div><div class="modal-actions"><button class="btn primary" type="submit">حفظ التقرير</button><button class="btn light" type="button" onclick="closeModal()">إلغاء</button></div></form>');
  document.getElementById("prForm").addEventListener("submit", e => window.midadParentReportSave(e, upload));
  window.midadParentReportStudents();
};

window.midadParentReportSave = async function (e, upload) {
  e.preventDefault();
  const title = document.getElementById("prTitle")?.value.trim() || "";
  const classId = document.getElementById("prClass")?.value || "";
  const studentId = document.getElementById("prStudent")?.value || "";
  const text = document.getElementById("prText")?.value.trim() || "";
  const file = upload ? document.getElementById("prFile")?.files?.[0] : null;
  if (upload && !file) { toast("اختر ملف التقرير أولاً."); return; }
  if (!upload && !text) { toast("اكتب نص التقرير أولاً."); return; }
  if (file && file.size > 15 * 1024 * 1024) { toast("حجم الملف أكبر من الحد 15 ميغابايت."); return; }
  const stuName = studentId ? studentOf(studentId)?.name : "";
  const item = { id: id(), title: title || (stuName ? "تقرير " + stuName : "تقرير " + fmt(new Date().toISOString())), classId, studentId, text, created: new Date().toISOString(), file: null };
  try {
    if (file) {
      let up = null;
      try { up = await window.midadUploadToCloud?.(file, "reports"); } catch (err) { console.error("Midad report upload:", err); }
      let data = "";
      if (!up) {
        if (file.size > 1.5 * 1024 * 1024) throw new Error("تعذر رفع الملف إلى التخزين السحابي، والحد المحلي 1.5 ميغابايت.");
        data = await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(new Error("تعذرت قراءة الملف.")); fr.readAsDataURL(file); });
      }
      item.file = { name: file.name, type: file.type, size: file.size, data, url: up?.url || "", path: up?.path || "" };
    }
    arr().push(item);
    if (!save()) { arr().pop(); return; }
    closeModal(); render(); toast("تم حفظ التقرير.");
  } catch (err) { toast(err.message || "تعذر حفظ التقرير."); }
};

window.midadParentReportView = function (rid) {
  const r = arr().find(x => x.id === rid); if (!r) return;
  const src = r.file ? (r.file.url || r.file.data) : "";
  const isImg = r.file && /^image\//.test(r.file.type || "");
  const body = (r.text ? '<div class="lesson-preview" style="white-space:pre-wrap">' + E(r.text) + '</div>' : "") +
    (r.file ? (isImg && src ? '<img src="' + E(src) + '" alt="" style="width:100%;border-radius:14px;margin-top:10px">' : "") +
      '<p style="margin-top:12px"><a class="btn secondary" href="' + E(src) + '" target="_blank" rel="noopener" download="' + E(r.file.name) + '">فتح / تنزيل: ' + E(r.file.name) + '</a></p>' : "") +
    '<div class="modal-actions"><button class="btn primary" data-id="' + E(r.id) + '" onclick="midadParentReportShare(this.dataset.id)">مشاركة</button><button class="btn light" onclick="closeModal()">إغلاق</button></div>';
  openModal(E(r.title), E(fmt(r.created)), body, true);
};

window.midadParentReportShare = async function (rid) {
  const r = arr().find(x => x.id === rid); if (!r) return;
  const link = r.file?.url || "";
  const text = r.title + (r.text ? "\n\n" + r.text : "") + (link ? "\n" + link : "");
  try {
    if (navigator.share) { await navigator.share({ title: r.title, text }); return; }
  } catch (e) { if (e && e.name === "AbortError") return; }
  window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
};

window.midadParentReportDelete = async function (rid) {
  const r = arr().find(x => x.id === rid); if (!r) return;
  const ok = window.ui?.confirm ? await window.ui.confirm("سيُحذف التقرير «" + r.title + "» نهائياً.", { title: "حذف التقرير", okText: "حذف", danger: true }) : true;
  if (!ok) return;
  const old = arr().slice();
  db.parentReports = old.filter(x => x.id !== rid);
  if (!save()) { db.parentReports = old; return; }
  render(); toast("تم حذف التقرير.");
};
})();
