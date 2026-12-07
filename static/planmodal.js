/* v0.9.0 — "Plano para suajero": asks for the customer / job data and downloads the die-maker drawing (PDF) */
Object.assign(I18N.es, {
  pl_btn: "Plano p/ suajero", pl_title: "Plano para el fabricante de suajes", pl_sub: "Genera un plano formal (PDF) con la disposición en el pliego, la tabla de posiciones y el detalle de la caja con sus cotas reales. Estos datos llenan el cuadro de información.",
  pl_client: "Cliente", pl_product: "Producto / descripción", pl_job: "Orden / OT", pl_die: "No. de suaje", pl_maker: "Fabricante de suajes", pl_material: "Material y calibre", pl_dims: "Medidas del producto (L × A × H)", pl_tol: "Tolerancia general",
  pl_drawn: "Dibujó", pl_checked: "Revisó", pl_approved: "Aprobó", pl_rev: "Revisión", pl_notes: "Notas para fabricación (una por línea)", pl_req: "Escribe al menos el cliente y el producto.", pl_go: "Generar plano PDF", pl_busy: "Generando plano…", pl_need: "Calcula el nesting primero.", pl_lang: "Idioma del plano", pl_err: "No se pudo generar el plano"
});
Object.assign(I18N.en, {
  pl_btn: "Die-maker drawing", pl_title: "Drawing for the die maker", pl_sub: "Creates a formal PDF drawing with the sheet layout, position table and carton detail with true dimensions. These fields fill the title block.",
  pl_client: "Customer", pl_product: "Product / description", pl_job: "Job / PO", pl_die: "Die No.", pl_maker: "Die maker", pl_material: "Material and caliper", pl_dims: "Product dimensions (L × W × H)", pl_tol: "General tolerance",
  pl_drawn: "Drawn by", pl_checked: "Checked by", pl_approved: "Approved by", pl_rev: "Revision", pl_notes: "Manufacturing notes (one per line)", pl_req: "Enter at least the customer and the product.", pl_go: "Generate PDF drawing", pl_busy: "Generating drawing…", pl_need: "Calculate the nesting first.", pl_lang: "Drawing language", pl_err: "Could not generate the drawing"
});
const PLK = "nestbox.planinfo";
const PL = { v: (() => { try { return JSON.parse(localStorage.getItem(PLK)) || {}; } catch (e) { return {}; } })() };
const PLF = [["client", "pl_client", 1], ["product", "pl_product", 1], ["job", "pl_job"], ["die_no", "pl_die"], ["maker", "pl_maker"], ["material", "pl_material"], ["dims", "pl_dims"], ["tol", "pl_tol"], ["drawn", "pl_drawn"], ["checked", "pl_checked"], ["approved", "pl_approved"], ["rev", "pl_rev"]];
document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mPlan" role="dialog" aria-modal="true"><div class="mbox wide" style="width:min(760px,100%)">
  <div class="mh"><h3 id="plTitle"></h3><button class="btn sm" id="plClose"></button></div><div class="mb2" id="plBody"></div></div></div>`);
$("plClose").onclick = () => $("mPlan").classList.remove("on");
function plButton() {
  const dx = $("xDxf"); if (!dx || $("xPlan")) return;
  dx.insertAdjacentHTML("afterend", ` <a class="btn sm dis" id="xPlan" href="#"></a>`); $("xPlan").onclick = e => { e.preventDefault(); if (!state.layout) { toast(t("pl_need"), true); return; } openPlan(); };
}
function plPaint() { const b = $("xPlan"); if (b) { b.textContent = t("pl_btn"); b.classList.toggle("dis", !state.layout); } }
plButton(); plPaint();
const _setExportsPL = setExports; setExports = function () { _setExportsPL.apply(this, arguments); plButton(); plPaint(); };
const _applyLangPL = applyLang; applyLang = function () { _applyLangPL.apply(this, arguments); plButton(); plPaint(); };
function openPlan() {
  $("plTitle").textContent = t("pl_title"); $("plClose").textContent = t("close");
  const v = PL.v, lang = (state.lang === "en") ? "en" : "es";
  $("plBody").innerHTML = `<div class="hint">${esc(t("pl_sub"))}</div>
    <div class="vfields" style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:8px">${PLF.map(([k, lb, req]) => `<label class="f" style="${k === "client" || k === "product" || k === "material" || k === "dims" ? "grid-column:span 2" : ""}"><span class="lt">${esc(t(lb))}${req ? " *" : ""}</span><input type="text" id="pl_${k}" value="${esc(v[k] != null ? v[k] : (k === "tol" ? "± 0.2 mm" : k === "rev" ? "A" : ""))}"></label>`).join("")}
      <label class="f" style="grid-column:span 2"><span class="lt">${esc(t("pl_notes"))}</span><textarea id="pl_notes" rows="3" style="width:100%">${esc(v.notes || "")}</textarea></label>
      <label class="f"><span class="lt">${esc(t("pl_lang"))}</span><select id="pl_lang"><option value="es" ${lang === "es" ? "selected" : ""}>Español</option><option value="en" ${lang === "en" ? "selected" : ""}>English</option></select></label></div>
    <div id="plMsg" class="warn" style="display:none;margin-top:8px"></div>
    <div class="vactions" style="margin-top:10px"><button class="btn pri" id="plGo">${esc(t("pl_go"))}</button></div>`;
  $("mPlan").classList.add("on"); $("plGo").onclick = genPlan; $("pl_client").focus();
}
async function genPlan() {
  const info = {}; PLF.forEach(([k]) => info[k] = $("pl_" + k).value.trim()); info.notes = $("pl_notes").value; info.lang = $("pl_lang").value; if ($("pl_paper")) { info.paper = $("pl_paper").value; info.pos_table = $("pl_postab").value; try { localStorage.setItem("nestbox.plan.fmt", JSON.stringify([info.paper, info.pos_table])); } catch (e) { } }
  const msg = $("plMsg"); msg.style.display = "none";
  if (!info.client || !info.product) { msg.textContent = t("pl_req"); msg.style.display = ""; (info.client ? $("pl_product") : $("pl_client")).focus(); return; }
  PL.v = Object.assign({}, info); delete PL.v.lang; delete PL.v.paper; delete PL.v.pos_table; delete PL.v.images; try { localStorage.setItem(PLK, JSON.stringify(PL.v)); } catch (e) { }
  const b = $("plGo"); b.disabled = true; b.textContent = t("pl_busy");
  try {
    if (window.ppExtra) await ppExtra(info);
    const r = await fetch(`/api/layouts/${state.layout.layout_id}/plan`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(info) });
    if (!r.ok) { let j = null; try { j = await r.json(); } catch (e) { } throw new Error((j && j.detail && (typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail))) || (t("pl_err") + " (" + r.status + ")")); }
    const blob = await r.blob(), a = document.createElement("a"), nm = (info.product || "plano").replace(/[^\w.-]+/g, "_").slice(0, 60);
    a.href = URL.createObjectURL(blob); a.download = nm + "_plano_suaje.pdf"; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    $("mPlan").classList.remove("on"); toast(t("pl_title") + " ✓");
  } catch (e) { msg.textContent = e.message || String(e); msg.style.display = ""; }
  b.disabled = false; b.textContent = t("pl_go");
}
