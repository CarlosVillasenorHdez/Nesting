"use strict";
/* Several boxes in the nesting module: (1) choose "combine on one sheet" or "one sheet per box";
   (2) edit the dieline straight from the Dieline view (opens the vector editor, removes stray lines). */

Object.assign(I18N.en, {
  sm_title: "Several boxes", sm_comb: "Combine on one sheet", sm_sep: "One sheet per box", sm_hint_comb: "All boxes share the same sheets.", sm_hint_sep: "Each box gets its own sheet layout (and die).",
  sm_total: "Total sheets", sm_sheet: "Sheet", ed_die: "✎ Edit lines", ed_die_tip: "Open the vector editor to delete or fix lines of this dieline"
});
Object.assign(I18N.es, {
  sm_title: "Varias cajas", sm_comb: "Combinar en un pliego", sm_sep: "Un pliego por caja", sm_hint_comb: "Todas las cajas comparten los mismos pliegos.", sm_hint_sep: "Cada caja tiene su propio pliego (y su troquel).",
  sm_total: "Pliegos en total", sm_sheet: "Pliego", ed_die: "✎ Editar líneas", ed_die_tip: "Abre el editor vectorial para borrar o corregir líneas de este suaje"
});

const SM = { sep: localStorage.getItem("nestbox.sep") === "1", list: null };
$("go").insertAdjacentHTML("beforebegin", `<div id="smBox" style="display:none;margin-bottom:8px"><div class="seg" id="smSeg"></div><div class="hint" id="smHint"></div></div>`);
function paintSM() {
  const box = $("smBox"), many = state.designs.length > 1; box.style.display = many ? "" : "none"; if (!many) return;
  $("smSeg").innerHTML = `<button data-s="0" class="${SM.sep ? "" : "on"}">${esc(t("sm_comb"))}</button><button data-s="1" class="${SM.sep ? "on" : ""}">${esc(t("sm_sep"))}</button>`;
  $("smHint").textContent = SM.sep ? t("sm_hint_sep") : t("sm_hint_comb");
  $("smSeg").querySelectorAll("button").forEach(b => b.onclick = () => { SM.sep = b.dataset.s === "1"; localStorage.setItem("nestbox.sep", SM.sep ? "1" : "0"); paintSM(); });
}
const _afterDesignsSM = afterDesigns; afterDesigns = function () { _afterDesignsSM(); paintSM(); };
paintSM();

function smBody(d) {
  const body = {
    designs: [designBody(d)], sheet_w: num("sheet_w"), sheet_h: num("sheet_h"), gripper: num("gripper"), tail: num("tail"), left: num("left"), right: num("right"), bar: num("bar"), bar_edge: $("bar_edge").value,
    gap: num("gap"), sheet_grain: sheetGrainAxis(), rot_step: +$("rot_step").value, mode: $("mode").value, effort: $("effort").value, center: $("center").checked, resolution: 0, price_per_m2: num("price")
  };
  return Object.assign(body, window.extraBody ? extraBody() : {});
}
const _go = $("go").onclick;
$("go").onclick = async function () {
  if (!(SM.sep && state.designs.length > 1)) { SM.list = null; return _go.apply(this, arguments); }
  if (state.busy) return;
  for (const d of state.designs) if (!d.die.groups.some(g => g.role === "cut")) { toast("“" + d.die.name + "”: " + t("no_cut"), true); return; }
  const t0 = Date.now(); state.busy = true; updateGoHint(); $("busy").style.display = "grid";
  const timer = setInterval(() => { $("busytxt").textContent = t("calculating") + " " + Math.round((Date.now() - t0) / 1000) + " s"; }, 500);
  try {
    const out = [];
    for (let i = 0; i < state.designs.length; i++) {
      const d = state.designs[i], body = smBody(d); $("busytxt").textContent = t("calculating") + " " + LET[i] + " (" + (i + 1) + "/" + state.designs.length + ")";
      const res = await api("/api/nest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      res.spec = spec(); res.sgrain = body.sheet_grain; res.gap = body.gap; res.names = [d.die.name]; res.sepIdx = i;
      /* this sheet holds only design i: express it in global design indices so every sheet is drawn with ITS OWN geometry */
      const n = state.designs.length, one = res.stats.designs[0] || {};
      res.placements.forEach(pl => { pl.design = i; });
      res.outlines = state.designs.map((_, k) => k === i ? res.outlines[0] : ""); res.grooves = state.designs.map((_, k) => k === i ? (res.grooves || [])[0] || "" : "");
      res.stats.designs = state.designs.map((dd, k) => k === i ? Object.assign({}, one, { index: i, letter: LET[i] }) : { index: k, name: dd.die.name, letter: LET[k], count: 0, net_area_mm2: 0, bbox_mm: [0, 0], quantity: dd.quantity || 0 });
      out.push(res);
    }
    SM.list = out; state.plan = null; if (window.afterNest) afterNest(out[0]);
    state.layout = out[0]; state.stale = false; state.sel = -1; snapCache.key = ""; state.views.sheet.init = false;
    $("stale").style.display = "none"; renderResults(); renderInfo(); setExports(); setTab("sheet"); requestAnimationFrame(fit);
  } catch (e) { toast(e.message, true); }
  clearInterval(timer); state.busy = false; $("busy").style.display = "none"; updateGoHint();
};

const _afterResultsSM = afterResults;
afterResults = function (box) {
  _afterResultsSM(box); try { updateAllowed(); } catch (e) {}
  if (!SM.list || !SM.list.includes(state.layout)) return;
  const tot = SM.list.reduce((a, r) => a + (r.stats.sheets_needed || 0), 0);
  const bar = `<div class="sepbar"><b>${esc(t("sm_sep"))}</b>` + SM.list.map((r, i) => `<button class="btn sm ${r === state.layout ? "pri" : ""}" data-sep="${i}"><span class="sw" style="background:${COLORS[i % 6]}"></span>${LET[i]} · ${esc(r.names[0])} — ${r.stats.cartons_per_sheet} ${esc(t("k_up"))}${r.stats.sheets_needed ? " · " + r.stats.sheets_needed.toLocaleString() + " " + esc(t("sheets_lbl")) : ""}</button>`).join("") +
    (tot ? `<span class="hint">${esc(t("sm_total"))}: <b>${tot.toLocaleString()}</b></span>` : "") + `</div>`;
  box.insertAdjacentHTML("afterbegin", bar);
  box.querySelectorAll("[data-sep]").forEach(b => b.onclick = () => {
    state.layout = SM.list[+b.dataset.sep]; state.sel = -1; snapCache.key = ""; state.views.sheet.init = false; renderResults(); renderInfo(); setExports(); render(); requestAnimationFrame(fit);
  });
};

/* ---- edit the dieline from the Dieline view */
$("toolMeas").insertAdjacentHTML("afterend", `<button class="ib" id="tbEditDie" style="display:none"></button>`);
$("tbEditDie").onclick = async () => {
  const card = document.querySelector(`.dcard[data-i="${state.dieIdx}"] [data-edit]`); if (!card) return;
  try { await card.onclick(); setTab("die"); await new Promise(r => setTimeout(r, 300)); if (typeof startEdit === "function") startEdit(); } catch (e) { toast(e.message, true); }
};
function paintEdBtn() {
  const b = $("tbEditDie"); if (!b) return; const d = state.designs[state.dieIdx];
  // studio.js shows its OWN "✎ Editar líneas" toggle (#edOn) directly in the Suaje canvas
  // toolbar whenever that canvas is mounted and not already in edit mode -- exactly the same
  // moment this button's own condition below would show it too. That produced two identical
  // buttons side by side, and only #edOn actually works once you're already looking at the
  // design (this one re-clicks a thumbnail card that may no longer match what's open, so it
  // silently does nothing). Suppress this one whenever studio's own button is already visible.
  const edOn = document.getElementById("edOn");
  const studioOwnButtonShown = !!(edOn && edOn.style.display !== "none" && edOn.offsetParent !== null);
  b.style.display = state.mode === "carton" && state.tab === "die" && d && !d.shape && MODS_HAS_DESIGN() && !studioOwnButtonShown ? "" : "none";
  b.textContent = t("ed_die"); b.title = t("ed_die_tip");
}
function MODS_HAS_DESIGN() { return ((window.NESTBOX || {}).modules || []).includes("design"); }
const _renderSM = render; render = function () { _renderSM.apply(this, arguments); paintEdBtn(); };
const _setTabSM = setTab; setTab = function () { const r = _setTabSM.apply(this, arguments); paintEdBtn(); return r; };

/* ---- stray elements (rulers, tick marks, dimension lines in cut colour) */
Object.assign(I18N.en, { sy_warn: "stray lines found outside the carton (marks, rulers, dimension lines). They distort the size, the nesting and the 3D fold. They are dashed orange in the Dieline view.", sy_btn: "Remove stray lines", sy_done: "Stray lines removed" });
Object.assign(I18N.es, { sy_warn: "trazos sueltos fuera de la caja (marcas, reglas, líneas de cota). Distorsionan el tamaño, el nesting y el 3D. Se ven en naranja punteado en la vista Suaje.", sy_btn: "Quitar trazos sueltos", sy_done: "Trazos sueltos eliminados" });
const _afterDesignsSY = afterDesigns;
afterDesigns = function () {
  _afterDesignsSY();
  document.querySelectorAll(".dcard[data-i]:not([data-shape])").forEach(card => {
    const i = +card.dataset.i, d = state.designs[i]; if (!d || !d.die || !d.die.strays || card.querySelector("[data-clean]")) return;
    const anchor = card.querySelector("[data-view]"); if (!anchor) return;
    card.insertAdjacentHTML("afterbegin", `<div class="warn" data-clean-box>⚠ <b>${d.die.strays}</b> ${esc(t("sy_warn"))} <button class="btn sm" data-clean style="margin-left:6px">${esc(t("sy_btn"))}</button></div>`);
    card.querySelector("[data-clean]").onclick = async () => {
      try {
        const keep = NBRoles.rolesOf(d.die);
        const r = await api(`/api/dielines/${d.die.id}/clean`, { method: "POST" }); const nd = r.dieline;
        NBRoles.keepRoles(nd, keep); nd.unit_guess = false; d.die = nd; d.fold = null; d.foldKey = "";
        state.layout = null; state.stale = false; snapCache.key = ""; state.views.die.init = false; state.views.sheet.init = false;
        renderDesigns(); renderDSel(); renderResults(); renderInfo(); updateGoHint(); setExports(); if (state.tab === "die") { fit(); } else render(); ensureFold(i, true); toast(t("sy_done") + " (" + r.removed + ")");
      } catch (e) { toast(e.message, true); }
    };
  });
};

/* ---- 3D closing diagnostics: tell the engineer WHY a die may not close */
Object.assign(I18N.en, {
  fw_irregular: "Body panel(s) {0} are not rectangular: a crease may be missing (a flap fused with the panel) or a stray line is part of the cut.",
  fw_unreached: "Panel(s) {0} are not connected to the rest through any crease, so they stay flat in 3D. Check the crease lines.",
  fw_no_hinges: "No crease lines found between panels. Check that the crease group is set to Crease.", fw_no_panels: "Could not find panels. Check the cut and crease groups."
});
Object.assign(I18N.es, {
  fw_irregular: "El/los panel(es) de cuerpo {0} no son rectangulares: puede faltar un hendido (una solapa fusionada con el panel) o una línea suelta forma parte del corte.",
  fw_unreached: "El/los panel(es) {0} no están conectados al resto por ningún hendido, por eso quedan planos en 3D. Revisa las líneas de hendido.",
  fw_no_hinges: "No se encontraron hendidos entre paneles. Revisa que el grupo de hendido esté como Hendido.", fw_no_panels: "No se pudieron encontrar paneles. Revisa los grupos de corte y hendido."
});
const _renderH3SY = renderH3;
renderH3 = function () {
  _renderH3SY();
  const d = state.designs[state.dieIdx], f = d && d.fold, e = $("h3info"); if (!f || !f.warnings || !e) return;
  const msgs = f.warnings.map(w => { const [k, a] = String(w).split(":"); const m = I18N[lang] && I18N[lang]["fw_" + k]; return m ? m.replace("{0}", a || "") : null; }).filter(Boolean);
  if (d.die && d.die.strays) msgs.unshift(t("sy_warn"));
  if (msgs.length) e.insertAdjacentHTML("beforeend", msgs.map(m => `<div class="warn" style="margin-top:6px">⚠ ${esc(m)}</div>`).join(""));
};

/* ---- collision help: what the alarm means and how to fix it */
Object.assign(I18N.en, {
  ch_sum: "What does this mean and how do I fix it?", ch_what: "Overlap between panels in the closed box, compared with the board thickness:",
  ch_green: "Green: no overlap.", ch_amber: "Amber (tight): up to ~1 thickness. It usually closes, with friction. Test a sample.",
  ch_red: "Red: more than 1 thickness. It will not close: change the die.",
  ch_fix: "Suggested fixes", ch_th: "First check that “Board (mm)” matches your real caliper (e.g. 18 pt = 0.457 mm): the overlap scales with it.",
  ch_tuck: "{0} (tuck flap): narrow it about {1} mm per side ({2} mm in total), mainly near its base, so it enters between the walls and the dust flaps.",
  ch_dust: "{0} (dust flap): make it about {1} mm shorter in its free width so it does not touch the neighbouring panels.",
  ch_glue: "{0} (glue flap): reduce its width or move its glue area about {1} mm.", ch_close: "{0} (closing panel): check its length/width against the walls ({1} mm).",
  ch_how: "How: ✎ Edit lines → Nodes → drag the flap's side nodes inwards (type the exact value by clicking a node), then Send to nesting."
});
Object.assign(I18N.es, {
  ch_sum: "¿Qué significa y cómo se soluciona?", ch_what: "Traslape entre paneles en la caja cerrada, comparado con el espesor del cartón:",
  ch_green: "Verde: sin traslape.", ch_amber: "Ámbar (justo): hasta ~1 espesor. Suele cerrar, con fricción. Prueba una muestra.",
  ch_red: "Rojo: más de 1 espesor. No cierra: hay que modificar el suaje.",
  ch_fix: "Soluciones sugeridas", ch_th: "Primero revisa que «Cartón (mm)» sea tu calibre real (p. ej. 18 pt = 0.457 mm): el traslape cambia con él.",
  ch_tuck: "{0} (lengüeta): estrechala unos {1} mm por lado ({2} mm en total), sobre todo cerca de su base, para que entre entre las paredes y las solapas de polvo.",
  ch_dust: "{0} (solapa de polvo): hazla unos {1} mm más corta de ancho libre para que no toque los paneles vecinos.",
  ch_glue: "{0} (solapa de pegado): reduce su ancho o mueve su zona de pegado unos {1} mm.", ch_close: "{0} (tapa): revisa su largo/ancho contra las paredes ({1} mm).",
  ch_how: "Cómo: ✎ Editar líneas → Nodos → arrastra hacia adentro los nodos laterales de la solapa (clic en un nodo para escribir el valor exacto) y luego Enviar al nesting."
});
const _paintCollCH = paintColl;
paintColl = function (e) {
  _paintCollCH(e);
  const L = state.coll3 || []; if (!L.length) return;
  const d = state.designs[state.dieIdx], P = d && d.fold ? d.fold.panels : [], nm = n => String(n).split(" ")[0], role = n => { const m = /\((\w+)\)/.exec(String(n)); return m ? m[1] : (P.find(p => p.name === nm(n)) || {}).role; };
  const worst = {};   // per panel: biggest overlap with something it cannot share space with
  L.forEach(c => { const dep = +c[2] || 0; [[c[0], c[1]], [c[1], c[0]]].forEach(([a, b]) => { const ra = role(a), rb = role(b); const mover = ["tuck", "dust", "glue", "close"].includes(ra) && (ra !== "close" || rb === "body"); if (mover && dep > (worst[a] || 0)) worst[a] = dep; }); });
  const fix = Object.entries(worst).sort((a, b) => b[1] - a[1]).map(([n, dep]) => { const r = role(n), key = { tuck: "ch_tuck", dust: "ch_dust", glue: "ch_glue", close: "ch_close" }[r]; return key ? "<li>" + esc(t(key).replace("{0}", nm(n)).replace("{1}", dep.toFixed(1)).replace("{2}", (2 * dep).toFixed(1))) + "</li>" : ""; }).join("");
  e.insertAdjacentHTML("beforeend", `<details class="collhelp" style="margin-top:6px"><summary style="cursor:pointer;font-weight:600">${esc(t("ch_sum"))}</summary>
    <p>${esc(t("ch_what"))}</p><ul><li>${esc(t("ch_green"))}</li><li>${esc(t("ch_amber"))}</li><li>${esc(t("ch_red"))}</li></ul>
    <p><b>${esc(t("ch_fix"))}</b></p><ol><li>${esc(t("ch_th"))}</li>${fix}</ol><p>${esc(t("ch_how"))}</p>
    <table class="res"><tr><th>A</th><th>B</th><th>mm</th></tr>${L.map(c => `<tr><td>${esc(c[0])}</td><td>${esc(c[1])}</td><td>${c[2] != null ? c[2] : ""}${c[3] === "tight" ? " ·tight" : ""}</td></tr>`).join("")}</table></details>`);
};

/* ---- 3D usability: scrollable/resizable/collapsible info panel, speed control and step-by-step */
Object.assign(I18N.en, { sp_slow: "Slow", sp_norm: "Normal", sp_fast: "Fast", sp_lbl: "Speed", st_prev: "◀ Step", st_next: "Step ▶", info_tog: "Info" });
Object.assign(I18N.es, { sp_slow: "Lento", sp_norm: "Normal", sp_fast: "Rápido", sp_lbl: "Velocidad", st_prev: "◀ Paso", st_next: "Paso ▶", info_tog: "Info" });
const SPD = { v: +localStorage.getItem("nestbox.speed") || 0.25 };   // 1 = 8 s for the whole closing; default 4x slower (32 s)
$("p3End").insertAdjacentHTML("afterend", `<button class="btn sm" id="p3Prev"></button><button class="btn sm" id="p3Next"></button><select id="p3Speed" aria-label="speed"></select>`);
function paintSpeed() {
  $("p3Prev").textContent = t("st_prev"); $("p3Next").textContent = t("st_next");
  $("p3Speed").innerHTML = [[0.12, "sp_slow"], [0.25, "sp_norm"], [0.5, "sp_fast"], [1, "sp_fast"]].map(([v, k], i) => `<option value="${v}" ${SPD.v === v ? "selected" : ""}>${esc(t("sp_lbl"))}: ${i === 3 ? "1×" : esc(t(k))}</option>`).join("");
}
paintSpeed();
$("p3Speed").onchange = e => { SPD.v = +e.target.value; localStorage.setItem("nestbox.speed", SPD.v); };
const _applyLangSP = applyLang; applyLang = function () { _applyLangSP(); paintSpeed(); paintInfoTog(); };
$("p3Play").onclick = () => {
  if (Fold3D.isPlaying()) { Fold3D.stop(); Fold3D.setProgress(Fold3D.getProgress()); $("p3Play").innerHTML = "▶ " + esc(t("p3_play")); return; }
  if (Fold3D.getProgress() >= .999) Fold3D.setProgress(0);
  Fold3D.animateTo(1, 8 / SPD.v, () => { $("p3Play").innerHTML = "▶ " + esc(t("p3_play")); }); $("p3Play").innerHTML = "⏸ " + esc(t("p3_pause"));
};
function stepTo(dir) {
  const M = Fold3D.model(), S = M && M.steps ? M.steps.length : 0; if (!S) return; Fold3D.stop();
  const u = Fold3D.getProgress() * S, k = dir > 0 ? Math.floor(u + 1e-6) + 1 : Math.ceil(u - 1e-6) - 1, target = Math.max(0, Math.min(S, k)) / S;
  $("p3Play").innerHTML = "▶ " + esc(t("p3_play")); Fold3D.animateTo(target, 2.4 / SPD.v / 4 * Math.max(0.25, 1));   // about 2.4 s at the default speed
}
$("p3Prev").onclick = () => stepTo(-1); $("p3Next").onclick = () => stepTo(1);
$("p3Flat").onclick = () => Fold3D.animateTo(0, 1.2 / (SPD.v * 2)); $("p3End").onclick = () => Fold3D.animateTo(1, 1.2 / (SPD.v * 2));

$("t3Png").insertAdjacentHTML("afterend", `<button class="btn sm" id="h3Tog"></button>`);
function paintInfoTog() { const b = $("h3Tog"); if (b) b.textContent = "ⓘ " + t("info_tog"); }
paintInfoTog();
$("h3Tog").onclick = () => { const e = $("h3info"); e.classList.toggle("hid"); localStorage.setItem("nestbox.infohid", e.classList.contains("hid") ? "1" : "0"); };
if (localStorage.getItem("nestbox.infohid") === "1") $("h3info").classList.add("hid");
/* the canvas zooms with the wheel: do not let that swallow scrolling over the panels */
["h3info", "p3Slider"].forEach(id => { const e = $(id); if (e) e.addEventListener("wheel", ev => ev.stopPropagation(), { passive: true }); });
document.querySelector(".h3bot") && document.querySelector(".h3bot").addEventListener("wheel", ev => ev.stopPropagation(), { passive: true });
if (innerWidth < 940 && localStorage.getItem("nestbox.infohid") === null) $("h3info").classList.add("hid");   // small windows: start with the 3D view clear

/* version badge: lets you confirm which copy of the app the browser is talking to (hover for the folder) */
fetch("/api/health").then(r => r.json()).then(h => {
  const tag = document.querySelector("header .tag"); if (!tag || !h.version) return;
  tag.insertAdjacentHTML("afterend", `<span class="verbadge" title="${esc(h.app_dir || "")}" style="font-size:11px;opacity:.6;margin-left:8px">v${esc(h.version)}</span>`);
}).catch(() => { });
