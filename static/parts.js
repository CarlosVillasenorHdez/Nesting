"use strict";
/* NestBox v0.4: work modes (carton / labels / parts), simple shapes, plank catalogue with defect zones,
   multi-sheet production plan and remnants. Loaded after app.js (shares its globals). */

Object.assign(I18N.en, {
  mode_carton: "Cartons", mode_labels: "Labels", mode_parts: "Parts (MDF · acrylic · wood)",
  s_stock: "Planks / stock", open_stock: "📚 Open plank catalogue", stock_hint: "Planks with photos and unusable zones (knots, cracks). The nesting avoids those zones.", s_margin: "Board margin", edge_margin: "Edge margin (mm)",
  margin_hint: "Free strip around the board edge. No gripper/tail/colour bar here — it is a cutting job.", calc_plan: "Production plan (several sheets)", tog_remn: "Remnants",
  gap_parts: "Kerf / spacing between parts (mm)", add_piece: "Add part:", k_rect: "Rectangle", k_rrect: "Rounded", k_circle: "Circle", k_slot: "Slot", k_ellipse: "Ellipse", piece_name: "Name",
  pw: "Width", ph: "Height", pr: "Corner radius", p_grain: "Part grain", plan_need_qty: "Enter the quantity needed for at least one part.", plan_hint: "Enter quantities to plan several sheets.",
  plan_title: "Production plan", plan_sheet: "Sheet", plan_pieces: "Parts", plan_util: "Used", plan_cost: "Cost", plan_total: "Total", plan_missing: "Not placed", plan_ok: "Everything fits", plan_sheets: "sheets",
  remn_title: "Remnants (free rectangles)", remn_save: "Save to catalogue", remn_saved: "Remnant saved to the catalogue", matrix: "Matrix", matrix_irreg: "irregular", zip_all: "Download all sheets",
  chip_defects: "unusable zones", use_plank: "Use in project", pick_stock: "Plans may use these planks (tick to allow):", defect_clear: "Clearance to defects (mm)", no_stock: "No planks yet.",
  st_title: "Plank catalogue", st_new: "+ New plank", st_name: "Name", st_material: "Material", st_thick: "Thickness (mm)", st_w: "Width (mm)", st_h: "Length (mm)", st_price: "Price per plank", st_qty: "In stock", st_notes: "Notes",
  st_grain: "Grain", st_photo: "Photo of the board", st_photo_hint: "Top-down photo of the WHOLE board. It is stretched to the board size, so crop it to the board edges first.", st_upload: "Upload / replace photo",
  st_tools: "Unusable zones", t_select: "Select", t_poly: "Polygon", t_rect: "Rectangle", t_circle: "Circle", t_del: "Delete", st_detect: "Detect knots automatically", st_sens: "Sensitivity (lower = more detections)",
  st_minarea: "Min. size (mm²)", st_margin: "Margin around (mm)", st_merge: "Merge nearby (mm)", st_mode: "Look for", st_dark: "Dark spots (knots, stains)", st_both: "Dark and light", st_run: "Detect", st_add: "Add suggestions", st_replace: "Replace all", st_discard: "Discard",
  st_found: "suggestions (orange) — review them before adding", st_zones: "zones", st_clear: "Remove all zones", st_save: "Save", st_use: "Use in project", st_delete: "Delete plank", st_saved: "Saved", st_nophoto: "Upload a photo to detect defects automatically.",
  st_aspect: "The photo proportions differ from the board size — the image will look stretched.", st_poly_hint: "Click points; Enter or click the first point to close; Esc cancels.", st_origin_remnant: "remnant", st_confirm_del: "Delete this plank?", st_draw_hint: "Draw the zones where nothing can be cut.",
  plank_used: "Plank in use", clear: "Clear", sheet_of: "of"
});
Object.assign(I18N.es, {
  mode_carton: "Cartón", mode_labels: "Etiquetas", mode_parts: "Piezas (MDF · acrílico · madera)",
  s_stock: "Planchas / inventario", open_stock: "📚 Abrir catálogo de planchas", stock_hint: "Planchas con foto y zonas no útiles (nudos, grietas). El acomodo evita esas zonas.", s_margin: "Margen del tablero", edge_margin: "Margen de borde (mm)",
  margin_hint: "Franja libre alrededor del borde. Aquí no hay pinza/cola/franja de color: es un trabajo de corte.", calc_plan: "Plan de producción (varios pliegos)", tog_remn: "Sobrantes",
  gap_parts: "Kerf / separación entre piezas (mm)", add_piece: "Agregar pieza:", k_rect: "Rectángulo", k_rrect: "Redondeado", k_circle: "Círculo", k_slot: "Ranura", k_ellipse: "Elipse", piece_name: "Nombre",
  pw: "Ancho", ph: "Alto", pr: "Radio de esquina", p_grain: "Fibra de la pieza", plan_need_qty: "Captura la cantidad necesaria de al menos una pieza.", plan_hint: "Captura cantidades para planear varios pliegos.",
  plan_title: "Plan de producción", plan_sheet: "Pliego", plan_pieces: "Piezas", plan_util: "Uso", plan_cost: "Costo", plan_total: "Total", plan_missing: "Sin colocar", plan_ok: "Todo cabe", plan_sheets: "pliegos",
  remn_title: "Sobrantes (rectángulos libres)", remn_save: "Guardar en catálogo", remn_saved: "Sobrante guardado en el catálogo", matrix: "Matriz", matrix_irreg: "irregular", zip_all: "Descargar todos los pliegos",
  chip_defects: "zonas no útiles", use_plank: "Usar en el proyecto", pick_stock: "El plan puede usar estas planchas (marca las permitidas):", defect_clear: "Holgura a defectos (mm)", no_stock: "Aún no hay planchas.",
  st_title: "Catálogo de planchas", st_new: "+ Nueva plancha", st_name: "Nombre", st_material: "Material", st_thick: "Espesor (mm)", st_w: "Ancho (mm)", st_h: "Largo (mm)", st_price: "Precio por plancha", st_qty: "En existencia", st_notes: "Notas",
  st_grain: "Veta / fibra", st_photo: "Foto de la plancha", st_photo_hint: "Foto cenital de la plancha COMPLETA. Se estira al tamaño de la plancha, así que recórtala a los bordes antes.", st_upload: "Subir / cambiar foto",
  st_tools: "Zonas no útiles", t_select: "Seleccionar", t_poly: "Polígono", t_rect: "Rectángulo", t_circle: "Círculo", t_del: "Borrar", st_detect: "Detectar nudos automáticamente", st_sens: "Sensibilidad (menor = más detecciones)",
  st_minarea: "Tamaño mín. (mm²)", st_margin: "Margen alrededor (mm)", st_merge: "Unir cercanas (mm)", st_mode: "Buscar", st_dark: "Manchas oscuras (nudos, manchas)", st_both: "Oscuras y claras", st_run: "Detectar", st_add: "Agregar sugerencias", st_replace: "Reemplazar todas", st_discard: "Descartar",
  st_found: "sugerencias (naranja) — revísalas antes de agregarlas", st_zones: "zonas", st_clear: "Quitar todas las zonas", st_save: "Guardar", st_use: "Usar en el proyecto", st_delete: "Eliminar plancha", st_saved: "Guardado", st_nophoto: "Sube una foto para detectar defectos automáticamente.",
  st_aspect: "Las proporciones de la foto no coinciden con la plancha — la imagen se verá estirada.", st_poly_hint: "Haz clic en los puntos; Enter o clic en el primero para cerrar; Esc cancela.", st_origin_remnant: "sobrante", st_confirm_del: "¿Eliminar esta plancha?", st_draw_hint: "Dibuja las zonas donde no se puede cortar.",
  plank_used: "Plancha en uso", clear: "Quitar", sheet_of: "de"
});
Object.assign(I18N.en.__proto__ === Object.prototype ? I18N.en : I18N.en, {});
Object.assign(state, { mode: localStorage.getItem("nestbox2.mode") || "carton", plank: null, plan: null, planIdx: 0, remn: [], stock: [], stockPick: new Set() });
state.tog.remn = true;

/* ------------------------------------------------------------------ modes */
const PRESETS_BY = {
  carton: PRESETS.slice(),
  labels: [["320 × 450 (SRA3+)", 320, 450], ["330 × 482 (13×19\")", 330, 482], ["350 × 500", 350, 500], ["330 × 1000 (roll repeat)", 330, 1000], ["250 × 1000 (roll)", 250, 1000], ["420 × 594 (A2)", 420, 594], ["297 × 420 (A3)", 297, 420], ["210 × 297 (A4)", 210, 297]],
  parts: [["1220 × 2440 (4×8 ft)", 1220, 2440], ["1220 × 1830 (4×6 ft)", 1220, 1830], ["1500 × 3000", 1500, 3000], ["1000 × 2000", 1000, 2000], ["600 × 900", 600, 900], ["600 × 1200", 600, 1200], ["300 × 600 (laser)", 300, 600], ["900 × 600 (laser)", 900, 600]]
};
const MODE_DEF = { carton: { gap: 3 }, labels: { gap: 3, margin: 5 }, parts: { gap: 6, margin: 10 } };
function renderModeSeg() {
  $("modeSeg").innerHTML = ["carton", "labels", "parts"].map(m => `<button data-m="${m}" class="${state.mode === m ? "on" : ""}">${esc(t("mode_" + m))}</button>`).join("");
  $("modeSeg").querySelectorAll("button").forEach(b => b.onclick = () => setMode(b.dataset.m, true));
}
function setMode(m, applyDefaults) {
  state.mode = m; localStorage.setItem("nestbox2.mode", m); document.body.dataset.mode = m;
  PRESETS.length = 0; PRESETS_BY[m].forEach(p => PRESETS.push(p));
  if (applyDefaults) {
    const d = MODE_DEF[m]; $("gap").value = d.gap;
    if (d.margin !== undefined) { $("edge_margin").value = d.margin; ["gripper", "tail", "left", "right"].forEach(k => $(k).value = d.margin); $("bar").value = 0; }
    if (m === "parts") { $("sheet_w").value = 1220; $("sheet_h").value = 2440; } else if (m === "labels") { $("sheet_w").value = 320; $("sheet_h").value = 450; } else { $("sheet_w").value = 700; $("sheet_h").value = 1000; $("gripper").value = 10; $("tail").value = 10; $("left").value = 10; $("right").value = 10; }
    state.layout = null; state.plan = null; state.remn = []; state.stale = false; state.views.sheet.init = false; $("stale").style.display = "none";
  }
  const g = document.querySelector('[data-t="gap"], [data-t="gap_parts"]'); if (g) { g.dataset.t = m === "parts" ? "gap_parts" : "gap"; g.textContent = t(g.dataset.t); }
  if (m === "carton" && state.tab !== "sheet" && state.tab !== "die" && state.tab !== "3d") setTab("sheet");
  renderModeSeg(); renderShapeBar(); renderPresets(); renderSGrain(); renderStockCard(); renderResults(); setExports(); updateGoHint(); updatePlanNav(); renderDesigns(); inputChanged();
  state.views.sheet.init = false; if (state.tab === "sheet") fit();
}
$("edge_margin").addEventListener("input", () => { const v = $("edge_margin").value; ["gripper", "tail", "left", "right"].forEach(k => $(k).value = v); $("bar").value = 0; inputChanged(); });

/* ------------------------------------------------------------------ simple shapes */
function arc(cx, cy, r, a0, a1, n) { const o = []; for (let i = 0; i <= n; i++) { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; }
function shapePts(kind, w, h, r) {
  w = Math.max(1, +w || 1); h = Math.max(1, +h || 1); r = Math.max(0, +r || 0);
  if (kind === "rect") return [[0, 0], [w, 0], [w, h], [0, h]];
  if (kind === "rrect") { r = Math.min(r, w / 2, h / 2); if (r < .01) return [[0, 0], [w, 0], [w, h], [0, h]]; const n = Math.max(6, Math.ceil(Math.PI / 2 * r / 0.5)); return [].concat(arc(w - r, r, r, -90, 0, n), arc(w - r, h - r, r, 0, 90, n), arc(r, h - r, r, 90, 180, n), arc(r, r, r, 180, 270, n)); }
  if (kind === "circle" || kind === "ellipse") { const a = w / 2, b = kind === "circle" ? w / 2 : h / 2, n = Math.max(24, Math.ceil(Math.PI * (a + b) / 0.5)), o = []; for (let i = 0; i < n; i++) o.push([a + a * Math.cos(2 * Math.PI * i / n), b + b * Math.sin(2 * Math.PI * i / n)]); return o; }
  const rr = Math.min(w, h) / 2, n = Math.max(8, Math.ceil(Math.PI * rr / 0.5));   // slot
  return w >= h ? [].concat(arc(w - rr, rr, rr, -90, 90, n), arc(rr, rr, rr, 90, 270, n)) : [].concat(arc(rr, h - rr, rr, 0, 180, n), arc(w - rr, rr, rr, 180, 360, n));
}
function synthDie(d) {
  const s = d.shape, pts = shapePts(s.kind, s.w, s.h, s.r), b = bboxPts(pts), w = b[2] - b[0], h = b[3] - b[1];
  const dd = "M" + pts.map(p => p[0].toFixed(3) + "," + p[1].toFixed(3)).join(" L") + " Z";
  let len = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], c = pts[(i + 1) % pts.length]; len += Math.hypot(a[0] - c[0], a[1] - c[1]); }
  d.die = { id: "shape", name: d.label || `${t("k_" + s.kind)} ${fmt(w)}×${fmt(h)}`, source: "shape", unit: "mm", unit_guess: false, size_mm: [w, h], warnings: [],
    groups: [{ key: "shape", label: t("k_outline"), color: "#e60000", dashed: false, role: "cut", count: 1, length_mm: len, kind: "outline", locked: true, d: dd }] };
  d.fold = null;
}
const SHAPE_DEF = { rect: { w: 200, h: 100, r: 0 }, rrect: { w: 100, h: 60, r: 6 }, circle: { w: 80, h: 80, r: 0 }, slot: { w: 150, h: 30, r: 0 }, ellipse: { w: 120, h: 80, r: 0 } };
function renderShapeBar() {
  $("shapeBar").innerHTML = `<small>${esc(t("add_piece"))}</small>` + Object.keys(SHAPE_DEF).map(k => `<button class="btn" data-k="${k}">+ ${esc(t("k_" + k))}</button>`).join("");
  $("shapeBar").querySelectorAll("button").forEach(b => b.onclick = () => addShape(b.dataset.k));
}
function resetAfterStruct() {
  state.layout = null; state.plan = null; state.remn = []; state.sel = -1; state.stale = false; snapCache.key = ""; state.views.die.init = false; state.views.sheet.init = false;
  $("stale").style.display = "none"; renderDesigns(); renderDSel(); renderResults(); renderInfo(); updateGoHint(); setExports(); updatePlanNav(); setTab(state.tab === "3d" ? "sheet" : state.tab);
}
function addShape(kind) {
  if (state.designs.length >= 12) { toast(t("max_designs"), true); return; }
  const d = Object.assign(mkDesign(null), { shape: Object.assign({ kind }, SHAPE_DEF[kind]), label: "" });
  synthDie(d); state.designs.push(d); state.dieIdx = state.designs.length - 1; resetAfterStruct();
}
function removeDesign(i) {
  state.designs.splice(i, 1); state.dieIdx = Math.max(0, Math.min(state.dieIdx, state.designs.length - 1)); resetAfterStruct(); if (!state.designs.length) setTab("sheet");
}
function shapeCard(d, i) {
  const s = d.shape, col = COLORS[i % 6], k = s.kind;
  const num_ = (key, lbl, show) => show ? `<label class="f"><span class="lt">${esc(t(lbl))}</span><input type="number" data-s="${key}" min="0.1" step="1" value="${s[key]}"></label>` : "";
  return `<div class="dcard ${state.tab === "die" && i === state.dieIdx ? "act" : ""}" data-i="${i}" data-shape="1">
    <div class="dh"><div class="dbadge" style="background:${col}">${LET[i]}</div><input type="text" class="dname-in" data-label placeholder="${esc(t("piece_name"))}" value="${esc(d.label || "")}" style="flex:1">
      <div class="dsize" data-size>${fmt(d.die.size_mm[0])} × ${fmt(d.die.size_mm[1])} mm</div><button class="x" data-rm title="${esc(t("remove"))}">✕</button></div>
    <div class="row"><label class="f"><span class="lt">${esc(t("k_" + k))}</span><select data-kind>${Object.keys(SHAPE_DEF).map(x => `<option value="${x}" ${x === k ? "selected" : ""}>${esc(t("k_" + x))}</option>`).join("")}</select></label>
      ${num_("w", k === "circle" ? "pw" : "pw", true)}${num_("h", "ph", k !== "circle")}${num_("r", "pr", k === "rrect")}</div>
    <div class="row"><label class="f"><span class="lt">${esc(t("qty"))}${qb("qty")}</span><input type="number" data-qty min="0" step="1" value="${d.quantity || ""}" placeholder="0"></label>
      <label class="f"><span class="lt">${esc(t("max_up"))}</span><input type="number" data-maxup min="0" step="1" value="${d.max_up || ""}" placeholder="∞"></label></div>
    <div class="lt" style="display:flex;gap:5px;align-items:center;font-size:12px;color:var(--muted);margin-bottom:4px">${esc(t("p_grain"))}${qb("grain_carton")}</div>
    <div class="seg h" data-cg>${["any", "y", "x"].map(g => `<button data-k="${g}" class="${d.carton_grain === g ? "on" : ""}">${cgIcon(g)}<span>${esc(t("cg_" + g))}</span></button>`).join("")}</div>
    <div class="allowed" data-allowed>${esc(t("allowed"))}: <b>${esc(allowedText(d))}</b></div>
    <button class="btn sm" data-view style="margin-top:4px">${esc(t("view_die"))}</button></div>`;
}
function afterDesigns() {
  document.querySelectorAll(".dcard[data-shape]").forEach(card => {
    const i = +card.dataset.i, d = state.designs[i]; if (!d) return;
    const upd = () => { synthDie(d); snapCache.key = ""; const sz = card.querySelector("[data-size]"); if (sz) sz.textContent = `${fmt(d.die.size_mm[0])} × ${fmt(d.die.size_mm[1])} mm`; inputChanged(); };
    card.querySelector("[data-rm]").onclick = () => removeDesign(i);
    card.querySelector("[data-view]").onclick = () => { state.dieIdx = i; state.views.die.init = false; setTab("die"); renderDesigns(); };
    card.querySelector("[data-label]").oninput = e => { d.label = e.target.value; synthDie(d); };
    card.querySelector("[data-kind]").onchange = e => { const k = e.target.value; d.shape = Object.assign({ kind: k }, SHAPE_DEF[k], { w: d.shape.w, h: k === "circle" ? d.shape.w : d.shape.h }); if (k === "rrect" && !d.shape.r) d.shape.r = 6; synthDie(d); renderDesigns(); inputChanged(); };
    card.querySelectorAll("[data-s]").forEach(e => e.oninput = () => { d.shape[e.dataset.s] = parseFloat(e.value) || 0; if (d.shape.kind === "circle") d.shape.h = d.shape.w; upd(); });
    card.querySelector("[data-qty]").oninput = e => { d.quantity = parseInt(e.target.value) || 0; inputChanged(); };
    card.querySelector("[data-maxup]").oninput = e => { d.max_up = parseInt(e.target.value) || 0; inputChanged(); };
    card.querySelectorAll("[data-cg] button").forEach(b => b.onclick = () => { d.carton_grain = b.dataset.k; renderDesigns(); inputChanged(); });
  });
}

/* ------------------------------------------------------------------ stock chip / blocked zones / photo */
async function loadStock() { try { state.stock = await api("/api/stock"); } catch (e) { state.stock = []; } renderStockCard(); }
function areaOf(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return Math.abs(a) / 2; }
function renderStockCard() {
  const chip = $("stockChip"), pl = state.plank;
  chip.innerHTML = pl ? `<div class="stkchip"><b>${esc(t("plank_used"))}: ${esc(pl.name)} · ${fmt(pl.width)}×${fmt(pl.height)} · ${(pl.blocked || []).length} ${esc(t("chip_defects"))}</b><button class="x" id="plankClear" title="${esc(t("clear"))}">✕</button></div>
    <label class="f" style="margin-bottom:6px"><span class="lt">${esc(t("defect_clear"))}</span><input type="number" id="defect_clear" min="0" step="1" value="${state.defectClear ?? 5}"></label>` : "";
  if (pl) { $("plankClear").onclick = () => { state.plank = null; state.layout = null; renderStockCard(); renderResults(); setExports(); render(); }; $("defect_clear").oninput = e => { state.defectClear = parseFloat(e.target.value) || 0; inputChanged(); }; }
  const pick = $("stockPick");
  pick.innerHTML = state.stock.length ? `<div class="hint" style="margin-top:8px">${esc(t("pick_stock"))}</div><div class="stkpick">` + state.stock.map(p =>
    `<label class="chk"><input type="checkbox" data-pk="${p.id}" ${state.stockPick.has(p.id) ? "checked" : ""}><span>${esc(p.name)} · ${fmt(p.width)}×${fmt(p.height)} · ×${p.qty} · ${(p.blocked || []).length} ${esc(t("chip_defects"))}</span></label>`).join("") + `</div>` : `<div class="hint">${esc(t("no_stock"))}</div>`;
  pick.querySelectorAll("[data-pk]").forEach(c => c.onchange = () => { c.checked ? state.stockPick.add(c.dataset.pk) : state.stockPick.delete(c.dataset.pk); });
}
function usePlank(p) {
  state.plank = p; $("sheet_w").value = p.width; $("sheet_h").value = p.height;
  const area = p.width * p.height / 1e6; if (p.price && area) $("price").value = (p.price / area).toFixed(2);
  if (p.grain && p.grain !== "any") { const longW = p.width >= p.height; state.sgrain = (p.grain === "w") === longW ? "long" : "short"; }
  state.layout = null; state.plan = null; state.remn = []; renderStockCard(); renderResults(); updatePlanNav(); setExports(); sheetChanged();
}
function curBlocked() { return state.layout ? (state.layout.blocked || []) : (state.plank ? (state.plank.blocked || []) : []); }
function curPhotoId() {
  const L = state.layout; if (L && L.stock_id) return L.stock_id;
  const p = state.plank; if (p && p.photo && Math.abs(p.width - num("sheet_w")) < .5 && Math.abs(p.height - num("sheet_h")) < .5) return p.id; return null;
}
function photoSvg(X0, Y0, X1, Y1) {
  const id = curPhotoId(); if (!id) return "";
  const p = state.stock.find(x => x.id === id) || state.plank; if (!p || !p.photo) return "";
  return `<image href="/api/stock/${id}/photo?v=${p.created || 0}" x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}" preserveAspectRatio="none" opacity=".92"/>`;
}
function blockedSvg() {
  let o = ""; curBlocked().forEach(poly => {
    const pts = poly.map(([x, y]) => `${sx(x)},${sy(y)}`).join(" ");
    o += `<polygon points="${pts}" fill="#c92a2a" fill-opacity=".28" stroke="#c92a2a" stroke-width="1.3" stroke-dasharray="5 3"/>`;
  }); return o;
}
function remnantsSvg() {
  if (!state.tog.remn || !state.remn || !state.remn.length || state.tab !== "sheet") return "";
  let o = ""; state.remn.forEach((r, k) => {
    o += `<rect x="${sx(r.x)}" y="${sy(r.y + r.h)}" width="${r.w * V().s}" height="${r.h * V().s}" fill="#2f9e44" fill-opacity=".07" stroke="#2f9e44" stroke-width="1.4" stroke-dasharray="7 4"/>`;
    o += TX(sx(r.x + r.w / 2), sy(r.y + r.h / 2) + 4, `${t("remn_title").split(" ")[0]} ${k + 1}: ${fmt(r.w)} × ${fmt(r.h)}`, { s: 11, c: "#2b8a3e", w: 700 });
  }); return o;
}
function extraBody() {
  const b = { profile: state.mode === "parts" ? "material" : "press", blocked: [], blocked_clear: 0, sheet_label: "" };
  if (state.plank) { b.blocked = state.plank.blocked || []; b.blocked_clear = state.defectClear ?? 5; b.sheet_label = state.plank.name; }
  if (state.mode === "parts") { b.bar = 0; b.center = !b.blocked.length; }
  return b;
}
async function afterNest(res) {
  state.remn = []; state.plan = null; updatePlanNav();
  try { state.remn = await api(`/api/layouts/${res.layout_id}/remnants`); } catch (e) { state.remn = []; }
  $("tgRemn").style.display = state.remn.length ? "" : "none"; renderResults(); render();
}

/* ------------------------------------------------------------------ results extras: matrix, remnants, plan */
function matrixInfo(L) {
  const P = L.placements; if (!P.length || new Set(P.map(p => p.design)).size > 1) return null;
  if (!P.every(p => (Math.abs(p.rot) % 180) < .01)) return null;
  const uniq = (v, tol) => { const s = [...v].sort((a, b) => a - b), o = []; s.forEach(x => { if (!o.length || x - o[o.length - 1] > tol) o.push(x); }); return o.length; };
  const cols = uniq(P.map(p => p.bbox[0]), 1.5), rows = uniq(P.map(p => p.bbox[1]), 1.5);
  return cols * rows === P.length ? [cols, rows] : null;
}
function afterResults(box) {
  const L = state.layout; if (!L) return;
  const kp = box.querySelector(".kpis");
  if (kp && state.mode !== "carton") { const m = matrixInfo(L); kp.insertAdjacentHTML("beforeend", `<div class="kpi"><small>${esc(t("matrix"))}</small><b>${m ? m[0] + " × " + m[1] : esc(t("matrix_irreg"))}</b></div>`); }
  let h = "";
  if (state.plan) h += planHtml();
  if (state.remn && state.remn.length) {
    h += `<div class="plantbl"><b>${esc(t("remn_title"))}</b>` + state.remn.map((r, k) => `<div class="rem"><span>${k + 1}. ${fmt(r.w)} × ${fmt(r.h)} mm</span><button class="btn sm" data-rs="${k}">${esc(t("remn_save"))}</button></div>`).join("") + `</div>`;
  }
  if (h) box.insertAdjacentHTML("beforeend", h);
  box.querySelectorAll("[data-rs]").forEach(b => b.onclick = async () => {
    const r = state.remn[+b.dataset.rs];
    try { await api(`/api/layouts/${L.layout_id}/remnant`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ x: r.x, y: r.y, w: r.w, h: r.h, name: `${t("remn_title").split(" ")[0]} ${fmt(r.w)}×${fmt(r.h)}`, from_id: L.stock_id || (state.plank && state.plank.id) || null }) }); toast(t("remn_saved")); loadStock(); }
    catch (e) { toast(e.message, true); }
  });
  box.querySelectorAll("[data-ps]").forEach(tr => tr.onclick = () => showPlanSheet(+tr.dataset.ps));
}

/* ------------------------------------------------------------------ production plan */
function planBody() {
  const b = {
    designs: state.designs.map(designBody), sheet_w: num("sheet_w"), sheet_h: num("sheet_h"), margin: num("edge_margin") || 0,
    gripper: num("gripper"), tail: num("tail"), left: num("left"), right: num("right"), bar: state.mode === "parts" ? 0 : num("bar"), bar_edge: $("bar_edge").value,
    stock_ids: [...state.stockPick], max_sheets: 40, gap: num("gap"), sheet_grain: sheetGrainAxis(), rot_step: +$("rot_step").value, mode: $("mode").value,
    effort: { fast: "quick", normal: "fast", thorough: "normal" }[$("effort").value], blocked: [], blocked_clear: state.defectClear ?? 5, price_per_m2: num("price"), profile: state.mode === "parts" ? "material" : "press"
  };
  if (!b.stock_ids.length && state.plank) b.blocked = state.plank.blocked || [];
  return b;
}
$("goPlan").onclick = async () => {
  if (state.busy || !state.designs.length) return;
  if (!state.designs.some(d => (d.quantity | 0) > 0)) { toast(t("plan_need_qty"), true); return; }
  const body = planBody(), t0 = Date.now(); state.busy = true; updateGoHint();
  $("busy").style.display = "grid"; $("busytxt").textContent = t("calculating");
  busyT = setInterval(() => { $("busytxt").textContent = t("calculating") + " " + Math.round((Date.now() - t0) / 1000) + " s"; }, 500);
  try {
    const res = await api("/api/plan", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    state.plan = res; res.body = body; res.sheets.forEach(s => {
      const [W, H] = s.sheet, u = s.usable; s.spec = mkSpec(W, H, u[1], H - u[3], u[0], W - u[2], 0, "tail"); s.gap = body.gap; s.names = res.names;
      const pk = s.stock_id ? state.stock.find(x => x.id === s.stock_id) : null; s.sgrain = pk && pk.grain && pk.grain !== "any" ? pk.grain : body.sheet_grain;
    });
    state.stale = false; $("stale").style.display = "none"; state.planIdx = 0; updatePlanNav(); showPlanSheet(0);
  } catch (e) { toast(e.message, true); }
  clearInterval(busyT); state.busy = false; $("busy").style.display = "none"; updateGoHint();
};
function showPlanSheet(i) {
  const P = state.plan; if (!P || !P.sheets[i]) return;
  state.planIdx = i; state.layout = P.sheets[i]; state.remn = P.sheets[i].remnants || []; state.sel = -1; snapCache.key = ""; state.views.sheet.init = false;
  $("tgRemn").style.display = state.remn.length ? "" : "none"; updatePlanNav(); renderResults(); renderInfo(); setExports(); setTab("sheet"); requestAnimationFrame(fit);
}
function updatePlanNav() {
  const P = state.plan; $("planNav").style.display = P ? "inline-flex" : "none"; if (P) $("planLbl").textContent = `${t("plan_sheet")} ${state.planIdx + 1} ${t("sheet_of")} ${P.sheets.length}`;
}
$("planPrev").onclick = () => showPlanSheet(Math.max(0, state.planIdx - 1)); $("planNext").onclick = () => showPlanSheet(Math.min((state.plan ? state.plan.sheets.length : 1) - 1, state.planIdx + 1));
function planHtml() {
  const P = state.plan, ids = P.sheets.map(s => s.layout_id).join(",");
  const rows = P.sheets.map((s, i) => `<tr data-ps="${i}" style="cursor:pointer;${i === state.planIdx ? "background:#e8f0fe" : ""}"><td>${i + 1}${s.stock_name ? " · " + esc(s.stock_name) : ""}</td><td>${s.placed.reduce((a, b) => a + b, 0)}</td><td>${s.stats.sheet_utilisation_pct}%</td><td>${s.cost || "—"}</td></tr>`).join("");
  const miss = P.remaining.map((r, i) => r > 0 ? `${LET[i]}: ${r}` : "").filter(Boolean).join(" · ");
  const sum = P.names.map((n, i) => P.requested[i] ? `${LET[i]} ${esc(n)}: ${P.placed[i]}/${P.requested[i]}` : "").filter(Boolean).join(" · ");
  return `<div class="plantbl"><b>${esc(t("plan_title"))}</b> — ${P.sheets.length} ${esc(t("plan_sheets"))} · ${esc(t("plan_cost"))}: ${P.total_cost || "—"}
    <div style="color:${P.complete ? "var(--ok)" : "var(--bad)"};margin:3px 0">${P.complete ? "✓ " + esc(t("plan_ok")) : "⚠ " + esc(t("plan_missing")) + ": " + esc(miss)} <span style="color:var(--muted)">(${sum})</span></div>
    <table class="res"><tr><th>${esc(t("plan_sheet"))}</th><th>${esc(t("plan_pieces"))}</th><th>${esc(t("plan_util"))}</th><th>${esc(t("plan_cost"))}</th></tr>${rows}</table>
    <div style="margin-top:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span style="color:var(--muted)">${esc(t("zip_all"))}:</span>${["pdf", "dxf", "svg", "csv"].map(f => `<a class="btn sm" href="/api/layouts/zip?ids=${ids}&fmt=${f}">${f.toUpperCase()}</a>`).join("")}</div></div>`;
}

/* ------------------------------------------------------------------ plank catalogue modal */
const stk = { ed: null, tool: "sel", draft: [], sel: -1, sugg: [], drag: null };
document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mStock"><div class="mbox wide" style="height:92vh"><div class="mh"><h3 data-t="st_title"></h3><button class="btn sm" id="stNew" data-t="st_new"></button><button class="btn sm" data-close data-t="close"></button></div>
  <div class="stkgrid"><div class="stklist" id="stList"></div><div class="stkedit" id="stEdit"></div></div></div></div>`);
$("btnStock").onclick = async () => { await loadStock(); $("mStock").classList.add("on"); applyLang_(); renderStkList(); if (!stk.ed && state.stock.length) selectPlank(state.stock[0].id); else renderStkEdit(); };
function applyLang_() { document.querySelectorAll("#mStock [data-t]").forEach(e => e.textContent = t(e.dataset.t)); }
document.querySelector("#mStock [data-close]").onclick = () => { $("mStock").classList.remove("on"); loadStock(); };
$("stNew").onclick = async () => { try { const p = await api("/api/stock", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: t("st_new").replace("+ ", ""), width: num("sheet_w") || 1220, height: num("sheet_h") || 2440 }) }); await loadStock(); selectPlank(p.id); } catch (e) { toast(e.message, true); } };
function renderStkList() {
  $("stList").innerHTML = state.stock.length ? state.stock.map(p => `<div class="stkcard ${stk.ed && stk.ed.id === p.id ? "on" : ""}" data-id="${p.id}">${p.photo ? `<img src="/api/stock/${p.id}/photo?v=${p.created || 0}">` : `<div class="ph"></div>`}<div><b>${esc(p.name)}</b><small>${fmt(p.width)} × ${fmt(p.height)} · ×${p.qty}${p.origin === "remnant" ? " · " + esc(t("st_origin_remnant")) : ""}</small><small>${(p.blocked || []).length} ${esc(t("st_zones"))}</small></div></div>`).join("") : `<div class="hint">${esc(t("no_stock"))}</div>`;
  $("stList").querySelectorAll(".stkcard").forEach(c => c.onclick = () => selectPlank(c.dataset.id));
}
function selectPlank(id) { const p = state.stock.find(x => x.id === id); if (!p) return; stk.ed = JSON.parse(JSON.stringify(p)); stk.draft = []; stk.sel = -1; stk.sugg = []; stk.tool = "sel"; renderStkList(); renderStkEdit(); }
function renderStkEdit() {
  const p = stk.ed, box = $("stEdit"); if (!p) { box.innerHTML = `<div class="hint">${esc(t("no_stock"))}</div>`; return; }
  const f = (key, lbl, type = "number", extra = "") => `<label class="f"><span class="lt">${esc(t(lbl))}</span><input type="${type}" data-f="${key}" value="${esc(p[key] ?? "")}" ${extra}></label>`;
  box.innerHTML = `<div class="col">
      ${f("name", "st_name", "text")}${f("material", "st_material", "text")}
      <div class="row">${f("width", "st_w", "number", 'min="1"')}${f("height", "st_h", "number", 'min="1"')}</div>
      <div class="row">${f("thickness", "st_thick", "number", 'step="0.5"')}${f("qty", "st_qty", "number", 'min="0"')}</div>
      <div class="row">${f("price", "st_price", "number", 'step="0.01"')}<label class="f"><span class="lt">${esc(t("st_grain"))}</span><select data-f="grain"><option value="any" ${p.grain === "any" ? "selected" : ""}>${esc(t("sg_any"))}</option><option value="w" ${p.grain === "w" ? "selected" : ""}>↔ W</option><option value="h" ${p.grain === "h" ? "selected" : ""}>↕ H</option></select></label></div>
      ${f("notes", "st_notes", "text")}
      <div class="hint">${esc(t("st_photo_hint"))}</div>
      <div class="row"><button class="btn sm" id="stPhotoBtn">${esc(t("st_upload"))}</button><input type="file" id="stPhoto" accept="image/*" hidden></div>
      <div id="stAspect"></div>
      <div style="border-top:1px dashed var(--line);padding-top:8px"><b style="font-size:12.5px">${esc(t("st_tools"))}</b><div class="hint">${esc(t("st_draw_hint"))}</div>
        <div class="dtools" id="stTools">${[["sel", "t_select"], ["poly", "t_poly"], ["rect", "t_rect"], ["circle", "t_circle"], ["del", "t_del"]].map(([k, l]) => `<button class="ib ${stk.tool === k ? "on" : ""}" data-tool="${k}">${esc(t(l))}</button>`).join("")}</div>
        <div class="hint" id="stHint" style="margin-top:6px"></div>
        <div class="row" style="margin-top:6px"><span>${(p.blocked || []).length} ${esc(t("st_zones"))}</span><button class="btn sm" id="stClear">${esc(t("st_clear"))}</button></div></div>
      <div style="border-top:1px dashed var(--line);padding-top:8px"><b style="font-size:12.5px">${esc(t("st_detect"))}</b>
        ${p.photo ? `<label class="f"><span class="lt">${esc(t("st_sens"))} <b id="dsV">${stk.sens ?? 2.2}</b></span><input type="range" id="dSens" min="1" max="5" step="0.1" value="${stk.sens ?? 2.2}"></label>
        <div class="row"><label class="f"><span class="lt">${esc(t("st_minarea"))}</span><input type="number" id="dMin" value="${stk.minA ?? 150}" min="1"></label><label class="f"><span class="lt">${esc(t("st_margin"))}</span><input type="number" id="dMar" value="${stk.mar ?? 6}" min="0"></label></div>
        <div class="row"><label class="f"><span class="lt">${esc(t("st_merge"))}</span><input type="number" id="dMer" value="${stk.mer ?? 12}" min="0"></label><label class="f"><span class="lt">${esc(t("st_mode"))}</span><select id="dMode"><option value="dark">${esc(t("st_dark"))}</option><option value="both">${esc(t("st_both"))}</option></select></label></div>
        <button class="btn pri sm" id="stDetect">${esc(t("st_run"))}</button>
        <div id="stSugg" style="margin-top:6px"></div>` : `<div class="hint">${esc(t("st_nophoto"))}</div>`}</div>
      <div class="row" style="margin-top:6px"><button class="btn pri" id="stSave">${esc(t("st_save"))}</button><button class="btn" id="stUse">${esc(t("st_use"))}</button><button class="btn" id="stDel" style="color:var(--bad)">${esc(t("st_delete"))}</button></div>
    </div>
    <div class="stkview" id="stView"></div>`;
  box.querySelectorAll("[data-f]").forEach(e => e.oninput = e.onchange = () => { const k = e.dataset.f; p[k] = e.type === "number" ? (parseFloat(e.value) || 0) : e.value; if (k === "width" || k === "height") drawStk(); });
  $("stPhotoBtn").onclick = () => $("stPhoto").click();
  $("stPhoto").onchange = async e => { const f_ = e.target.files[0]; if (!f_) return; const fd = new FormData(); fd.append("file", f_); try { const np = await api(`/api/stock/${p.id}/photo`, { method: "POST", body: fd }); p.photo = np.photo; p.created = np.created; await persistPlank(true); } catch (er) { toast(er.message, true); } };
  $("stTools").querySelectorAll("button").forEach(b => b.onclick = () => { stk.tool = b.dataset.tool; stk.draft = []; $("stTools").querySelectorAll("button").forEach(x => x.classList.toggle("on", x === b)); setStkHint(); drawStk(); });
  $("stClear").onclick = () => { p.blocked = []; stk.sel = -1; drawStk(); renderStkEdit(); };
  $("stSave").onclick = () => persistPlank(false);
  $("stUse").onclick = async () => { await persistPlank(true, true); $("mStock").classList.remove("on"); usePlank(state.stock.find(x => x.id === p.id) || p); };
  $("stDel").onclick = async () => { if (!confirm(t("st_confirm_del"))) return; try { await api(`/api/stock/${p.id}`, { method: "DELETE" }); stk.ed = null; state.stockPick.delete(p.id); if (state.plank && state.plank.id === p.id) state.plank = null; await loadStock(); renderStkList(); if (state.stock.length) selectPlank(state.stock[0].id); else renderStkEdit(); } catch (e) { toast(e.message, true); } };
  if (p.photo) {
    $("dSens").oninput = e => { stk.sens = +e.target.value; $("dsV").textContent = stk.sens; };
    $("dMin").onchange = e => stk.minA = +e.target.value; $("dMar").onchange = e => stk.mar = +e.target.value; $("dMer").onchange = e => stk.mer = +e.target.value;
    $("stDetect").onclick = async () => {
      try { await persistPlank(true, true); $("stDetect").disabled = true;
        const r = await api(`/api/stock/${p.id}/detect`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sensitivity: stk.sens ?? 2.2, min_area: stk.minA ?? 150, margin: stk.mar ?? 6, merge: stk.mer ?? 12, mode: $("dMode").value }) });
        stk.sugg = r.polygons; renderSugg(); drawStk(); } catch (e) { toast(e.message, true); }
      const b = $("stDetect"); if (b) b.disabled = false;
    };
  }
  setStkHint(); drawStk(); renderSugg();
}
function setStkHint() { const e = $("stHint"); if (e) e.textContent = stk.tool === "poly" ? t("st_poly_hint") : ""; }
function renderSugg() {
  const e = $("stSugg"); if (!e) return;
  e.innerHTML = stk.sugg.length ? `<div class="hint"><b>${stk.sugg.length}</b> ${esc(t("st_found"))}</div><div class="row"><button class="btn sm" id="sgAdd">${esc(t("st_add"))}</button><button class="btn sm" id="sgRep">${esc(t("st_replace"))}</button><button class="btn sm" id="sgNo">${esc(t("st_discard"))}</button></div>` : "";
  if (stk.sugg.length) {
    $("sgAdd").onclick = () => { stk.ed.blocked = (stk.ed.blocked || []).concat(stk.sugg); stk.sugg = []; renderStkEdit(); };
    $("sgRep").onclick = () => { stk.ed.blocked = stk.sugg; stk.sugg = []; renderStkEdit(); };
    $("sgNo").onclick = () => { stk.sugg = []; renderSugg(); drawStk(); };
  }
}
async function persistPlank(silent, quiet) {
  const p = stk.ed; const body = { name: p.name || "Plancha", material: p.material || "", thickness: +p.thickness || 0, width: +p.width || 1220, height: +p.height || 2440, price: +p.price || 0, qty: parseInt(p.qty) || 0, notes: p.notes || "", blocked: p.blocked || [], grain: p.grain || "any", origin: p.origin || "" };
  try { const np = await api(`/api/stock/${p.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }); stk.ed = Object.assign(p, np); await loadStock(); renderStkList(); if (!quiet) { toast(t("st_saved")); } if (silent && !quiet) renderStkEdit(); if (state.plank && state.plank.id === np.id) { state.plank = np; renderStockCard(); render(); } }
  catch (e) { toast(e.message, true); }
}
function drawStk() {
  const p = stk.ed, v = $("stView"); if (!p || !v) return;
  const W = +p.width || 1, H = +p.height || 1, Y = y => H - y, tp = pts => pts.map(([x, y]) => `${x},${Y(y)}`).join(" ");
  const sw = Math.max(W, H) / 400;
  let s = `<svg id="stSvg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" style="aspect-ratio:${W}/${H};height:min(68vh,100%);">`;
  s += `<rect width="${W}" height="${H}" fill="#f3ead6" stroke="#8a94a2" stroke-width="${sw}"/>`;
  if (p.photo) s += `<image href="/api/stock/${p.id}/photo?v=${p.created || 0}" width="${W}" height="${H}" preserveAspectRatio="none"/>`;
  (p.blocked || []).forEach((q, i) => { s += `<polygon data-z="${i}" points="${tp(q)}" fill="#c92a2a" fill-opacity="${stk.sel === i ? .5 : .3}" stroke="${stk.sel === i ? "#7c3aed" : "#c92a2a"}" stroke-width="${sw * (stk.sel === i ? 2 : 1.2)}" stroke-dasharray="${sw * 5} ${sw * 3}"/>`; });
  (stk.sugg || []).forEach(q => { s += `<polygon points="${tp(q)}" fill="#f59f00" fill-opacity=".35" stroke="#e8590c" stroke-width="${sw * 1.4}"/>`; });
  if (stk.draft.length) { s += `<polyline points="${tp(stk.draft)}" fill="none" stroke="#7c3aed" stroke-width="${sw * 1.5}"/>`; stk.draft.forEach(([x, y]) => s += `<circle cx="${x}" cy="${Y(y)}" r="${sw * 3}" fill="#7c3aed"/>`); }
  if (stk.drag) { const d = stk.drag; if (stk.tool === "rect") s += `<rect x="${Math.min(d.a[0], d.b[0])}" y="${Y(Math.max(d.a[1], d.b[1]))}" width="${Math.abs(d.a[0] - d.b[0])}" height="${Math.abs(d.a[1] - d.b[1])}" fill="#7c3aed44" stroke="#7c3aed" stroke-width="${sw * 1.5}"/>`; else s += `<circle cx="${d.a[0]}" cy="${Y(d.a[1])}" r="${Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1])}" fill="#7c3aed44" stroke="#7c3aed" stroke-width="${sw * 1.5}"/>`; }
  s += `</svg>`; v.innerHTML = s;
  if (p.photo) { const im = new Image(); im.onload = () => { const r = im.width / im.height, b = W / H, e = $("stAspect"); if (e) e.innerHTML = Math.abs(r / b - 1) > 0.04 ? `<div class="warn">${esc(t("st_aspect"))}</div>` : ""; }; im.src = `/api/stock/${p.id}/photo?v=${p.created || 0}`; }
  wireStkSvg();
}
function stkPt(e) { const svg = $("stSvg"), pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; const q = pt.matrixTransform(svg.getScreenCTM().inverse()); return [Math.round(q.x * 10) / 10, Math.round((+stk.ed.height - q.y) * 10) / 10]; }
function wireStkSvg() {
  const svg = $("stSvg"); if (!svg) return; const p = stk.ed;
  svg.onpointerdown = e => {
    const q = stkPt(e), z = e.target.closest && e.target.closest("[data-z]");
    if (stk.tool === "sel") { stk.sel = z ? +z.dataset.z : -1; drawStk(); return; }
    if (stk.tool === "del") { if (z) { p.blocked.splice(+z.dataset.z, 1); drawStk(); renderStkEdit(); } return; }
    if (stk.tool === "poly") {
      if (stk.draft.length >= 3 && Math.hypot(q[0] - stk.draft[0][0], q[1] - stk.draft[0][1]) < Math.max(+p.width, +p.height) / 60) { closeDraft(); return; }
      stk.draft.push(q); drawStk(); return;
    }
    svg.setPointerCapture(e.pointerId); stk.drag = { a: q, b: q };
  };
  svg.onpointermove = e => { if (stk.drag) { stk.drag.b = stkPt(e); drawStk(); } };
  svg.onpointerup = e => {
    if (!stk.drag) return; const d = stk.drag; stk.drag = null;
    if (stk.tool === "rect" && Math.abs(d.a[0] - d.b[0]) > 2 && Math.abs(d.a[1] - d.b[1]) > 2) {
      const [x0, x1] = [Math.min(d.a[0], d.b[0]), Math.max(d.a[0], d.b[0])], [y0, y1] = [Math.min(d.a[1], d.b[1]), Math.max(d.a[1], d.b[1])]; p.blocked.push([[x0, y0], [x1, y0], [x1, y1], [x0, y1]]);
    } else if (stk.tool === "circle") { const r = Math.hypot(d.a[0] - d.b[0], d.a[1] - d.b[1]); if (r > 2) { const pts = []; for (let i = 0; i < 28; i++) pts.push([Math.round((d.a[0] + r * Math.cos(2 * Math.PI * i / 28)) * 10) / 10, Math.round((d.a[1] + r * Math.sin(2 * Math.PI * i / 28)) * 10) / 10]); p.blocked.push(pts); } }
    drawStk(); renderStkEdit();
  };
  svg.ondblclick = () => { if (stk.tool === "poly" && stk.draft.length >= 3) closeDraft(); };
}
function closeDraft() { if (stk.draft.length >= 3) { stk.ed.blocked = (stk.ed.blocked || []).concat([stk.draft]); } stk.draft = []; drawStk(); renderStkEdit(); }
document.addEventListener("keydown", e => {
  if (!$("mStock").classList.contains("on") || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.key === "Enter" && stk.tool === "poly") closeDraft();
  else if (e.key === "Escape") { stk.draft = []; stk.drag = null; drawStk(); }
  else if ((e.key === "Delete" || e.key === "Backspace") && stk.sel >= 0) { stk.ed.blocked.splice(stk.sel, 1); stk.sel = -1; drawStk(); renderStkEdit(); }
});

/* ------------------------------------------------------------------ init */
$("tgRemn").onclick = () => { state.tog.remn = !state.tog.remn; $("tgRemn").classList.toggle("on", state.tog.remn); render(); };
$("tgRemn").classList.add("on", "t2d");
GLOSS.push(
  { id: "stock", ill: "area", en: ["Plank catalogue", "A list of the boards you have, with size, price, stock, a photo and the unusable zones (knots, cracks, damaged edges). Mark the zones by hand or use automatic detection on the photo and review it. When you pick a plank the nesting never places a part on a zone (it keeps the clearance you set). Planks you tick can be used by the production plan, which also proposes the remnants to keep."],
    es: ["Catálogo de planchas", "La lista de tablas que tienes, con medidas, precio, existencias, una foto y las zonas no útiles (nudos, grietas, bordes dañados). Marca las zonas a mano o usa la detección automática sobre la foto y revísala. Al elegir una plancha, el acomodo nunca coloca una pieza sobre una zona (respeta la holgura que indiques). Las planchas que marques pueden usarse en el plan de producción, que además propone los sobrantes para conservar."] }
);
const _applyLang = applyLang;
applyLang = function () { _applyLang(); applyLang_(); renderModeSeg(); renderShapeBar(); renderStockCard(); updatePlanNav(); const g = $("gap").closest("label").querySelector(".lt"); if (g) { g.dataset.t = state.mode === "parts" ? "gap_parts" : "gap"; g.textContent = t(g.dataset.t); } if ($("mStock").classList.contains("on")) { renderStkList(); renderStkEdit(); } };
(async () => { await loadStock(); setMode(state.mode, false); applyLang(); })();
