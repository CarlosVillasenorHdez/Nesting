"use strict";
/* NestBox UI v2 */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const fmt = v => { const s = (Math.round(v * 10) / 10).toFixed(1); return s.endsWith(".0") ? s.slice(0, -2) : s; };
const fmt2 = v => (Math.round(v * 100) / 100).toString();
const num = id => parseFloat($(id).value) || 0;

let lang = localStorage.getItem("nestbox.lang") || ((navigator.language || "").startsWith("es") ? "es" : "en");
Object.assign(I18N.en, {
  gb_title: "Grain (fibre) of this carton", gb_s1: "Which way must the fibres run in the carton? (arrow on the drawing)", gb_s2: "How may it be turned on the sheet?", gb_each: "Each carton has its own rule: one can stay fixed while another turns freely.",
  cgb_y: "Vertical ↕", cgb_x: "Horizontal ↔", cgb_any: "No rule",
  gr_ok: "The carton grain will always match the sheet grain.", gr_cross: "With this rotation the grain may end up across the sheet fibre.", gr_free: "Free rotation: the grain may end up against the sheet fibre.", gr_nocarton: "Choose the carton grain in step 1 so it can be checked.", gr_nosheet: "The sheet has no grain set (Sheet → Sheet grain), so it cannot be checked.", gr_used: "Used in the nesting",
  rm_title: "Rotation on the sheet", rm_grain: "Obey grain", rm_flip: "0° / 180° only", rm_fixed: "Fixed (as drawn)", rm_free: "Free",
  rm_grain_tip: "Rotates only as the grain rule allows (sheet fibre vs. the grain you set on the drawing).", rm_flip_tip: "Only the drawn position or turned 180°. Never sideways.", rm_fixed_tip: "Exactly as drawn: no rotation at all.", rm_free_tip: "Ignores the grain: any rotation of the step below. Often fits more cartons but the grain may end up against the fold.",
  rm_conflict: "This rotation policy puts the carton grain across the sheet fibre.", rm_free_warn: "Free rotation: some cartons may end up against the grain. Check the verification report.",
  x_svg: "SVG", zoom_to: "Zoom to carton", allowed: "Allowed rotations", any_rot: "any (per rotation step)", sug: "Suggested", view_die: "View dieline",
  cut_size: "Cut size", bleed_size: "With bleed", sheet_lbl: "Sheet", usable_lbl: "Usable area", free_lbl: "free", nn_none: "no close neighbours", over: "over-run", pcs: "pcs",
  gripper_edge: "GRIPPER EDGE", unit_guess: "Unit guessed — check the size", press_lbl: "Gripper", tail_lbl: "Tail", left_lbl: "Left", right_lbl: "Right", bar_lbl: "Colour bar",
  lg_cut: "Cut", lg_crease: "Crease", lg_perf: "Perforation", lg_bleed: "Bleed", added: "Design added", sheets_lbl: "sheets", mm: "mm", max_designs: "Maximum 6 designs", rect_hint: "Rectangular mode: spaces by bounding box." });
Object.assign(I18N.es, {
  gb_title: "Fibra (grano) de esta caja", gb_s1: "¿Hacia dónde deben correr las fibras en la caja? (flecha sobre el dibujo)", gb_s2: "¿Cómo se puede girar en el pliego?", gb_each: "Cada caja tiene su propia regla: una puede quedar fija mientras otra gira libremente.",
  cgb_y: "Vertical ↕", cgb_x: "Horizontal ↔", cgb_any: "Sin regla",
  gr_ok: "La fibra de la caja siempre coincidirá con la del pliego.", gr_cross: "Con este giro la fibra puede quedar atravesada respecto a la del pliego.", gr_free: "Giro libre: la fibra puede quedar contra la del pliego.", gr_nocarton: "Elige la fibra de la caja en el paso 1 para poder verificarla.", gr_nosheet: "El pliego no tiene fibra definida (Pliego → Fibra del pliego), por eso no se puede verificar.", gr_used: "Usado en el nesting",
  rm_title: "Rotación en el pliego", rm_grain: "Obedecer fibra", rm_flip: "Solo 0° / 180°", rm_fixed: "Fija (como está)", rm_free: "Libre",
  rm_grain_tip: "Solo gira como lo permite la regla de fibra (fibra del pliego contra la fibra que indicas en el dibujo).", rm_flip_tip: "Solo en la posición dibujada o volteada 180°. Nunca de lado.", rm_fixed_tip: "Exactamente como está dibujada: sin ninguna rotación.", rm_free_tip: "Ignora la fibra: cualquier rotación del paso indicado abajo. Suele caber más, pero la fibra puede quedar contra el doblez.",
  rm_conflict: "Esta política de rotación deja la fibra de la caja atravesada respecto a la fibra del pliego.", rm_free_warn: "Rotación libre: algunas cajas pueden quedar contra la fibra. Revisa el reporte de verificación.",
  x_svg: "SVG", zoom_to: "Acercar a la caja", allowed: "Rotaciones permitidas", any_rot: "cualquiera (según el paso de rotación)", sug: "Sugerido", view_die: "Ver suaje",
  cut_size: "Tamaño de corte", bleed_size: "Con sangrado", sheet_lbl: "Pliego", usable_lbl: "Área útil", free_lbl: "libre", nn_none: "sin vecinas cercanas", over: "sobreproducción", pcs: "pzas",
  gripper_edge: "BORDE DE PINZA", unit_guess: "Unidad supuesta — revisa el tamaño", press_lbl: "Pinza", tail_lbl: "Cola", left_lbl: "Izq.", right_lbl: "Der.", bar_lbl: "Franja de color",
  lg_cut: "Corte", lg_crease: "Hendido", lg_perf: "Perforado", lg_bleed: "Sangrado", added: "Diseño agregado", sheets_lbl: "pliegos", mm: "mm", max_designs: "Máximo 6 diseños", rect_hint: "Modo rectangular: separa por caja envolvente." });
const t = k => (I18N[lang] && I18N[lang][k]) ?? I18N.en[k] ?? k;

const COLORS = ["#1f6feb", "#e8590c", "#2f9e44", "#9c36b5", "#0c8599", "#c2255c"];
const LET = "ABCDEF";
const ROLE_STYLE = { cut: ["#e60000", "", 1.5], crease: ["#0050ff", "7 4", 1.3], perf: ["#0aa5a5", "2 3", 1.4], bleed: ["#2f9e44", "", 1], ignore: ["#9aa4b2", "2 3", 1], groove: ["#c026d3", "", 1.1] };
const KIND_ROLE = { outline: "cut", outer: "bleed", interior: "crease", hole: "cut" };
const PRESETS = [["750 × 530 (Eticom)", 750, 530], ["700 × 1000", 700, 1000], ["720 × 1020", 720, 1020], ["650 × 920", 650, 920], ["640 × 900", 640, 900], ["740 × 1040", 740, 1040], ["750 × 1050", 750, 1050],
  ["520 × 720", 520, 720], ["500 × 700", 500, 700], ["350 × 500", 350, 500], ["320 × 450 (SRA3)", 320, 450], ["1000 × 700", 1000, 700]];

const state = { designs: [], layout: null, stale: false, tab: "sheet", dieIdx: 0, tool: "sel", sel: -1, hl: null, hover: -1,
  tog: { dims: true, margins: true, num: true, grain: true, gaps: false, panels: true }, meas: [], pend: null, sgrain: "any",
  views: { sheet: { s: 1, tx: 0, ty: 0, init: false }, die: { s: 1, tx: 0, ty: 0, init: false } }, busy: false, cursor: null, snap: null };
const V = () => state.views[state.tab] || state.views.die;

/* ------------------------------------------------------------------ i18n */
function applyLang() {
  document.documentElement.lang = lang;
  document.querySelectorAll("[data-t]").forEach(e => { e.textContent = t(e.dataset.t); });
  document.querySelectorAll("[data-ph]").forEach(e => { e.placeholder = t(e.dataset.ph); });
  document.querySelectorAll(".lang button").forEach(b => b.classList.toggle("on", b.dataset.lang === lang));
  renderPresets(); renderSGrain(); renderDesigns(); renderResults(); renderLegend(); updateGoHint(); renderGuide(); renderGloss(); refreshProfiles(); render();
}
document.querySelectorAll(".lang button").forEach(b => b.onclick = () => { lang = b.dataset.lang; localStorage.setItem("nestbox.lang", lang); applyLang(); });

/* ------------------------------------------------------------------ toast */
let toastT;
function toast(msg, err) { const e = $("toast"); e.textContent = msg; e.className = "toast" + (err ? " err" : ""); e.style.display = "block"; clearTimeout(toastT); toastT = setTimeout(() => e.style.display = "none", err ? 7000 : 2500); }

/* ------------------------------------------------------------------ popovers / modals */
const pop = $("pop");
function showPop(btn, id) {
  const g = GLOSS.find(x => x.id === id); if (!g) return;
  const [ti, tx] = g[lang];
  pop.innerHTML = `<h4>${esc(ti)}</h4>${IL[g.ill] ? IL[g.ill]() : ""}<p>${esc(tx)}</p><a data-open="${id}">${esc(t("glossary"))} →</a>`;
  pop.style.display = "block";
  const r = btn.getBoundingClientRect(), pw = 300, ph = pop.offsetHeight;
  let x = r.right + 8; if (x + pw > innerWidth - 8) x = Math.max(8, r.left - pw - 8);
  let y = Math.min(Math.max(8, r.top - 10), innerHeight - ph - 8);
  pop.style.left = x + "px"; pop.style.top = y + "px";
  pop.querySelector("a").onclick = () => { pop.style.display = "none"; openGloss(id); };
}
document.addEventListener("click", e => {
  const q = e.target.closest(".q[data-g]");
  if (q) { e.stopPropagation(); if (pop.style.display === "block" && pop.dataset.for === q.dataset.g + q.offsetTop) { pop.style.display = "none"; return; } pop.dataset.for = q.dataset.g + q.offsetTop; showPop(q, q.dataset.g); return; }
  if (!e.target.closest("#pop")) pop.style.display = "none";
  const lg = e.target.closest("[data-lg]"); if (lg) showPop(lg, lg.dataset.lg);
});
const qb = id => `<button class="q" data-g="${id}">?</button>`;
function renderGuide() {
  const ks = [["g1", "roles"], ["g2", "roles"], ["g3", "area"], ["g4", "qty"], ["g5", "dims"]];
  $("guideBody").innerHTML = ks.map(([k, il]) => `<div class="gi"><h4>${esc(t(k + "t"))}</h4>${IL[il]()}<p>${esc(t(k + "d"))}</p></div>`).join("");
}
function renderGloss(q) {
  q = (q || "").toLowerCase();
  $("glossBody").innerHTML = GLOSS.filter(g => !q || (g[lang][0] + g[lang][1]).toLowerCase().includes(q)).map(g =>
    `<div class="gi" id="gl_${g.id}"><h4>${esc(g[lang][0])}</h4>${IL[g.ill]()}<p>${esc(g[lang][1])}</p></div>`).join("");
}
function openGloss(id) { $("mGloss").classList.add("on"); if (id) setTimeout(() => { const e = $("gl_" + id); if (e) { e.scrollIntoView({ block: "center" }); e.style.boxShadow = "0 0 0 3px #9ec1ff"; } }, 30); }
$("btnGuide").onclick = () => $("mGuide").classList.add("on");
$("btnGloss").onclick = () => { $("gsearch").value = ""; renderGloss(); openGloss(); };
$("gsearch").oninput = e => renderGloss(e.target.value);
document.querySelectorAll("[data-close]").forEach(b => b.onclick = () => b.closest(".modal").classList.remove("on"));
document.querySelectorAll(".modal").forEach(m => m.addEventListener("click", e => { if (e.target === m) m.classList.remove("on"); }));

/* ------------------------------------------------------------------ presets / grain */
function renderPresets() {
  const w = num("sheet_w"), h = num("sheet_h");
  const cur = PRESETS.findIndex(p => p[1] === w && p[2] === h);
  $("preset").innerHTML = PRESETS.map((p, i) => `<option value="${i}">${p[0]}</option>`).join("") + `<option value="-1">${esc(t("custom"))}</option>`;
  $("preset").value = cur;
}
$("preset").onchange = () => { const i = +$("preset").value; if (i >= 0) { $("sheet_w").value = PRESETS[i][1]; $("sheet_h").value = PRESETS[i][2]; sheetChanged(); } };
function sheetGrainAxis() {
  if (state.sgrain === "any") return "any";
  const W = num("sheet_w"), H = num("sheet_h"), longW = W >= H;
  return (state.sgrain === "long") === longW ? "w" : "h";
}
function grainIcon(axis, w, h) {
  const k = 26 / Math.max(w, h, 1), rw = Math.max(8, w * k), rh = Math.max(8, h * k), x = (30 - rw) / 2, y = (30 - rh) / 2;
  let lines = "", arrow = "";
  if (axis !== "any") {
    for (let i = 1; i < 4; i++) lines += axis === "w" ? `<line x1="${x + 2}" x2="${x + rw - 2}" y1="${y + i * rh / 4}" y2="${y + i * rh / 4}"/>` : `<line y1="${y + 2}" y2="${y + rh - 2}" x1="${x + i * rw / 4}" x2="${x + i * rw / 4}"/>`;
  }
  return `<svg width="30" height="30" viewBox="0 0 30 30"><rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="#fbf5e8" stroke="#8a94a2"/>` +
    (axis === "any" ? `<text x="15" y="19" text-anchor="middle" font-size="12" fill="#98a2b3">?</text>` : `<g stroke="#b9a273" stroke-width="1">${lines}</g>`) + arrow + `</svg>`;
}
function renderSGrain() {
  const W = num("sheet_w") || 700, H = num("sheet_h") || 1000, longW = W >= H;
  const items = [["long", longW ? "w" : "h", "sg_long"], ["short", longW ? "h" : "w", "sg_short"], ["any", "any", "sg_any"]];
  $("sgrain").innerHTML = items.map(([k, ax, lb]) => `<button data-k="${k}" class="${state.sgrain === k ? "on" : ""}">${grainIcon(ax, W, H)}<span>${esc(t(lb))}</span></button>`).join("");
  $("sgrain").querySelectorAll("button").forEach(b => b.onclick = () => { state.sgrain = b.dataset.k; renderSGrain(); renderDesigns(); inputChanged(); });
}
function sheetChanged() { renderPresets(); renderSGrain(); renderDesigns(); state.views.sheet.init = false; inputChanged(); }
$("sheet_w").addEventListener("change", sheetChanged); $("sheet_h").addEventListener("change", sheetChanged);

/* ------------------------------------------------------------------ geometry helpers */
function ptsOf(g) {
  if (g._pts) return g._pts;
  const n = (g.d.match(/-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gi) || []).map(Number), a = [];
  for (let i = 0; i + 1 < n.length; i += 2) a.push([n[i], n[i + 1]]);
  return g._pts = a;
}
function bboxPts(pts) { let x0 = 1e18, y0 = 1e18, x1 = -1e18, y1 = -1e18; for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, y1]; }
function dieBBox(des, roles) {
  let pts = []; des.die.groups.forEach(g => { if (!roles || roles.includes(g.role)) pts = pts.concat(ptsOf(g)); });
  return pts.length ? bboxPts(pts) : null;
}
function spec() {
  const W = num("sheet_w") || 700, H = num("sheet_h") || 1000, g = num("gripper"), tl = num("tail"), l = num("left"), r = num("right"), bar = num("bar"), be = $("bar_edge").value;
  return mkSpec(W, H, g, tl, l, r, bar, be);
}
function mkSpec(W, H, g, tl, l, r, bar, be) {
  let ux0 = l, ux1 = W - r, uy0 = g, uy1 = H - tl, by0 = 0, by1 = 0;
  if (bar > 0) { if (be === "gripper") { by0 = uy0; by1 = uy0 + bar; uy0 += bar; } else { by1 = uy1; by0 = uy1 - bar; uy1 -= bar; } }
  return { W, H, g, tl, l, r, bar, be, ux0, ux1, uy0, uy1, by0, by1 };
}
const cs = (a) => Math.cos(a * Math.PI / 180), sn = (a) => Math.sin(a * Math.PI / 180);
function rotPt(p, rot, tx, ty) { const c = cs(rot), s = sn(rot); return [c * p[0] - s * p[1] + tx, s * p[0] + c * p[1] + ty]; }
const SP = () => (state.layout ? state.layout.spec : spec());

/* ------------------------------------------------------------------ view / zoom */
const svg = $("view"), gBg = $("bg"), gWorld = $("world"), gOv = $("ovl");
/* notes written by the server are in English: show them in the interface language */
function noteT(n) {
  if (state.lang !== "es") return n; let m;
  const K = { rect: "rectangular", shape: "forma real" };
  if (n === "The rectangular layout already reaches the maximum possible for this sheet.") return "El acomodo rectangular ya alcanza el máximo posible para este pliego.";
  if ((m = /^Compared methods: (.*)$/.exec(n))) return "Métodos comparados: " + m[1].replace(/\b(rect|shape)\b/g, x => K[x]);
  if ((m = /^A rectangular layout would fit (\d+) cartons \(true-shape found (\d+)\)\.$/.exec(n))) return `Un acomodo rectangular cabría con ${m[1]} cartones (el de forma real encontró ${m[2]}).`;
  if (n === "Not every design fits on the sheet together; check sizes and margins.") return "No todos los diseños caben juntos en el pliego; revisa tamaños y márgenes.";
  if ((m = /^Limited to (\d+) cartons per sheet as requested\.$/.exec(n))) return `Limitado a ${m[1]} cartones por pliego, como se pidió.`;
  if ((m = /^(.*): spacing is measured from the bleed outline\.$/.exec(n))) return `${m[1]}: la separación se mide desde el contorno de sangrado.`;
  if ((m = /^(.*): (\d+) glue-groove lines generated on the glue flap\.$/.exec(n))) return `${m[1]}: se generaron ${m[2]} líneas de zurco de pegado en la solapa.`;
  if ((m = /^(.*): no glue flap found, grooves not generated \(choose the flap manually\)\.$/.exec(n))) return `${m[1]}: no se encontró solapa de pegado; no se generaron zurcos (elige la solapa manualmente).`;
  if ((m = /^(.*): grooves skipped \((.*)\)\.$/.exec(n))) return `${m[1]}: zurcos omitidos (${m[2]}).`;
  if (n === "Nothing fits inside the usable area. Check the sheet size, margins, units and blocked zones.") return "Nada cabe en el área útil. Revisa el tamaño del pliego, los márgenes, las unidades y las zonas bloqueadas.";
  if ((m = /^Manual edit: the arrangement was changed by hand(.*)$/.exec(n))) return "Edición manual: el acomodo se cambió a mano" + m[1].replace(" — collisions or spacing problems remain; check before sending to the die maker.", " — quedan choques o problemas de separación; revisa antes de enviar al suajero.");
  return n;
}
/* bounding rect in layout px: with a CSS zoom on <html> Chrome reports client coordinates scaled; k = that scale */
function gbr(el) { const r = el.getBoundingClientRect(), w = el.clientWidth || r.width, k = (w ? r.width / w : 1) || 1; return { left: r.left, top: r.top, width: r.width / k, height: r.height / k, k }; }
function csize() { const r = gbr(svg); return [r.width, r.height]; }
function sx(x) { const v = V(); return x * v.s + v.tx; }
function sy(y) { const v = V(); return v.ty - y * v.s; }
function wx(px) { const v = V(); return (px - v.tx) / v.s; }
function wy(py) { const v = V(); return (v.ty - py) / v.s; }
function fitBox(b, pad) {
  const [cw, ch] = csize(), v = V(); pad = pad ?? 70;
  const w = Math.max(1e-6, b[2] - b[0]), h = Math.max(1e-6, b[3] - b[1]);
  v.s = Math.max(1e-4, Math.min((cw - 2 * pad) / w, (ch - 2 * pad) / h));
  v.tx = (cw - w * v.s) / 2 - b[0] * v.s; v.ty = (ch + h * v.s) / 2 + b[1] * v.s; v.init = true;
}
function sceneBox() {
  if (state.tab === "die") {
    const d = state.designs[state.dieIdx]; if (!d) return [0, 0, 100, 100];
    return dieBBox(d, null) || [0, 0, 100, 100];
  }
  const s = SP(); return [0, 0, s.W, s.H];
}
function fit() { fitBox(sceneBox(), state.tab === "sheet" ? 80 : 90); V().fitted = true; render(); }
function zoomAt(px, py, f) {
  const v = V(), ns = Math.min(Math.max(v.s * f, 0.02), 400); v.fitted = false;
  f = ns / v.s; v.tx = px - (px - v.tx) * f; v.ty = py - (py - v.ty) * f; v.s = ns; render();
}
$("zin").onclick = () => { const [w, h] = csize(); zoomAt(w / 2, h / 2, 1.35); };
$("zout").onclick = () => { const [w, h] = csize(); zoomAt(w / 2, h / 2, 1 / 1.35); };
$("zfit").onclick = fit;
$("z100").onclick = () => { const [w, h] = csize(); zoomAt(w / 2, h / 2, (96 / 25.4) / V().s); };
function zoomToBox(b) { fitBox(b, 140); render(); }

svg.addEventListener("wheel", e => { e.preventDefault(); const r = gbr(svg); zoomAt((e.clientX - r.left) / r.k, (e.clientY - r.top) / r.k, Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0016))); }, { passive: false });
svg.addEventListener("dblclick", e => { if (state.tool === "sel") fit(); });

const ptrs = new Map(); let drag = null, pinch = null;
svg.addEventListener("pointerdown", e => {
  svg.setPointerCapture(e.pointerId);
  const r = gbr(svg); ptrs.set(e.pointerId, [(e.clientX - r.left) / r.k, (e.clientY - r.top) / r.k]);
  if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) }; drag = null; return; }
  drag = { x: e.clientX, y: e.clientY, tx: V().tx, ty: V().ty, moved: false, target: e.target };
});
svg.addEventListener("pointermove", e => {
  const r = gbr(svg), px = (e.clientX - r.left) / r.k, py = (e.clientY - r.top) / r.k;
  if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, [px, py]);
  if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); zoomAt((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, d / pinch.d); pinch.d = d; return; }
  state.cursor = [px, py];
  if (drag) {
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 4) { drag.moved = true; svg.classList.add("drag"); }
    if (drag.moved) { V().tx = drag.tx + dx; V().ty = drag.ty + dy; V().fitted = false; }
  }
  if (state.tool === "meas") state.snap = snapAt(px, py, e.shiftKey);
  scheduleRender();
  const x = wx(px), y = wy(py); $("coords").textContent = `x ${x.toFixed(1)} · y ${y.toFixed(1)} mm`;
  if (!drag || !drag.moved) hoverPick(e);
});
svg.addEventListener("pointerup", e => {
  ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; svg.classList.remove("drag");
  if (!drag) return; const d = drag; drag = null;
  if (d.moved) return;
  const r = gbr(svg), px = (e.clientX - r.left) / r.k, py = (e.clientY - r.top) / r.k;
  if (state.tool === "meas") {
    const p = (state.snap = snapAt(px, py, e.shiftKey)) || [wx(px), wy(py)];
    if (!state.pend) state.pend = p; else { state.meas.push({ tab: state.tab, d: state.dieIdx, p: state.pend, q: p }); state.pend = null; $("clrMeas").style.display = ""; }
    render(); return;
  }
  if (state.tab === "die" && state.tool === "sel" && state.tog.panels) {
    const des = state.designs[state.dieIdx], P = des && des.fold && des.fold.panels;
    if (P) { const pt = [wx(px), wy(py)], hit = P.find(p => pip(pt, p.poly)); if (hit) { showRoleMenu(e.clientX, e.clientY, state.dieIdx, hit.id); return; } }
  }
  const el = d.target.closest && d.target.closest("[data-i]");
  state.sel = el && state.tab === "sheet" ? +el.dataset.i : -1; renderInfo(); render();
});
svg.addEventListener("pointerleave", () => { state.cursor = null; state.snap = null; $("coords").textContent = ""; if (state.hover >= 0) { state.hover = -1; render(); } else scheduleRender(); });
function hoverPick(e) {
  if (state.tab !== "sheet" || state.tool !== "sel") return;
  const el = e.target.closest && e.target.closest("[data-i]"), i = el ? +el.dataset.i : -1;
  if (i !== state.hover) { state.hover = i; scheduleRender(); }
}
let raf = 0; function scheduleRender() { if (!raf) raf = requestAnimationFrame(() => { raf = 0; render(); }); }
new ResizeObserver(() => { if (!V().init || V().fitted) fit(); else scheduleRender(); }).observe($("cw"));

/* tools / toggles */
function setTool(t_) { state.tool = t_; state.pend = null; $("toolSel").classList.toggle("on", t_ === "sel"); $("toolMeas").classList.toggle("on", t_ === "meas"); svg.classList.toggle("measure", t_ === "meas"); render(); }
$("toolSel").onclick = () => setTool("sel"); $("toolMeas").onclick = () => setTool(state.tool === "meas" ? "sel" : "meas");
$("clrMeas").onclick = () => { state.meas = []; state.pend = null; $("clrMeas").style.display = "none"; render(); };
[["tgDims", "dims"], ["tgMargins", "margins"], ["tgNum", "num"], ["tgGrain", "grain"], ["tgGaps", "gaps"], ["tgPanels", "panels"]].forEach(([id, k]) => $(id).onclick = () => { state.tog[k] = !state.tog[k]; $(id).classList.toggle("on", state.tog[k]); render(); });
document.addEventListener("keydown", e => {
  if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === "Escape") { state.pend = null; state.sel = -1; renderInfo(); document.querySelectorAll(".modal").forEach(m => m.classList.remove("on")); pop.style.display = "none"; render(); }
  else if (e.key === "f" || e.key === "F") fit();
  else if (e.key === "m" || e.key === "M") $("toolMeas").click();
  else if (e.key === "+" || e.key === "=") $("zin").click(); else if (e.key === "-") $("zout").click();
});
function setTab(tab) {
  state.tab = tab; ["Sheet", "Die", "3d"].forEach(n => $("tab" + n).classList.toggle("on", (n === "Sheet" ? "sheet" : n === "Die" ? "die" : "3d") === tab));
  $("tgPanels").style.display = tab === "die" ? "" : "none"; document.querySelector(".tb").classList.toggle("is3d", tab === "3d");
  state.pend = null; state.snap = null; renderInfo(); renderDSel();
  if (tab === "3d") { enter3D(); return; }
  leave3D();
  if (tab === "die") ensureFold(state.dieIdx);
  if (!V().init) fit(); else render();
}
$("tabSheet").onclick = () => setTab("sheet"); $("tabDie").onclick = () => { if (state.designs.length) setTab("die"); };
$("tab3d").onclick = () => { if (state.designs.length && !state.designs[state.dieIdx].shape) setTab("3d"); };
function renderDSel() {
  const e = $("dsel"); e.style.display = (state.tab === "die" || state.tab === "3d") && state.designs.length > 1 ? "flex" : "none";
  e.innerHTML = state.designs.map((d, i) => `<button data-i="${i}" class="${i === state.dieIdx ? "on" : ""}" style="${i === state.dieIdx ? "background:" + COLORS[i % 6] + ";border-color:" + COLORS[i % 6] : ""}">${LET[i]}</button>`).join("");
  e.querySelectorAll("button").forEach(b => b.onclick = () => { state.dieIdx = +b.dataset.i; state.views.die.init = false; renderDSel(); renderDesigns(); if (state.tab === "3d") { enter3D(); return; } ensureFold(state.dieIdx); fit(); });
}

/* ------------------------------------------------------------------ snapping */
function snapPoints() {
  const out = [];
  if (state.tab === "die") {
    const d = state.designs[state.dieIdx]; if (!d) return out;
    d.die.groups.forEach(g => { if (g.role !== "ignore") for (const p of ptsOf(g)) out.push(p); });
    return out;
  }
  const s = SP(); [[0, 0], [s.W, 0], [0, s.H], [s.W, s.H], [s.ux0, s.uy0], [s.ux1, s.uy0], [s.ux0, s.uy1], [s.ux1, s.uy1]].forEach(p => out.push(p));
  if (state.layout) state.layout.placements.forEach(p => {
    const d = state.designs[p.design]; if (!d) return;
    d.die.groups.forEach(g => { if (g.role === "cut" || g.role === "crease" || g.role === "perf") for (const q of ptsOf(g)) out.push(rotPt(q, p.rot, p.tx, p.ty)); });
  });
  return out;
}
let snapCache = { key: "", pts: [] };
function snapAt(px, py, ortho) {
  const key = state.tab + state.dieIdx + (state.layout ? state.layout.layout_id : "") + (state.layout ? "" : spec().W);
  if (snapCache.key !== key) snapCache = { key, pts: snapPoints() };
  let best = null, bd = 12;
  for (const p of snapCache.pts) { const d = Math.hypot(sx(p[0]) - px, sy(p[1]) - py); if (d < bd) { bd = d; best = p; } }
  if (best) return best;
  let p = [wx(px), wy(py)];
  if (ortho && state.pend) { if (Math.abs(p[0] - state.pend[0]) > Math.abs(p[1] - state.pend[1])) p[1] = state.pend[1]; else p[0] = state.pend[0]; }
  return p;
}

/* ------------------------------------------------------------------ designs panel */
async function api(url, opt) {
  const r = await fetch(url, opt); let j = null; try { j = await r.json(); } catch (e) { /* ignore */ }
  if (!r.ok) throw new Error((j && (typeof j.detail === "string" ? j.detail : JSON.stringify(j.detail))) || (t("fail") + " (" + r.status + ")"));
  return j;
}
async function addFiles(files) {
  for (const f of files) {
    if (state.designs.length >= 6) { toast(t("max_designs"), true); break; }
    toast(t("uploading") + " " + f.name);
    try {
      const fd = new FormData(); fd.append("file", f);
      const die = await api("/api/upload", { method: "POST", body: fd }); (window.NB_FILES = window.NB_FILES || {})[die.id] = f;
      state.designs.push(mkDesign(die));
      state.layout = null; state.sel = -1; state.stale = false; snapCache.key = "";
      state.dieIdx = state.designs.length - 1; state.views.die.init = false; state.views.sheet.init = false; ensureFold(state.dieIdx);
      toast(t("added") + ": " + die.name);
    } catch (e) { toast(e.message, true); }
  }
  renderDesigns(); renderDSel(); renderResults(); renderInfo(); updateGoHint(); setTab(state.tab); setExports();
}
function mkDesign(die) { return { die, carton_grain: "any", rot_mode: "grain", quantity: 0, max_up: 0, use_bleed: true, glue_flap: "auto", role_overrides: {}, grooves: false, groove_pitch: 3, groove_angle: 45, groove_margin: 2, fold: null, foldKey: "" }; }
$("drop").onclick = () => $("file").click();
$("file").onchange = e => { addFiles([...e.target.files]); e.target.value = ""; };
["dragenter", "dragover"].forEach(ev => $("drop").addEventListener(ev, e => { e.preventDefault(); $("drop").classList.add("over"); }));
["dragleave", "drop"].forEach(ev => $("drop").addEventListener(ev, e => { e.preventDefault(); $("drop").classList.remove("over"); }));
$("drop").addEventListener("drop", e => addFiles([...e.dataTransfer.files]));
window.addEventListener("dragover", e => e.preventDefault()); window.addEventListener("drop", e => { e.preventDefault(); if (!e.target.closest("#drop") && e.dataTransfer.files.length) addFiles([...e.dataTransfer.files]); });

function thumb(des, g) {
  const b = dieBBox(des, null) || [0, 0, 1, 1], w = b[2] - b[0] || 1, h = b[3] - b[1] || 1, st = ROLE_STYLE[g.role] || ROLE_STYLE.ignore;
  return `<svg class="th" viewBox="${b[0] - w * .05} ${-(b[3] + h * .05)} ${w * 1.1} ${h * 1.1}" preserveAspectRatio="xMidYMid meet"><g transform="scale(1,-1)"><path d="${g.d}" fill="none" stroke="${g.color || st[0]}" stroke-width="1.2" vector-effect="non-scaling-stroke"/></g></svg>`;
}
function allowedAngles(d) {
  const sg = sheetGrainAxis(), m = d.rot_mode || "grain", st = +($("rot_step") && $("rot_step").value) || 90;
  if (m === "fixed") return [0]; if (m === "flip") return [0, 180];
  if (m === "free" || d.carton_grain === "any" || sg === "any") { const a = []; for (let x = 0; x < 360; x += st) a.push(x); return a; }
  return ((sg === "w") === (d.carton_grain === "x")) ? [0, 180] : [90, 270];
}
function grainConflict(d) {   // the chosen rotation policy puts the grain across the sheet fibre
  const sg = sheetGrainAxis(); if (sg === "any" || d.carton_grain === "any" || (d.rot_mode || "grain") === "free" || (d.rot_mode || "grain") === "grain") return false;
  const need = ((sg === "w") === (d.carton_grain === "x")) ? [0, 180] : [90, 270]; return !allowedAngles(d).every(a => need.includes(a));
}
function allowedText(d) {
  const m = d.rot_mode || "grain", sg = sheetGrainAxis(); if (m === "grain" && (d.carton_grain === "any" || sg === "any")) return t("any_rot");
  if (m === "free") return t("any_rot");
  return allowedAngles(d).map(a => a + "°").join(" / ");
}
function grainThumb(d, k) {   // mini dieline with the fibre arrow drawn on it, so the choice is visible and not abstract
  const die = d.die, b = dieBBox(d, null) || [0, 0, 1, 1], w = b[2] - b[0] || 1, h = b[3] - b[1] || 1, cx = (b[0] + b[2]) / 2, cy = (b[1] + b[3]) / 2;
  const body = die.groups.filter(g => g.role !== "ignore").map(g => `<path d="${g.d}" fill="none" stroke="#b6bfcc" stroke-width="1" vector-effect="non-scaling-stroke"/>`).join("");
  const L = Math.min(w, h) * .38, hd = L * .22; let a = "";
  if (k === "x") a = `M${cx - L},${cy}L${cx + L},${cy}M${cx - L + hd},${cy + hd}L${cx - L},${cy}L${cx - L + hd},${cy - hd}M${cx + L - hd},${cy + hd}L${cx + L},${cy}L${cx + L - hd},${cy - hd}`;
  else if (k === "y") a = `M${cx},${cy - L}L${cx},${cy + L}M${cx + hd},${cy - L + hd}L${cx},${cy - L}L${cx - hd},${cy - L + hd}M${cx + hd},${cy + L - hd}L${cx},${cy + L}L${cx - hd},${cy + L - hd}`;
  const mark = k === "any" ? `<text x="${cx}" y="${-cy}" font-size="${Math.min(w, h) * .5}" text-anchor="middle" dominant-baseline="central" fill="#98a2b3">?</text>` : `<g transform="scale(1,-1)"><path d="${a}" fill="none" stroke="#7c3aed" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></g>`;
  return `<svg class="gth" viewBox="${b[0] - w * .05} ${-(b[3] + h * .05)} ${w * 1.1} ${h * 1.1}" preserveAspectRatio="xMidYMid meet"><g transform="scale(1,-1)">${body}</g>${mark}</svg>`;
}
function grainResult(d, i) {
  const sg = sheetGrainAxis(), m = d.rot_mode || "grain";
  if (sg === "any") return { c: "mut", txt: t("gr_nosheet") };
  if (d.carton_grain === "any") return { c: "warn", txt: t("gr_nocarton") };
  const need = ((sg === "w") === (d.carton_grain === "x")) ? [0, 180] : [90, 270], al = allowedAngles(d), ok = al.every(a => need.includes(a));
  let used = ""; const sd = state.layout && state.layout.stats && state.layout.stats.designs && state.layout.stats.designs[i]; if (sd && sd.rotations_used && !state.stale) used = " " + t("gr_used") + ": " + Object.entries(sd.rotations_used).map(([a, n]) => `${a}° ×${n}`).join(", ") + ".";
  return ok ? { c: "ok", txt: t("gr_ok") + used } : { c: "warn", txt: (m === "free" ? t("gr_free") : t("gr_cross")) + used };
}
function cgIcon(k) {
  const a = k === "any" ? `<text x="9" y="13" text-anchor="middle" font-size="11" fill="#98a2b3">?</text>` : k === "y" ? `<path d="M9,3V15M9,3l-3,3M9,3l3,3M9,15l-3,-3M9,15l3,-3" stroke="#7c3aed" fill="none" stroke-width="1.5"/>` : `<path d="M3,9H15M3,9l3,-3M3,9l3,3M15,9l-3,-3M15,9l-3,3" stroke="#7c3aed" fill="none" stroke-width="1.5"/>`;
  return `<svg width="18" height="18" viewBox="0 0 18 18">${a}</svg>`;
}
function hasFileGrooves(d) { return d.die.groups.some(g => g.role === "groove"); }
function glueSection(d, i) {
  const f = d.fold, P = f && f.panels ? f.panels : [];
  const opts = [`<option value="auto" ${d.glue_flap === "auto" ? "selected" : ""}>${esc(t("gf_auto"))}${f && f.glue !== null && f.glue !== undefined && d.glue_flap === "auto" ? " → " + esc(P[f.glue].name) : ""}</option>`, `<option value="none" ${d.glue_flap === "none" ? "selected" : ""}>${esc(t("gf_none"))}</option>`]
    .concat(P.map(p => `<option value="${p.id}" ${String(d.glue_flap) === String(p.id) ? "selected" : ""}>${esc(p.name)} (${Math.round(p.area)} mm²)</option>`)).join("");
  const warn = f && P.length && d.glue_flap === "auto" && (f.glue === null || f.glue === undefined) ? `<div class="warn">${esc(t("glue_none_found"))}</div>` : (f && !P.length ? `<div class="warn">${esc(t("no_panels"))}</div>` : "");
  const file = hasFileGrooves(d);
  return `<div class="gsec"><div class="lt" style="display:flex;gap:5px;align-items:center;font-size:12px;color:var(--muted);margin-bottom:4px">${esc(t("glue_sec"))}${qb("glue")}</div>
    <label class="f"><span class="lt">${esc(t("glue_flap"))}</span><select data-gf>${opts}</select></label>${warn}
    ${file ? `<div class="hint">${esc(t("grooves_file"))}</div>` : ""}
    <label class="chk" style="margin-top:6px"><input type="checkbox" data-gg ${d.grooves ? "checked" : ""}><span>${esc(t("grooves"))} ${qb("groove")}</span></label>
    ${d.grooves ? `<div class="row"><label class="f"><span class="lt">${esc(t("g_pitch"))}</span><input type="number" data-gp step="0.5" min="0.5" value="${d.groove_pitch}"></label>
      <label class="f"><span class="lt">${esc(t("g_angle"))}</span><input type="number" data-ga step="5" value="${d.groove_angle}"></label>
      <label class="f"><span class="lt">${esc(t("g_margin"))}</span><input type="number" data-gm step="0.5" min="0" value="${d.groove_margin}"></label></div>` : ""}</div>`;
}
function foldBody(d) {
  return { roles: Object.fromEntries(d.die.groups.map(g => [g.key, g.role])), glue_flap: String(d.glue_flap), forced_roles: d.role_overrides || {}, grooves: !!d.grooves, groove_pitch: +d.groove_pitch || 3, groove_angle: +d.groove_angle || 0, groove_margin: +d.groove_margin || 0 };
}
const foldBusy = new Set();
async function ensureFold(i, force) {
  const d = state.designs[i]; if (!d) return null;
  if (d.shape) { d.fold = { panels: [], steps: [], grooves: [], warnings: ["shape"], bbox: [0, 0, 1, 1] }; return d.fold; }
  const body = foldBody(d), key = JSON.stringify(body);
  if (!force && d.foldKey === key && d.fold) return d.fold;
  if (foldBusy.has(d.die.id + key)) return d.fold;
  foldBusy.add(d.die.id + key);
  try {
    if (!d.die.groups.some(g => g.role === "cut")) { d.fold = { panels: [], steps: [], grooves: [], warnings: ["no_cut"], bbox: [0, 0, 1, 1] }; d.foldKey = key; return d.fold; }
    const m = await api(`/api/dielines/${d.die.id}/fold`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    d.fold = m; d.foldKey = key;
  } catch (e) { d.fold = { panels: [], steps: [], grooves: [], warnings: ["error"], bbox: [0, 0, 1, 1] }; d.foldKey = key; toast(e.message, true); }
  foldBusy.delete(d.die.id + key);
  const card = document.querySelector(`.dcard[data-i="${i}"] .gsec`); if (card) { const keep = document.activeElement && document.activeElement.tagName; renderDesignsKeep(i); }
  if (state.tab === "3d" && i === state.dieIdx) load3D(); else if (state.tab === "die") render();
  return d.fold;
}
function renderDesignsKeep(i) { const c = document.querySelector(`.dcard[data-i="${i}"] .gsec`); if (!c) return; if (c.contains(document.activeElement)) return; renderDesigns(); }
function renderDesigns() {
  const box = $("designs");
  box.innerHTML = state.designs.map((d, i) => {
    if (d.shape) return shapeCard(d, i);
    const die = d.die, hasBleed = die.groups.some(g => g.role === "bleed"), col = COLORS[i % 6];
    const warn = [...(die.warnings || [])].concat(die.unit_guess ? [t("unit_guess")] : []).map(w => `<div class="warn">${esc(w)}</div>`).join("");
    const nRem = die.groups.filter(g => g.removed).length;
    const rows = die.groups.filter(g => !g.removed).map(g => {
      const sug = KIND_ROLE[g.kind], showSug = !g.locked && sug && sug !== g.role;
      return `<tr data-k="${esc(g.key)}"><td style="width:48px">${thumb(d, g)}</td>
        <td><div class="glabel"><span class="sw" style="background:${esc(g.color || "#999")}"></span>${esc(g.label)}</div>
        <div class="gmeta">${g.count} ${t("paths")} · ${fmt(g.length_mm)} mm${g.dashed ? " · ┄" : ""}</div>
        ${g.kind && g.kind !== "mixed" ? `<div class="gmeta" title="${esc(t("k_" + g.kind))}">${esc(t("k_" + g.kind))}</div>` : (g.kind === "mixed" ? `<div class="gmeta" style="color:var(--warn)">${esc(t("k_mixed"))}</div>` : "")}
        ${showSug ? `<span class="chip" data-sug="${sug}">${esc(t("sug"))}: ${esc(t("r_" + sug))}</span>` : ""}</td>
        <td style="width:92px"><select data-role>${["cut", "crease", "perf", "bleed", "groove", "ignore"].map(r => `<option value="${r}" ${g.role === r ? "selected" : ""}>${esc(t("r_" + r))}</option>`).join("")}</select></td><td style="width:26px"><button class="x" data-del title="${esc(t("del_line"))}" aria-label="${esc(t("del_line"))}">✕</button></td></tr>`;
    }).join("");
    const sz = dieBBox(d, ["cut"]);
    return `<div class="dcard ${state.tab === "die" && i === state.dieIdx ? "act" : ""}" data-i="${i}">
      <div class="dh"><div class="dbadge" style="background:${col}">${LET[i]}</div><div class="dname" title="${esc(die.name)}">${esc(die.name)}</div>
        <div class="dsize">${sz ? fmt(sz[2] - sz[0]) + " × " + fmt(sz[3] - sz[1]) : die.size_mm.join(" × ")} mm</div>
        <button class="x" data-rm title="${esc(t("remove"))}">✕</button></div>
      ${warn}
      <div class="row"><label class="f"><span class="lt">${esc(t("units"))}</span><select data-unit>${["mm", "cm", "m", "in", "pt", "px"].map(u => `<option ${die.unit === u ? "selected" : ""}>${u}</option>`).join("")}</select></label>
        <label class="f"><span class="lt">${esc(t("qty"))}${qb("qty")}</span><input type="number" data-qty min="0" step="100" value="${d.quantity || ""}" placeholder="0"></label>
        <label class="f"><span class="lt">${esc(t("max_up"))}</span><input type="number" data-maxup min="0" step="1" value="${d.max_up || ""}" placeholder="∞"></label></div>
      <div class="grainbox">
        <div class="gb-t">${esc(t("gb_title"))}${qb("grain_carton")}</div>
        <div class="gb-s"><b>1</b> ${esc(t("gb_s1"))}</div>
        <div class="seg h cgbig" data-cg>${["y", "x", "any"].map(k => `<button data-k="${k}" class="${d.carton_grain === k ? "on" : ""}">${grainThumb(d, k)}<span>${esc(t("cgb_" + k))}</span></button>`).join("")}</div>
        <div class="gb-s"><b>2</b> ${esc(t("gb_s2"))}</div>
        <div class="seg h rmseg" data-rotm>${["grain", "flip", "fixed", "free"].map(k => `<button data-k="${k}" class="${(d.rot_mode || "grain") === k ? "on" : ""}" title="${esc(t("rm_" + k + "_tip"))}"><span>${esc(t("rm_" + k))}</span></button>`).join("")}</div>
        <div class="hint" data-rmtip>${esc(t("rm_" + (d.rot_mode || "grain") + "_tip"))}</div>
        <div class="allowed" data-allowed>${esc(t("allowed"))}: <b>${esc(allowedText(d))}</b></div>
        ${(() => { const r = grainResult(d, i); return `<div class="gres ${r.c}" data-gres>${r.c === "ok" ? "✓" : r.c === "warn" ? "⚠" : "ℹ"} ${esc(r.txt)}</div>`; })()}
        <div class="hint">${esc(t("gb_each"))}</div>
      </div>
      <div class="lt" style="display:flex;gap:5px;align-items:center;font-size:12px;color:var(--muted)">${esc(t("layers"))}${qb("cut")}</div>
      <div class="hint">${esc(t("roles_hint"))}</div>
      <table class="lay">${rows}</table>${nRem ? `<div class="hint" style="margin-top:4px">${nRem} ${esc(t("lines_removed"))} · <a href="#" data-restore style="color:var(--accent)">${esc(t("restore_lines"))}</a></div>` : ""}
      ${glueSection(d, i)}
      ${hasBleed ? `<label class="chk" style="margin-top:6px"><input type="checkbox" data-bleed ${d.use_bleed ? "checked" : ""}><span>${esc(t("use_bleed"))}</span></label>` : ""}
      <button class="btn sm" data-view style="margin-top:6px">${esc(t("view_die"))}</button></div>`;
  }).join("");
  box.querySelectorAll(".dcard").forEach(card => {
    const i = +card.dataset.i, d = state.designs[i];
    if (d.shape) return;
    card.querySelector("[data-rm]").onclick = () => { state.designs.splice(i, 1); state.layout = null; state.sel = -1; state.stale = false; snapCache.key = ""; state.dieIdx = Math.max(0, Math.min(state.dieIdx, state.designs.length - 1)); state.views.sheet.init = false; state.views.die.init = false; if (!state.designs.length) setTab("sheet"); renderDesigns(); renderDSel(); renderResults(); renderInfo(); updateGoHint(); setExports(); render(); };
    card.querySelector("[data-view]").onclick = () => { state.dieIdx = i; state.views.die.init = false; setTab("die"); renderDesigns(); };
    card.querySelector(".dname").onclick = card.querySelector("[data-view]").onclick;
    card.querySelector("[data-unit]").onchange = async e => {
      try { const nd = await api(`/api/dielines/${d.die.id}/units`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ unit: e.target.value }) });
        NBRoles.keepRoles(nd, NBRoles.rolesOf(d.die)); d.die = nd; d.die.unit_guess = false; d.fold = null; d.foldKey = ""; }
      catch (er) { toast(er.message, true); }
      state.layout = null; state.stale = false; snapCache.key = ""; state.views.die.init = false; state.views.sheet.init = false; renderDesigns(); renderResults(); renderInfo(); updateGoHint(); setExports(); if (state.tab === "die") fit(); else render(); ensureFold(i, true);
    };
    card.querySelector("[data-qty]").oninput = e => { d.quantity = parseInt(e.target.value) || 0; inputChanged(); };
    card.querySelector("[data-maxup]").oninput = e => { d.max_up = parseInt(e.target.value) || 0; inputChanged(); };
    card.querySelectorAll("[data-cg] button").forEach(b => b.onclick = () => { d.carton_grain = b.dataset.k; renderDesigns(); inputChanged(); });
    card.querySelectorAll("[data-rotm] button").forEach(b => b.onclick = () => { d.rot_mode = b.dataset.k; renderDesigns(); inputChanged(); });
    const gf = card.querySelector("[data-gf]"); if (gf) gf.onchange = () => { d.glue_flap = gf.value; d.foldKey = ""; inputChanged(); ensureFold(i); };
    const gg = card.querySelector("[data-gg]"); if (gg) gg.onchange = () => { d.grooves = gg.checked; d.foldKey = ""; renderDesigns(); inputChanged(); ensureFold(i); };
    [["gp", "groove_pitch"], ["ga", "groove_angle"], ["gm", "groove_margin"]].forEach(([a, k]) => { const e = card.querySelector(`[data-${a}]`); if (e) e.onchange = () => { d[k] = parseFloat(e.value) || 0; d.foldKey = ""; inputChanged(); ensureFold(i); }; });
    const rs = card.querySelector("[data-restore]"); if (rs) rs.onclick = e => { e.preventDefault(); d.die.groups.forEach(g => { if (g.removed) { g.removed = false; } }); d.foldKey = ""; snapCache.key = ""; renderDesigns(); inputChanged(); };
    const bl = card.querySelector("[data-bleed]"); if (bl) bl.onchange = () => { d.use_bleed = bl.checked; inputChanged(); };
    card.querySelectorAll("tr[data-k]").forEach(tr => {
      const g = d.die.groups.find(x => x.key === tr.dataset.k);
      tr.onmouseenter = () => { state.hl = { i, key: g.key }; scheduleRender(); };
      tr.onmouseleave = () => { state.hl = null; scheduleRender(); };
      const dl = tr.querySelector("[data-del]"); if (dl) dl.onclick = e => { e.stopPropagation(); g.role = "ignore"; g.removed = true; g.locked = true; state.hl = null; d.foldKey = ""; snapCache.key = ""; renderDesigns(); inputChanged(); toast(t("line_removed")); };
      tr.querySelector("[data-role]").onchange = e => { g.role = e.target.value; g.locked = true; snapCache.key = ""; renderDesigns(); inputChanged(); };
      const ch = tr.querySelector("[data-sug]"); if (ch) ch.onclick = () => { g.role = ch.dataset.sug; g.locked = true; snapCache.key = ""; renderDesigns(); inputChanged(); };
    });
  });
  if (window.afterDesigns) afterDesigns();
}

/* ------------------------------------------------------------------ settings / profiles / stale */
const FIELDS = ["sheet_w", "sheet_h", "gripper", "tail", "left", "right", "bar", "bar_edge", "gap", "rot_step", "mode", "effort", "price"];
function getSettings() { const o = {}; FIELDS.forEach(k => o[k] = $(k).value); o.center = $("center").checked; o.sgrain = state.sgrain; return o; }
function setSettings(o) { FIELDS.forEach(k => { if (o[k] !== undefined) $(k).value = o[k]; }); if (o.center !== undefined) $("center").checked = o.center; if (o.sgrain) state.sgrain = o.sgrain; renderPresets(); renderSGrain(); renderDesigns(); state.views.sheet.init = false; inputChanged(); }
let foldT = 0;
function inputChanged() {
  if (state.layout) { state.stale = true; }
  try { localStorage.setItem("nestbox2.last", JSON.stringify(getSettings())); } catch (e) { /* ignore */ }
  $("stale").style.display = state.stale ? "" : "none"; updateAllowed(); updateGoHint(); render(); clearTimeout(foldT); foldT = setTimeout(() => { if (state.designs.length) ensureFold(state.dieIdx); }, 300);
}
function updateAllowed() { document.querySelectorAll(".dcard").forEach(c => { const d = state.designs[+c.dataset.i]; const el = c.querySelector("[data-allowed]"); if (d && el) el.innerHTML = `${esc(t("allowed"))}: <b>${esc(allowedText(d))}</b>`; const gr = c.querySelector("[data-gres]"); if (d && gr && !d.shape) { const r = grainResult(d, +c.dataset.i); gr.className = "gres " + r.c; gr.textContent = (r.c === "ok" ? "✓ " : r.c === "warn" ? "⚠ " : "ℹ ") + r.txt; } }); }
FIELDS.concat(["center"]).forEach(k => $(k).addEventListener("input", () => { if (k !== "sheet_w" && k !== "sheet_h") inputChanged(); }));
function profiles() { try { return JSON.parse(localStorage.getItem("nestbox2.profiles") || "{}"); } catch (e) { return {}; } }
function refreshProfiles() { const p = profiles(); $("prof_sel").innerHTML = Object.keys(p).map(k => `<option>${esc(k)}</option>`).join("") || `<option value="">—</option>`; }
$("prof_save").onclick = () => { const n = $("prof_name").value.trim(); if (!n) return; const p = profiles(); p[n] = getSettings(); localStorage.setItem("nestbox2.profiles", JSON.stringify(p)); refreshProfiles(); $("prof_sel").value = n; toast("✓ " + n); };
$("prof_load").onclick = () => { const p = profiles(), s = p[$("prof_sel").value]; if (s) setSettings(s); };
$("prof_del").onclick = () => { const p = profiles(); delete p[$("prof_sel").value]; localStorage.setItem("nestbox2.profiles", JSON.stringify(p)); refreshProfiles(); };

function updateGoHint() {
  const e = $("gohint"), b = $("go");
  b.disabled = state.busy || !state.designs.length;
  if (!state.designs.length) { e.textContent = t("go_hint"); return; }
  const warn = sheetGrainAxis() !== "any" && state.designs.some(d => d.carton_grain === "any" && (d.rot_mode || "grain") !== "fixed");
  e.textContent = warn ? "⚠ " + t("grain_warn") : t("go_ready");
}

/* ------------------------------------------------------------------ nest */
function designBody(d) {
  const base = { carton_grain: d.carton_grain, rot_mode: d.rot_mode || "grain", quantity: d.quantity | 0, max_up: d.max_up | 0, label: d.label || "" };
  if (d.shape) return Object.assign(base, { shape: { kind: d.shape.kind, w: +d.shape.w || 1, h: +d.shape.h || 1, r: +d.shape.r || 0, points: d.shape.points || [] } });
  return Object.assign(base, { dieline_id: d.die.id, roles: Object.fromEntries(d.die.groups.map(g => [g.key, g.role])), use_bleed: d.use_bleed, glue_flap: String(d.glue_flap), grooves: !!d.grooves, groove_pitch: +d.groove_pitch || 3, groove_angle: +d.groove_angle || 0, groove_margin: +d.groove_margin || 0 });
}
let busyT;
$("go").onclick = async () => {
  if (state.busy || !state.designs.length) return;
  for (const d of state.designs) if (!d.die.groups.some(g => g.role === "cut")) { toast("“" + d.die.name + "”: " + t("no_cut"), true); return; }
  const body = {
    designs: state.designs.map(designBody),
    sheet_w: num("sheet_w"), sheet_h: num("sheet_h"), gripper: num("gripper"), tail: num("tail"), left: num("left"), right: num("right"), bar: num("bar"), bar_edge: $("bar_edge").value,
    gap: num("gap"), sheet_grain: sheetGrainAxis(), rot_step: +$("rot_step").value, mode: $("mode").value, effort: $("effort").value, center: $("center").checked, resolution: 0, price_per_m2: num("price")
  };
  Object.assign(body, window.extraBody ? extraBody() : {});
  const sp = spec(), t0 = Date.now(); state.busy = true; updateGoHint();
  $("busy").style.display = "grid"; $("busytxt").textContent = t("calculating");
  busyT = setInterval(() => { $("busytxt").textContent = t("calculating") + " " + Math.round((Date.now() - t0) / 1000) + " s"; }, 500);
  try {
    const res = await api("/api/nest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    res.spec = sp; res.sgrain = body.sheet_grain; res.gap = res.gap_used != null ? res.gap_used : body.gap; res.names = state.designs.map(d => d.die.name);
    if (res.gap_used != null && res.gap_used > body.gap + 0.004) { const gi = $("gap"); if (gi) { gi.value = res.gap_used; gi.dispatchEvent(new Event("change", { bubbles: true })); } toast(t("gap_auto").replace("{a}", body.gap).replace("{b}", res.gap_used)); }
    state.plan = null; if (window.afterNest) afterNest(res);
    state.layout = res; state.stale = false; state.sel = -1; snapCache.key = ""; state.views.sheet.init = false;
    $("stale").style.display = "none"; renderResults(); renderInfo(); setExports(); setTab("sheet"); requestAnimationFrame(fit);
  } catch (e) { toast(e.message, true); }
  clearInterval(busyT); state.busy = false; $("busy").style.display = "none"; updateGoHint();
};
function setExports() {
  const L = state.layout;
  [["xPdf", "pdf"], ["xDxf", "dxf"], ["xSvg", "svg"], ["xCsv", "csv"]].forEach(([id, f]) => { const a = $(id); if (L) { a.href = `/api/layouts/${L.layout_id}/export/${f}`; a.classList.remove("dis"); } else { a.removeAttribute("href"); a.classList.add("dis"); } });
}

/* ------------------------------------------------------------------ results */
function renderResults() {
  const box = $("results"), L = state.layout;
  if (!L) { box.style.display = "none"; return; }
  const st = L.stats, multi = st.designs.length > 1, kp = (l, v, c = "") => `<div class="kpi ${c}"><small>${esc(l)}</small><b>${v}</b></div>`;
  let h = `<div class="kpis">` + kp(t("k_up"), st.cartons_per_sheet, "big") + kp(t("k_util"), st.sheet_utilisation_pct + "%") + kp(t("k_waste"), st.waste_pct + "%") +
    kp(t("k_gap"), st.min_spacing_mm != null ? st.min_spacing_mm + " mm" : "—");
  if (st.sheets_needed) h += kp(t("k_sheets_q"), st.sheets_needed.toLocaleString());
  else if (st.sheets_per_1000) h += kp(t("k_sheets"), st.sheets_per_1000);
  if (st.board_cost_per_1000 != null) h += kp(t("k_c1000"), st.board_cost_per_1000);
  h += kp(t("k_method"), esc(st.method)) + kp("⏱", st.seconds + " s") + `</div>`;
  if (multi || st.designs.some(d => d.quantity)) {
    h += `<table class="res"><tr><th>${esc(t("th_design"))}</th><th>${esc(t("th_up"))}</th><th>${esc(t("th_size"))}</th><th>${esc(t("th_qty"))}</th><th>${esc(t("th_sheets"))}</th><th>${esc(t("th_over"))}</th>${st.designs.some(d => d.board_cost_per_1000 != null) ? `<th>${esc(t("th_cost"))}</th>` : ""}</tr>` +
      st.designs.map((d, i) => `<tr><td><span class="sw" style="background:${COLORS[i % 6]}"></span>${LET[i]} · ${esc(d.name)}</td><td>${d.count}</td><td>${fmt(d.bbox_mm[0])} × ${fmt(d.bbox_mm[1])}</td><td>${d.quantity || "—"}</td><td>${d.sheets_for_quantity ?? "—"}</td><td>${d.overproduction ?? "—"}</td>${d.board_cost_per_1000 != null ? `<td>${d.board_cost_per_1000}</td>` : ""}</tr>`).join("") + `</table>`;
  }
  if (L.notes && L.notes.length) h += `<ul class="notes">${L.notes.map(n => `<li>${esc(noteT(n))}</li>`).join("")}</ul>`;
  box.innerHTML = h; box.style.display = "";
  if (window.afterResults) afterResults(box);
  setTimeout(() => { if (!state.busy) scheduleRender(); }, 30);
}

/* ------------------------------------------------------------------ info card */
function layoutBox() {
  const L = state.layout; if (!L || !L.placements.length) return null;
  let b = [1e18, 1e18, -1e18, -1e18]; L.placements.forEach(p => { b[0] = Math.min(b[0], p.bbox[0]); b[1] = Math.min(b[1], p.bbox[1]); b[2] = Math.max(b[2], p.bbox[2]); b[3] = Math.max(b[3], p.bbox[3]); }); return b;
}
function cartonLabel(i) {
  const L = state.layout, p = L.placements[i]; let n = 0; for (let k = 0; k <= i; k++) if (L.placements[k].design === p.design) n++;
  return (L.stats.designs.length > 1 ? LET[p.design] : "") + n;
}
function renderInfo() {
  const e = $("info"), L = state.layout;
  if (!L || state.sel < 0 || state.tab !== "sheet" || !L.placements[state.sel]) { e.style.display = "none"; return; }
  const p = L.placements[state.sel], s = L.spec, b = p.bbox, d = state.designs[p.design];
  const row = (a, v) => `<tr><td>${esc(a)}</td><td>${v}</td></tr>`;
  e.innerHTML = `<h4><span class="dbadge" style="background:${COLORS[p.design % 6]};width:22px;height:22px">${LET[p.design]}</span>${esc(t("carton"))} ${cartonLabel(state.sel)}</h4>
    <div style="color:var(--muted);margin-bottom:4px">${esc(L.names[p.design] || "")}</div>
    <table>${row(t("size"), fmt(b[2] - b[0]) + " × " + fmt(b[3] - b[1]) + " mm")}${row(t("angle"), fmt2(p.rot) + "°")}${row(t("at"), "x " + fmt(b[0]) + " · y " + fmt(b[1]))}</table>
    <div class="sub">${esc(t("edges"))}</div>
    <table>${row(t("e_l"), fmt(b[0] - s.ux0) + " mm")}${row(t("e_r"), fmt(s.ux1 - b[2]) + " mm")}${row(t("e_b"), fmt(b[1] - s.uy0) + " mm")}${row(t("e_t"), fmt(s.uy1 - b[3]) + " mm")}</table>
    <div class="sub">${esc(t("nearest"))}</div>
    <table>${p.nn.length ? p.nn.slice(0, 5).map(n => row(cartonLabel(n.j), n.d.toFixed(2) + " mm")).join("") : `<tr><td colspan=2 style="color:var(--muted)">${esc(t("nn_none"))}</td></tr>`}</table>
    <button class="btn sm" id="zoomSel" style="margin-top:8px">${esc(t("zoom_to"))}</button>`;
  e.style.display = "block"; $("zoomSel").onclick = () => zoomToBox(b);
}

/* ------------------------------------------------------------------ legend */
function renderLegend() {
  $("legend").innerHTML = ["cut", "crease", "perf", "bleed", "groove"].map(r => { const st = ROLE_STYLE[r]; return `<span data-lg="${r}"><i style="border-color:${st[0]};border-top-style:${st[1] ? "dashed" : "solid"}"></i>${esc(t("lg_" + r))}</span>`; }).join("");
}

/* ------------------------------------------------------------------ rendering */
const TX = (x, y, s, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 11}" fill="${o.c || "#344054"}" text-anchor="${o.a || "middle"}" ${o.w ? `font-weight="${o.w}"` : ""} ${o.r ? `transform="rotate(${o.r} ${x} ${y})"` : ""} class="${o.h === false ? "" : "halo"}">${esc(s)}</text>`;
function dimH(x1, x2, y, label, c = "#344054", off = -6, ext = null) {
  let h = `<g stroke="${c}" stroke-width="1" fill="none">`;
  if (ext !== null) h += `<line x1="${x1}" x2="${x1}" y1="${y - 4}" y2="${ext}" stroke-dasharray="2 2" opacity=".6"/><line x1="${x2}" x2="${x2}" y1="${y - 4}" y2="${ext}" stroke-dasharray="2 2" opacity=".6"/>`;
  h += `<line x1="${x1}" x2="${x2}" y1="${y}" y2="${y}"/><line x1="${x1}" x2="${x1}" y1="${y - 4}" y2="${y + 4}"/><line x1="${x2}" x2="${x2}" y1="${y - 4}" y2="${y + 4}"/></g>`;
  return h + TX((x1 + x2) / 2, y + off, label, { c, w: 600 });
}
function dimV(y1, y2, x, label, c = "#344054", off = -6, ext = null, anchor = "end") {
  let h = `<g stroke="${c}" stroke-width="1" fill="none">`;
  if (ext !== null) h += `<line y1="${y1}" y2="${y1}" x1="${x - 4}" x2="${ext}" stroke-dasharray="2 2" opacity=".6"/><line y1="${y2}" y2="${y2}" x1="${x - 4}" x2="${ext}" stroke-dasharray="2 2" opacity=".6"/>`;
  h += `<line x1="${x}" x2="${x}" y1="${y1}" y2="${y2}"/><line y1="${y1}" y2="${y1}" x1="${x - 4}" x2="${x + 4}"/><line y1="${y2}" y2="${y2}" x1="${x - 4}" x2="${x + 4}"/></g>`;
  return h + TX(x + off, (y1 + y2) / 2 + 4, label, { c, w: 600, a: anchor });
}
function arrowPx(x1, y1, x2, y2, c) {
  const a = Math.atan2(y2 - y1, x2 - x1), hd = (x, y, k) => `<polygon fill="${c}" points="${x},${y} ${x - 7 * Math.cos(k + a)},${y - 7 * Math.sin(k + a)} ${x - 7 * Math.cos(a - k)},${y - 7 * Math.sin(a - k)}"/>`;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1.6"/>` + hd(x2, y2, .45);
}
function defsFor(i, des, layout) {
  const col = COLORS[i % 6], hl = state.hl && state.hl.i === i ? state.hl.key : null;
  let s = `<g id="d${i}">`;
  if (layout && layout.outlines[i]) s += `<path d="${layout.outlines[i]}" fill="${col}" fill-opacity=".09" stroke="none"/>`;
  for (const role of ["ignore", "bleed", "perf", "crease", "groove", "cut"]) {
    if (role === "ignore" && state.tab === "sheet") continue;
    des.die.groups.filter(g => g.role === role && !g.removed).forEach(g => {
      const st = ROLE_STYLE[role], on = hl === g.key, dim = hl && !on;
      const c = on ? "#f59f00" : st[0], w = on ? 3.4 : st[2];
      s += `<path d="${g.d}" fill="none" stroke="${c}" stroke-width="${w}" ${st[1] ? `stroke-dasharray="${st[1]}"` : ""} ${dim ? 'opacity=".18"' : ""} vector-effect="non-scaling-stroke" stroke-linejoin="round"/>`;
    });
  }
  if (des.die.stray_d && state.tab === "die") s += `<path d="${des.die.stray_d}" fill="none" stroke="#f59f00" stroke-width="2.4" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/>`;
  const gen = layout ? (layout.grooves && layout.grooves[i]) : groovesD(des);
  if (gen) s += `<path d="${gen}" fill="none" stroke="${ROLE_STYLE.groove[0]}" stroke-width="1.1" vector-effect="non-scaling-stroke"/>`;
  return s + "</g>";
}
function groovesD(des) { return des.grooves && des.fold && des.fold.grooves && des.fold.grooves.length ? des.fold.grooves.map(sg => `M${sg[0][0]},${sg[0][1]} L${sg[1][0]},${sg[1][1]}`).join(" ") : ""; }
function render() {
  const [cw, ch] = csize(); if (!cw) return;
  const hasD = state.designs.length > 0;
  $("empty").style.display = hasD ? "none" : "grid"; $("legend").style.display = hasD && state.tab !== "3d" ? "flex" : "none";
  $("hintbar").textContent = hasD && state.tab !== "3d" ? (state.tool === "meas" ? t("hint_measure") : t("hint_zoom")) : "";
  $("tabDie").disabled = !hasD; $("tab3d").disabled = !hasD || !!(state.designs[state.dieIdx] && state.designs[state.dieIdx].shape);
  if (state.tab === "3d") { svg.style.display = "none"; return; } else svg.style.display = "";
  if (!hasD) { gBg.innerHTML = gWorld.innerHTML = gOv.innerHTML = ""; return; }
  if (!V().init) fitBox(sceneBox(), state.tab === "sheet" ? 80 : 90);
  const v = V();
  gWorld.setAttribute("transform", `matrix(${v.s} 0 0 ${-v.s} ${v.tx} ${v.ty})`);
  if (state.tab === "sheet") renderSheet(); else renderDie();
  renderMeasures();
}
function renderSheet() {
  const L = state.layout, s = SP(), tg = state.tog, v = V();
  const X0 = sx(0), X1 = sx(s.W), Y0 = sy(s.H), Y1 = sy(0);
  const axis = L ? L.sgrain : sheetGrainAxis();
  let bg = `<defs><pattern id="fibH" width="8" height="9" patternUnits="userSpaceOnUse"><line x1="0" x2="8" y1="4.5" y2="4.5" stroke="#e6dcc6" stroke-width="1"/></pattern><pattern id="fibV" width="9" height="8" patternUnits="userSpaceOnUse"><line y1="0" y2="8" x1="4.5" x2="4.5" stroke="#e6dcc6" stroke-width="1"/></pattern></defs>`;
  bg += `<rect x="${X0 + 4}" y="${Y0 + 5}" width="${X1 - X0}" height="${Y1 - Y0}" fill="#0002"/>`;
  bg += `<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="#fffdf9" stroke="#8a94a2" stroke-width="1.5"/>`;
  if (window.photoSvg) bg += photoSvg(X0, Y0, X1, Y1);
  if (tg.grain && axis !== "any") bg += `<rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" fill="url(#${axis === "w" ? "fibH" : "fibV"})"/>`;
  const ux0 = sx(s.ux0), ux1 = sx(s.ux1), uy0 = sy(s.uy0), uy1 = sy(s.uy1);
  if (tg.margins) {
    bg += `<path fill-rule="evenodd" fill="#98a2b3" fill-opacity=".22" d="M${X0},${Y0}H${X1}V${Y1}H${X0}Z M${ux0},${uy1}V${uy0}H${ux1}V${uy1}Z"/>`;
    if (s.bar > 0) bg += `<rect x="${ux0}" y="${sy(s.by1)}" width="${ux1 - ux0}" height="${sy(s.by0) - sy(s.by1)}" fill="#ffe066" fill-opacity=".55" stroke="#d5b100"/>` + (sy(s.by0) - sy(s.by1) > 11 ? TX((ux0 + ux1) / 2, (sy(s.by0) + sy(s.by1)) / 2 + 3.5, t("bar_lbl"), { s: 10, c: "#8a6d00", h: false }) : "");
  }
  bg += `<rect x="${ux0}" y="${uy1}" width="${Math.max(0, ux1 - ux0)}" height="${Math.max(0, uy0 - uy1)}" fill="none" stroke="#667085" stroke-width="1.2" stroke-dasharray="6 4"/>`;
  bg += `<line x1="${X0}" x2="${X1}" y1="${Y1 + 3}" y2="${Y1 + 3}" stroke="#101828" stroke-width="3"/>`;
  if (window.blockedSvg) bg += blockedSvg();
  gBg.innerHTML = bg;

  /* world: cartons */
  let w = `<defs>${state.designs.map((d, i) => defsFor(i, d, L)).join("")}`;
  if (L) w += L.outlines.map((o, i) => `<path id="o${i}" d="${o}" fill="none" stroke="#7c3aed" stroke-width="3" vector-effect="non-scaling-stroke"/>`).join("");
  w += `</defs>`;
  if (L) {
    L.placements.forEach((p, i) => { const c = cs(p.rot), si = sn(p.rot); w += `<g data-i="${i}" transform="matrix(${c} ${si} ${-si} ${c} ${p.tx} ${p.ty})" style="cursor:${state.tool === "sel" ? "pointer" : "crosshair"}"><use href="#d${p.design}"/></g>`; });
    [state.sel, state.hover].forEach((k, n) => { if (k >= 0 && L.placements[k]) { const p = L.placements[k], c = cs(p.rot), si = sn(p.rot); w += `<g transform="matrix(${c} ${si} ${-si} ${c} ${p.tx} ${p.ty})" style="pointer-events:none" ${n ? 'opacity=".45"' : ""}><use href="#o${p.design}"/></g>`; } });
  } else {
    (window.previewItems ? previewItems() : [{ i: 0, x: s.ux0, y: s.uy0 }]).forEach(it => { w += `<g transform="translate(${it.x} ${it.y})" opacity=".8"><use href="#d${it.i}"/></g>`; });
  }
  gWorld.innerHTML = w;

  /* overlay */
  let o = "";
  o += TX((X0 + X1) / 2, Y1 + (tg.dims ? 44 : 20), "▲ " + t("gripper_edge"), { s: 10, c: "#101828", w: 700 });
  if (tg.dims) {
    o += dimH(X0, X1, Y1 + 28, `${fmt(s.W)} mm`, "#101828", -5);
    o += dimV(Y1, Y0, X1 + 30, `${fmt(s.H)} mm`, "#101828", 6, null, "start");
    // margins (left column)
    const lx = X0 - 24;
    if (s.g > 0) o += dimV(Y1, sy(s.g), lx, `${t("press_lbl")} ${fmt(s.g)}`, "#667085", -6, X0);
    if (s.tl > 0) o += dimV(sy(s.H - s.tl), Y0, lx, `${t("tail_lbl")} ${fmt(s.tl)}`, "#667085", -6, X0);
    if (s.bar > 0) o += dimV(sy(s.by0), sy(s.by1), lx, `${t("bar_lbl")} ${fmt(s.bar)}`, "#8a6d00", -6, X0);
    const ty_ = Y0 - 22;
    if (s.l > 0) o += dimH(X0, ux0, ty_, `${t("left_lbl")} ${fmt(s.l)}`, "#667085", -6, Y0);
    if (s.r > 0) o += dimH(ux1, X1, ty_, `${t("right_lbl")} ${fmt(s.r)}`, "#667085", -6, Y0);
    o += TX((X0 + X1) / 2, Y0 - 22, `${t("usable_lbl")} ${fmt(s.ux1 - s.ux0)} × ${fmt(s.uy1 - s.uy0)} mm`, { s: 11, c: "#475467" });
    const lb = layoutBox();
    if (lb) {
      const fr = [["l", lb[0] - s.ux0], ["r", s.ux1 - lb[2]], ["b", lb[1] - s.uy0], ["t", s.uy1 - lb[3]]], c = "#0b7285", mx = (sx(lb[0]) + sx(lb[2])) / 2, my = (sy(lb[1]) + sy(lb[3])) / 2;
      if (fr[0][1] > .3) o += dimH(ux0, sx(lb[0]), my, `${fmt(fr[0][1])}`, c, -5);
      if (fr[1][1] > .3) o += dimH(sx(lb[2]), ux1, my, `${fmt(fr[1][1])}`, c, -5);
      if (fr[2][1] > .3) o += dimV(sy(lb[1]), uy0, mx, `${fmt(fr[2][1])}`, c, 6, null, "start");
      if (fr[3][1] > .3) o += dimV(uy1, sy(lb[3]), mx, `${fmt(fr[3][1])}`, c, 6, null, "start");
    }
  }
  if (tg.grain && axis !== "any") {
    const gx = X0 + 8, gy = Y1 - 16, ln = 46, hor = axis === "w";
    const a = hor ? arrowPx(gx, gy, gx + ln, gy, "#7c3aed") + arrowPx(gx + ln, gy, gx, gy, "#7c3aed") : "";
    if (hor) o += `<g>${a}</g>` + TX(gx + ln + 8, gy + 4, t("grain_sheet"), { a: "start", s: 10.5, c: "#7c3aed", w: 600 });
    else { const bx = X1 + 30 + 0, by = Y0 + 30; o += arrowPx(bx, by, bx, by + ln, "#7c3aed") + arrowPx(bx, by + ln, bx, by, "#7c3aed") + TX(bx, by + ln + 14, t("grain_sheet"), { s: 10.5, c: "#7c3aed", w: 600 }); }
  }
  if (L) {
    const multi = L.stats.designs.length > 1;
    L.placements.forEach((p, i) => {
      const b = p.bbox, cx = (sx(b[0]) + sx(b[2])) / 2, cy = (sy(b[1]) + sy(b[3])) / 2, pw = (b[2] - b[0]) * v.s, ph = (b[3] - b[1]) * v.s;
      if (tg.num && Math.min(pw, ph) > 22) o += TX(cx, cy + 4, cartonLabel(i), { s: Math.max(10, Math.min(18, Math.min(pw, ph) / 5)), c: "#344054", w: 700 });
      const dsg = state.designs[p.design];
      if (tg.grain && dsg && dsg.carton_grain !== "any" && Math.min(pw, ph) > 60) {
        const ang = (dsg.carton_grain === "x" ? p.rot : p.rot + 90), ln = Math.min(34, Math.min(pw, ph) * .22), dx = cs(ang) * ln, dy = -sn(ang) * ln, gy = cy + 18;
        o += arrowPx(cx - dx, gy - dy, cx + dx, gy + dy, "#7c3aedcc") + arrowPx(cx + dx, gy + dy, cx - dx, gy - dy, "#7c3aedcc");
      }
    });
    if (tg.gaps) {
      const seen = new Set();
      L.placements.forEach((p, i) => p.nn.forEach(n => {
        const k = Math.min(i, n.j) + "-" + Math.max(i, n.j); if (seen.has(k) || n.d > L.gap * 1.6 + 1.5) return; seen.add(k);
        const x1 = sx(n.p[0]), y1 = sy(n.p[1]), x2 = sx(n.q[0]), y2 = sy(n.q[1]), len = Math.hypot(x2 - x1, y2 - y1);
        o += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#7c3aed" stroke-width="2"/>`;
        if (v.s > 1.2) o += TX((x1 + x2) / 2 + 6, (y1 + y2) / 2 - 4, n.d.toFixed(1), { s: 10, c: "#6d28d9", w: 700, a: "start" });
      }));
    }
    if (state.sel >= 0 && L.placements[state.sel]) {
      const p = L.placements[state.sel], b = p.bbox, c = "#7c3aed";
      o += `<rect x="${sx(b[0])}" y="${sy(b[3])}" width="${(b[2] - b[0]) * v.s}" height="${(b[3] - b[1]) * v.s}" fill="none" stroke="${c}" stroke-width="1" stroke-dasharray="4 3"/>`;
      o += dimH(sx(b[0]), sx(b[2]), sy(b[3]) - 14, fmt(b[2] - b[0]) + " mm", c, -5);
      o += dimV(sy(b[3]), sy(b[1]), sx(b[2]) + 14, fmt(b[3] - b[1]) + " mm", c, 6, null, "start");
      const cx = (sx(b[0]) + sx(b[2])) / 2, cy = (sy(b[1]) + sy(b[3])) / 2, e = [[sx(b[0]), cy, ux0, cy, b[0] - s.ux0], [sx(b[2]), cy, ux1, cy, s.ux1 - b[2]], [cx, sy(b[1]), cx, uy0, b[1] - s.uy0], [cx, sy(b[3]), cx, uy1, s.uy1 - b[3]]];
      e.forEach(([x1, y1, x2, y2, d]) => { o += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#0b7285" stroke-width="1" stroke-dasharray="3 3"/><circle cx="${x2}" cy="${y2}" r="2.5" fill="#0b7285"/>` + TX((x1 + x2) / 2, (y1 + y2) / 2 - 4, fmt(d), { s: 10, c: "#0b7285", w: 600 }); });
      p.nn.slice(0, 5).forEach(n => { const x1 = sx(n.p[0]), y1 = sy(n.p[1]), x2 = sx(n.q[0]), y2 = sy(n.q[1]); o += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#7c3aed" stroke-width="2"/>` + TX((x1 + x2) / 2 + 6, (y1 + y2) / 2 - 4, n.d.toFixed(1), { s: 10, c: "#6d28d9", w: 700, a: "start" }); });
    }
  }
  if (window.remnantsSvg) o += remnantsSvg();
  gOv.innerHTML = o;
}
function dieLevels(d, roles, vertical, minLen) {   // axis-aligned segment coordinates (x for vertical, y for horizontal) from the SVG path strings
  const out = [];
  d.die.groups.forEach(g => {
    if (!roles.includes(g.role)) return;
    (g.d.match(/M[^M]*/g) || []).forEach(sp => {
      const n = (sp.match(/-?\d+(?:\.\d+)?(?:e[-+]?\d+)?/gi) || []).map(Number), q = []; for (let i = 0; i + 1 < n.length; i += 2) q.push([n[i], n[i + 1]]);
      if (/Z/i.test(sp) && q.length) q.push(q[0]);
      for (let i = 0; i + 1 < q.length; i++) { const a = q[i], b = q[i + 1];
        if (vertical && Math.abs(a[0] - b[0]) < .01 && Math.abs(a[1] - b[1]) >= minLen) out.push(a[0]);
        if (!vertical && Math.abs(a[1] - b[1]) < .01 && Math.abs(a[0] - b[0]) >= minLen) out.push(a[1]); }
    });
  });
  return out;
}
function levelsU(v) { const o = []; [...v].sort((a, b) => a - b).forEach(x => { if (!o.length || x - o[o.length - 1] > .15) o.push(x); }); return o; }
function trueDims(d, cut, v) {   // real carton dimensions: panels / glue flap across the top and bottom, flap and tear-line heights on both sides
  const w = cut[2] - cut[0], h = cut[3] - cut[1], c = "#344054";
  const xt = levelsU([cut[0], cut[2], ...dieLevels(d, ["crease"], true, .2 * h)]), xb = levelsU([cut[0], cut[2], ...dieLevels(d, ["cut", "crease"], true, 4)]);
  const yl = levelsU([cut[1], cut[3], ...dieLevels(d, ["crease", "perf"], false, .2 * w)]), yr = levelsU([cut[1], cut[3], ...dieLevels(d, ["cut"], false, 4)]);
  let o = "";
  const H_ = (lv, y, ext, off) => { for (let i = 0; i + 1 < lv.length; i++) { const a = lv[i], b = lv[i + 1], lab = (b - a) * v.s >= 11 ? fmt(b - a) : ""; o += dimH(sx(a), sx(b), y, lab, c, off, ext); } };
  const V_ = (lv, x, ext, off, anc) => { for (let i = 0; i + 1 < lv.length; i++) { const a = lv[i], b = lv[i + 1], lab = (b - a) * v.s >= 16 ? fmt(b - a) : ""; o += dimV(sy(b), sy(a), x, lab, c, off, ext, anc); } };
  H_(xt, sy(cut[3]) - 12, sy(cut[3]), -4); H_(xb, sy(cut[1]) + 12, sy(cut[1]), 12);
  V_(yl, sx(cut[0]) - 12, sx(cut[0]), -5, "end"); V_(yr, sx(cut[2]) + 12, sx(cut[2]), 6, "start");
  return o;
}
function renderDie() {
  const i = state.dieIdx, d = state.designs[i]; if (!d) return;
  const v = V(); let bg = `<defs><pattern id="gr" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#dfe5ee" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="#f7f9fc"/><rect width="100%" height="100%" fill="url(#gr)"/>`;
  gBg.innerHTML = bg;
  gWorld.innerHTML = `<defs>${defsFor(i, d, null)}</defs><use href="#d${i}"/>`;
  let o = ""; const cut = dieBBox(d, ["cut"]), all = dieBBox(d, ["cut", "bleed"]);
  if (state.tog.dims && cut) {
    o += `<rect x="${sx(cut[0])}" y="${sy(cut[3])}" width="${(cut[2] - cut[0]) * v.s}" height="${(cut[3] - cut[1]) * v.s}" fill="none" stroke="#e60000" stroke-opacity=".35" stroke-dasharray="4 3"/>`;
    try { o += trueDims(d, cut, v); } catch (e) { /* dimensions are an aid, never block the view */ }
    o += dimH(sx(cut[0]), sx(cut[2]), sy(cut[1]) + 40, `${t("cut_size")} ${fmt(cut[2] - cut[0])} mm`, "#b42318", -5, sy(cut[1]));
    o += dimV(sy(cut[3]), sy(cut[1]), sx(cut[2]) + 44, `${fmt(cut[3] - cut[1])} mm`, "#b42318", 6, sx(cut[2]), "start");
    if (all && (Math.abs(all[2] - all[0] - (cut[2] - cut[0])) > .3 || Math.abs(all[3] - all[1] - (cut[3] - cut[1])) > .3)) {
      o += dimH(sx(all[0]), sx(all[2]), sy(all[3]) - 28, `${t("bleed_size")} ${fmt(all[2] - all[0])} mm`, "#2f9e44", -5, sy(all[3]));
      o += dimV(sy(all[3]), sy(all[1]), sx(all[0]) - 28, `${fmt(all[3] - all[1])} mm`, "#2f9e44", -6, sx(all[0]));
    }
  }
  if (state.tog.grain && cut && d.carton_grain !== "any") {
    const cx = sx((cut[0] + cut[2]) / 2), cy = sy((cut[1] + cut[3]) / 2), ln = Math.min(60, Math.min(cut[2] - cut[0], cut[3] - cut[1]) * v.s * .3), hx = d.carton_grain === "x";
    o += hx ? arrowPx(cx - ln, cy, cx + ln, cy, "#7c3aed") + arrowPx(cx + ln, cy, cx - ln, cy, "#7c3aed") + TX(cx, cy - 8, t("grain_carton"), { s: 11, c: "#7c3aed", w: 600 })
      : arrowPx(cx, cy - ln, cx, cy + ln, "#7c3aed") + arrowPx(cx, cy + ln, cx, cy - ln, "#7c3aed") + TX(cx + 8, cy, t("grain_carton"), { s: 11, c: "#7c3aed", w: 600, a: "start" });
  }
  if (state.tog.panels && d.fold && d.fold.panels && d.fold.panels.length) {
    const PC = { root: "#7aa7ff", body: "#8ab4f8", glue: "#ffb454", dust: "#b6e08a", close: "#6bc5d6", tuck: "#d6a8f0", none: "#cfd6e0" };
    let pp = "";
    d.fold.panels.forEach(p => {
      const glue = p.role === "glue";
      const ring = pts => pts.map(([x, y]) => `${sx(x)},${sy(y)}`).join(" L") ;
      // a panel with a window/opening hole is drawn as one evenodd path (outer ring + each hole
      // ring) so the hole shows through as an actual gap instead of being painted over solid --
      // a plain <polygon> can't do this, it only knows a single outer outline.
      const d_ = `M${ring(p.poly)}Z` + (p.holes || []).map(h => `M${ring(h)}Z`).join("");
      pp += `<path d="${d_}" fill-rule="evenodd" fill="${PC[p.role] || PC.none}" fill-opacity="${glue ? .5 : .2}" stroke="none"/>`;
      const cx = sx(p.centroid[0]), cy = sy(p.centroid[1]);
      if (Math.sqrt(p.area) * v.s > 26) pp += TX(cx, cy + 4, p.name + (glue ? " · " + t("pr_glue") : ""), { s: 11, c: glue ? "#b54708" : "#475467", w: 700 });
    });
    o = pp + o;
  }
  gOv.innerHTML = o;
}
function renderMeasures() {
  const v = V(); let o = "";
  const draw = (p, q, live) => {
    const x1 = sx(p[0]), y1 = sy(p[1]), x2 = sx(q[0]), y2 = sy(q[1]), dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), ang = Math.atan2(dy, dx) * 180 / Math.PI;
    o += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#7c3aed" stroke-width="2" ${live ? 'stroke-dasharray="5 3"' : ""}/><circle cx="${x1}" cy="${y1}" r="4" fill="#7c3aed"/><circle cx="${x2}" cy="${y2}" r="4" fill="#7c3aed"/>`;
    if (Math.abs(dx) > .01 && Math.abs(dy) > .01) o += `<path d="M${x1},${y1}H${x2}V${y2}" fill="none" stroke="#7c3aed" stroke-width="1" stroke-dasharray="2 3" opacity=".6"/>`;
    const lbl = `${L.toFixed(2)} mm`, sub = `Δx ${dx.toFixed(2)} · Δy ${dy.toFixed(2)} · ${ang.toFixed(1)}°`, mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
    const w = Math.max(lbl.length * 8, sub.length * 6) + 14;
    o += `<g><rect x="${mx - w / 2}" y="${my - 38}" width="${w}" height="34" rx="6" fill="#fff" stroke="#7c3aed"/>` + TX(mx, my - 22, lbl, { s: 13, c: "#6d28d9", w: 700, h: false }) + TX(mx, my - 9, sub, { s: 10, c: "#667085", h: false }) + `</g>`;
  };
  state.meas.filter(m => m.tab === state.tab && (state.tab === "sheet" || m.d === state.dieIdx)).forEach(m => draw(m.p, m.q, false));
  if (state.tool === "meas") {
    if (state.pend) { const q = state.snap || (state.cursor ? [wx(state.cursor[0]), wy(state.cursor[1])] : null); if (q) draw(state.pend, q, true); else o += `<circle cx="${sx(state.pend[0])}" cy="${sy(state.pend[1])}" r="4" fill="#7c3aed"/>`; }
    if (state.snap) o += `<circle cx="${sx(state.snap[0])}" cy="${sy(state.snap[1])}" r="7" fill="none" stroke="#f59f00" stroke-width="2"/>`;
  }
  gOv.insertAdjacentHTML("beforeend", o);
}

/* ------------------------------------------------------------------ glue / 3D */
function pip(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c; } return c; }
function setGlue(i, pid) {
  const d = state.designs[i]; if (!d) return;
  d.glue_flap = String(d.fold && d.fold.glue === pid && d.glue_flap !== "auto" ? "auto" : pid); d.foldKey = "";
  const P = d.fold && d.fold.panels; if (P && P[pid]) toast(t("glue_set") + " " + P[pid].name);
  renderDesigns(); inputChanged(); ensureFold(i, true);
}
const FOLD_COL = { root: "#7aa7ff", body: "#8ab4f8", glue: "#ffb454", dust: "#b6e08a", close: "#6bc5d6", tuck: "#d6a8f0" };

/* click a panel -> small menu to say what it is (generalises the old "click = make it the glue flap"
   into any role: root/body/dust/close/tuck/none, plus the glue flap itself for convenience). The
   window/opening role has no entry here on purpose -- it's detected automatically server-side
   (app/fold.py's _split_windows) from the geometry alone, and such a face is never listed as a panel. */
const ROLE_MENU_ITEMS = [["root", "pr_root"], ["body", "pr_body"], ["glue", "pr_glue"], ["dust", "pr_dust"], ["close", "pr_close"], ["tuck", "pr_tuck"], ["none", "pr_none"]];
function setPanelRole(i, pid, role) {
  const d = state.designs[i]; if (!d) return;
  if (role === "glue") { setGlue(i, pid); return; }
  if (!d.role_overrides) d.role_overrides = {};
  if (role === "auto") delete d.role_overrides[pid]; else d.role_overrides[pid] = role;
  // this panel can't simultaneously be both the forced glue flap AND some other forced role
  if (role !== "glue" && String(d.glue_flap) === String(pid)) d.glue_flap = "auto";
  d.foldKey = "";
  const P = d.fold && d.fold.panels;
  if (P && P[pid]) toast((P[pid].name) + " " + t("rm_set") + " " + (role === "auto" ? t("rm_auto").toLowerCase() : t("pr_" + role)));
  renderDesigns(); inputChanged(); ensureFold(i, true);
}
function showRoleMenu(x, y, i, pid) {
  const m = $("roleMenu"), d = state.designs[i], P = d && d.fold && d.fold.panels, p = P && P[pid];
  if (!p) return;
  const cur = p.role, isGlue = cur === "glue";
  const autoCls = (!d.role_overrides || d.role_overrides[pid] === undefined) && !isGlue ? "cur" : "";
  let html = `<div class="rm-h">${esc(p.name)}</div><button data-r="auto" class="${autoCls}">${esc(t("rm_auto"))}</button>`;
  html += ROLE_MENU_ITEMS.map(([r, key]) => `<button data-r="${r}" class="${cur === r ? "cur" : ""}"><span class="sw" style="background:${FOLD_COL[r] || "#cfd6e0"}"></span>${esc(t(key))}</button>`).join("");
  m.innerHTML = html;
  m.style.display = "block";
  const mw = m.offsetWidth || 180, mh = m.offsetHeight || 220;
  m.style.left = Math.min(x, innerWidth - mw - 8) + "px"; m.style.top = Math.min(y, innerHeight - mh - 8) + "px";
  m.querySelectorAll("button[data-r]").forEach(b => b.onclick = () => { m.style.display = "none"; setPanelRole(i, pid, b.dataset.r); });
}
document.addEventListener("pointerdown", e => { const m = $("roleMenu"); if (m.style.display === "block" && !e.target.closest("#roleMenu")) m.style.display = "none"; });
let f3Ready = !!window.Fold3D;
window.addEventListener("fold3d-ready", () => { f3Ready = true; if (state.tab === "3d") enter3D(); });
const f3 = { thick: 0.6, colour: true, grooves: true, size: null, step: null };
function leave3D() { svg.style.display = ""; $("c3d").style.display = "none"; $("hud3d").style.display = "none"; if (window.Fold3D) Fold3D.stop(); }
/* three.js + the 3D module (~0.9 MB) are loaded the first time the 3D view is needed (or when the pointer reaches its tab), not at start-up */
let f3Loading = null;
function loadFold3D() { if (window.Fold3D) return Promise.resolve(); return f3Loading || (f3Loading = import("/static/fold3d.js").catch(e => { f3Loading = null; throw e; })); }
async function enter3D() {
  if (!window.Fold3D) loadFold3D();
  $("c3d").style.display = "block"; $("hud3d").style.display = "block"; svg.style.display = "none"; $("empty").style.display = "none"; $("legend").style.display = "none"; $("hintbar").textContent = "";
  if (!f3Ready || !window.Fold3D) { $("h3info").textContent = t("loading3d"); return; }
  Fold3D.init($("c3d"));
  Fold3D.cb.step = (key, idx, S, p) => { f3.step = key; $("p3Slider").value = Math.round(p * 1000); $("p3Step").textContent = p <= 0.001 ? t("p3_flat") : (p >= .999 ? t("p3_closed") : `${t("p3_step")} ${idx + 1}/${S} · ${key ? t("st_" + key) : ""}`); $("p3Play").innerHTML = (Fold3D.isPlaying() ? "⏸ " + esc(t("p3_pause")) : "▶ " + esc(t("p3_play"))); };
  Fold3D.cb.size = s => { f3.size = s; renderH3(); };
  Fold3D.cb.pick = pid => setGlue(state.dieIdx, pid);
  $("h3info").textContent = t("loading3d");
  await ensureFold(state.dieIdx); load3D();
}
function load3D() {
  if (state.tab !== "3d" || !window.Fold3D || !Fold3D.isReady()) return;
  const d = state.designs[state.dieIdx]; if (!d || !d.fold) return;
  Fold3D.setModel(Object.assign({}, d.fold), { thickness: f3.thick, colour: f3.colour, grooves: f3.grooves, glueSide: f3.glueSide || "in", glueGlow: true }); Fold3D.resize(); renderH3();
}
function renderH3() {
  const d = state.designs[state.dieIdx], f = d && d.fold, e = $("h3info"); if (!f) return;
  if (!f.panels.length) { e.innerHTML = `<div class="warn">${esc(t("no_panels"))}</div>`; return; }
  const roles = [...new Set(f.panels.map(p => p.role))].filter(r => r !== "none");
  e.innerHTML = `<b>${esc(d.die.name)}</b> · ${f.panels.length} ${esc(t("panels_n"))}<div class="lg">${roles.map(r => `<span><i style="background:${FOLD_COL[r] || "#ccc"}"></i>${esc(t("pr_" + r))}</span>`).join("")}</div>` +
    (f3.size ? `<div>${esc(t("t3_size"))} <b>${f3.size.map(v => fmt(v)).sort((a, b) => parseFloat(b) - parseFloat(a)).join(" × ")} mm</b></div>` : "") + `<div class="nt">${esc(t("t3_note"))}</div>`;
}
$("tab3d").addEventListener("pointerenter", () => { loadFold3D(); }, { once: true });
$("p3Slider").oninput = e => Fold3D.setProgress(+e.target.value / 1000);
$("p3Flat").onclick = () => Fold3D.animateTo(0, 1.2);
$("p3End").onclick = () => Fold3D.animateTo(1, 1.2);
$("p3Play").onclick = () => { if (Fold3D.isPlaying()) { Fold3D.stop(); Fold3D.setProgress(Fold3D.getProgress()); return; } if (Fold3D.getProgress() >= .999) Fold3D.setProgress(0); Fold3D.animateTo(1, 8, () => { $("p3Play").innerHTML = "▶ " + esc(t("p3_play")); }); $("p3Play").innerHTML = "⏸ " + esc(t("p3_pause")); };
document.querySelectorAll("#views3d button").forEach(b => b.onclick = () => Fold3D.view(b.dataset.v));
$("t3Colour").onclick = () => { f3.colour = !f3.colour; $("t3Colour").classList.toggle("on", f3.colour); Fold3D.setOptions({ colour: f3.colour }); };
$("t3Grooves").onclick = () => { f3.grooves = !f3.grooves; $("t3Grooves").classList.toggle("on", f3.grooves); Fold3D.setOptions({ grooves: f3.grooves }); };
$("t3Thick").onchange = e => { f3.thick = Math.max(0.1, parseFloat(e.target.value) || 0.6); Fold3D.setOptions({ thickness: f3.thick }); };
$("t3Png").onclick = () => { const a = document.createElement("a"); a.href = Fold3D.snapshot(); a.download = "carton-3d.png"; a.click(); };
["zout", "zin", "zfit", "z100", "toolSel", "toolMeas", "clrMeas", "tgDims", "tgMargins", "tgNum", "tgGrain", "tgGaps", "tgPanels"].forEach(id => $(id).classList.add("t2d"));
document.addEventListener("keydown", e => { if (state.tab === "3d" && e.code === "Space" && !/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName)) { e.preventDefault(); $("p3Play").click(); } });

/* ------------------------------------------------------------------ init */
try { const last = JSON.parse(localStorage.getItem("nestbox2.last") || "null"); if (last) { FIELDS.forEach(k => { if (last[k] !== undefined) $(k).value = last[k]; }); if (last.center !== undefined) $("center").checked = last.center; if (last.sgrain) state.sgrain = last.sgrain; } } catch (e) { /* ignore */ }
applyLang(); setExports();
/* the quick guide opens from the header; the home screen replaces the old auto-popup */
