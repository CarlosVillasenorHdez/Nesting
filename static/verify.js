"use strict";
/* Printability verification panel for the nesting module: independent re-check of the layout, quote data, press limits,
   exports (PDF / CSV / JSON) and a search for a better layout. The checks live in app/verify.py. */

Object.assign(I18N.en, {
  v_btn: "Verify printability", v_chip: "Verification", v_pass: "PRINTABLE", v_warn: "REVIEW", v_fail: "NOT PRINTABLE", v_busy: "Checking…",
  v_title: "Printability verification", v_sub: "Independent re-check of the layout with exact geometry. It does not trust the nesting engine.",
  v_checks: "Checks", v_quote: "Data for quoting", v_params: "Press limits, run and job", v_actions: "Report",
  v_press: "Press / die maker limits (leave blank what does not apply)", v_run: "Run", v_job: "Job (printed on the report)",
  v_minw: "Sheet width min", v_maxw: "Sheet width max", v_minh: "Sheet length min", v_maxh: "Sheet length max", v_mingrip: "Gripper min", v_minside: "Side margin min",
  v_imgw: "Max image width", v_imgh: "Max image length", v_diegap: "Die maker min. spacing",
  v_spoil: "Spoilage (%)", v_setup: "Make-ready sheets", v_jname: "Job name", v_jclient: "Client", v_jref: "Reference / PO", v_jeng: "Prepared by",
  v_pdf: "PDF report", v_csv: "CSV", v_json: "JSON", v_probe: "Look for a better layout", v_probing: "Trying other search settings (up to a minute)…",
  v_ups: "Cartons per sheet", v_sheet: "Sheet", v_usable: "Usable area", v_die: "Die extent", v_util: "Utilisation (sheet / usable)", v_bound: "Area upper bound",
  v_cut: "Cut rule / sheet", v_crease: "Crease rule / sheet", v_perf: "Perforation / sheet", v_good: "Good sheets to print", v_buy: "Sheets to buy", v_m2: "Board to buy",
  v_cost: "Board cost", v_tbl_d: "Design", v_tbl_u: "Ups", v_tbl_q: "Quantity", v_tbl_s: "Sheets alone", v_tbl_p: "Produced", v_tbl_o: "Overs",
  v_noqty: "Enter the quantity of each design (step 1) to see sheets to buy.", v_best: "Best found", v_same: "No better layout found with these rules.", v_better: "A better layout exists: re-run with the settings below.",
  v_sens: "Sensitivity (information only, it changes the rules)", v_gap: "spacing", v_run_tab: "Current", v_gen: "Generated", v_hint: "Confirm die and press constraints with the die maker and the press operator.",
  v_sheets_unit: "sheets", v_err: "Could not verify",
}, true);
Object.assign(I18N.es, {
  v_btn: "Verificar imprimibilidad", v_chip: "Verificación", v_pass: "IMPRIMIBLE", v_warn: "REVISAR", v_fail: "NO IMPRIMIBLE", v_busy: "Verificando…",
  v_title: "Verificación de imprimibilidad", v_sub: "Revisión independiente del acomodo con geometría exacta. No se fía del motor de nesting.",
  v_checks: "Verificaciones", v_quote: "Datos para cotizar", v_params: "Límites de prensa, tiraje y trabajo", v_actions: "Reporte",
  v_press: "Límites de la prensa / del troquelador (deja en blanco lo que no aplique)", v_run: "Tiraje", v_job: "Trabajo (aparece en el reporte)",
  v_minw: "Ancho de pliego mín.", v_maxw: "Ancho de pliego máx.", v_minh: "Largo de pliego mín.", v_maxh: "Largo de pliego máx.", v_mingrip: "Pinza mín.", v_minside: "Margen lateral mín.",
  v_imgw: "Ancho máx. de imagen", v_imgh: "Largo máx. de imagen", v_diegap: "Separación mín. del troquelador",
  v_spoil: "Merma (%)", v_setup: "Pliegos de arranque", v_jname: "Nombre del trabajo", v_jclient: "Cliente", v_jref: "Referencia / OC", v_jeng: "Elaboró",
  v_pdf: "Reporte PDF", v_csv: "CSV", v_json: "JSON", v_probe: "Buscar un mejor acomodo", v_probing: "Probando otros ajustes de búsqueda (hasta un minuto)…",
  v_ups: "Cartones por pliego", v_sheet: "Pliego", v_usable: "Área útil", v_die: "Extensión del troquel", v_util: "Aprovechamiento (pliego / útil)", v_bound: "Cota superior por área",
  v_cut: "Regla de corte / pliego", v_crease: "Regla de hendido / pliego", v_perf: "Perforado / pliego", v_good: "Pliegos buenos a imprimir", v_buy: "Pliegos a comprar", v_m2: "Cartón a comprar",
  v_cost: "Costo de cartón", v_tbl_d: "Diseño", v_tbl_u: "Cartones", v_tbl_q: "Cantidad", v_tbl_s: "Pliegos solo", v_tbl_p: "Producidos", v_tbl_o: "Excedente",
  v_noqty: "Captura la cantidad de cada diseño (paso 1) para ver los pliegos a comprar.", v_best: "Mejor encontrado", v_same: "No se encontró un acomodo mejor con estas reglas.", v_better: "Existe un mejor acomodo: vuelve a calcular con los ajustes de abajo.",
  v_sens: "Sensibilidad (solo informativa, cambia las reglas)", v_gap: "separación", v_run_tab: "Actual", v_gen: "Generado", v_hint: "Confirma las restricciones de troquel y prensa con el troquelador y el operador de la prensa.",
  v_sheets_unit: "pliegos", v_err: "No se pudo verificar",
}, true);

const VK = "nestbox.verify";
const V0 = { press: {}, run: { spoilage_pct: 5, setup_sheets: 50 }, job: {} };
const VF = { rep: null, key: "", busy: false, cfg: Object.assign({}, V0, lsGet(VK, {})), seq: 0 };
VF.cfg.press = VF.cfg.press || {}; VF.cfg.run = Object.assign({}, V0.run, VF.cfg.run); VF.cfg.job = VF.cfg.job || {};
const numOr = x => { const n = parseFloat(x); return isFinite(n) && n > 0 ? n : 0; };
const vBody = () => ({
  press: Object.fromEntries(Object.entries(VF.cfg.press).map(([k, v]) => [k, numOr(v)])),
  run: { spoilage_pct: numOr(VF.cfg.run.spoilage_pct), setup_sheets: Math.round(numOr(VF.cfg.run.setup_sheets)), quantities: state.designs.map(d => d.quantity | 0) },
  job: Object.assign({}, VF.cfg.job, { lang }),
});
const VICON = { ok: "✓", warn: "!", fail: "✕", skip: "–" };
const vWord = v => t(v === "ok" ? "v_pass" : v === "warn" ? "v_warn" : "v_fail");

async function verifyNow() {
  const L = state.layout; if (!L) return;
  const my = ++VF.seq; VF.busy = true; paintChip();
  try {
    const r = await jpost(`/api/layouts/${L.layout_id}/verify`, { press: vBody().press, run: vBody().run });
    if (my !== VF.seq) return; VF.rep = r; VF.key = L.layout_id; VF.err = null;
  } catch (e) { if (my !== VF.seq) return; VF.rep = null; VF.err = e.message; }
  VF.busy = false; paintChip(); paintVerify();
}
function paintChip() {
  const e = document.getElementById("vChip"); if (!e) return;
  const v = VF.rep && VF.key === (state.layout || {}).layout_id ? VF.rep.verdict : null;
  e.className = "kpi vchip " + (v ? "st-" + v : "st-wait");
  e.innerHTML = `<small>${esc(t("v_chip"))}</small><b>${v ? VICON[v] + " " + esc(vWord(v)) : esc(VF.err ? t("v_err") : t("v_busy"))}</b>`;
}
const _afterResults = afterResults;
afterResults = function (box) {
  _afterResults(box);
  const L = state.layout, kp = box.querySelector(".kpis"); if (!L || !kp || state.mode !== "carton") return;
  kp.insertAdjacentHTML("afterbegin", `<button class="kpi vchip st-wait" id="vChip" title="${esc(t("v_btn"))}"></button>`);
  $("vChip").onclick = openVerify; paintChip();
  if (VF.key !== L.layout_id || !VF.rep) verifyNow();
};

/* ---------------------------------------------------------------- modal */
document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mVerify" role="dialog" aria-modal="true"><div class="mbox wide" style="width:min(1100px,100%)">
  <div class="mh"><h3 id="vTitle"></h3><button class="btn sm" id="vClose"></button></div>
  <div class="mb2" id="vBody"></div></div></div>`);
$("vClose").onclick = () => $("mVerify").classList.remove("on");
function field(group, key, label, step = "any", ph = "") {
  const v = (VF.cfg[group] || {})[key]; return `<label class="f"><span class="lt">${esc(t(label))}</span><input type="number" min="0" step="${step}" data-g="${group}" data-k="${key}" value="${v == null || v === 0 ? "" : v}" placeholder="${ph}"></label>`;
}
function textField(key, label) { return `<label class="f"><span class="lt">${esc(t(label))}</span><input type="text" data-g="job" data-k="${key}" value="${esc(VF.cfg.job[key] || "")}"></label>`; }
function openVerify() {
  if (!state.layout) return;
  $("vTitle").textContent = t("v_title"); $("vClose").textContent = t("close");
  $("vBody").innerHTML = `<div id="vTop"></div>
    <div class="vgrid"><div><h4>${esc(t("v_checks"))}</h4><div id="vChecks"></div></div><div><h4>${esc(t("v_quote"))}</h4><div id="vQuote"></div></div></div>
    <details class="vparams" ${Object.keys(VF.cfg.press).some(k => VF.cfg.press[k]) ? "" : "open"}><summary>${esc(t("v_params"))}</summary>
      <div class="hint">${esc(t("v_press"))}</div>
      <div class="vfields">${field("press", "min_w", "v_minw")}${field("press", "max_w", "v_maxw")}${field("press", "min_h", "v_minh")}${field("press", "max_h", "v_maxh")}${field("press", "min_gripper", "v_mingrip")}${field("press", "min_side", "v_minside")}${field("press", "max_img_w", "v_imgw")}${field("press", "max_img_h", "v_imgh")}${field("press", "min_die_gap", "v_diegap")}</div>
      <div class="hint" style="margin-top:8px">${esc(t("v_run"))}</div>
      <div class="vfields">${field("run", "spoilage_pct", "v_spoil", "0.5")}${field("run", "setup_sheets", "v_setup", "1")}</div>
      <div class="hint" style="margin-top:8px">${esc(t("v_job"))}</div>
      <div class="vfields">${textField("name", "v_jname")}${textField("client", "v_jclient")}${textField("ref", "v_jref")}${textField("engineer", "v_jeng")}</div></details>
    <div class="vactions"><b>${esc(t("v_actions"))}</b><button class="btn pri sm" data-x="pdf">${esc(t("v_pdf"))}</button><button class="btn sm" data-x="csv">${esc(t("v_csv"))}</button><button class="btn sm" data-x="json">${esc(t("v_json"))}</button>
      <span style="flex:1"></span><button class="btn sm" id="vProbe">${esc(t("v_probe"))}</button></div><div id="vProbeOut"></div>`;
  let tm = 0;
  $("vBody").querySelectorAll("input[data-g]").forEach(i => i.oninput = () => {
    VF.cfg[i.dataset.g][i.dataset.k] = i.type === "number" ? i.value : i.value; lsSet(VK, VF.cfg);
    clearTimeout(tm); tm = setTimeout(verifyNow, 350);
  });
  $("vBody").querySelectorAll("[data-x]").forEach(b => b.onclick = () => downloadReport(b.dataset.x));
  $("vProbe").onclick = runProbe;
  $("mVerify").classList.add("on"); paintVerify();
  if (VF.key !== state.layout.layout_id || !VF.rep) verifyNow();
}
function paintVerify() {
  if (!$("mVerify").classList.contains("on") || !$("vTop")) return;
  const r = VF.rep; if (!r || VF.key !== (state.layout || {}).layout_id) { $("vTop").innerHTML = `<div class="vhead st-wait"><b>${esc(VF.err || t("v_busy"))}</b></div>`; return; }
  const n = r.checks.filter(c => c.status !== "skip").length, es = lang === "es";
  $("vTop").innerHTML = `<div class="vhead st-${r.verdict}"><span class="vbig">${VICON[r.verdict]}</span><div><b>${esc(vWord(r.verdict))}</b><small>${r.ups} ${esc(t("v_ups").toLowerCase())} · ${n} ${esc(t("v_checks").toLowerCase())} · ${esc(t("v_gen"))} ${esc(r.generated.replace("T", " "))} · id ${esc(state.layout.layout_id)}</small></div></div>`;
  $("vChecks").innerHTML = r.checks.map(c => `<div class="vchk st-${c.status}"><i>${VICON[c.status]}</i><div><b>${esc(es ? c.title_es : c.title)}</b><span>${esc(es ? c.detail_es : c.detail)}</span></div></div>`).join("") + `<div class="hint">${esc(t("v_hint"))}</div>`;
  const p = r.plan, ef = r.efficiency, row = (a, b) => `<tr><td>${esc(a)}</td><td>${b}</td></tr>`, f = x => (+x).toLocaleString(undefined, { maximumFractionDigits: 3 });
  let q = `<table class="vq">` + row(t("v_ups"), `<b>${r.ups}</b>`) + row(t("v_sheet"), `${fmt(r.sheet.w)} × ${fmt(r.sheet.h)} mm (${r.sheet.area_m2} m²)`) +
    row(t("v_usable"), `${fmt(r.sheet.usable[2] - r.sheet.usable[0])} × ${fmt(r.sheet.usable[3] - r.sheet.usable[1])} mm`) + (r.die.extent_mm ? row(t("v_die"), `${r.die.extent_mm[0]} × ${r.die.extent_mm[1]} mm`) : "") +
    row(t("v_util"), `${ef.sheet_utilisation_pct} % / ${ef.usable_utilisation_pct} %`) + (ef.area_bound_ups ? row(t("v_bound"), `${ef.area_bound_ups} (${ef.pct_of_bound} %)`) : "") +
    row(t("v_cut"), `${r.die.cut_m} m`) + row(t("v_crease"), `${r.die.crease_m} m`) + (r.die.perf_m ? row(t("v_perf"), `${r.die.perf_m} m`) : "");
  if (p.sheets_to_buy) {
    q += row(t("v_good"), `<b>${f(p.sheets_good)}</b>`) + row(t("v_buy"), `<b>${f(p.sheets_to_buy)}</b> <small>(+${p.spoilage_pct}% + ${p.setup_sheets})</small>`) + row(t("v_m2"), `${f(p.board_m2)} m²`);
    if (p.board_cost != null) q += row(t("v_cost"), `${f(p.board_cost)} <small>(${f(p.board_cost_per_1000)} / 1000)</small>`);
  }
  q += `</table>`;
  q += `<table class="vq vdes"><tr><th>${esc(t("v_tbl_d"))}</th><th>${esc(t("v_tbl_u"))}</th><th>${esc(t("v_tbl_q"))}</th><th>${esc(t("v_tbl_s"))}</th><th>${esc(t("v_tbl_o"))}</th></tr>` +
    r.per_design.map((d, i) => { const pd = (p.per_design || []).find(x => x.letter === d.letter); return `<tr><td>${esc(d.letter)} · ${esc(d.name)}<br><small>${fmt(d.bbox_mm[0])} × ${fmt(d.bbox_mm[1])} mm · ${d.cut_mm} mm ${esc(t("v_cut").split(" ")[0].toLowerCase())}</small></td><td>${d.ups}</td><td>${p.quantities[i] || "—"}</td><td>${pd ? f(pd.sheets_alone) : "—"}</td><td>${pd ? f(pd.overs) : "—"}</td></tr>`; }).join("") + `</table>`;
  if (!p.sheets_to_buy) q += `<div class="hint">${esc(t("v_noqty"))}</div>`;
  $("vQuote").innerHTML = q;
}
async function downloadReport(fmtName) {
  const L = state.layout; if (!L) return;
  try {
    const r = await fetch(`/api/layouts/${L.layout_id}/verify/${fmtName}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(vBody()) });
    if (!r.ok) { let m = r.statusText; try { m = (await r.json()).detail || m; } catch (e) { /* ignore */ } throw new Error(m); }
    const cd = r.headers.get("Content-Disposition") || "", name = (cd.match(/filename="([^"]+)"/) || [])[1] || `verification.${fmtName}`;
    const a = document.createElement("a"); a.href = URL.createObjectURL(await r.blob()); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) { toast(e.message, true); }
}
async function runProbe() {
  const L = state.layout; if (!L) return; const out = $("vProbeOut"), b = $("vProbe"); b.disabled = true; out.innerHTML = `<div class="hint"><span class="spin"></span> ${esc(t("v_probing"))}</div>`;
  try {
    const r = await jpost(`/api/layouts/${L.layout_id}/probe`, {});
    const vr = r.variants.map(v => `<tr><td>${esc(v.mode)} / ${esc(v.effort)}</td><td><b>${v.ups == null ? "—" : v.ups}</b></td><td>${v.seconds ?? ""} s</td></tr>`).join("");
    const sens = r.sensitivity.map(s => `<tr><td>${esc(t("v_gap"))} ${s.gap} mm</td><td><b>${s.ups}</b></td><td></td></tr>`).join("");
    out.innerHTML = `<div class="vprobe ${r.better ? "st-warn" : "st-ok"}"><b>${esc(r.better ? t("v_better") : t("v_same"))}</b> ${esc(t("v_run_tab"))}: ${r.current} · ${esc(t("v_best"))}: ${r.best}
      <table class="vq"><tr><td>${esc(t("v_run_tab"))}</td><td><b>${r.current}</b></td><td></td></tr>${vr}</table>${sens ? `<div class="hint">${esc(t("v_sens"))}</div><table class="vq">${sens}</table>` : ""}</div>`;
  } catch (e) { out.innerHTML = ""; toast(e.message, true); }
  b.disabled = false;
}
const _applyFocusV = applyFocus;
applyFocus = function () { _applyFocusV(); if (state.layout) { paintChip(); } };
