"use strict";
/* NestBox v0.6 UX layer: autosave + resume, dimensioned view, shop PDF, sheet/cost comparison, catalogue extras,
   shortcuts, first-run coach per tool, hints, accessibility. Loaded after studio.js. */

Object.assign(I18N.en, {
  as_saved: "Autosaved", as_resume: "Continue", as_resume_d: "Your last design is saved automatically.",
  dm_on: "Dimensions", dm_in: "Inside", dm_out: "Outside", dm_outline: "Outside box size", dm_inline: "Inside box size",
  pdf: "Shop PDF", cmp: "Compare sheets & cost", cmp_title: "Sheet size and cost comparison",
  cmp_help: "Fast nesting of this box on each sheet. Enter your sheet price to see cost per box. The best option is highlighted.",
  cmp_qty: "Run (boxes)", cmp_gap: "Spacing (mm)", cmp_grip: "Gripper (mm)", cmp_run: "Calculate", cmp_sheet: "Sheet", cmp_price: "Price / sheet",
  cmp_up: "Boxes / sheet", cmp_util: "Utilisation", cmp_need: "Sheets for run", cmp_cpb: "Cost / box", cmp_total: "Total", cmp_use: "Use this sheet",
  cmp_best: "Best", cmp_add: "+ sheet", cmp_none: "Does not fit",
  hint_h: "Checks", hint_ok: "No manufacturability warnings.",
  c_sort: "Sort", c_s_recent: "Recent", c_s_name: "Name", c_s_size: "Size",
  k_title: "Keyboard shortcuts", k_ed: "Vector editor", k_gen: "General",
  k_undo: "Undo / redo", k_tools: "Tools: V move · L line · X delete · R line type · S split", k_del: "Delete selected node", k_arrows: "Nudge node 1 mm (Shift = 10 mm)",
  k_save: "Save to catalogue", k_fit: "Fit to window", k_esc: "Cancel / close", k_help: "This help", k_space: "Play / pause 3D",
  coach_gotit: "Got it", coach_help: "Guide",
  coach_design: ["Pick a template and type the inner size (L × W × H).", "Choose the board and caliper (pt): it adjusts clearances and 3D thickness.", "Check the 3D fold and the warnings, then save to the catalogue or send to nesting."],
  coach_carton: ["Upload your dielines (PDF / SVG / DXF) and check the line roles.", "Set the sheet and press limits (gripper, tail, margins).", "Press “Nest” and export PDF / DXF for the die maker."],
  coach_labels: ["Upload the label art or define the label shape and size.", "Set the roll or sheet and the gap between labels.", "Press “Nest” and export the matrix."],
  coach_parts: ["Pick the board from the catalogue or type its size.", "Add parts (simple shapes or imported) with quantities and kerf.", "Nest, review the production plan and export DXF."],
  e_nudge: "Nudge", coll_tight: "Tight fit: overlap of at most one board thickness (the board would flex)",
}, true);
Object.assign(I18N.es, {
  as_saved: "Guardado automático", as_resume: "Continuar", as_resume_d: "Tu último diseño se guarda automáticamente.",
  dm_on: "Cotas", dm_in: "Interior", dm_out: "Exterior", dm_outline: "Medida exterior de la caja", dm_inline: "Medida interior de la caja",
  pdf: "PDF de taller", cmp: "Comparar pliegos y costo", cmp_title: "Comparación de pliegos y costo",
  cmp_help: "Nesting rápido de esta caja en cada pliego. Escribe el precio del pliego para ver el costo por caja. Se resalta la mejor opción.",
  cmp_qty: "Tiraje (cajas)", cmp_gap: "Separación (mm)", cmp_grip: "Pinza (mm)", cmp_run: "Calcular", cmp_sheet: "Pliego", cmp_price: "Precio / pliego",
  cmp_up: "Cajas / pliego", cmp_util: "Aprovechamiento", cmp_need: "Pliegos del tiraje", cmp_cpb: "Costo / caja", cmp_total: "Total", cmp_use: "Usar este pliego",
  cmp_best: "Mejor", cmp_add: "+ pliego", cmp_none: "No cabe",
  hint_h: "Revisiones", hint_ok: "Sin avisos de fabricación.",
  c_sort: "Orden", c_s_recent: "Recientes", c_s_name: "Nombre", c_s_size: "Tamaño",
  k_title: "Atajos de teclado", k_ed: "Editor vectorial", k_gen: "General",
  k_undo: "Deshacer / rehacer", k_tools: "Herramientas: V mover · L línea · X borrar · R tipo de línea · S dividir", k_del: "Borrar el nodo seleccionado", k_arrows: "Mover nodo 1 mm (Shift = 10 mm)",
  k_save: "Guardar en el catálogo", k_fit: "Ajustar a la ventana", k_esc: "Cancelar / cerrar", k_help: "Esta ayuda", k_space: "Reproducir / pausar 3D",
  coach_gotit: "Entendido", coach_help: "Guía",
  coach_design: ["Elige una plantilla y escribe el tamaño interior (L × W × H).", "Elige el cartón y su calibre (pt): ajusta holguras y grosor en 3D.", "Revisa el plegado 3D y los avisos; guarda en el catálogo o envía a nesting."],
  coach_carton: ["Sube tus dielines (PDF / SVG / DXF) y revisa el rol de cada línea.", "Define el pliego y los límites de máquina (pinza, cola, márgenes).", "Pulsa «Acomodar» y exporta PDF / DXF para el troquelador."],
  coach_labels: ["Sube el arte de la etiqueta o define su forma y tamaño.", "Define el rollo o pliego y la separación entre etiquetas.", "Pulsa «Acomodar» y exporta la matriz."],
  coach_parts: ["Elige la plancha del catálogo o escribe su tamaño.", "Agrega piezas (formas simples o importadas) con cantidades y kerf.", "Acomoda, revisa el plan de producción y exporta DXF."],
  e_nudge: "Mover", coll_tight: "Ajuste justo: traslape de a lo más un espesor de cartón (el cartón cedería)",
}, true);

const UXK = { draft: "nestbox.draft", dims: "nestbox.dims", cmp: "nestbox.cmp", coach: m => "nestbox.coach." + m };
const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* quota */ } };

/* ------------------------------------------------------------------ 1. autosave + resume */
const AS = { last: "", at: null };
function draftOf() { const b = ST.box; return b && b.paths && b.paths.length ? { name: b.name, template: b.template, params: b.params, edited: !!b.edited, paths: b.paths, id: b.id || null, at: Date.now() } : null; }
function paintAuto() { let e = document.getElementById("autoSave"); if (!e) { const h = document.getElementById("thName"); if (!h) return; h.insertAdjacentHTML("afterend", `<small id="autoSave"></small>`); e = document.getElementById("autoSave"); } e.style.display = state.mode === "design" && AS.at ? "" : "none"; if (AS.at) e.textContent = `✓ ${t("as_saved")} ${AS.at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`; }
setInterval(() => {
  if (document.hidden || state.mode !== "design") return; const d = draftOf(); if (!d) return;
  const s = JSON.stringify({ n: d.name, t: d.template, p: d.params, e: d.edited, a: d.paths });
  if (s !== AS.last) { AS.last = s; AS.at = new Date(); lsSet(UXK.draft, d); paintAuto(); }
}, 1500);
const getDraft = () => lsGet(UXK.draft, null);
const _enterDesign = enterDesign;
enterDesign = async function () {
  const dr = getDraft();
  if (!ST.box && !state.designs.find(x => x.studio) && dr && dr.paths && dr.paths.length) {
    try {
      if (!ST.tpl.length) ST.tpl = await api("/api/box/templates");
      $("tabSheet").style.display = "none";
      await loadIntoDesigner({ name: dr.name, template: dr.template, params: dr.params, paths: dr.paths, id: dr.id, edited: dr.edited });
      if (dr.template && !dr.edited) { ST.box.edited = false; await regen(true); renderDesigner(); }
      setTab("die"); AS.last = ""; return;
    } catch (e) { /* fall back to a new box */ }
  }
  return _enterDesign();
};
const _renderHome = renderHome;
renderHome = function () {
  _renderHome(); const dr = getDraft(), f = document.querySelector("#home .hflow"); if (!f || !dr || !dr.paths) return;
  f.insertAdjacentHTML("afterend", `<button class="hresume" id="hResume">↩ <b>${esc(t("as_resume"))}: ${esc(dr.name || "")}</b><small>${esc(t("as_resume_d"))}</small></button>`);
  $("hResume").onclick = () => pickTile("design");
};

/* ------------------------------------------------------------------ 2. dimensions on the 2D view */
const DM = Object.assign({ on: true, out: false }, lsGet(UXK.dims, {}));
function dimLine(x1, y1, x2, y2, label, o = {}) {
  const horiz = Math.abs(y1 - y2) < 1e-6, tk = 4, col = o.c || "#475467";
  let s = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="1"/>`;
  s += horiz ? `<line x1="${x1}" y1="${y1 - tk}" x2="${x1}" y2="${y1 + tk}" stroke="${col}"/><line x1="${x2}" y1="${y2 - tk}" x2="${x2}" y2="${y2 + tk}" stroke="${col}"/>`
    : `<line x1="${x1 - tk}" y1="${y1}" x2="${x1 + tk}" y2="${y1}" stroke="${col}"/><line x1="${x2 - tk}" y1="${y2}" x2="${x2 + tk}" y2="${y2}" stroke="${col}"/>`;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  s += horiz ? TX(mx, y1 - 5, label, { s: 11, c: col, w: 700 }) : TX(x1 - 6, my, label, { s: 11, c: col, w: 700, r: -90 });
  return s;
}
function dimsSvg() {
  const b = ST.box, v = V(); if (!b || !b.paths.length) return "";
  const bb = bboxPaths(b.paths), p = b.params || {}, tpl = ST.tpl.find(x => x.key === b.template), fam = tpl ? tpl.family : "";
  const k = DM.out ? 2 * (p.t || 0) : 0, kh = DM.out && fam === "tray" ? (p.t || 0) : 0, f = n => fmt(+n.toFixed(2));
  let o = "";
  if (!b.edited && tpl && (fam === "folding" || fam === "sleeve") && p.L) {
    const cr = p.creep ? p.t : 0, g = p.glue || 0, e = [0, g, g + p.L, g + p.L + p.W + cr, g + 2 * p.L + p.W + 2 * cr, g + 2 * p.L + 2 * p.W + 3 * cr];
    const yb = sy(p.H) + 22; const lab = [g ? f(g) : null, f(p.L + k), f(p.W + k), f(p.L + k), f(p.W + k)];
    for (let i = 0; i < 5; i++) if (lab[i] && e[i + 1] - e[i] > 0) o += dimLine(sx(e[i]), yb, sx(e[i + 1]), yb, lab[i], { c: i === 0 ? "#f08c00" : "#475467" });
    o += dimLine(sx(bb[0]) - 34, sy(p.H), sx(bb[0]) - 34, sy(0), `H ${f(p.H + kh)}`);
  } else if (!b.edited && tpl && fam === "tray" && p.L) {
    o += dimLine(sx(0), sy(p.W) + 22, sx(p.L), sy(p.W) + 22, `L ${f(p.L + k)}`) + dimLine(sx(bb[0]) - 34, sy(p.W), sx(bb[0]) - 34, sy(0), `W ${f(p.W + k)}`);
    o += TX(sx(p.L / 2), sy(p.W / 2), `${esc(t("d_flat"))}`, { s: 10, c: "#98a2b3", h: false });
  }
  return `<g class="dims">${o}</g>`;
}
const _render3 = render;
render = function () {
  _render3();
  if (state.mode === "design" && state.tab === "die" && ST.box && DM.on && !E.on && state.designs.length) { try { gOv.insertAdjacentHTML("beforeend", dimsSvg()); } catch (e) { /* ignore */ } }
};
const _updInfo = updateDesignerInfo;
updateDesignerInfo = function () {
  _updInfo(); const b = ST.box, d = sdesign(); if (!b || !d) return;
  const p = b.params || {}, tpl = ST.tpl.find(x => x.key === b.template);
  if (tpl && p.L && tpl.family !== "tray") {
    const t_ = p.t || 0, o = `${fmt(+(p.L + 2 * t_).toFixed(2))} × ${fmt(+(p.W + 2 * t_).toFixed(2))} × ${fmt(+p.H.toFixed(2))}`, i = `${fmt(p.L)} × ${fmt(p.W)} × ${fmt(p.H)}`;
    $("dFlat").insertAdjacentHTML("beforeend", `<div class="dsub">${esc(t("dm_inline"))}: <b>${i}</b> mm · ${esc(t("dm_outline"))}: <b>${o}</b> mm</div>`);
  }
  const hints = b.hints || [], w = $("dWarn");
  w.insertAdjacentHTML("beforeend", `<div class="hintbox ${hints.length ? "warnbox" : "okbox"}"><b>${esc(t("hint_h"))}</b>${hints.length ? hints.map(h => `<div>⚠ ${esc(h[lang] || h.en)}</div>`).join("") : `<div>✓ ${esc(t("hint_ok"))}</div>`}</div>`);
};

/* ------------------------------------------------------------------ 3. designer extras: dims toggle, PDF, compare sheets */
const _renderDesigner = renderDesigner;
renderDesigner = function (keep) {
  _renderDesigner(keep);
  const box = $("dsgn"); if (!box || document.body.dataset.mode !== "design" || !ST.box) return;
  if (!$("dDims") && $("dFlat")) {
    $("dFlat").insertAdjacentHTML("beforebegin", `<div class="row dimrow"><label class="chk"><input type="checkbox" id="dDims" ${DM.on ? "checked" : ""}><span>${esc(t("dm_on"))}</span></label>
      <div class="seg" id="dOut"><button data-o="0" class="${DM.out ? "" : "on"}">${esc(t("dm_in"))}</button><button data-o="1" class="${DM.out ? "on" : ""}">${esc(t("dm_out"))}</button></div></div>`);
    $("dDims").onchange = e => { DM.on = e.target.checked; lsSet(UXK.dims, DM); render(); };
    $("dOut").querySelectorAll("button").forEach(bn => bn.onclick = () => { DM.out = bn.dataset.o === "1"; lsSet(UXK.dims, DM); $("dOut").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === bn)); render(); });
  }
  if (!$("dPdf") && $("dSvg")) {
    $("dSvg").insertAdjacentHTML("afterend", `<button class="btn sm" id="dPdf">${esc(t("pdf"))}</button>`);
    $("dPdf").onclick = downloadPdf;
  }
  if (!$("dCmp") && $("dSend")) {
    $("dSend").insertAdjacentHTML("beforebegin", `<button class="btn" id="dCmp" style="width:100%;margin-top:6px">📐 ${esc(t("cmp"))}</button>`);
    $("dCmp").onclick = openCompare;
  }
};
function boardLabel() { const b = ST.box, tt = b && b.params && b.params.t; if (!tt) return ""; const nb = nearBoard(tt); return `${nb || ""} ${(tt / PT).toFixed(1)} pt (${tt.toFixed(3)} mm)`.trim(); }
async function downloadPdf() {
  const b = ST.box; if (!b) return; endEdit();
  const p = b.params || {}, tpl = ST.tpl.find(x => x.key === b.template);
  try {
    const r = await fetch("/api/box/pdf", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: b.name || "box", paths: b.paths, dims: p.L ? `Inner L×W×H: ${p.L} × ${p.W} × ${p.H} mm` : "", board: boardLabel() ? "Board: " + boardLabel() : "", template: tpl ? (tpl[lang] || tpl.en) : "" }) });
    if (!r.ok) throw new Error((await r.json()).detail || r.statusText);
    const a = document.createElement("a"); a.href = URL.createObjectURL(await r.blob()); a.download = (b.name || "box").replace(/[^\w.-]+/g, "_") + "_dieline.pdf"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  } catch (e) { toast(e.message, true); }
}
document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mCmp" role="dialog" aria-modal="true"><div class="mbox" style="width:min(860px,100%)"><div class="mh"><h3 id="cmpT"></h3><button class="btn sm" id="cmpX"></button></div><div class="mb2" id="cmpB"></div></div></div>`);
$("cmpX").onclick = () => $("mCmp").classList.remove("on");
const CMP0 = { qty: 5000, gap: 3, grip: 10, sheets: [[640, 900, ""], [700, 1000, ""], [720, 1020, ""], [800, 1100, ""], [1000, 1400, ""]] };
function openCompare() { $("cmpT").textContent = t("cmp_title"); $("cmpX").textContent = t("close"); $("mCmp").classList.add("on"); drawCompare(null); }
function drawCompare(res) {
  const c = Object.assign({}, CMP0, lsGet(UXK.cmp, {}));
  $("cmpB").innerHTML = `<p class="hint">${esc(t("cmp_help"))}</p>
    <div class="cmpform"><label class="f"><span class="lt">${esc(t("cmp_qty"))}</span><input type="number" id="cQty" value="${c.qty}" min="1"></label>
    <label class="f"><span class="lt">${esc(t("cmp_gap"))}</span><input type="number" id="cGap" value="${c.gap}" min="0" step="0.5"></label>
    <label class="f"><span class="lt">${esc(t("cmp_grip"))}</span><input type="number" id="cGrip" value="${c.grip}" min="0"></label></div>
    <table class="cmptbl"><thead><tr><th>${esc(t("cmp_sheet"))} (mm)</th><th>${esc(t("cmp_price"))}</th>${res ? `<th>${esc(t("cmp_up"))}</th><th>${esc(t("cmp_util"))}</th><th>${esc(t("cmp_need"))}</th><th>${esc(t("cmp_cpb"))}</th><th>${esc(t("cmp_total"))}</th><th></th>` : ""}</tr></thead><tbody>
    ${c.sheets.map((s, i) => { const r = res && res.rows[i]; return `<tr class="${r && r.best ? "best" : ""}"><td><input type="number" class="cs" data-i="${i}" data-k="0" value="${s[0]}"> × <input type="number" class="cs" data-i="${i}" data-k="1" value="${s[1]}"></td>
      <td><input type="number" class="cs" data-i="${i}" data-k="2" value="${s[2]}" step="0.01" min="0" placeholder="—"></td>
      ${res ? (r && r.n ? `<td><b>${r.n}</b></td><td>${r.util}%</td><td>${r.sheets}</td><td>${r.cost_per_box != null ? r.cost_per_box : "—"}</td><td>${r.total != null ? r.total : "—"}</td><td>${r.best ? `<span class="bestchip">★ ${esc(t("cmp_best"))}</span> ` : ""}<button class="btn sm" data-use="${i}">${esc(t("cmp_use"))}</button></td>` : `<td colspan="6" class="hint">${esc(t("cmp_none"))}</td>`) : ""}</tr>`; }).join("")}</tbody></table>
    <div class="row"><button class="btn" id="cAdd">${esc(t("cmp_add"))}</button><button class="btn pri" id="cRun" style="flex:1">${esc(t("cmp_run"))}</button></div>`;
  const read = () => { const sh = [...$("cmpB").querySelectorAll("tbody tr")].map(tr => [...tr.querySelectorAll("input")].map(x => x.value)); const o = { qty: +$("cQty").value || 1, gap: +$("cGap").value || 0, grip: +$("cGrip").value || 0, sheets: sh.map(a => [+a[0] || 0, +a[1] || 0, a[2]]) }; lsSet(UXK.cmp, o); return o; };
  $("cAdd").onclick = () => { const o = read(); if (o.sheets.length < 8) o.sheets.push([700, 1000, ""]); lsSet(UXK.cmp, o); drawCompare(null); };
  $("cRun").onclick = async () => {
    const o = read(), valid = o.sheets.filter(s => s[0] > 10 && s[1] > 10); if (!valid.length) return; $("cRun").disabled = true; $("cRun").textContent = "…";
    try {
      const r = await jpost("/api/box/compare", { paths: ST.box.paths, sheets: o.sheets.map(s => ({ w: s[0] || 10.1, h: s[1] || 10.1, price: parseFloat(s[2]) || 0 })), gap: o.gap, gripper: o.grip, qty: o.qty });
      drawCompare(r); window._cmpRes = r;
    } catch (e) { toast(e.message, true); drawCompare(null); }
  };
  $("cmpB").querySelectorAll("[data-use]").forEach(bn => bn.onclick = () => {
    const s = lsGet(UXK.cmp, CMP0).sheets[+bn.dataset.use]; $("mCmp").classList.remove("on"); sendToNesting();
    $("sheet_w").value = s[0]; $("sheet_h").value = s[1]; if ($("gripper")) $("gripper").value = lsGet(UXK.cmp, CMP0).grip; sheetChanged(); inputChanged();
  });
}

/* ------------------------------------------------------------------ 4. catalogue: sort + closed-box mini preview */
function isoSvg(L, W, H) {
  const a = Math.PI / 6, c = Math.cos(a), s = Math.sin(a), k = 52 / Math.max(L * c + W * c, H + (L + W) * s);
  const P = (x, y, z) => [(x - y) * c * k + 30, 38 - ((x + y) * s + z) * k + 0 * k];
  const pt = (...q) => q.map(v => v.map(n => n.toFixed(1)).join(",")).join(" ");
  const top = pt(P(0, 0, H), P(L, 0, H), P(L, W, H), P(0, W, H)), fr = pt(P(0, 0, 0), P(L, 0, 0), P(L, 0, H), P(0, 0, H)), rt = pt(P(L, 0, 0), P(L, W, 0), P(L, W, H), P(L, 0, H));
  return `<svg class="iso" viewBox="0 0 60 60" aria-hidden="true"><polygon points="${fr}" fill="#c7d7fe" stroke="#4b6cb7" stroke-width=".8"/><polygon points="${rt}" fill="#a4bcfd" stroke="#4b6cb7" stroke-width=".8"/><polygon points="${top}" fill="#e0eaff" stroke="#4b6cb7" stroke-width=".8"/></svg>`;
}
let catSort = "recent";
const _renderCatalog = renderCatalog;
renderCatalog = async function (reset) {
  await _renderCatalog(reset);
  if (!$("cSort")) { $("cSearch").insertAdjacentHTML("afterend", `<select id="cSort" aria-label="sort"></select>`); $("cSort").onchange = e => { catSort = e.target.value; renderCatalog(); }; }
  $("cSort").innerHTML = [["recent", "c_s_recent"], ["name", "c_s_name"], ["size", "c_s_size"]].map(([k, l]) => `<option value="${k}" ${catSort === k ? "selected" : ""}>${esc(t("c_sort"))}: ${esc(t(l))}</option>`).join("");
  let list = []; try { list = await api("/api/boxes"); } catch (e) { return; }
  const by = Object.fromEntries(list.map(b => [b.id, b])), grid = $("cGrid"), cards = [...grid.querySelectorAll(".ccard")];
  cards.forEach(cd => { const b = by[cd.dataset.id]; if (!b || cd.querySelector(".iso")) return; if (b.params && b.params.L && b.params.W && b.params.H && b.template !== "tray" && b.template !== "tray_lid") cd.insertAdjacentHTML("afterbegin", isoSvg(b.params.L, b.params.W, b.params.H)); else if (b.params && b.params.L && b.params.W && b.params.H) cd.insertAdjacentHTML("afterbegin", isoSvg(b.params.L, b.params.W, Math.min(b.params.H, 40))); });
  const key = { recent: b => -(b.updated || 0), name: b => (b.name || "").toLowerCase(), size: b => (b.size ? b.size[0] * b.size[1] : 0) }[catSort];
  cards.sort((x, y) => { const a = key(by[x.dataset.id] || {}), b = key(by[y.dataset.id] || {}); return a < b ? -1 : a > b ? 1 : 0; }).forEach(cd => grid.appendChild(cd));
};

/* ------------------------------------------------------------------ 5. shortcuts, nudging, alignment guides, help */
document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mKeys" role="dialog" aria-modal="true"><div class="mbox" style="width:min(520px,100%)"><div class="mh"><h3 id="kT"></h3><button class="btn sm" id="kX"></button></div><div class="mb2" id="kB"></div></div></div>`);
$("kX").onclick = () => $("mKeys").classList.remove("on");
function showKeys() {
  $("kT").textContent = t("k_title"); $("kX").textContent = t("close");
  const row = (k, d) => `<tr><td><kbd>${k}</kbd></td><td>${esc(d)}</td></tr>`;
  $("kB").innerHTML = `<h4>${esc(t("k_gen"))}</h4><table class="ktbl">${row("Ctrl + S", t("k_save"))}${row("F", t("k_fit"))}${row("Space", t("k_space"))}${row("Esc", t("k_esc"))}${row("?", t("k_help"))}</table>
    <h4>${esc(t("k_ed"))}</h4><table class="ktbl">${row("Ctrl + Z / Y", t("k_undo"))}${row("V L X R S", t("k_tools"))}${row("Del", t("k_del"))}${row("← ↑ → ↓", t("k_arrows"))}</table>`;
  $("mKeys").classList.add("on");
}
document.addEventListener("keydown", e => {
  const typing = /INPUT|SELECT|TEXTAREA/.test(e.target.tagName);
  if (e.key === "Escape") { const m = document.querySelector(".modal.on"); if (m) { m.classList.remove("on"); return; } }
  if (typing) return;
  if (e.key === "?") { showKeys(); return; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s" && state.mode === "design" && ST.box) { e.preventDefault(); saveBox(false); return; }
  if (!e.ctrlKey && !e.metaKey && e.key.toLowerCase() === "f" && state.tab === "die" && !E.on) { fit(); return; }
  if (E.on && E.sel && e.key.startsWith("Arrow")) {
    e.preventDefault(); const st = e.shiftKey ? 10 : 1, dx = { ArrowLeft: -st, ArrowRight: st }[e.key] || 0, dy = { ArrowUp: st, ArrowDown: -st }[e.key] || 0, q = ST.box.paths[E.sel.pi] && ST.box.paths[E.sel.pi].pts[E.sel.ni]; if (!q) return;
    push(); const x = +(q[0] + dx).toFixed(3), y = +(q[1] + dy).toFixed(3); linked(E.sel.pi, E.sel.ni).forEach(g => { ST.box.paths[g.pi].pts[g.ni] = [x, y]; }); syncSoon(); showNodePanel(); render();
  }
});
const _editorSvg = editorSvg;
editorSvg = function () {
  let o = _editorSvg(); const P = ST.box.paths; let q = null, skip = null;
  if (E.tool === "line" && E.pend && E.cur) q = E.cur; else if (E.drag && E.sel && P[E.sel.pi]) { q = P[E.sel.pi].pts[E.sel.ni]; skip = E.sel; }
  if (!q) return o;
  const bb = bboxPaths(P), vx = new Set(), hy = new Set();
  P.forEach((p, pi) => p.pts.forEach((r, ni) => { if (skip && skip.pi === pi && skip.ni === ni) return; if (Math.abs(r[0] - q[0]) < 0.05) vx.add(r[1]); if (Math.abs(r[1] - q[1]) < 0.05) hy.add(r[0]); }));
  if (vx.size) { const ys = [...vx, q[1]]; o += `<line x1="${sx(q[0])}" y1="${sy(Math.min(...ys))}" x2="${sx(q[0])}" y2="${sy(Math.max(...ys))}" stroke="#d6336c" stroke-width="1" stroke-dasharray="4 3"/>`; }
  if (hy.size) { const xs = [...hy, q[0]]; o += `<line x1="${sx(Math.min(...xs))}" y1="${sy(q[1])}" x2="${sx(Math.max(...xs))}" y2="${sy(q[1])}" stroke="#d6336c" stroke-width="1" stroke-dasharray="4 3"/>`; }
  return o;
};

/* ------------------------------------------------------------------ 6. first-run coach per tool */
document.getElementById("toolHead").insertAdjacentHTML("beforeend", `<button class="btn sm" id="thKeys" title="?" aria-label="Shortcuts">⌨</button><button class="btn sm" id="thGuide"></button>`);
document.getElementById("toolHead").insertAdjacentHTML("afterend", `<div id="coach" style="display:none"></div>`);
$("thKeys").onclick = showKeys; $("thGuide").onclick = () => { localStorage.removeItem(UXK.coach(state.mode)); paintCoach(); };
function paintCoach() {
  const m = state.mode, e = $("coach"); $("thGuide").textContent = "? " + t("coach_help");
  const steps = I18N[lang]["coach_" + m] || I18N.en["coach_" + m];
  if (!steps || localStorage.getItem(UXK.coach(m))) { e.style.display = "none"; return; }
  e.style.display = "block";
  e.innerHTML = `<ol>${steps.map(s => `<li>${esc(s)}</li>`).join("")}</ol><button class="btn sm pri" id="coachOk">${esc(t("coach_gotit"))}</button>`;
  $("coachOk").onclick = () => { localStorage.setItem(UXK.coach(m), "1"); paintCoach(); };
}
const _applyFocus2 = applyFocus;
applyFocus = function () { _applyFocus2(); paintCoach(); paintAuto(); document.documentElement.lang = lang; };
applyFocus();

/* ------------------------------------------------------------------ 7. accessibility */
function a11y() {
  document.querySelectorAll("button:not([aria-label])").forEach(b => { const x = (b.textContent || "").trim(); if (x.length <= 2 && (b.title || b.dataset.t)) b.setAttribute("aria-label", b.title || x); });
  document.querySelectorAll(".modal:not([role])").forEach(m => { m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); });
  document.querySelectorAll("input:not([aria-label]):not([type=hidden])").forEach(i => { if (i.closest("label")) return; const l = i.placeholder || i.id; if (l) i.setAttribute("aria-label", l); });
  if (!svg.getAttribute("role")) { svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "Dieline / sheet view"); }
}
let a11yT = 0; new MutationObserver(() => { cancelAnimationFrame(a11yT); a11yT = requestAnimationFrame(a11y); }).observe(document.body, { childList: true, subtree: true });
a11y();

/* ------------------------------------------------------------------ 8. active modules (static/config.js) */
const ALL_MODS = ["carton", "design", "labels", "parts"], MODS = ((window.NESTBOX || {}).modules || ALL_MODS).filter(m => ALL_MODS.includes(m));
const MOD_OF_TILE = { design: "design", boxes: "design", carton: "carton", labels: "labels", parts: "parts", stock: "parts" };
if (MODS.length && MODS.length < ALL_MODS.length) {
  document.body.classList.add("lite");
  TILES.splice(0, TILES.length, ...TILES.filter(([k]) => MODS.includes(MOD_OF_TILE[k])));
  if (!MODS.includes("design")) document.body.classList.add("no-design");
  if (MODS.length === 1) {
    document.body.classList.add("single-module");
    showHome = function () { /* one module: nothing to choose */ };
    hideHome(); document.querySelector("header .logo").onclick = null;
  }
  if (!MODS.includes(state.mode)) { state.mode = MODS[0]; localStorage.setItem("nestbox2.mode", MODS[0]); }
  setMode(MODS[0] === state.mode || MODS.length > 1 ? state.mode : MODS[0], false);
  if (MODS.length > 1 && !(window.__homeAsked)) hideHome();   // open straight into the work area; the logo still goes home
}
