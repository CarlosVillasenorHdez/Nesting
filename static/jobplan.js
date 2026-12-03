"use strict";
/* Set / kit planning: when several different designs (base + lid + sleeve…) are nested, compare every way of grouping them
   on sheets (all together, in groups, one by one) in sheets, dies and overproduction. Backend: /api/jobplan (app/jobplan.py). */

Object.assign(I18N.en, {
  jp_btn: "Compare groupings", jp_title: "Together or separate? Grouping comparison",
  jp_sub: "Every way of splitting the designs into sheets is nested with its own die and compared. The best option is highlighted.",
  jp_need: "Enter the quantity of every design (2 to 4 designs) to compare groupings.",
  jp_costs: "Optional costs", jp_die: "Die cost (each)", jp_sheet: "Sheet price (each)", jp_run: "Compare",
  jp_grp: "Grouping (one die per block)", jp_dies: "Dies", jp_sheets: "Sheets", jp_buy: "To buy", jp_over: "Extra pieces", jp_eff: "Board used", jp_cost: "Cost",
  jp_best: "Best", jp_ups: "Ups", jp_note: "“To buy” includes spoilage and make-ready per die. Extra pieces = pieces printed beyond the quantity asked.",
  jp_err: "Could not compare", jp_busy: "Comparing groupings…", jp_hint: "Tip: a bigger gap in extra pieces means one design is holding the others back."
});
Object.assign(I18N.es, {
  jp_btn: "Comparar agrupaciones", jp_title: "¿Juntas o separadas? Comparación de agrupaciones",
  jp_sub: "Se acomoda cada forma de repartir los diseños en pliegos, con su propio troquel, y se comparan. La mejor opción aparece resaltada.",
  jp_need: "Captura la cantidad de cada diseño (de 2 a 4 diseños) para comparar agrupaciones.",
  jp_costs: "Costos opcionales", jp_die: "Costo del troquel (c/u)", jp_sheet: "Precio del pliego (c/u)", jp_run: "Comparar",
  jp_grp: "Agrupación (un troquel por bloque)", jp_dies: "Troqueles", jp_sheets: "Pliegos", jp_buy: "A comprar", jp_over: "Piezas extra", jp_eff: "Cartón aprovechado", jp_cost: "Costo",
  jp_best: "Mejor", jp_ups: "Pliego", jp_note: "“A comprar” incluye merma y arranque por troquel. Piezas extra = piezas impresas por encima de lo pedido.",
  jp_err: "No se pudo comparar", jp_busy: "Comparando agrupaciones…", jp_hint: "Tip: una diferencia grande en piezas extra indica que un diseño frena a los demás."
});

const JP = { cfg: (() => { try { return JSON.parse(localStorage.getItem("nestbox.jobplan")) || {}; } catch (e) { return {}; } })() };
function jpOk() { const n = state.designs.length; return n >= 2 && n <= 4 && state.designs.every(d => (d.quantity | 0) > 0 && d.die); }
function jpBody() {
  const run = (typeof VF !== "undefined" && VF.cfg && VF.cfg.run) || {};
  return {
    designs: state.designs.map(designBody),
    sheet_w: num("sheet_w"), sheet_h: num("sheet_h"), gripper: num("gripper"), tail: num("tail"), left: num("left"), right: num("right"), bar: num("bar"), bar_edge: $("bar_edge").value,
    gap: num("gap"), sheet_grain: sheetGrainAxis(), rot_step: +$("rot_step").value, mode: $("mode").value, effort: "fast", center: $("center").checked, resolution: 0,
    spoilage_pct: +run.spoilage_pct || 0, setup_sheets: parseInt(run.setup_sheets) || 0, die_cost: +JP.cfg.die || 0, sheet_price: +JP.cfg.sheet || 0
  };
}
document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mJob" role="dialog" aria-modal="true"><div class="mbox wide" style="width:min(1000px,100%)">
  <div class="mh"><h3 id="jpTitle"></h3><button class="btn sm" id="jpClose"></button></div><div class="mb2" id="jpBody"></div></div></div>`);
$("jpClose").onclick = () => $("mJob").classList.remove("on");

const _afterResults2 = afterResults;
afterResults = function (box) {
  _afterResults2(box);
  const kp = box.querySelector(".kpis"); if (!state.layout || !kp || state.mode !== "carton" || state.designs.length < 2) return;
  kp.insertAdjacentHTML("beforeend", `<button class="kpi vchip st-wait" id="jpChip" title="${esc(t("jp_sub"))}"><small>${esc(t("jp_btn"))}</small><b>⚖ ${state.designs.length}</b></button>`);
  $("jpChip").onclick = openJob;
};
function openJob() {
  $("jpTitle").textContent = t("jp_title"); $("jpClose").textContent = t("close");
  if (!jpOk()) { $("jpBody").innerHTML = `<div class="hint">${esc(t("jp_need"))}</div>`; $("mJob").classList.add("on"); return; }
  $("jpBody").innerHTML = `<div class="hint">${esc(t("jp_sub"))}</div>
    <details class="vparams"><summary>${esc(t("jp_costs"))}</summary><div class="vfields">
      <label class="f"><span class="lt">${esc(t("jp_die"))}</span><input type="number" min="0" step="any" id="jpDie" value="${JP.cfg.die || ""}"></label>
      <label class="f"><span class="lt">${esc(t("jp_sheet"))}</span><input type="number" min="0" step="any" id="jpSheet" value="${JP.cfg.sheet || ""}"></label></div></details>
    <div class="vactions"><button class="btn pri sm" id="jpRun">${esc(t("jp_run"))}</button></div><div id="jpOut"></div>`;
  $("jpRun").onclick = runJob; $("mJob").classList.add("on"); runJob();
}
async function runJob() {
  JP.cfg = { die: $("jpDie").value, sheet: $("jpSheet").value }; try { localStorage.setItem("nestbox.jobplan", JSON.stringify(JP.cfg)); } catch (e) { }
  const out = $("jpOut"); out.innerHTML = `<div class="hint">${esc(t("jp_busy"))}</div>`;
  try {
    const r = await api("/api/jobplan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(jpBody()) });
    const hasCost = r.rows.some(x => x.cost != null);
    out.innerHTML = `<table class="res" id="jpTable"><tr><th>${esc(t("jp_grp"))}</th><th>${esc(t("jp_dies"))}</th><th>${esc(t("jp_sheets"))}</th><th>${esc(t("jp_buy"))}</th><th>${esc(t("jp_over"))}</th><th>${esc(t("jp_eff"))}</th>${hasCost ? `<th>${esc(t("jp_cost"))}</th>` : ""}</tr>` +
      r.rows.map(x => `<tr class="${x.best ? "jp-best" : ""}"><td><b>${esc(x.label)}</b>${x.best ? ` <span class="jp-tag">${esc(t("jp_best"))}</span>` : ""}<div class="hint">${x.groups.map(g => esc(g.letters.join("+")) + ": " + g.ups.join("/") + " " + esc(t("jp_ups")) + " → " + g.sheets).join(" · ")}</div></td>` +
        `<td>${x.dies}</td><td>${x.sheets}</td><td>${x.to_buy}</td><td>${x.overs_total}</td><td>${x.efficiency_pct}%</td>${hasCost ? `<td>${x.cost}</td>` : ""}</tr>`).join("") +
      `</table><div class="hint" style="margin-top:8px">${esc(t("jp_note"))}</div><div class="hint">${esc(t("jp_hint"))}</div><div class="hint">${r.letters.map((l, i) => l + " = " + esc(r.names[i]) + " (" + r.qty[i] + ")").join(" · ")}</div>`;
  } catch (e) { out.innerHTML = `<div class="hint" style="color:#b42318">${esc(t("jp_err"))}: ${esc(e.message || String(e))}</div>`; }
}
