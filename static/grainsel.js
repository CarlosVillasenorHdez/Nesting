/* v0.8.14 — which sheet grain to buy: compare fibre along the width / along the height / no rule, for the carton grain already set */
Object.assign(I18N.es, {
  gs_btn: "Comparar fibra del pliego", gs_title: "¿Qué fibra de pliego conviene comprar?", gs_sub: "Se calcula el mismo trabajo con el pliego de fibra a lo largo, a lo corto y, como referencia, sin regla de fibra. La fibra de la caja es la que indicaste en cada diseño.",
  gs_long: "Fibra larga", gs_short: "Fibra corta", gs_any: "Sin regla (referencia)", gs_along: "las fibras corren a lo largo del lado de", gs_ups: "Cajas por pliego", gs_use: "Aprovechamiento útil", gs_s1000: "Pliegos por 1000", gs_c1000: "Cartón / 1000",
  gs_rec: "Conviene comprar el pliego con", gs_tie: "Con la fibra de tus cajas, ambos sentidos rinden igual: compra el que sea más barato o fácil de conseguir.", gs_nogr: "Aún no indicaste la fibra de la caja: en cada diseño elige hacia dónde deben correr las fibras para que la comparación tenga sentido.",
  gs_useit: "Usar este pliego", gs_how: "Cómo se decide: en cada sentido de pliego solo se permiten los giros en los que las fibras de la caja quedan paralelas a las del pliego; gana el sentido que deja más cajas.", gs_pick: "¿Hacia dónde deben correr las fibras en la caja? (sobre el dibujo)", gs_vert: "Vertical ↕", gs_horiz: "Horizontal ↔", gs_pickhint: "Si la caja es alta, normalmente la fibra va a lo largo de su altura.", gs_ref: "Solo referencia: ignora la fibra de la caja.", gs_busy: "Calculando los tres escenarios…", gs_err: "No se pudo comparar", gs_gain: "más cajas que el otro sentido", gs_cost: "menos cartón por 1000"
});
Object.assign(I18N.en, {
  gs_btn: "Compare sheet grain", gs_title: "Which sheet grain should you buy?", gs_sub: "The same job is calculated with the sheet grain along the long side, the short side and, as a reference, with no grain rule. Carton grain is what you set on each design.",
  gs_long: "Long grain", gs_short: "Short grain", gs_any: "No rule (reference)", gs_along: "fibres run along the side of", gs_ups: "Cartons per sheet", gs_use: "Usable-area efficiency", gs_s1000: "Sheets per 1000", gs_c1000: "Board / 1000",
  gs_rec: "Buy sheets with", gs_tie: "With your carton grain both directions perform the same: buy whichever is cheaper or easier to source.", gs_nogr: "You have not set the carton grain yet: choose, on each design, which way the fibres must run so the comparison means something.",
  gs_useit: "Use this sheet", gs_how: "How it is decided: for each sheet direction only the rotations that keep the carton fibres parallel to the sheet fibres are allowed; the direction that fits more cartons wins.", gs_pick: "Which way must the fibres run in the carton? (on the drawing)", gs_vert: "Vertical ↕", gs_horiz: "Horizontal ↔", gs_pickhint: "On a tall carton the grain usually runs along its height.", gs_ref: "Reference only: ignores the carton grain.", gs_busy: "Calculating the three scenarios…", gs_err: "Could not compare", gs_gain: "more cartons than the other direction", gs_cost: "less board per 1000"
});
document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mGs" role="dialog" aria-modal="true"><div class="mbox wide" style="width:min(900px,100%)">
  <div class="mh"><h3 id="gsTitle"></h3><button class="btn sm" id="gsClose"></button></div><div class="mb2" id="gsBody"></div></div></div>`);
$("gsClose").onclick = () => $("mGs").classList.remove("on");
function gsButton() {
  const host = $("sgrain"); if (!host || $("gsBtn")) return;
  host.insertAdjacentHTML("afterend", `<button class="btn sm" id="gsBtn" style="margin-top:6px;width:100%"></button>`);
  $("gsBtn").onclick = openGS;
}
function gsPaint() { const b = $("gsBtn"); if (b) b.textContent = "⚖ " + t("gs_btn"); }
gsButton(); gsPaint();
const _applyLangGS = applyLang; applyLang = function () { _applyLangGS.apply(this, arguments); gsButton(); gsPaint(); };
function gsBody() {
  return {
    designs: state.designs.map(designBody),
    sheet_w: num("sheet_w"), sheet_h: num("sheet_h"), gripper: num("gripper"), tail: num("tail"), left: num("left"), right: num("right"), bar: num("bar"), bar_edge: $("bar_edge").value,
    gap: num("gap"), sheet_grain: "any", rot_step: +$("rot_step").value, mode: $("mode").value, effort: $("effort").value === "thorough" ? "normal" : $("effort").value, center: $("center").checked, resolution: 0, price_per_m2: num("price")
  };
}
async function openGS() {
  $("gsTitle").textContent = t("gs_title"); $("gsClose").textContent = t("close"); $("mGs").classList.add("on");
  const out = $("gsBody"); out.innerHTML = `<div class="hint">${esc(t("gs_busy"))}</div>`;
  if (!state.designs.length) { out.innerHTML = `<div class="hint">${esc(t("gs_nogr"))}</div>`; return; }
  try {
    const r = await api("/api/grain_compare", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(gsBody()) });
    const W = num("sheet_w"), H = num("sheet_h"), longW = W >= H, cost = r.rows.some(x => x.board_cost_per_1000 != null && num("price") > 0);
    const name = k => k === "any" ? t("gs_any") : (((k === "w") === longW) ? t("gs_long") : t("gs_short"));
    const side = k => k === "w" ? W : H;
    const ruled = r.rows.filter(x => x.key !== "any"), other = (x) => ruled.find(y => y !== x);
    const head = r.rows.map(x => `<th>${esc(name(x.key))}${x.key !== "any" ? `<div class="hint">${esc(t("gs_along"))} ${side(x.key)} mm</div>` : `<div class="hint">${esc(t("gs_ref"))}</div>`}</th>`).join("");
    const rowv = (lbl, f, bold) => `<tr><td>${esc(lbl)}</td>${r.rows.map(x => `<td class="${r.best === x.key ? "jp-best" : ""}${x.key === "any" ? " mut" : ""}">${bold ? "<b>" : ""}${f(x)}${bold ? "</b>" : ""}</td>`).join("")}</tr>`;
    let msg = "";
    if (!r.grain_set) {
      out.innerHTML = `<div class="hint">${esc(t("gs_sub"))}</div><div class="warn">${esc(t("gs_nogr"))}</div>
        <div style="margin:10px 0 4px"><b>${esc(t("gs_pick"))}</b></div><div class="hint">${esc(t("gs_pickhint"))}</div>
        <div class="vactions" style="gap:8px"><button class="btn pri sm" data-gspick="y">${esc(t("gs_vert"))}</button><button class="btn pri sm" data-gspick="x">${esc(t("gs_horiz"))}</button></div>`;
      out.querySelectorAll("[data-gspick]").forEach(b => b.onclick = () => { state.designs.forEach(d => { if (d.carton_grain === "any") d.carton_grain = b.dataset.gspick; }); renderDesigns(); inputChanged(); openGS(); });
      return;
    }
    if (false) msg = `<div class="warn">${esc(t("gs_nogr"))}</div>`;
    else if (r.tie) msg = `<div class="gres ok">✓ ${esc(t("gs_tie"))}</div>`;
    else {
      const b = r.rows.find(x => x.key === r.best), o = other(b), d = b.up - o.up, pct = o.up ? Math.round(d / o.up * 100) : 0;
      let extra = `${d > 0 ? "+" + d + " (" + pct + "%) " + esc(t("gs_gain")) : ""}`;
      if (cost && b.board_cost_per_1000 != null && o.board_cost_per_1000) { const sv = Math.round((o.board_cost_per_1000 - b.board_cost_per_1000) / o.board_cost_per_1000 * 100); if (sv > 0) extra += ` · ${sv}% ${esc(t("gs_cost"))}`; }
      msg = `<div class="gres ok">✓ <b>${esc(t("gs_rec"))} ${esc(name(b.key))}</b> (${esc(t("gs_along"))} ${side(b.key)} mm). ${extra}</div>`;
    }
    out.innerHTML = `<div class="hint">${esc(t("gs_sub"))}</div><div class="hint">${esc(t("gs_how"))}</div>${msg}
      <table class="res" id="gsTable"><tr><th></th>${head}</tr>
      ${rowv(t("gs_ups"), x => x.up + (x.per_design.length > 1 ? ` <span class="hint">(${x.per_design.join(" + ")})</span>` : ""), true)}
      ${rowv(t("gs_use"), x => x.usable_pct + "%")}
      ${r.rows.some(x => x.sheets_per_1000 != null) ? rowv(t("gs_s1000"), x => x.sheets_per_1000 ?? "—") : ""}
      ${cost ? rowv(t("gs_c1000"), x => x.board_cost_per_1000 ?? "—") : ""}
      <tr><td></td>${r.rows.map(x => x.key === "any" ? "<td></td>" : `<td><button class="btn sm ${r.best === x.key ? "pri" : ""}" data-gsuse="${x.key}">${esc(t("gs_useit"))}</button></td>`).join("")}</tr></table>`;
    out.querySelectorAll("[data-gsuse]").forEach(b => b.onclick = () => {
      const ax = b.dataset.gsuse; state.sgrain = ((ax === "w") === longW) ? "long" : "short";
      $("mGs").classList.remove("on"); renderSGrain(); renderDesigns(); inputChanged(); $("go").click();
    });
  } catch (e) { out.innerHTML = `<div class="hint" style="color:#b42318">${esc(t("gs_err"))}: ${esc(e.message || String(e))}</div>`; }
}
