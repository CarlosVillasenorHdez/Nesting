/* PDF export (v0.9.13): one "Exportar PDF…" button that asks what to produce, with professional names. */
Object.assign(I18N.es, {
  x_pdf: "Exportar PDF…", x_dxf: "DXF para troquelado", x_csv: "Reporte de nesting (CSV)", pl_btn: "Plano de troquelado",
  xp_title: "Exportar PDF", xp_sub: "¿Qué documento necesitas?",
  xp_plan_t: "Plano de troquelado", xp_plan_d: "Plano técnico para el fabricante de suajes: disposición en el pliego, cotas reales de cada caja, tabla de posiciones y cuadro de datos (cliente, producto, material…). Te pedirá la información del cliente.",
  xp_clean_t: "Archivo de producción (sin datos)", xp_clean_d: "Solo la geometría del pliego: cortes, hendidos, sangrado y marcas. Sin cuadro de datos ni cotas. Para revisar o enviar como archivo limpio.",
});
Object.assign(I18N.en, {
  x_pdf: "Export PDF…", x_dxf: "DXF for die-cutting", x_csv: "Nesting report (CSV)", pl_btn: "Die-cutting drawing",
  xp_title: "Export PDF", xp_sub: "Which document do you need?",
  xp_plan_t: "Die-cutting drawing", xp_plan_d: "Technical drawing for the die maker: sheet layout, true dimensions of each carton, position table and title block (customer, product, material…). It will ask for the customer information.",
  xp_clean_t: "Production file (no data)", xp_clean_d: "Sheet geometry only: cuts, creases, bleed and marks. No title block or dimensions. For checking or to send as a clean file.",
});
document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mXp" role="dialog" aria-modal="true"><div class="mbox" style="width:min(640px,100%)">
  <div class="mh"><h3 id="xpTitle"></h3><button class="btn sm" id="xpClose"></button></div>
  <div class="mb2"><div class="hint" id="xpSub"></div><div style="display:grid;gap:10px;margin-top:10px">
    <button class="btn" id="xpPlan" style="text-align:left;white-space:normal;padding:12px 14px"><b id="xpPlanT"></b><br><span id="xpPlanD" style="font-weight:400;color:#667085"></span></button>
    <button class="btn" id="xpClean" style="text-align:left;white-space:normal;padding:12px 14px"><b id="xpCleanT"></b><br><span id="xpCleanD" style="font-weight:400;color:#667085"></span></button>
    <button class="btn" id="xpCnc" style="text-align:left;white-space:normal;padding:12px 14px"><b id="xpCncT"></b><br><span id="xpCncD" style="font-weight:400;color:#667085"></span></button></div></div></div></div>`);
$("xpClose").onclick = () => $("mXp").classList.remove("on");
function openXp() {
  if (!state.layout) return;
  $("xpTitle").textContent = t("xp_title"); $("xpClose").textContent = t("close"); $("xpSub").textContent = t("xp_sub");
  [["xpPlanT", "xp_plan_t"], ["xpPlanD", "xp_plan_d"], ["xpCleanT", "xp_clean_t"], ["xpCleanD", "xp_clean_d"], ["xpCncT", "xp_cnc_t"], ["xpCncD", "xp_cnc_d"]].forEach(([i, k]) => { $(i).textContent = t(k); });
  $("mXp").classList.add("on");
}
$("xpCnc").onclick = () => { $("mXp").classList.remove("on"); openCnc(); };
$("xpPlan").onclick = () => { $("mXp").classList.remove("on"); openPlan(); };
$("xpClean").onclick = () => {
  $("mXp").classList.remove("on"); const a = document.createElement("a"); a.href = `/api/layouts/${state.layout.layout_id}/export/pdf`; a.download = ""; document.body.appendChild(a); a.click(); a.remove();
};
/* the old "PDF" link becomes the chooser; the separate plan button is folded into it */
function xpWire() {
  const b = $("xPdf"), pl = $("xPlan"); if (!b) return;
  if (pl) pl.style.display = "none";
  b.removeAttribute("href"); b.classList.toggle("dis", !state.layout); b.textContent = t("x_pdf");
  b.onclick = e => { e.preventDefault(); e.stopPropagation(); if (state.layout) openXp(); };
}
const _setExportsXP = setExports; setExports = function () { _setExportsXP.apply(this, arguments); xpWire(); };
const _applyLangXP = applyLang; applyLang = function () { _applyLangXP.apply(this, arguments); xpWire(); };
xpWire();
