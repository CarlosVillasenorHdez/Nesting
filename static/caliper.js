/* Calibre del cartón por diseño: tarjeta del diseño + vista 3D + plano.
   d.caliperMm (mm) y d.board (nombre). Por defecto 0.457 mm (18 pt). */
const CAL_DEF = 0.457, CAL_PT = 0.0254;
Object.assign(I18N.es, { cal_title: "Calibre del cartón", cal_board: "Material", cal_mm: "Calibre (mm)", cal_pt: "pt", cal_custom: "Personalizado", cal_hint: "Define el grosor real del cartón. Se usa en la vista 3D (cerrado, traslapes, lengüeta) y se propone en el plano de troquelado.", cal_3d: "Calibre aplicado al 3D" });
Object.assign(I18N.en, { cal_title: "Board caliper", cal_board: "Material", cal_mm: "Caliper (mm)", cal_pt: "pt", cal_custom: "Custom", cal_hint: "Real board thickness. Used by the 3D view (closing, overlaps, tuck) and suggested on the die plan.", cal_3d: "Caliper applied to 3D" });
function calMm(d) { return d && d.caliperMm > 0 ? d.caliperMm : CAL_DEF; }
function calBoardName(d) { const mm = calMm(d), b = BOARDS.find(([, pt]) => Math.abs(pt * CAL_PT - mm) < 0.004); return b ? b[0] : null; }
function calText(d) { const mm = calMm(d), n = calBoardName(d); return (n || t("cal_custom")) + " · " + mm.toFixed(3) + " mm (" + (mm / CAL_PT).toFixed(1) + " pt)"; }
function calSet(i, mm) {
  const d = state.designs[i]; if (!d) return;
  d.caliperMm = Math.max(0.1, Math.min(8, mm));
  if (i === state.dieIdx) { f3.thick = d.caliperMm; const e = $("t3Thick"); if (e) e.value = d.caliperMm.toFixed(2); if (window.Fold3D && Fold3D.isReady && Fold3D.isReady() && state.tab === "3d") Fold3D.setOptions({ thickness: f3.thick }); }
  const c = document.querySelector(`.dcard[data-i="${i}"] [data-cal-sum]`); if (c) c.textContent = calText(d);
}
const _afterDesignsCAL = afterDesigns;
afterDesigns = function () {
  _afterDesignsCAL.apply(this, arguments);
  document.querySelectorAll(".dcard[data-i]:not([data-shape])").forEach(card => {
    const i = +card.dataset.i, d = state.designs[i]; if (!d || card.querySelector("[data-cal]")) return;
    const anchor = card.querySelector("[data-view]"); if (!anchor) return;
    const mm = calMm(d), nm = calBoardName(d);
    anchor.insertAdjacentHTML("beforebegin", `<div class="grainbox" data-cal>
      <div class="gb-t">${esc(t("cal_title"))}</div>
      <div class="row"><label class="f" style="flex:2"><span class="lt">${esc(t("cal_board"))}</span><select data-cal-board>${BOARDS.map(([n, pt]) => `<option value="${(pt * CAL_PT).toFixed(4)}" ${n === nm ? "selected" : ""}>${esc(n)}</option>`).join("")}<option value="" ${nm ? "" : "selected"}>${esc(t("cal_custom"))}</option></select></label>
        <label class="f"><span class="lt">${esc(t("cal_mm"))}</span><input type="number" data-cal-mm min="0.1" max="8" step="0.01" value="${mm.toFixed(3)}"></label></div>
      <div class="gb-s" data-cal-sum>${esc(calText(d))}</div><div class="hint">${esc(t("cal_hint"))}</div></div>`);
    const sel = card.querySelector("[data-cal-board]"), inp = card.querySelector("[data-cal-mm]");
    sel.onchange = () => { if (!sel.value) { inp.focus(); return; } inp.value = (+sel.value).toFixed(3); calSet(i, +sel.value); };
    inp.onchange = () => { const v = parseFloat(inp.value); if (!(v > 0)) { inp.value = calMm(d).toFixed(3); return; } calSet(i, v); const n = calBoardName(d); sel.value = n ? (BOARDS.find(b => b[0] === n)[1] * CAL_PT).toFixed(4) : ""; };
  });
};
const _load3DCAL = load3D;
load3D = function () { const d = state.designs[state.dieIdx]; if (d) { f3.thick = calMm(d); const e = $("t3Thick"); if (e) e.value = f3.thick.toFixed(2); } return _load3DCAL.apply(this, arguments); };
$("t3Thick").onchange = e => { const v = Math.max(0.1, parseFloat(e.target.value) || CAL_DEF); const i = state.dieIdx; calSet(i, v); renderDesigns(); };
const _openPlanCAL = openPlan;
openPlan = function () { const d = state.designs[0]; if (d && PL && PL.v && !PL.v.material) PL.v.material = calText(d); return _openPlanCAL.apply(this, arguments); };
Object.assign(I18N.es, { t3_note: "Simulación: cada hendido dobla 90° girando sobre el plano medio del cartón, así que el calibre abre el tamaño cerrado y puede provocar traslapes (se revisan en la caja cerrada). Cambia el calibre en la tarjeta del diseño. Haz clic en un panel para marcarlo como solapa de pegado." });
Object.assign(I18N.en, { t3_note: "Simulation: every crease folds 90° about the board's mid-plane, so the caliper enlarges the closed size and can cause overlaps (checked on the closed box). Change the caliper on the design card. Click a panel to make it the glue flap." });
const _renderH3CAL = renderH3;
renderH3 = function () { _renderH3CAL.apply(this, arguments); const d = state.designs[state.dieIdx], e = $("h3info"); if (d && d.fold && d.fold.panels.length) e.insertAdjacentHTML("beforeend", `<div>${esc(t("cal_title"))}: <b>${esc(calText(d))}</b></div>`); };
Object.assign(I18N.es, { gap_auto: "Separación subida de {a} a {b} mm: con menos, el sangrado de una caja invadiría a la vecina y la verificación la rechazaría." });
Object.assign(I18N.en, { gap_auto: "Spacing raised from {a} to {b} mm: with less, one carton's bleed would reach the next one and fail verification." });

/* ---- glue flap inside / outside (3D) ---- */
Object.assign(I18N.es, { gs_lbl: "Solapa de pegado", gs_in: "Interna (por dentro)", gs_out: "Externa (por fuera)", gs_fail: "No hay espacio para dejar la solapa de pegado " });
Object.assign(I18N.en, { gs_lbl: "Glue flap", gs_in: "Inside", gs_out: "Outside", gs_fail: "No room to place the glue flap " });
(function () {
  const lab = $("t3Thick").closest("label"); if (!lab || $("t3Glue")) return;
  lab.insertAdjacentHTML("afterend", `<label class="f inl"><span id="t3GlueL"></span><select id="t3Glue"><option value="in"></option><option value="out"></option></select></label>`);
  const paint = () => { $("t3GlueL").textContent = t("gs_lbl"); const o = $("t3Glue").options; o[0].textContent = t("gs_in"); o[1].textContent = t("gs_out"); const d = state.designs[state.dieIdx]; $("t3Glue").value = (d && d.glueSide) || "in"; };
  $("t3Glue").onchange = e => { const d = state.designs[state.dieIdx]; if (!d) return; d.glueSide = e.target.value; f3.glueSide = d.glueSide; if (window.Fold3D && Fold3D.isReady && Fold3D.isReady() && state.tab === "3d") Fold3D.setOptions({ glueSide: f3.glueSide }); };
  window.glueSidePaint = paint; paint();
  const _al = applyLang; applyLang = function () { _al.apply(this, arguments); paint(); };
})();
const _load3DGS = load3D;
load3D = function () { const d = state.designs[state.dieIdx]; f3.glueSide = (d && d.glueSide) || "in"; if (window.glueSidePaint) glueSidePaint(); return _load3DGS.apply(this, arguments); };
const _renderH3GS = renderH3;
renderH3 = function () { _renderH3GS.apply(this, arguments); };
/* keep the 3D info panel below the top bar even when the bar wraps onto several rows */
(function () {
  const top = document.querySelector("#hud3d .h3top"), hud = document.getElementById("hud3d"); if (!top || !hud || !window.ResizeObserver) return;
  new ResizeObserver(() => { hud.style.setProperty("--h3top-h", top.offsetHeight + "px"); }).observe(top);
})();
