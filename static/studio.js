"use strict";
/* NestBox v0.5: home screen, parametric box designer, box catalogue, vector editor. Loaded after parts.js. */

Object.assign(I18N.en, {
  home_h: "What do you want to work on today?", home_sub: "From the box design to the die file — one flow.", home_skip: "Don't show this at start",
  hm_design: "Design a box", hm_design_d: "Pick a template (tuck-end, auto-lock bottom, tray, sleeve), set the size and watch it fold in 3D.",
  hm_boxes: "Box catalogue", hm_boxes_d: "Your saved structures: open, edit, duplicate or send them to nesting.",
  hm_carton: "Carton nesting", hm_carton_d: "Upload dielines (PDF/SVG/DXF) and nest them on the sheet with press limits.",
  hm_labels: "Labels", hm_labels_d: "Print-and-cut: label matrix per sheet or roll.",
  hm_parts: "Part cutting", hm_parts_d: "MDF, acrylic, wood: simple or imported parts with kerf.",
  hm_stock: "Plank catalogue", hm_stock_d: "Boards with photo, knots and unusable zones; production plan and remnants.",
  flow_design: "Design", flow_catalog: "Catalogue", flow_nest: "Nesting", flow_files: "Files", n_boxes: "saved", back_home: "Home",
  mode_design: "Design box",
  d_title: "Box designer", d_template: "Template", d_name: "Name", d_param: "Parameter", d_inner: "L × W × H are the inner dimensions. Board thickness only adds lid depth and fit clearances.",
  d_param_chip: "Parametric — change the numbers", d_edited_chip: "Edited by hand — parameters are locked", d_reset: "Back to parametric (discard edits)",
  d_save: "Save to catalogue", d_save_new: "Save as new", d_open_cat: "Catalogue", d_dxf: "DXF", d_svg: "SVG", d_send: "Send to nesting", d_load: "Load a file to edit",
  d_saved: "Saved in the catalogue", d_sent: "Box added to the nesting job", d_flat: "Flat size", d_new: "New box", d_approx: "Structure geometry follows common practice. Check it with your die maker before cutting steel.",
  d_warn_lock: "Changing the numbers will replace your manual edits. Continue?",
  e_edit: "✎ Edit lines", e_done: "✓ Done editing", e_move: "Nodes", e_line: "Line", e_circle: "Circle", e_rect: "Rectangle", e_dim: "Dimension", e_trim: "Trim", e_del: "Delete", e_role: "Set type", e_split: "Split", e_fillet: "Round corner", e_bulge: "Curved side", e_offset: "Offset", e_undo: "Undo", e_redo: "Redo", e_cut: "Cut", e_crease: "Crease", e_perf: "Perf.", e_groove: "Groove", e_tools_lbl: "Tool", e_type_lbl: "Line type", e_type_lbl_role: "Convert to", e_grp_sel: "Select", e_grp_draw: "Draw", e_grp_edit: "Modify", e_grp_annot: "Annotate",
  e_offset_dist: "Distance", e_offset_apply: "✓ Offset", e_offset_inward: "Inward", e_offset_type: "New type", e_offset_hint: "Line selected — this picks up the WHOLE connected run through it (stops at a branch or a dead end), so one click handles a multi-segment corner at once.", e_offset_nochain: "Couldn't trace a line there.", e_offset_degenerate: "That shape can't be offset by that amount — a segment collapsed to zero length. Try a smaller distance.",
  e_hint_move: "Drag a node (corners move together; Alt = one only) or drag a whole LINE to move it (Shift = free direction). Click a line to see and change its length; click a node for exact coordinates.", e_hint_line: "Click the start and the end of the new line (Shift = straight). Esc cancels.",
  e_hint_circle: "Click the centre, then click again to set the radius (shown live). Esc cancels. Switches to Nodes once the circle is placed, so you can select or delete it right away.",
  e_hint_rect: "Click one corner, then the opposite corner (shown live). Esc cancels. Switches to Nodes once it's placed.",
  e_hint_dim: "Click two points (snaps to existing corners) to drop a permanent dimension — keep clicking to add more. Click an existing dimension to type a new value: on a circle's own dimension this resizes the whole circle; elsewhere it moves the end it's attached to. Shift+click an existing dimension to remove it.",
  e_hint_trim: "Click the part of a line you want to remove, up to where it crosses another line.",
  e_hint_del: "Click a closed shape (a circle, an imported outline) to delete the whole thing — it's highlighted in red. On an open line, a click removes just that stretch; Shift+click always removes the whole stroke.", e_hint_role: "First pick the new type in \"Convert to\", on the right (highlighted while this tool is active). Then click a closed shape (a circle, a rectangle) to turn the whole thing into it — it's highlighted. On an open line, a click only changes that one stretch, so a single line can mix types.", e_hint_split: "Click a line to add a node there.",
  e_hint_fillet: "Click a corner (where two straight edges meet) to round it off — type the radius and press Enter.",
  e_hint_bulge: "Click a straight side to turn it into a curve — type the radius and press Enter. The minimum radius (half the side's length) gives an exact semicircle.",
  e_hint_offset: "Click any line — the tool traces the whole connected run through it (stops at a branch or a dead end), type a distance, and a new, exactly parallel line is added alongside it, corners and all. Nothing about the original is touched.",
  e_trim_none: "No crossing found on that line to trim to.",
  e_fillet_radius: "Radius", e_fillet_apply: "✓ Round off", e_fillet_toolarge: "That radius is too large for this corner — the edges aren't long enough. Try a smaller one.", e_fillet_straight: "This corner is a straight line (or a dead end) — there's nothing to round off.", e_fillet_hint: "Corner between two edges. The nearer edge's own length limits how large the radius can be.",
  e_bulge_apply: "✓ Curve it", e_bulge_toosmall: "That radius is too small for this side — the minimum is half its length (an exact semicircle). Try a larger one.", e_bulge_straight: "This side has no length — there's nothing to curve.", e_bulge_concave: "Concave (curves inward)", e_bulge_hint: "Straight side selected. The minimum radius is half its length (an exact semicircle); a larger one gives a shallower curve.",
  e_hint_pan: "Hold Space (or drag with the middle mouse button) to pan the view without leaving this tool.",
  e_sel: "Node", e_len: "Length", e_open_ed: "✎ Edit in the designer", e_ed_on_nodes: "nodes",
  c_title: "Box catalogue", c_search: "Search…", c_empty: "No boxes yet. Design one and save it, or add the starter set.", c_seed: "Add starter boxes", c_open: "Open in designer", c_use: "Use in nesting", c_dup: "Duplicate", c_del: "Delete", c_confirm: "Delete this box?", c_all: "All",
  c_parametric: "parametric", c_custom: "custom / edited", c_copy: "copy", fam_folding: "Folding carton", fam_sleeve: "Sleeves", fam_tray: "Trays & lids", c_size: "flat",
});
Object.assign(I18N.es, {
  home_h: "¿Qué quieres trabajar hoy?", home_sub: "Del diseño de la caja al archivo de suaje — un solo flujo.", home_skip: "No mostrar al iniciar",
  hm_design: "Diseñar una caja", hm_design_d: "Elige una plantilla (tuck-end, fondo automático, bandeja, funda), ajusta medidas y mírala doblarse en 3D.",
  hm_boxes: "Catálogo de cajas", hm_boxes_d: "Tus estructuras guardadas: ábrelas, edítalas, duplícalas o mándalas a nesting.",
  hm_carton: "Nesting de cartón", hm_carton_d: "Sube suajes (PDF/SVG/DXF) y acomódalos en el pliego con los límites de prensa.",
  hm_labels: "Etiquetas", hm_labels_d: "Impresión y corte: matriz de etiquetas por pliego o rollo.",
  hm_parts: "Corte de piezas", hm_parts_d: "MDF, acrílico, madera: piezas simples o importadas, con kerf.",
  hm_stock: "Catálogo de planchas", hm_stock_d: "Tablas con foto, nudos y zonas no útiles; plan de producción y sobrantes.",
  flow_design: "Diseño", flow_catalog: "Catálogo", flow_nest: "Nesting", flow_files: "Archivos", n_boxes: "guardadas", back_home: "Inicio",
  mode_design: "Diseñar caja",
  d_title: "Diseñador de cajas", d_template: "Plantilla", d_name: "Nombre", d_param: "Parámetro", d_inner: "L × A × H son medidas interiores. El espesor del cartón solo suma profundidad a tapas y holguras de ajuste.",
  d_param_chip: "Paramétrica — cambia los números", d_edited_chip: "Editada a mano — parámetros bloqueados", d_reset: "Volver a paramétrica (descartar ediciones)",
  d_save: "Guardar en catálogo", d_save_new: "Guardar como nueva", d_open_cat: "Catálogo", d_dxf: "DXF", d_svg: "SVG", d_send: "Enviar a nesting", d_load: "Cargar un archivo para editar",
  d_saved: "Guardada en el catálogo", d_sent: "Caja agregada al trabajo de nesting", d_flat: "Tamaño plano", d_new: "Nueva caja", d_approx: "La geometría de las estructuras sigue la práctica común. Valídala con tu suajero antes de cortar acero.",
  d_warn_lock: "Cambiar los números reemplazará tus ediciones manuales. ¿Continuar?",
  e_edit: "✎ Editar líneas", e_done: "✓ Terminar edición", e_move: "Nodos", e_line: "Línea", e_circle: "Círculo", e_rect: "Rectángulo", e_dim: "Cota", e_trim: "Recortar", e_del: "Borrar", e_role: "Cambiar tipo", e_split: "Dividir", e_fillet: "Redondear esquina", e_bulge: "Lado curvo", e_offset: "Desfase", e_undo: "Deshacer", e_redo: "Rehacer", e_cut: "Corte", e_crease: "Hendido", e_perf: "Perf.", e_groove: "Zurco", e_tools_lbl: "Herramienta", e_type_lbl: "Tipo de línea", e_type_lbl_role: "Convertir a", e_grp_sel: "Seleccionar", e_grp_draw: "Dibujar", e_grp_edit: "Modificar", e_grp_annot: "Anotar",
  e_offset_dist: "Distancia", e_offset_apply: "✓ Desfasar", e_offset_inward: "Hacia adentro", e_offset_type: "Tipo nuevo", e_offset_hint: "Línea seleccionada — se toma TODO el tramo conectado que pasa por ahí (se detiene en una ramificación o un extremo suelto), así que un clic basta para una esquina de varios segmentos.", e_offset_nochain: "No se pudo seguir una línea ahí.", e_offset_degenerate: "Esa figura no se puede desfasar esa distancia — un segmento colapsaría a longitud cero. Prueba con una distancia menor.",
  e_hint_move: "Arrastra un nodo (las esquinas se mueven juntas; Alt = solo uno) o arrastra una LÍNEA completa para moverla (Shift = dirección libre). Clic en una línea para ver y cambiar su medida; clic en un nodo para coordenadas exactas.", e_hint_line: "Clic en el inicio y en el final de la línea nueva (Shift = recta). Esc cancela.",
  e_hint_circle: "Clic en el centro y clic otra vez para fijar el radio (se ve en vivo). Esc cancela. Al terminar pasa a Nodos, para que puedas seleccionar o borrar el círculo de una vez.",
  e_hint_rect: "Clic en una esquina y clic otra vez en la esquina opuesta (se ve en vivo). Esc cancela. Al terminar pasa a Nodos.",
  e_hint_dim: "Clic en dos puntos (se ajusta a esquinas existentes) para colocar una cota — sigue haciendo clic para agregar más. Clic en una cota ya puesta para escribir un valor nuevo: en la cota de un círculo esto redimensiona el círculo completo; en otros casos mueve el extremo al que está pegada. Shift+clic sobre una cota existente la borra.",
  e_hint_trim: "Clic en la parte de una línea que quieras quitar, hasta donde cruce otra línea.",
  e_hint_del: "Clic en una figura cerrada (un círculo, un contorno importado) para borrarla completa — se resalta en rojo. En una línea abierta, el clic borra solo ese tramo; Shift+clic siempre borra el trazo completo.", e_hint_role: "Primero elige el tipo nuevo en \"Convertir a\", a la derecha (se resalta mientras esta herramienta está activa). Luego clic en una figura cerrada (un círculo, un rectángulo) para convertirla completa — se resalta. En una línea abierta, el clic solo cambia ese tramo, así una misma línea puede mezclar tipos.", e_hint_split: "Clic en una línea para agregar un nodo ahí.",
  e_hint_fillet: "Clic en una esquina (donde se juntan dos bordes rectos) para redondearla — escribe el radio y presiona Enter.",
  e_hint_bulge: "Clic en un lado recto para volverlo curvo — escribe el radio y presiona Enter. El radio mínimo (mitad del largo del lado) da un semicírculo exacto.",
  e_hint_offset: "Clic en cualquier línea — la herramienta sigue todo el tramo conectado que pasa por ahí (se detiene en una ramificación o en un extremo suelto), escribe una distancia, y se agrega una línea nueva, exactamente paralela, con todo y esquinas. El original no se toca.",
  e_trim_none: "No se encontró un cruce en esa línea para recortar.",
  e_fillet_radius: "Radio", e_fillet_apply: "✓ Redondear", e_fillet_toolarge: "Ese radio es demasiado grande para esta esquina — los bordes no son lo bastante largos. Prueba con uno más chico.", e_fillet_straight: "Esta esquina es una línea recta (o una punta suelta) — no hay nada que redondear.", e_fillet_hint: "Esquina entre dos bordes. El borde más corto limita qué tan grande puede ser el radio.",
  e_bulge_apply: "✓ Curvar", e_bulge_toosmall: "Ese radio es demasiado chico para este lado — el mínimo es la mitad de su largo (da un semicírculo exacto). Prueba con uno más grande.", e_bulge_straight: "Este lado no tiene largo — no hay nada que curvar.", e_bulge_concave: "Cóncavo (curva hacia adentro)", e_bulge_hint: "Lado recto seleccionado. El radio mínimo es la mitad de su largo (semicírculo exacto); uno mayor da una curva más suave.",
  e_hint_pan: "Mantén presionada la barra espaciadora (o arrastra con el botón central del mouse) para mover la vista sin salir de esta herramienta.",
  e_sel: "Nodo", e_len: "Largo", e_open_ed: "✎ Editar en el diseñador", e_ed_on_nodes: "nodos",
  c_title: "Catálogo de cajas", c_search: "Buscar…", c_empty: "Aún no hay cajas. Diseña una y guárdala, o agrega el set inicial.", c_seed: "Agregar cajas de ejemplo", c_open: "Abrir en el diseñador", c_use: "Usar en nesting", c_dup: "Duplicar", c_del: "Eliminar", c_confirm: "¿Eliminar esta caja?", c_all: "Todas",
  c_parametric: "paramétrica", c_custom: "personalizada / editada", c_copy: "copia", fam_folding: "Plegadiza", fam_sleeve: "Fundas", fam_tray: "Bandejas y tapas", c_size: "plano",
});
Object.assign(I18N.en, {
  s_designs_labels: "Labels", drop1_labels: "Drop the label die here", drop2_labels: "SVG, PDF, AI or DXF — or add a shape below",
  s_designs_parts: "Parts to cut", drop1_parts: "Drop the part outlines here", drop2_parts: "DXF, SVG or PDF — or add a shape below",
  s_sheet_labels: "Sheet or roll", sg_hint_labels: "Grain of the stock the labels are printed on.", empty1_labels: "Add a label die or a shape to begin", empty2_labels: "Drop a die file or add a rectangle / circle on the left, set the sheet size and press Calculate.", x_dxf_labels: "DXF (die cutter)",
  s_sheet_parts: "Board / sheet", sg_hint_parts: "Grain or fibre direction of the board (wood grain, brushed finish).", empty1_parts: "Add parts to begin", empty2_parts: "Add shapes or drop outlines on the left, choose the board and press Calculate.", x_dxf_parts: "DXF (CNC / laser)",
  tag_carton: "Folding carton die nesting", tag_labels: "Labels — print and cut", tag_parts: "Part cutting — MDF, acrylic, wood", tag_design: "Structural box design", seeding: "Preparing the catalogue with starter boxes…"
});
Object.assign(I18N.es, {
  s_designs_labels: "Etiquetas", drop1_labels: "Suelta aquí el troquel de la etiqueta", drop2_labels: "SVG, PDF, AI o DXF — o agrega una forma abajo",
  s_designs_parts: "Piezas a cortar", drop1_parts: "Suelta aquí los contornos de las piezas", drop2_parts: "DXF, SVG o PDF — o agrega una forma abajo",
  s_sheet_labels: "Pliego o rollo", sg_hint_labels: "Fibra del material en el que se imprimen las etiquetas.", empty1_labels: "Agrega un troquel de etiqueta o una forma para comenzar", empty2_labels: "Suelta un archivo de troquel o agrega un rectángulo / círculo a la izquierda, define el tamaño del pliego y presiona Calcular.", x_dxf_labels: "DXF (troquel)",
  s_sheet_parts: "Tablero / lámina", sg_hint_parts: "Veta o dirección de la fibra del tablero (veta de la madera, acabado cepillado).", empty1_parts: "Agrega piezas para comenzar", empty2_parts: "Agrega formas o suelta contornos a la izquierda, elige el tablero y presiona Calcular.", x_dxf_parts: "DXF (CNC / láser)",
  tag_carton: "Nesting de suajes para cartón plegadizo", tag_labels: "Etiquetas — impresión y corte", tag_parts: "Corte de piezas — MDF, acrílico y madera", tag_design: "Diseño estructural de cajas", seeding: "Preparando el catálogo con cajas de ejemplo…"
});
Object.assign(I18N.en, { d_board: "Board / material", d_caliper: "Caliper (pt)", d_mm: "mm", d_custom: "Custom", d_board_hint: "Caliper is measured in points (1 pt = 0.001 in = 0.0254 mm). It sets lid depth, fit clearances and the 3D thickness.", coll_ok: "✓ No collisions between panels", coll_bad: "⚠ Panels overlap" });
Object.assign(I18N.es, { d_board: "Cartulina / material", d_caliper: "Calibre (pt)", d_mm: "mm", d_custom: "Personalizado", d_board_hint: "El calibre se mide en puntos (1 pt = 0.001 in = 0.0254 mm). Define la profundidad de tapa, las holguras y el grosor en 3D.", coll_ok: "✓ Sin colisiones entre paneles", coll_bad: "⚠ Hay paneles que se cruzan" });
const BOARDS = [["SBS 10 pt", 10], ["SBS 12 pt", 12], ["SBS 14 pt", 14], ["SBS 16 pt", 16], ["SBS 18 pt", 18], ["SBS 20 pt", 20], ["SBS 24 pt", 24], ["Microcorrugado F (0.8 mm)", 0.8 / 0.0254], ["Microcorrugado E (1.5 mm)", 1.5 / 0.0254], ["Corrugado B (3 mm)", 3 / 0.0254]];
const PT = 0.0254, nearBoard = t_ => { const b = BOARDS.find(x => Math.abs(x[1] * PT - t_) < 0.004); return b ? b[0] : ""; };
const jpost = (url, body) => api(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

/* ------------------------------------------------------------------ state */
const ST = { box: null, idx: -1, seq: 0, tpl: [], ed: { on: false, seg: null, tool: "move", role: "crease", hist: [], fut: [], sel: null, hov: null, drag: null, pend: null, space: false, selDim: null, selRel: null, relType: "parallel", relPicks: [] } };
const FAM_LBL = { folding: "fam_folding", sleeve: "fam_sleeve", tray: "fam_tray" };
const ROLE_COL = { cut: "#e60000", crease: "#0057ff", perf: "#00a0a0", groove: "#9333ea", bleed: "#2f9e44" };
const tplName = k => { const x = ST.tpl.find(q => q.key === k); return x ? x[lang] || x.en : k; };
const sdesign = () => state.designs[ST.idx];
const bboxPaths = P => { let a = [1e18, 1e18, -1e18, -1e18]; P.forEach(p => p.pts.forEach(([x, y]) => { a[0] = Math.min(a[0], x); a[1] = Math.min(a[1], y); a[2] = Math.max(a[2], x); a[3] = Math.max(a[3], y); })); return a; };

/* ------------------------------------------------------------------ modes: add "design" */
renderModeSeg = function () {
  $("modeSeg").innerHTML = ["design", "carton", "labels", "parts"].map(m => `<button data-m="${m}" class="${state.mode === m ? "on" : ""}">${esc(t("mode_" + m))}</button>`).join("");
  $("modeSeg").querySelectorAll("button").forEach(b => b.onclick = () => setMode(b.dataset.m, true));
};
const _setMode = setMode;
setMode = function (m, applyDefaults) {
  if (state.mode === "design" && m !== "design") { endEdit(); }
  if (m === "design") {
    state.mode = "design"; localStorage.setItem("nestbox2.mode", "design"); document.body.dataset.mode = "design";
    renderModeSeg(); renderDesigner(); enterDesign(); return;
  }
  _setMode(m, applyDefaults); $("tabSheet").style.display = "";
};
const _applyLang2 = applyLang;
applyLang = function () { _applyLang2(); renderModeSeg(); renderDesigner(); renderHome(); $("mBoxes").classList.contains("on") && renderCatalog(); if (document.querySelector(".edtools")) renderEdTools(); };

async function enterDesign() {
  if (!ST.tpl.length) { try { ST.tpl = await api("/api/box/templates"); } catch (e) { toast(e.message, true); return; } }
  $("tabSheet").style.display = "none";
  let d = state.designs.find(x => x.studio);
  if (!d && !ST.box) { await newBox("tuck_end"); return; }
  if (d) { ST.idx = state.designs.indexOf(d); state.dieIdx = ST.idx; }
  state.layout = null; renderDesigns(); renderDesigner(); setTab("die"); setExports(); renderResults();
}
async function newBox(tpl) {
  endEdit();
  const info = ST.tpl.find(x => x.key === tpl) || ST.tpl[0]; const params = {}; info.params.forEach(p => params[p.k] = p.default);
  ST.keep = null; ST.box = { name: info[lang] || info.en, template: info.key, params, paths: [], dims: [], pins: [], constraints: [], id: null, edited: false };
  const old = state.designs.findIndex(x => x.studio); if (old >= 0) state.designs.splice(old, 1);
  ST.idx = -1; await regen(true);
}
let regenT = 0;
function regenSoon() { clearTimeout(regenT); regenT = setTimeout(() => regen(false), 220); }
async function regen(first) {
  const b = ST.box; if (!b || !b.template || b.edited) return; const seq = ++ST.seq;
  try {
    const r = await jpost("/api/box/generate", { template: b.template, params: b.params, name: b.name });
    if (seq !== ST.seq) return; b.params = r.params; b.hints = r.hints || []; applyDie(r.dieline, r.paths, first);
  } catch (e) { toast(e.message, true); }
}
function applyDie(die, paths, first) {
  const keepView = ST.ed.on && state.tab === "die" && V().init ? Object.assign({}, V()) : null;   // editing: never move the view
  try { return applyDie0(die, paths, first); } finally { if (keepView) { Object.assign(V(), keepView); render(); } }
}
function applyDie0(die, paths, first) {
  const b = ST.box; if (paths) b.paths = paths;
  let d = ST.idx >= 0 ? state.designs[ST.idx] : null;
  if (!d) {
    if (state.designs.length >= 6) { toast(t("max_designs"), true); return; }
    d = mkDesign(die); if (ST.keep) { Object.assign(d, ST.keep); ST.keep = null; } d.studio = true; d.box_id = b.id || d.box_id; state.designs.push(d); ST.idx = state.designs.length - 1; first = true;
  } else { d.die = die; d.fold = null; d.foldKey = ""; }
  state.dieIdx = ST.idx; snapCache.key = ""; state.layout = null;
  renderDesigns(); renderDSel(); renderDesigner(true); ensureFold(ST.idx, true);
  if (state.tab !== "die" && state.tab !== "3d") setTab("die");
  else if (first || !V().init || V().fitted) { state.views.die.init = false; fit(); } else render();
  if (state.tab === "3d") load3D();
  setExports();
}

/* ------------------------------------------------------------------ designer card */
$("modeSeg").insertAdjacentHTML("afterend", `<section class="card" id="cardDesigner"><div id="dsgn"></div></section>`);
function renderDesigner(keepFocus) {
  const box = $("dsgn"); if (!box) return;
  if (document.body.dataset.mode !== "design") { box.innerHTML = ""; return; }
  const b = ST.box; if (!b) { box.innerHTML = `<div class="hint">…</div>`; return; }
  if (keepFocus && box.contains(document.activeElement) && document.activeElement.tagName === "INPUT") { updateDesignerInfo(); return; }
  const info = ST.tpl.find(x => x.key === b.template);
  const d = sdesign(), sz = d ? d.die.size_mm : null;
  const fams = [...new Set(ST.tpl.map(x => x.family))];
  box.innerHTML = `<h2><span data-t="d_title">${esc(t("d_title"))}</span></h2>
    <label class="f"><span class="lt">${esc(t("d_template"))}</span><select id="dTpl">${fams.map(f => `<optgroup label="${esc(t(FAM_LBL[f]))}">${ST.tpl.filter(x => x.family === f).map(x => `<option value="${x.key}" ${x.key === b.template ? "selected" : ""}>${esc(x[lang] || x.en)}</option>`).join("")}</optgroup>`).join("")}${b.template ? "" : `<option value="" selected>— ${esc(t("c_custom"))} —</option>`}</select></label>
    <label class="f"><span class="lt">${esc(t("d_name"))}</span><input type="text" id="dName" value="${esc(b.name)}"></label>
    <div class="dchip ${b.edited || !b.template ? "ed" : ""}">${esc(b.edited || !b.template ? t("d_edited_chip") : t("d_param_chip"))}${b.edited && b.template ? `<button class="btn sm" id="dReset">${esc(t("d_reset"))}</button>` : ""}</div>
    ${info ? `<div class="pgrid">${info.params.map(p => p.k === "t" ? `<div class="boardrow" style="grid-column:1/-1"><label class="f"><span class="lt">${esc(t("d_board"))}</span><select id="dBoard" ${b.edited ? "disabled" : ""}>${BOARDS.map(x => `<option value="${x[0]}" ${nearBoard(b.params.t) === x[0] ? "selected" : ""}>${esc(x[0])}</option>`).join("")}<option value="" ${nearBoard(b.params.t) ? "" : "selected"}>${esc(t("d_custom"))}</option></select></label>
      <label class="f"><span class="lt">${esc(t("d_caliper"))}</span><input type="number" id="dPt" step="0.5" min="2" value="${(b.params.t / PT).toFixed(1)}" ${b.edited ? "disabled" : ""}></label>
      <label class="f"><span class="lt">${esc(t("d_mm"))}</span><input type="number" data-p="t" min="${p.min}" max="${p.max}" step="0.01" value="${b.params.t}" ${b.edited ? "disabled" : ""}></label></div><div class="hint" style="grid-column:1/-1">${esc(t("d_board_hint"))}</div>` : p.kind === "bool"
      ? `<label class="chk" style="grid-column:1/-1"><input type="checkbox" data-p="${p.k}" ${b.params[p.k] ? "checked" : ""} ${b.edited ? "disabled" : ""}><span>${esc(p[lang] || p.en)}</span></label>`
      : `<label class="f"><span class="lt">${esc(p[lang] || p.en)}</span><input type="number" data-p="${p.k}" min="${p.min}" max="${p.max}" step="${p.step}" value="${b.params[p.k]}" ${b.edited ? "disabled" : ""}></label>`).join("")}</div>
    <div class="hint">${esc(t("d_inner"))}</div>` : ""}
    <div class="dflat" id="dFlat"></div>
    <div id="dWarn"></div><div id="dGlue"></div>
    <div class="row"><button class="btn pri" id="dSave" style="flex:1">${esc(t("d_save"))}</button>${b.id ? `<button class="btn" id="dSaveNew">${esc(t("d_save_new"))}</button>` : ""}</div>
    <div class="row"><button class="btn" id="dCat" style="flex:1">${esc(t("d_open_cat"))}</button><button class="btn" id="dNew">${esc(t("d_new"))}</button></div>
    <div class="row"><a class="btn sm" id="dDxf">${esc(t("d_dxf"))}</a><a class="btn sm" id="dSvg">${esc(t("d_svg"))}</a><button class="btn sm" id="dLoad">${esc(t("d_load"))}</button><input type="file" id="dFile" accept=".svg,.pdf,.ai,.dxf" hidden></div>
    <button class="btn pri" id="dSend" style="width:100%;margin-top:6px">${esc(t("d_send"))}</button>
    <div class="hint" style="margin-top:6px">${esc(t("d_approx"))}</div>`;
  updateDesignerInfo();
  $("dTpl").onchange = async e => { if (!e.target.value) return; if (b.edited && !confirm(t("d_warn_lock"))) { renderDesigner(); return; } const keep = b.name, was = b.template; await newBox(e.target.value); if (keep && keep !== tplName(was)) { ST.box.name = keep; } renderDesigner(); };
  $("dName").oninput = e => { b.name = e.target.value; const d_ = sdesign(); if (d_) d_.die.name = b.name; };
  box.querySelectorAll("[data-p]").forEach(el => el.oninput = el.onchange = () => { b.params[el.dataset.p] = el.type === "checkbox" ? (el.checked ? 1 : 0) : (parseFloat(el.value) || 0); regenSoon(); });
  if ($("dBoard")) {
    const sync = (tv, from) => { b.params.t = Math.min(6, Math.max(0.1, tv)); if (from !== "pt") $("dPt").value = (b.params.t / PT).toFixed(1); if (from !== "mm") box.querySelector("[data-p=t]").value = +b.params.t.toFixed(3); if (from !== "sel") $("dBoard").value = nearBoard(b.params.t); regenSoon(); };
    $("dBoard").onchange = e => { const x = BOARDS.find(q => q[0] === e.target.value); if (x) sync(x[1] * PT, "sel"); };
    $("dPt").oninput = e => { const v = parseFloat(e.target.value); if (v > 0) sync(v * PT, "pt"); };
    box.querySelector("[data-p=t]").addEventListener("input", e => { const v = parseFloat(e.target.value); if (v > 0) { $("dPt").value = (v / PT).toFixed(1); $("dBoard").value = nearBoard(v); } });
  }
  if ($("dReset")) $("dReset").onclick = () => { b.edited = false; endEdit(); regen(true); renderDesigner(); };
  $("dSave").onclick = () => saveBox(false); if ($("dSaveNew")) $("dSaveNew").onclick = () => saveBox(true);
  $("dCat").onclick = openCatalog; $("dNew").onclick = () => newBox(b.template || "tuck_end").then(() => renderDesigner());
  const dl = () => { const d_ = sdesign(); return d_ ? d_.die.id : ""; };
  $("dDxf").onclick = () => { if (dl()) location.href = `/api/dielines/${dl()}/export/dxf`; }; $("dSvg").onclick = () => { if (dl()) location.href = `/api/dielines/${dl()}/export/svg`; };
  $("dLoad").onclick = () => $("dFile").click();
  $("dFile").onchange = async e => { const f = e.target.files[0]; e.target.value = ""; if (!f) return; try { const fd = new FormData(); fd.append("file", f); const die = await api("/api/upload", { method: "POST", body: fd }); const paths = await api(`/api/dielines/${die.id}/paths`); loadIntoDesigner({ name: die.name, template: "", params: {}, paths }); } catch (er) { toast(er.message, true); } };
  $("dSend").onclick = sendToNesting;
}
function updateDesignerInfo() {
  const d = sdesign(); const f = $("dFlat"); if (!f || !d) return;
  f.innerHTML = `${esc(t("d_flat"))}: <b>${fmt(d.die.size_mm[0])} × ${fmt(d.die.size_mm[1])} mm</b>`;
  $("dWarn").innerHTML = (d.die.warnings || []).map(w => `<div class="warn">${esc(w)}</div>`).join("");
  paintDGlue(d); const i = state.designs.indexOf(d); if (i >= 0) ensureFold(i).then(() => paintDGlue(d));
}
/* glue flap selector inside the designer: the automatic choice can be wrong for unusual dielines */
function paintDGlue(d) {
  const e = $("dGlue"); if (!e || sdesign() !== d) return; const i = state.designs.indexOf(d), f = d.fold, P = f && f.panels ? f.panels : [];
  if (!P.length) { e.innerHTML = f && f.warnings && f.warnings.length ? `<div class="warn">${esc(t("no_panels"))}</div>` : ""; return; }
  const opts = [`<option value="auto" ${d.glue_flap === "auto" ? "selected" : ""}>${esc(t("gf_auto"))}${f.glue != null && d.glue_flap === "auto" ? " → " + esc(P[f.glue].name) : ""}</option>`, `<option value="none" ${d.glue_flap === "none" ? "selected" : ""}>${esc(t("gf_none"))}</option>`]
    .concat(P.map(p => `<option value="${p.id}" ${String(d.glue_flap) === String(p.id) ? "selected" : ""}>${esc(p.name)} (${Math.round(p.area)} mm²)</option>`)).join("");
  e.innerHTML = `<label class="f" style="margin-top:6px"><span class="lt">${esc(t("glue_flap"))}</span><select id="dGlueSel">${opts}</select></label>`;
  $("dGlueSel").onchange = ev => { d.glue_flap = ev.target.value; d.foldKey = ""; ensureFold(i, true).then(() => { paintDGlue(d); render(); if (state.tab === "3d") load3D(); }); };
}
async function loadIntoDesigner(rec) {
  endEdit(); ST.keep = rec.keep || null; /* settings of the nesting design (quantity, grain, glue grooves, calibre…) to hand back to the design the designer creates */ ST.tpl.length || (ST.tpl = await api("/api/box/templates"));
  if (document.body.dataset.mode !== "design") { state.mode = "design"; localStorage.setItem("nestbox2.mode", "design"); document.body.dataset.mode = "design"; $("tabSheet").style.display = "none"; renderModeSeg(); }
  const old = state.designs.findIndex(x => x.studio); if (old >= 0) state.designs.splice(old, 1); ST.idx = -1;
  ST.box = { name: rec.name, template: rec.template || "", params: rec.params || {}, paths: rec.paths, dims: rec.dims || [], pins: rec.pins || [], constraints: rec.constraints || [], id: rec.id || null, edited: !!(rec.edited) || !rec.template };
  if (rec.template && rec.params && !rec.edited && rec.paramOnly) { ST.box.edited = false; }
  const r = await jpost("/api/box/from_paths", { name: rec.name, paths: rec.paths }); applyDie(r.dieline, r.paths, true);
  renderDesigner();
}
async function saveBox(asNew) {
  const b = ST.box; if (!b) return; endEdit();
  const payload = { name: b.name || "box", template: b.edited ? "" : b.template, params: b.edited ? {} : b.params, paths: b.paths, dims: b.dims || [], pins: b.pins || [], constraints: b.constraints || [] };
  try {
    const r = !asNew && b.id ? await api(`/api/boxes/${b.id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }) : await jpost("/api/boxes", payload);
    b.id = r.id; const d = sdesign(); if (d) d.box_id = r.id; toast(t("d_saved")); renderDesigner();
  } catch (e) { toast(e.message, true); }
}
function sendToNesting() {
  const d = sdesign(); if (!d) return; endEdit(); d.studio = false; if (ST.box) ST.box.id = ST.box.id;
  ST.idx = -1; ST.box = null;
  setMode("carton", false); toast(t("d_sent")); state.dieIdx = state.designs.indexOf(d); renderDesigns(); setTab("sheet"); inputChanged(); updateGoHint();
}

/* ------------------------------------------------------------------ box catalogue */
document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mBoxes"><div class="mbox wide" style="height:90vh"><div class="mh"><h3 id="cTitle"></h3><input type="text" id="cSearch"><button class="btn sm" id="cSeed"></button><button class="btn sm" data-close id="cClose"></button></div><div class="cbar" id="cFam"></div><div class="cgrid" id="cGrid"></div></div></div>`);
let catFam = "";
async function openCatalog() { $("mBoxes").classList.add("on"); await renderCatalog(true); }
$("cClose").onclick = () => { $("mBoxes").classList.remove("on"); refreshHomeCount(); };
$("cSearch").oninput = () => renderCatalog();
$("cSeed").onclick = async () => {
  if (!ST.tpl.length) ST.tpl = await api("/api/box/templates");
  const seeds = [["tuck_end", "Tuck-end 60×40×120", { L: 60, W: 40, H: 120 }], ["tuck_end", "Tuck-end 100×60×150 (invertida)", { L: 100, W: 60, H: 150, reverse: 1 }], ["tuck_end", "Tuck-end 50×30×90", { L: 50, W: 30, H: 90 }],
    ["auto_bottom", "Fondo automático 120×80×200", { L: 120, W: 80, H: 200 }], ["sleeve", "Funda 90×60×40", { L: 90, W: 60, H: 40 }], ["tray", "Bandeja 200×150×40", { L: 200, W: 150, H: 40 }], ["tray_lid", "Tapa para bandeja 200×150×40", { L: 200, W: 150, H: 40 }]];
  for (const [tp, name, pr] of seeds) { const r = await jpost("/api/box/generate", { template: tp, params: pr, name }); await jpost("/api/boxes", { name, template: tp, params: r.params, paths: r.paths }); }
  renderCatalog();
};
async function renderCatalog(reset) {
  $("cTitle").textContent = t("c_title"); $("cSearch").placeholder = t("c_search"); $("cSeed").textContent = t("c_seed"); $("cClose").textContent = t("close");
  let list = []; try { list = await api("/api/boxes"); } catch (e) { toast(e.message, true); }
  const q = ($("cSearch").value || "").toLowerCase(), famOf = b => (ST.tpl.find(x => x.key === b.template) || {}).family || "custom";
  const fams = ["", "folding", "sleeve", "tray", "custom"];
  $("cFam").innerHTML = fams.map(f => `<button class="ib ${catFam === f ? "on" : ""}" data-f="${f}">${esc(f === "" ? t("c_all") : f === "custom" ? t("c_custom") : t(FAM_LBL[f]))}</button>`).join("");
  $("cFam").querySelectorAll("button").forEach(b => b.onclick = () => { catFam = b.dataset.f; renderCatalog(); });
  list = list.filter(b => (!q || b.name.toLowerCase().includes(q)) && (!catFam || famOf(b) === catFam));
  $("cGrid").innerHTML = list.length ? list.map(b => `<div class="ccard" data-id="${b.id}"><img src="/api/boxes/${b.id}/thumb?v=${Math.round(b.updated || 0)}" alt=""><b>${esc(b.name)}</b>
      <small>${b.template ? esc(tplName(b.template)) + " · " + esc(t("c_parametric")) : esc(t("c_custom"))}</small>${b.size ? `<small>${esc(t("c_size"))}: ${fmt(b.size[0])} × ${fmt(b.size[1])} mm</small>` : ""}
      <div class="crow"><button class="btn sm pri" data-a="open">${esc(t("c_open"))}</button><button class="btn sm" data-a="use">${esc(t("c_use"))}</button><button class="btn sm" data-a="dup">${esc(t("c_dup"))}</button><button class="btn sm" data-a="del" style="color:var(--bad)">${esc(t("c_del"))}</button></div></div>`).join("")
    : `<div class="hint" style="padding:20px">${esc(t("c_empty"))}</div>`;
  $("cGrid").querySelectorAll(".ccard").forEach(card => card.querySelectorAll("[data-a]").forEach(btn => btn.onclick = async () => {
    const id = card.dataset.id, a = btn.dataset.a;
    try {
      if (a === "del") { if (!confirm(t("c_confirm"))) return; await api(`/api/boxes/${id}`, { method: "DELETE" }); renderCatalog(); return; }
      if (a === "dup") { const full = await api(`/api/boxes/${id}/use`, { method: "POST" }); const src = (await api("/api/boxes")).find(x => x.id === id); await jpost("/api/boxes", { name: src.name + " (" + t("c_copy") + ")", template: src.template, params: src.params, paths: full.paths, dims: full.dims || [], pins: full.pins || [], constraints: full.constraints || [] }); renderCatalog(); return; }
      const full = await api(`/api/boxes/${id}/use`, { method: "POST" }), src = (await api("/api/boxes")).find(x => x.id === id);
      if (a === "open") { $("mBoxes").classList.remove("on"); hideHome(); await loadIntoDesigner({ id, name: src.name, template: src.template, params: src.params, paths: full.paths, dims: full.dims, edited: false }); if (src.template) { ST.box.edited = false; await regen(true); renderDesigner(); } }
      if (a === "use") {
        if (state.designs.length >= 6) { toast(t("max_designs"), true); return; }
        const d = mkDesign(full.dieline); d.box_id = id; state.designs.push(d); $("mBoxes").classList.remove("on"); hideHome();
        if (state.mode === "design") setMode("carton", true); state.dieIdx = state.designs.length - 1; state.layout = null; renderDesigns(); renderDSel(); setTab("sheet"); inputChanged(); updateGoHint(); toast(t("d_sent"));
      }
    } catch (e) { toast(e.message, true); }
  }));
}
$("cGrid").addEventListener("dblclick", () => {});

/* ------------------------------------------------------------------ "edit in designer" button on loaded designs */
const _afterDesigns = afterDesigns;
afterDesigns = function () {
  _afterDesigns();
  document.querySelectorAll(".dcard[data-i]:not([data-shape])").forEach(card => {
    if (card.querySelector("[data-edit]")) return; const i = +card.dataset.i, v = card.querySelector("[data-view]"); if (!v) return;
    v.insertAdjacentHTML("afterend", ` <button class="btn sm" data-edit style="margin-top:6px">${esc(t("e_open_ed"))}</button>`);
    card.querySelector("[data-edit]").onclick = async () => {
      const d = state.designs[i]; try {
        const paths = await api(`/api/dielines/${d.die.id}/paths`); const keep = {}; Object.keys(d).forEach(k => { if (k !== "die" && k !== "fold" && k !== "foldKey" && k !== "studio") keep[k] = d[k]; }); state.designs.splice(i, 1); state.layout = null; ST.idx = -1;
        const old = state.designs.findIndex(x => x.studio); if (old >= 0) state.designs.splice(old, 1);
        await loadIntoDesigner({ name: d.die.name, template: "", params: {}, paths, id: d.box_id, keep });
      } catch (e) { toast(e.message, true); }
    };
  });
};

/* ------------------------------------------------------------------ vector editor */
Object.assign(I18N.es, { e_seg: "Línea", e_len: "Largo", e_ang: "Ángulo", e_shift: "Mover", e_fix: "Fijo", e_fixA: "extremo A", e_fixC: "centro", e_fixB: "extremo B", e_up: "arriba/derecha (+)", e_below: "dist. abajo", e_above: "dist. arriba", e_left: "dist. izq.", e_right: "dist. der.", e_rad: "Radio", e_pin: "📌 Fijar", e_unpin: "📌 Desfijar", e_pinned: "Este nodo está fijado — desfíjalo para moverlo", e_dimline: "📏 Cota", e_dimline_hint: "Pone una cota con el largo de esta línea, sin tener que clicar cada nodo", e_cancel: "✕ Cancelar", e_cancel_hint: "Descarta todos los cambios de esta edición y regresa a como estaba antes", e_confirm_cancel: "¿Descartar todos los cambios hechos en esta edición? No se puede deshacer.",
  e_rel: "Relación", e_rel_parallel: "Paralelo", e_rel_perp: "Perpendicular", e_rel_tangent: "Tangente", e_rel_concentric: "Concéntrico", e_rel_equal: "Igual", e_rel_symmetric: "Simétrico",
  e_hint_rel_parallel: "Clic en dos líneas: la segunda gira para quedar paralela a la primera, y se mantiene así aunque muevas cualquiera de las dos después.",
  e_hint_rel_perp: "Clic en dos líneas: la segunda gira a 90° de la primera, y se mantiene perpendicular aunque muevas cualquiera de las dos.",
  e_hint_rel_tangent: "Clic en una línea y un círculo (o en dos círculos): se ajustan para quedar tangentes, y se mantienen así después.",
  e_hint_rel_concentric: "Clic en dos círculos: el segundo se mueve para compartir el centro del primero, y lo sigue si éste se mueve.",
  e_hint_rel_equal: "Clic en dos líneas (o dos círculos): el segundo se ajusta para medir lo mismo que el primero, y lo sigue si éste cambia.",
  e_hint_rel_symmetric: "Clic en dos nodos y luego en la línea que es el eje: el segundo nodo se vuelve el espejo del primero respecto a ese eje.",
  e_hint_rel: "Relación geométrica (paralelo, perpendicular, tangente, concéntrico, igual, simétrico)",
  e_rel_progress: "({n}/{need})", e_rel_pick_invalid: "Eso no es válido para esta relación — revisa el tipo seleccionado." });
Object.assign(I18N.en, { e_seg: "Line", e_len: "Length", e_ang: "Angle", e_shift: "Move", e_fix: "Keep fixed", e_fixA: "end A", e_fixC: "centre", e_fixB: "end B", e_up: "up/right (+)", e_below: "dist. below", e_above: "dist. above", e_left: "dist. left", e_right: "dist. right", e_rad: "Radius", e_pin: "📌 Pin", e_unpin: "📌 Unpin", e_pinned: "This node is pinned — unpin it to move it", e_dimline: "📏 Dimension", e_dimline_hint: "Places a dimension for this line's length, without clicking each node", e_cancel: "✕ Cancel", e_cancel_hint: "Discard every change made in this editing session and go back to how it was before", e_confirm_cancel: "Discard all changes made in this edit? This can't be undone.",
  e_rel: "Relation", e_rel_parallel: "Parallel", e_rel_perp: "Perpendicular", e_rel_tangent: "Tangent", e_rel_concentric: "Concentric", e_rel_equal: "Equal", e_rel_symmetric: "Symmetric",
  e_hint_rel_parallel: "Click two lines: the second rotates to match the first's angle, and stays parallel even if you move either one afterwards.",
  e_hint_rel_perp: "Click two lines: the second rotates to 90° from the first, and stays perpendicular even if you move either one.",
  e_hint_rel_tangent: "Click a line and a circle (or two circles): they adjust to touch tangentially, and stay that way afterwards.",
  e_hint_rel_concentric: "Click two circles: the second moves to share the first one's centre, and follows it if it moves.",
  e_hint_rel_equal: "Click two lines (or two circles): the second adjusts to match the first's length/radius, and follows it if it changes.",
  e_hint_rel_symmetric: "Click two nodes, then the line that is the mirror axis: the second node becomes the mirror image of the first across it.",
  e_hint_rel: "Geometric relation (parallel, perpendicular, tangent, concentric, equal, symmetric)",
  e_rel_progress: "({n}/{need})", e_rel_pick_invalid: "That's not valid for this relation — check the selected type." });
const E = ST.ed;
/* the "start editing" button stays inline with Seleccionar/Medir in the main toolbar; the full
   tool set only appears, as its own banded sub-toolbar under it, once editing is on — so the two
   don't compete for space and pile up into one unreadable row. */
const edEntry = document.createElement("button"); edEntry.type = "button"; edEntry.className = "ib"; edEntry.id = "edOn";
$("toolMeas").insertAdjacentElement("afterend", edEntry);
const edBar = document.createElement("div"); edBar.className = "edtoolbar";
$("cw").insertAdjacentElement("beforebegin", edBar);
const EL = document.createElement("div"); EL.className = "edtools"; edBar.appendChild(EL);
/* small line-art icons, SolidWorks-sketch-toolbar style — stroke=currentColor so they pick up the
   button's own text colour (muted normally, accent when the tool is active). */
const ED_ICON = {
  move: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M8 1.5v4M8 10.5v4M1.5 8h4M10.5 8h4"/><rect x="6.3" y="6.3" width="3.4" height="3.4"/></svg>`,
  line: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="3" cy="13" r="1.3" fill="currentColor" stroke="none"/><line x1="3" y1="13" x2="13" y2="3"/><circle cx="13" cy="3" r="1.3" fill="currentColor" stroke="none"/></svg>`,
  circle: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4"><circle cx="8" cy="8" r="5.3"/><circle cx="8" cy="8" r="1" fill="currentColor" stroke="none"/></svg>`,
  rect: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2.5" y="4" width="11" height="8" rx=".3"/></svg>`,
  dim: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3"><line x1="2.5" y1="4" x2="2.5" y2="12"/><line x1="13.5" y1="4" x2="13.5" y2="12"/><line x1="2.5" y1="8" x2="13.5" y2="8"/><path d="M2.5 8l2.6-1.4v2.8z" fill="currentColor" stroke="none"/><path d="M13.5 8l-2.6-1.4v2.8z" fill="currentColor" stroke="none"/></svg>`,
  trim: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3"><circle cx="4" cy="4" r="1.6"/><circle cx="4" cy="12" r="1.6"/><line x1="5.2" y1="5.2" x2="13" y2="13"/><line x1="5.2" y1="10.8" x2="13" y2="3"/></svg>`,
  split: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="2" y1="8" x2="14" y2="8"/><circle cx="8" cy="8" r="1.8" fill="#fff" stroke="currentColor"/></svg>`,
  role: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><line x1="2" y1="5" x2="14" y2="5"/><line x1="2" y1="11" x2="6" y2="11" stroke-dasharray="2 2"/><line x1="8" y1="11" x2="14" y2="11" stroke-dasharray="2 2"/></svg>`,
  del: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M3 4.5h10M6 4.5V3a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v1.5M4.5 4.5l.6 9a1 1 0 0 0 1 .9h3.8a1 1 0 0 0 1-.9l.6-9"/></svg>`,
  rel: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4"><line x1="2" y1="3" x2="2" y2="13"/><line x1="6" y1="3" x2="6" y2="13"/><line x1="10" y1="4" x2="14" y2="12"/></svg>`,
  fillet: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 12V7a5 5 0 0 1 5-5h5"/></svg>`,
  bulge: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2.5 4.5h3M10.5 4.5h3M2.5 4.5v7M13.5 4.5v7M2.5 11.5h3M10.5 11.5h3"/><path d="M5.5 4.5a4 4 0 0 1 5 0"/></svg>`,
  offset: `<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M2 11 7 4h5"/><path d="M4.3 13 9 6h3" stroke-dasharray="2.4 1.8"/></svg>`,
};
/* while placing or editing geometry (anything but Nodes) the pointer becomes a drafting crosshair,
   like the pencil/cross cursor in SolidWorks or AutoCAD, so it's obvious a click will place or
   affect something rather than just select it. */
function updateEdCursor() { if (svg) svg.style.cursor = (!E.on || E.space || E.tool === "move") ? "" : "crosshair"; }   /* "" falls back to the default grab/grabbing pair from CSS */
/* Space is a universal "pan the view" override, the same way it works in most drawing/CAD apps —
   it works no matter which tool is active, unlike the tool-specific clicks below, so there's always
   a way to just look around without losing your place mid-drawing. (Dragging with the middle mouse
   button already works for this too, further down, since those clicks never reach the tools at all.) */
document.addEventListener("keydown", e => { if (e.code === "Space" && E.on && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && !E.space) { E.space = true; updateEdCursor(); e.preventDefault(); } });
document.addEventListener("keyup", e => { if (e.code === "Space" && E.space) { E.space = false; updateEdCursor(); } });
window.addEventListener("blur", () => { if (E.space) { E.space = false; updateEdCursor(); } });
function renderEdTools() {
  if (!EL) return;
  if (!E.on) {
    // Editing only ever works in "design" mode (edAvailable() requires it) -- in "carton" mode
    // (viewing one design's Suaje tab from a multi-box nesting), clicking this button is a
    // silent no-op, since startEdit() bails out immediately. sets.js's own #tbEditDie is the
    // real entry point there (it switches into "design" mode first, then calls startEdit()).
    // Showing BOTH in that case produced two identical "Editar líneas" buttons where only one
    // did anything -- so this one now simply doesn't render unless it can actually do something.
    edEntry.textContent = t("e_edit"); edEntry.style.display = edAvailable() ? "" : "none"; edEntry.onclick = startEdit; edBar.style.display = "none"; updateEdCursor(); return;
  }
  edEntry.style.display = "none"; edBar.style.display = "flex"; updateEdCursor();
  // Tools used to be one long unbroken row of 12 icons with a single "Herramienta" label, with
  // "Tipo de línea" sitting at the far end of it -- easy to lose track of where a given tool is,
  // and the type selector didn't visually read as belonging to "Cambiar tipo" even though that's
  // the only tool that actually needs you to go pick something there first. Grouped by what each
  // tool is *for* (seleccionar / dibujar / modificar / anotar), each its own little labeled segment,
  // so scanning for one is "which group, then which icon" instead of one flat list of twelve.
  const toolGroups = [
    { lbl: "e_grp_sel", tools: [["move", "e_move"]] },
    { lbl: "e_grp_draw", tools: [["line", "e_line"], ["rect", "e_rect"], ["circle", "e_circle"]] },
    { lbl: "e_grp_edit", tools: [["trim", "e_trim"], ["split", "e_split"], ["fillet", "e_fillet"], ["bulge", "e_bulge"], ["offset", "e_offset"], ["role", "e_role"]] },
    { lbl: "e_grp_annot", tools: [["dim", "e_dim"], ["rel", "e_rel"]] },
  ];
  const btn = ([k, l]) => `<button class="ib ${E.tool === k ? "on" : ""}${k === "del" ? " danger" : ""}" data-tool="${k}" title="${esc(t("e_hint_" + k))}">${ED_ICON[k]}<span>${esc(t(l))}</span></button>`;
  const relTypes = ["parallel", "perp", "tangent", "concentric", "equal", "symmetric"];
  // While "Cambiar tipo" is the active tool, this selector IS its target type, not just the
  // default for new strokes -- relabel it and highlight it so that's obvious at a glance.
  const onRole = E.tool === "role";
  EL.innerHTML = `<button class="btn pri sm" id="edOff">${esc(t("e_done"))}</button>
    <button class="btn sm" id="edCancel" title="${esc(t("e_cancel_hint"))}">${esc(t("e_cancel"))}</button>
    <span class="sep"></span>
    ${toolGroups.map(g => `<span class="tgrp"><span class="lbl">${esc(t(g.lbl))}</span><span class="grp">${g.tools.map(btn).join("")}</span></span>`).join(`<span class="sep"></span>`)}
    <span class="sep"></span>
    <span class="grp">${btn(["del", "e_del"])}</span>
    <span class="sep"></span>
    <span class="typesel${onRole ? " hl" : ""}"><span class="lbl">${esc(t(onRole ? "e_type_lbl_role" : "e_type_lbl"))}</span>
    <select id="edRole">${["cut", "crease", "perf", "groove"].map(r => `<option value="${r}" ${E.role === r ? "selected" : ""}>${esc(t("e_" + r))}</option>`).join("")}</select>${qb(E.role)}</span>
    ${E.tool === "rel" ? `<span class="lbl">${esc(t("e_rel"))}:</span><select id="edRelType">${relTypes.map(r => `<option value="${r}" ${E.relType === r ? "selected" : ""}>${esc(t("e_rel_" + r))}</option>`).join("")}</select>` : ""}
    <span class="grp"><button class="ib" id="edUndo" title="Ctrl+Z" ${E.hist.length ? "" : "disabled"}>↶</button><button class="ib" id="edRedo" title="Ctrl+Y" ${E.fut.length ? "" : "disabled"}>↷</button></span>
    <span class="right" id="edExtra"></span>`;
  $("edOff").onclick = endEdit; $("edCancel").onclick = cancelEdit; EL.querySelectorAll("[data-tool]").forEach(b => b.onclick = () => { E.tool = b.dataset.tool; E.pend = null; E.pendAnchor = null; E.pendPx = null; E.sel = null; E.seg = null; E.selDim = null; E.selRel = null; E.relPicks = []; E.filletSel = null; E.bulgeSel = null; E.offsetSel = null; $("edPanel").style.display = "none"; renderEdTools(); hintEd(); render(); });
  // Re-render on change (not just set E.role) so the "?" button right next to the selector always
  // explains whichever type is picked right now -- e.g. switch from Corte to Zurco and the "?"
  // switches with it, instead of staying pinned to whatever was selected when the toolbar was built.
  $("edRole").onchange = e => { E.role = e.target.value; renderEdTools(); }; $("edUndo").onclick = undoEd; $("edRedo").onclick = redoEd;
  if ($("edRelType")) $("edRelType").onchange = e => { E.relType = e.target.value; E.relPicks = []; hintEd(); render(); };
}
function hintEd() {
  if (!E.on) { $("hintbar").textContent = ""; return; }
  let base = E.tool === "rel" ? t("e_hint_rel_" + E.relType) : t("e_hint_" + E.tool);
  if (E.tool === "rel" && E.relPicks.length) base += " " + t("e_rel_progress").replace("{n}", E.relPicks.length).replace("{need}", E.relType === "symmetric" ? 3 : 2);
  $("hintbar").textContent = base + (E.tool === "move" ? "" : " " + t("e_hint_pan"));
}
function edAvailable() { return state.mode === "design" && state.tab === "die" && ST.box; }
function startEdit() {
  if (!edAvailable()) return;
  E.on = true; E.hist = []; E.fut = []; E.sel = null; E.seg = null; E.pend = null; E.pendAnchor = null; E.pendPx = null; E.selDim = null; E.selRel = null; E.relPicks = [];
  /* a snapshot of the box exactly as it stood before this editing session, so "Cancelar" can throw
     away every change made in it and return to this window untouched -- like closing a CAD sketch
     without saving. Captured before anything (including the "edited" flag) is touched. */
  E.origSnapshot = JSON.stringify({ paths: ST.box.paths, dims: ST.box.dims || [], pins: ST.box.pins || [], constraints: ST.box.constraints || [], edited: !!ST.box.edited });
  ST.box.edited = true;
  ST.box.paths = JSON.parse(JSON.stringify(ST.box.paths)); ST.box.dims = JSON.parse(JSON.stringify(ST.box.dims || [])); ST.box.pins = JSON.parse(JSON.stringify(ST.box.pins || [])); ST.box.constraints = JSON.parse(JSON.stringify(ST.box.constraints || []));
  ensurePathIds();
  state.tool = "ed"; $("cw").classList.add("editing"); renderEdTools(); renderDesigner(); fit();
}
function endEdit() { if (!E.on) return; E.on = false; E.sel = null; E.seg = null; E.pend = null; E.drag = null; E.selDim = null; E.selRel = null; E.relPicks = []; E.origSnapshot = null; state.tool = "sel"; $("cw").classList.remove("editing"); $("edPanel").style.display = "none"; renderEdTools(); render(); }
/* "Cancelar": discard every change made in this editing session and restore the box exactly as it
   was before "Editar líneas" was clicked -- the CAD equivalent of closing a sketch without saving. */
function cancelEdit() {
  if (!E.on) return;
  if (E.hist.length && !confirm(t("e_confirm_cancel"))) return;
  if (E.origSnapshot) { const s = JSON.parse(E.origSnapshot); ST.box.paths = s.paths; ST.box.dims = s.dims; ST.box.pins = s.pins; ST.box.constraints = s.constraints; ST.box.edited = s.edited; }
  endEdit();
  syncSoon(); renderDesigner();
}
let syncT = 0;
function syncSoon() { clearTimeout(syncT); syncT = setTimeout(async () => { const b = ST.box; if (!b) return; try { const r = await jpost("/api/box/from_paths", { name: b.name, paths: b.paths }); applyDie(r.dieline, null, false); } catch (e) { toast(e.message, true); } }, 400); }
const snap_ = () => JSON.stringify({ paths: ST.box.paths, dims: ST.box.dims || [], constraints: ST.box.constraints || [] });
function push() { E.hist.push(snap_()); if (E.hist.length > 80) E.hist.shift(); E.fut = []; renderEdTools(); }
function undoEd() { if (!E.hist.length) return; E.fut.push(snap_()); const s = JSON.parse(E.hist.pop()); ST.box.paths = s.paths; ST.box.dims = s.dims; ST.box.constraints = s.constraints || []; E.sel = null; E.seg = null; E.selDim = null; E.selRel = null; renderEdTools(); render(); syncSoon(); }
function redoEd() { if (!E.fut.length) return; E.hist.push(snap_()); const s = JSON.parse(E.fut.pop()); ST.box.paths = s.paths; ST.box.dims = s.dims; ST.box.constraints = s.constraints || []; E.sel = null; E.seg = null; E.selDim = null; E.selRel = null; renderEdTools(); render(); syncSoon(); }
document.body.insertAdjacentHTML("beforeend", "");
$("cw").insertAdjacentHTML("beforeend", `<div class="ov" id="edPanel" style="display:none"></div>`);

const segsOf = p => { const n = p.pts.length, c = p.closed ? n : n - 1, o = []; for (let i = 0; i < c; i++) o.push([i, (i + 1) % n]); return o; };
function dSeg(px, py, a, b) { const ax = sx(a[0]), ay = sy(a[1]), bx = sx(b[0]), by = sy(b[1]), dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy; let u = L2 ? ((px - ax) * dx + (py - ay) * dy) / L2 : 0; u = Math.max(0, Math.min(1, u)); return [Math.hypot(px - (ax + u * dx), py - (ay + u * dy)), u]; }
function hitNode(px, py) {
  let best = null, bd = 9;
  ST.box.paths.forEach((p, pi) => {
    const circ = p.closed ? closedShapeInfo(pi) : null;
    /* a circle is ONE object with ONE handle — its centre — never its 64 tessellation points;
       that's what lets you grab the whole thing instead of fighting with a ring of tiny nodes. */
    if (circ) { const d = Math.hypot(sx(circ.cx) - px, sy(circ.cy) - py); if (d < bd) { bd = d; best = { pi, ni: -1, circle: true }; } return; }
    p.pts.forEach((q, ni) => { const d = Math.hypot(sx(q[0]) - px, sy(q[1]) - py); if (d < bd) { bd = d; best = { pi, ni }; } });
  });
  return best;
}
function hitSeg(px, py) { let best = null, bd = 7; ST.box.paths.forEach((p, pi) => segsOf(p).forEach(([i, j]) => { const [d, u] = dSeg(px, py, p.pts[i], p.pts[j]); if (d < bd) { bd = d; best = { pi, si: i, sj: j, u }; } })); return best; }
/* A Cota's own line/text doesn't have to sit right on top of what it measures -- like SolidWorks,
   it can be pushed off to either side (above/below, left/right of the measured direction) while thin
   "witness" lines keep connecting it back to the actual points. "offset" is that perpendicular
   distance (world mm, signed -- which side depends on the sign) from the a-b line; 0 (or missing, for
   every dimension saved before this existed) means "right on the line", exactly as before. */
/* Sensible default offset (see dimOffsetLine, below) for a NEW dimension whose "a"/"b" are both
   literal, ADJACENT nodes of the very same line -- i.e. it measures that one edge's own length, which
   would otherwise sit exactly on top of it. Returns a signed world-mm offset, or null if "a"/"b"
   aren't both literal nodes of the same edge (any other kind of dimension keeps offset 0, i.e. drawn
   directly between its two points, same as always). When the edge belongs to a CLOSED shape, the sign
   is chosen so the dimension lands OUTSIDE it (away from its centroid), like a CAD program would. */
function defaultDimOffset(a, b) {
  const an = dimNodesAt(a, 0.05), bn = dimNodesAt(b, 0.05);
  if (an.length !== 1 || bn.length !== 1 || an[0].pi !== bn[0].pi) return null;
  const pth = ST.box.paths[an[0].pi], n = pth.pts.length, di = Math.abs(an[0].ni - bn[0].ni);
  if (!(n > 1 && (di === 1 || di === n - 1))) return null;
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-6) return null;
  const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, nx = -uy, ny = ux;
  let off = Math.max(8, Math.min(30, L * 0.15));
  if (pth.closed) {
    const c = centerOfPts(pth.pts), mid = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if ((mid[0] - c[0]) * nx + (mid[1] - c[1]) * ny < 0) off = -off;
  }
  return Math.round(off * 100) / 100;
}
function dimOffsetLine(m) {
  const a = m.a, b = m.b, L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (L < 1e-6) return { A: a, B: b, nx: 0, ny: 0 };
  const ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L, nx = -uy, ny = ux, off = m.offset || 0;
  return { A: [a[0] + nx * off, a[1] + ny * off], B: [b[0] + nx * off, b[1] + ny * off], nx, ny };
}
function hitDim(px, py) { let best = null, bd = 9; (ST.box.dims || []).forEach((m, mi) => { const { A, B } = dimOffsetLine(m); const [d] = dSeg(px, py, A, B); if (d < bd) { bd = d; best = mi; } }); return best; }
function centerOfPts(pts) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  pts.forEach(q => { if (q[0] < minX) minX = q[0]; if (q[0] > maxX) maxX = q[0]; if (q[1] < minY) minY = q[1]; if (q[1] > maxY) maxY = q[1]; });
  return [(minX + maxX) / 2, (minY + maxY) / 2];
}
/* Keep manually-placed dimensions (Cota) "anchored" like a SolidWorks smart dimension: whenever a
   node/centre that a dimension's endpoint sits exactly on top of gets moved by some other edit
   (dragging it in Nodos, moving/resizing a circle, a segment's length/shift/reference-distance
   panel, or the node x/y panel), the dimension's endpoint moves right along with it instead of
   staying frozen in space. `pairs` is a list of [oldPt, newPt]; any dim endpoint matching an oldPt
   (within tolerance) is moved to the matching newPt. A dim whose endpoint never matches anything
   that moved is simply left alone -- including one measuring between two arbitrary free points.
   Client's report: moving a circle as a whole (its centre handle) also shifted a Cota measuring an
   UNRELATED rectangle face that the circle merely crossed. Root cause: autoIntersect() deliberately
   inserts the SAME crossing coordinate into BOTH paths at an intersection (one point on the circle's
   own ring, one on the rectangle's edge) -- so when only the circle moves, `pairs` still legitimately
   contains that old coordinate (it WAS one of the circle's own points), but a Cota endpoint sitting
   on the rectangle's copy of that exact coordinate matched it too, even though the rectangle itself
   never moved. Fix: after the move, only trust an (old,new) pair if nothing else in the sketch is
   still sitting at the old spot -- if some OTHER, untouched point is still there, that's the shared-
   coordinate case, and whatever a dim is anchored to at that spot belongs to the thing that didn't
   move, not the thing that did. */
function syncDimsTo(pairs) {
  if (!pairs || !pairs.length) return;
  const stillOccupied = pt => ST.box.paths.some(p => p.pts.some(q => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 0.05));
  (ST.box.dims || []).forEach(m => {
    ["a", "b"].forEach(k => {
      const q = m[k];
      for (const [o, n] of pairs) {
        if (Math.hypot(q[0] - o[0], q[1] - o[1]) < 0.05) {
          if (stillOccupied(o)) return; // some other, untouched entity is still at the old spot -- ambiguous, leave this dim alone
          m[k] = n.slice(); return;
        }
      }
    });
  });
}
/* is this closed path effectively a circle (every point roughly the same distance from its own
   centroid)? Lets editing a dimension placed across it resize the WHOLE circle evenly around its
   centre, instead of just dragging the one vertex nearest the dimension's endpoint out of shape. */
function closedShapeInfo(pi) {
  const p = ST.box.paths[pi]; if (!p || !p.closed || p.pts.length < 8) return null;
  /* the centre has to be the bounding-box centre, not the arithmetic mean of all points: a handful of
     extra points that autoIntersect() may have inserted around the ring (at a crossing with some other
     line) are NOT evenly spread around the circle like the original tessellation is, so averaging ALL
     points would drag the estimated centre off to one side and make an otherwise-perfect circle fail
     the equidistance check below. The bounding box itself stays exact regardless of how many extra
     points sit between the original 64 vertices, because those always lie strictly inside the hull. */
  const [cx, cy] = centerOfPts(p.pts);
  const rs = p.pts.map(q => Math.hypot(q[0] - cx, q[1] - cy)), rAvg = rs.reduce((a, b) => a + b, 0) / rs.length;
  const spread = Math.max(...rs) - Math.min(...rs);
  // tolerance widened from 0.05mm/1.5% (client's report: a circle that had been moved/resized and
  // crossed other geometry a few times gradually lost circle recognition -- each autoIntersect()
  // crossing lands a hair inside the true circle (chord sagitta of the 64-gon approximation) and
  // each resize/move round-trips through rnd2()'s 2-decimal rounding, and apparently that can add
  // up past the old tolerance over several edits. 0.08mm/3% keeps comfortably rejecting an actual
  // non-circular 8+-point shape (which would be off by a visible fraction of its own size, not a
  // fraction of a millimetre) while giving a genuine circle enough room to survive ordinary editing.
  return (rAvg > 0.05 && spread < Math.max(0.08, rAvg * 0.03)) ? { pi, cx, cy, r: rAvg } : null;
}

/* ------------------------------------------------------------------------------------------------
   Sketch relations (SolidWorks-style "live" constraints): Paralelo/Perpendicular between two lines,
   Tangente (line-circle or circle-circle), Concéntrico (two circles sharing one centre), Igual (two
   lines' lengths, or two circles' radii) and Simétrico (two points mirrored about a reference line).

   Each constraint is stored by COORDINATE, like pins/dims, never by path/segment index — indices
   shift under weldCollinear()/autoIntersect(), coordinates don't. After every edit that can move
   geometry, solveConstraints() re-finds each constraint's entities near their last-known position
   and re-applies the one direct geometric correction that relation implies, then remembers the new
   position for next time. This is NOT a general simultaneous numerical solver (this editor has no
   such engine) — it's a handful of independent, idempotent fix-up passes, exactly like weldCollinear
   and autoIntersect already are. For the kind of relations a box dieline actually needs (a handful of
   pairwise relations, not an elaborate multi-constraint mechanical sketch) that is what keeps
   behaving predictably; a long chain of mutually conflicting constraints can still pull against each
   other instead of resolving to one exact answer, same as it would for a hand-rolled fix-up in any
   editor without a real constraint-solving kernel. */
/* Every path gets a small stable id the first time anything needs one -- unlike a coordinate or a
   path/point INDEX, an id survives weldCollinear()/autoIntersect() reshuffling points and, crucially,
   survives two entities becoming coincident (e.g. two circles made Concéntrico): looking an entity
   up by its last-known COORDINATE breaks exactly then, because that coordinate may now belong to
   either one of two entities that have come to occupy the same point. Looking it up by id never has
   that ambiguity. ensurePathIds() is cheap and idempotent, so it's called liberally rather than
   tracked carefully through every path-creating code path. */
let _nextPathId = 1;
function ensurePathIds() { ST.box.paths.forEach(p => { if (p.id === undefined || p.id === null) p.id = _nextPathId++; }); }
/* lineRef/pointRef remember BOTH the owning path's stable id AND the point index/indices within that
   path, as of the moment the relation was created or last resolved. The index is what findLine/
   findPoint try FIRST: it stays correct across an ordinary drag (the array length and order don't
   change, only the coordinates do), which a coordinate-only lookup cannot tell apart from the entity
   having moved away entirely. The remembered coordinate is kept only as a fallback for the rare case
   where the index has gone stale (weldCollinear/autoIntersect/trim reshaped the path), and as the
   legacy path for refs saved before this field existed. */
function lineRef(pi, i, j, A, B) { ensurePathIds(); return { kind: "line", pathId: ST.box.paths[pi].id, i, j, a: A.slice(), b: B.slice() }; }
function circleRef(info) { ensurePathIds(); return { kind: "circle", pathId: ST.box.paths[info.pi].id, c: [info.cx, info.cy], r: info.r }; }
function pointRef(pi, ni, p) { ensurePathIds(); return { kind: "point", pathId: ST.box.paths[pi].id, ni, p: p.slice() }; }
function findLine(ref, tol) {
  tol = tol || 0.15;
  const scanPath = (pi, p) => { let best = null, bd = tol; segsOf(p).forEach(([i, j]) => {
    const A = p.pts[i], B = p.pts[j];
    const d1 = Math.hypot(A[0] - ref.a[0], A[1] - ref.a[1]) + Math.hypot(B[0] - ref.b[0], B[1] - ref.b[1]);
    const d2 = Math.hypot(A[0] - ref.b[0], A[1] - ref.b[1]) + Math.hypot(B[0] - ref.a[0], B[1] - ref.a[1]);
    const d = Math.min(d1, d2);
    if (d < bd) { bd = d; best = { pi, i, j, A, B }; }
  }); return best; };
  if (ref.pathId !== undefined) {
    const pi = ST.box.paths.findIndex(p => p.id === ref.pathId); if (pi < 0) return null;
    const p = ST.box.paths[pi];
    if (ref.i !== undefined && ref.j !== undefined && p.pts[ref.i] && p.pts[ref.j] &&
        segsOf(p).some(([a, b]) => (a === ref.i && b === ref.j) || (a === ref.j && b === ref.i))) {
      return { pi, i: ref.i, j: ref.j, A: p.pts[ref.i], B: p.pts[ref.j] };
    }
    return scanPath(pi, p);   // index went stale (path reshaped) -- fall back to coordinate search within this path
  }
  let best = null; ST.box.paths.forEach((p, pi) => { const f = scanPath(pi, p); if (f) best = f; }); return best;   // legacy refs with no pathId yet
}
function findCircle(ref, tol) {
  tol = tol || 0.3;
  if (ref.pathId !== undefined) { const pi = ST.box.paths.findIndex(p => p.id === ref.pathId); return pi < 0 || !ST.box.paths[pi].closed ? null : closedShapeInfo(pi); }
  let best = null, bd = tol;
  ST.box.paths.forEach((p, pi) => { if (!p.closed) return; const info = closedShapeInfo(pi); if (!info) return;
    const d = Math.hypot(info.cx - ref.c[0], info.cy - ref.c[1]); if (d < bd) { bd = d; best = info; } });
  return best;
}
function findPoint(ref, tol) {
  tol = tol || 0.15;
  if (ref.pathId !== undefined) {
    const pi = ST.box.paths.findIndex(p => p.id === ref.pathId); if (pi < 0) return null;
    const p = ST.box.paths[pi];
    if (ref.ni !== undefined && p.pts[ref.ni]) return { pi, ni: ref.ni, pt: p.pts[ref.ni] };
    let best = null, bd = tol; p.pts.forEach((q, ni) => { const d = Math.hypot(q[0] - ref.p[0], q[1] - ref.p[1]); if (d < bd) { bd = d; best = { pi, ni, pt: q }; } }); return best;
  }
  let best = null, bd = tol;
  ST.box.paths.forEach((p, pi) => p.pts.forEach((q, ni) => { const d = Math.hypot(q[0] - ref.p[0], q[1] - ref.p[1]); if (d < bd) { bd = d; best = { pi, ni, pt: q }; } }));
  return best;
}
function moveLineBy(found, dx, dy) { moveLineByTracked(found, dx, dy); }
/* The set of a line's own two endpoints plus anything welded to either one, MINUS any 📌 fijado
   (pinned) node -- same contract as dragging a node by hand (which already refuses and shows
   e_pinned). Exposed separately from moveLineByTracked so a caller can check WITHOUT mutating
   anything -- e.g. "is there actually anything free to move on this side?" -- before deciding what
   to do (move it, move the other side instead, or give up and toast). */
function linkedMovableHits(found, plain) {
  const hits = [], seen = new Set();
  const base = plain ? [...linked(found.pi, found.i), ...linked(found.pi, found.j)] : [...rigidShapeHits(found.pi, found.i), ...rigidShapeHits(found.pi, found.j)];
  base.forEach(g => {
    const key = g.pi + ":" + g.ni; if (seen.has(key)) return; seen.add(key);
    if (isPinned(ST.box.paths[g.pi].pts[g.ni])) return;
    hits.push(g);
  });
  return hits;
}
/* Same move as moveLineBy (both endpoints of a line, plus anything welded to either one, by a fixed
   offset) but returns the [oldPt, newPt] pairs it actually touched, so a caller that also has OTHER
   dimensions anchored to those same nodes (via syncDimsTo) can update them too. Pinned nodes are
   skipped (see linkedMovableHits) so a Cota edit or a Paralelo/Perpendicular/Tangente relation can't
   silently drag something the user deliberately locked in place -- if every one of a line's own
   touched nodes turns out to be pinned, this simply moves nothing and returns an empty list.
   Pass plain=true to move ONLY this line's own two endpoints (plus weld-linked ones), bypassing
   rigidShapeHits's whole-shape expansion -- needed when the OTHER end of the same Cota is anchored to
   a DIFFERENT edge of this SAME small rigid shape (e.g. measuring a rectangle's own width between its
   left and right edges): rigid-whole-shape-translate there would leave the measured distance
   unchanged while sliding the whole shape, the exact same self-reference bug fixed in the plain
   node-to-node branch below. */
function moveLineByTracked(found, dx, dy, plain) {
  const r2 = v => Math.round(v * 100) / 100;
  const hits = linkedMovableHits(found, plain);
  const oldPts = hits.map(h => ST.box.paths[h.pi].pts[h.ni].slice());
  hits.forEach(h => { const q = ST.box.paths[h.pi].pts[h.ni]; ST.box.paths[h.pi].pts[h.ni] = [r2(q[0] + dx), r2(q[1] + dy)]; });
  return hits.map((h, idx) => [oldPts[idx], ST.box.paths[h.pi].pts[h.ni]]);
}
function rotateLineAround(found, pivot, dAngle) {
  const r2 = v => Math.round(v * 100) / 100, cosA = Math.cos(dAngle), sinA = Math.sin(dAngle);
  const rot = q => { const dx = q[0] - pivot[0], dy = q[1] - pivot[1]; return [r2(pivot[0] + dx * cosA - dy * sinA), r2(pivot[1] + dx * sinA + dy * cosA)]; };
  // same rigid-whole-shape set as moveLineByTracked (see rigidShapeHits) -- rotating one edge of a
  // closed rectangle/circle rotates the WHOLE part, not just that edge's two corners -- plus the
  // same 📌 fijado (pinned) exclusion: a Paralelo/Perpendicular relation must not swing a node the
  // user deliberately locked.
  const seen = new Set();
  [...rigidShapeHits(found.pi, found.i), ...rigidShapeHits(found.pi, found.j)].forEach(g => {
    const key = g.pi + ":" + g.ni; if (seen.has(key)) return; seen.add(key);
    if (isPinned(ST.box.paths[g.pi].pts[g.ni])) return;
    ST.box.paths[g.pi].pts[g.ni] = rot(ST.box.paths[g.pi].pts[g.ni]);
  });
}
function applyParallel(c) {
  const A = findLine(c.a), B = findLine(c.b); if (!A || !B) return;
  c.a = lineRef(A.pi, A.i, A.j, A.A, A.B);
  const angA = Math.atan2(A.B[1] - A.A[1], A.B[0] - A.A[0]), angB = Math.atan2(B.B[1] - B.A[1], B.B[0] - B.A[0]);
  let d = angA - angB; while (d > Math.PI / 2) d -= Math.PI; while (d < -Math.PI / 2) d += Math.PI;
  if (Math.abs(d) < 1e-4) { c.b = lineRef(B.pi, B.i, B.j, B.A, B.B); return; }
  rotateLineAround(B, [(B.A[0] + B.B[0]) / 2, (B.A[1] + B.B[1]) / 2], d);
  c.b = lineRef(B.pi, B.i, B.j, ST.box.paths[B.pi].pts[B.i], ST.box.paths[B.pi].pts[B.j]);
}
function applyPerp(c) {
  const A = findLine(c.a), B = findLine(c.b); if (!A || !B) return;
  c.a = lineRef(A.pi, A.i, A.j, A.A, A.B);
  const angA = Math.atan2(A.B[1] - A.A[1], A.B[0] - A.A[0]), angB = Math.atan2(B.B[1] - B.A[1], B.B[0] - B.A[0]);
  let d = (angA + Math.PI / 2) - angB; while (d > Math.PI / 2) d -= Math.PI; while (d < -Math.PI / 2) d += Math.PI;
  if (Math.abs(d) < 1e-4) { c.b = lineRef(B.pi, B.i, B.j, B.A, B.B); return; }
  rotateLineAround(B, [(B.A[0] + B.B[0]) / 2, (B.A[1] + B.B[1]) / 2], d);
  c.b = lineRef(B.pi, B.i, B.j, ST.box.paths[B.pi].pts[B.i], ST.box.paths[B.pi].pts[B.j]);
}
function applyConcentric(c) {
  const A = findCircle(c.a), B = findCircle(c.b); if (!A || !B) return;
  c.a = circleRef(A);
  const dx = A.cx - B.cx, dy = A.cy - B.cy;
  if (Math.hypot(dx, dy) < 0.01) { c.b = circleRef(B); return; }
  const r2 = v => Math.round(v * 100) / 100;
  ST.box.paths[B.pi].pts = ST.box.paths[B.pi].pts.map(q => [r2(q[0] + dx), r2(q[1] + dy)]);
  c.b = circleRef(closedShapeInfo(B.pi) || { pi: B.pi, cx: A.cx, cy: A.cy, r: B.r });
}
function applyEqual(c) {
  if (c.a.kind === "line") {
    const A = findLine(c.a), B = findLine(c.b); if (!A || !B) return;
    c.a = lineRef(A.pi, A.i, A.j, A.A, A.B);
    const LA = Math.hypot(A.B[0] - A.A[0], A.B[1] - A.A[1]), LB = Math.hypot(B.B[0] - B.A[0], B.B[1] - B.A[1]);
    if (Math.abs(LA - LB) < 0.01 || LB < 1e-6) { c.b = lineRef(B.pi, B.i, B.j, B.A, B.B); return; }
    const r2 = v => Math.round(v * 100) / 100, mid = [(B.A[0] + B.B[0]) / 2, (B.A[1] + B.B[1]) / 2];
    const ux = (B.B[0] - B.A[0]) / LB, uy = (B.B[1] - B.A[1]) / LB, half = LA / 2;
    linked(B.pi, B.i).forEach(g => { ST.box.paths[g.pi].pts[g.ni] = [r2(mid[0] - ux * half), r2(mid[1] - uy * half)]; });
    linked(B.pi, B.j).forEach(g => { ST.box.paths[g.pi].pts[g.ni] = [r2(mid[0] + ux * half), r2(mid[1] + uy * half)]; });
    c.b = lineRef(B.pi, B.i, B.j, ST.box.paths[B.pi].pts[B.i], ST.box.paths[B.pi].pts[B.j]);
  } else {
    const A = findCircle(c.a), B = findCircle(c.b); if (!A || !B) return;
    c.a = circleRef(A);
    if (Math.abs(A.r - B.r) < 0.01) { c.b = circleRef(B); return; }
    const n = ST.box.paths[B.pi].pts.length;
    ST.box.paths[B.pi].pts = circlePts(B.cx, B.cy, Math.round(A.r * 100) / 100, n);
    c.b = circleRef(closedShapeInfo(B.pi) || { pi: B.pi, cx: B.cx, cy: B.cy, r: A.r });
  }
}
function applySymmetric(c) {
  const A = findPoint(c.a), B = findPoint(c.b), ax = findLine(c.axis); if (!A || !B || !ax) return;
  c.a = pointRef(A.pi, A.ni, A.pt);
  const dx = ax.B[0] - ax.A[0], dy = ax.B[1] - ax.A[1], len2 = dx * dx + dy * dy;
  if (len2 < 1e-6) { c.b = pointRef(B.pi, B.ni, B.pt); c.axis = lineRef(ax.pi, ax.i, ax.j, ax.A, ax.B); return; }
  const t_ = ((A.pt[0] - ax.A[0]) * dx + (A.pt[1] - ax.A[1]) * dy) / len2, proj = [ax.A[0] + t_ * dx, ax.A[1] + t_ * dy];
  c.axis = lineRef(ax.pi, ax.i, ax.j, ax.A, ax.B);
  const mirrored = [2 * proj[0] - A.pt[0], 2 * proj[1] - A.pt[1]];
  if (Math.hypot(mirrored[0] - B.pt[0], mirrored[1] - B.pt[1]) < 0.01) { c.b = pointRef(B.pi, B.ni, B.pt); return; }
  const r2 = v => Math.round(v * 100) / 100, target = [r2(mirrored[0]), r2(mirrored[1])];
  linked(B.pi, B.ni).forEach(g => { ST.box.paths[g.pi].pts[g.ni] = target.slice(); });
  c.b = pointRef(B.pi, B.ni, target);
}
function applyTangent(c) {
  if (c.a.kind === "circle" && c.b.kind === "circle") {
    const A = findCircle(c.a), B = findCircle(c.b); if (!A || !B) return;
    c.a = circleRef(A);
    const dx = B.cx - A.cx, dy = B.cy - A.cy, dist = Math.hypot(dx, dy) || 1e-6, target = A.r + B.r;
    if (Math.abs(dist - target) < 0.01) { c.b = circleRef(B); return; }
    const ux = dx / dist, uy = dy / dist, r2 = v => Math.round(v * 100) / 100;
    const ncx = r2(A.cx + ux * target), ncy = r2(A.cy + uy * target);
    ST.box.paths[B.pi].pts = ST.box.paths[B.pi].pts.map(q => [r2(q[0] + (ncx - B.cx)), r2(q[1] + (ncy - B.cy))]);
    c.b = circleRef(closedShapeInfo(B.pi) || { pi: B.pi, cx: ncx, cy: ncy, r: B.r });
  } else {
    const isALine = c.a.kind === "line", lref = isALine ? c.a : c.b, cref = isALine ? c.b : c.a;
    const L = findLine(lref), C = findCircle(cref); if (!L || !C) return;
    if (isALine) c.b = circleRef(C); else c.a = circleRef(C);
    const dx = L.B[0] - L.A[0], dy = L.B[1] - L.A[1], len = Math.hypot(dx, dy) || 1e-6, nx = -dy / len, ny = dx / len;
    const signedDist = (C.cx - L.A[0]) * nx + (C.cy - L.A[1]) * ny, delta = Math.abs(signedDist) - C.r;
    if (Math.abs(delta) < 0.01) { const ref = lineRef(L.pi, L.i, L.j, L.A, L.B); if (isALine) c.a = ref; else c.b = ref; return; }
    const dir = signedDist >= 0 ? 1 : -1;
    moveLineBy(L, nx * delta * dir, ny * delta * dir);
    const ref = lineRef(L.pi, L.i, L.j, ST.box.paths[L.pi].pts[L.i], ST.box.paths[L.pi].pts[L.j]);
    if (isALine) c.a = ref; else c.b = ref;
  }
}
function applyOneConstraint(c) {
  try {
    if (c.type === "parallel") applyParallel(c);
    else if (c.type === "perp") applyPerp(c);
    else if (c.type === "concentric") applyConcentric(c);
    else if (c.type === "equal") applyEqual(c);
    else if (c.type === "symmetric") applySymmetric(c);
    else if (c.type === "tangent") applyTangent(c);
  } catch (e) { /* an entity that vanished (its shape got deleted) or a degenerate case is just
                   skipped -- a constraint never throws and breaks the rest of an edit */ }
}
/* Re-applies every stored relation after a geometry edit. A few bounded passes (not "until it
   converges") so a short chain of relations gets a chance to settle, without ever looping forever
   on a pair that can't be fully satisfied at once. */
function solveConstraints() {
  syncDimAnchors();   // keep "anchored" dimension endpoints (circle edge, perpendicular foot on a line) glued, every single time anything may have moved -- see syncDimAnchors() itself
  const list = ST.box.constraints || []; if (!list.length) return;
  for (let pass = 0; pass < 3; pass++) list.forEach(applyOneConstraint);
}
/* perpendicular foot of P onto the INFINITE line through A-B (not clamped to the segment: a dimension
   anchored to a line should keep following that line's own direction even right at its tip). */
function projectOntoSeg(P, A, B) {
  const dx = B[0] - A[0], dy = B[1] - A[1], len2 = dx * dx + dy * dy; if (len2 < 1e-9) return A.slice();
  const t = ((P[0] - A[0]) * dx + (P[1] - A[1]) * dy) / len2;
  return [rnd2(A[0] + t * dx), rnd2(A[1] + t * dy)];
}
/* A dimension endpoint placed near a circle's centre, its edge, or a line's interior (via
   dimClickPoint, below) is tagged with an "anchor" describing WHAT it's really measuring from/to,
   not just the raw coordinate it happened to land on at that moment -- the raw coordinate goes stale
   the instant the circle moves/resizes or the line rotates. This recomputes every tagged endpoint's
   live position from its anchor, every time solveConstraints() runs (i.e. after every edit that can
   move geometry): a circleCenter endpoint tracks that circle's current centre; a circleEdge endpoint
   tracks the point on that circle's CURRENT edge at the angle it was originally placed at (so it
   stays glued to the boundary through a move AND a resize, however the resize happened: drag, the
   radius panel, or another Cota's own typed value); a line endpoint tracks the perpendicular foot of
   its OTHER endpoint projected onto that line's current position. Untagged dims (the vast majority --
   plain point-to-point/point-to-node measurements, including ones loaded from an older save) are left
   completely alone, exactly as before this existed. */
function syncDimAnchors() {
  const dims = ST.box.dims || [];
  /* circle anchors FIRST, on every dim -- a "line" anchor on the other endpoint (below) projects
     onto this endpoint's CURRENT position, so it must already be up to date by then. */
  dims.forEach(m => ["a", "b"].forEach(k => {
    const anchor = m[k + "Anchor"]; if (!anchor) return;
    if (anchor.kind === "circleCenter") { const f = findCircle(anchor.ref); if (f) m[k] = [rnd2(f.cx), rnd2(f.cy)]; }
    else if (anchor.kind === "circleEdge") { const f = findCircle(anchor.ref); if (f) m[k] = [rnd2(f.cx + f.r * Math.cos(anchor.angle)), rnd2(f.cy + f.r * Math.sin(anchor.angle))]; }
  }));
  dims.forEach(m => ["a", "b"].forEach(k => {
    const anchor = m[k + "Anchor"]; if (!anchor || anchor.kind !== "line") return;
    const f = findLine(anchor.ref); if (f) m[k] = projectOntoSeg(m[k === "a" ? "b" : "a"], f.A, f.B);
  }));
}
function relGlyphPos(c) {
  if (c.type === "symmetric") { const A = findPoint(c.a); return A ? A.pt : null; }
  const posOf = ref => { if (ref.kind === "line") { const f = findLine(ref); return f ? [(f.A[0] + f.B[0]) / 2, (f.A[1] + f.B[1]) / 2] : null; } const f = findCircle(ref); return f ? [f.cx, f.cy] : null; };
  const pa = posOf(c.a), pb = posOf(c.b); if (!pa || !pb) return null;
  return [(pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2];
}
const REL_GLYPH = { parallel: "∥", perp: "⟂", tangent: "⊙", concentric: "⊚", equal: "=", symmetric: "↔" };
function hitRel(px, py) {
  let best = null, bd = 10;
  (ST.box.constraints || []).forEach((c, ci) => { const p = relGlyphPos(c); if (!p) return; const d = Math.hypot(sx(p[0]) - px, sy(p[1]) - py); if (d < bd) { bd = d; best = ci; } });
  return best;
}
function relPickOk(type, picks, pick) {
  if (type === "symmetric") return picks.length < 2 ? pick.kind === "point" : pick.kind === "line";
  if (type === "parallel" || type === "perp") return pick.kind === "line";
  if (type === "concentric") return pick.kind === "circle";
  if (type === "equal") return picks.length === 0 || pick.kind === picks[0].kind;
  if (type === "tangent") return picks.length === 0 ? (pick.kind === "line" || pick.kind === "circle") : !(picks[0].kind === "line" && pick.kind === "line");
  return false;
}
function createRelation() {
  const picks = E.relPicks, type = E.relType;
  const c = type === "symmetric" ? { type, a: picks[0].ref, b: picks[1].ref, axis: picks[2].ref } : { type, a: picks[0].ref, b: picks[1].ref };
  push();
  (ST.box.constraints = ST.box.constraints || []).push(c);
  solveConstraints(); syncSoon(); render();
}
function showRelPanel(ci) {
  const p = $("edPanel"), c = ST.box.constraints && ST.box.constraints[ci]; if (!c) { p.style.display = "none"; return; }
  p.style.display = "flex";
  p.innerHTML = `<b>${esc(t("e_rel_" + c.type))}</b> <button class="btn sm" id="erDel">✕</button>`;
  $("erDel").onclick = () => { push(); ST.box.constraints.splice(ci, 1); E.selRel = null; p.style.display = "none"; syncSoon(); render(); };
}
/* every actual geometry node that sits right on top of a dimension's endpoint (usually none — a
   dimension can measure between two arbitrary points — or one/more when it was snapped onto the
   shape, which is what lets editing its value also move or resize that shape). */
function dimNodesAt(pt, tol) {
  const out = []; ST.box.paths.forEach((p, pi) => p.pts.forEach((q, ni) => { if (Math.hypot(q[0] - pt[0], q[1] - pt[1]) < (tol || 0.05)) out.push({ pi, ni }); })); return out;
}
/* Expands a set of touched {pi,ni} node hits to the full rigidShapeHits() set for each one -- a
   standalone 2-point line's other endpoint, or (new) EVERY vertex of a closed shape (a rectangle, a
   circle) the touched node belongs to, so moving one of its corners/edges translates the WHOLE part
   instead of reshaping it. That matters once the shape has its OWN size Cota (its height, its
   width): without this, a distance-to-something-else Cota that only moved the touched edge would
   silently shrink/grow that other dimension too -- exactly the client's report: "si pongo una cota de
   tamaño para una figura, debe mantenerse aunque cambie la cota de distancia". A corner of a bigger
   OPEN polyline (a box corner, a die outline's own vertex) is NOT expanded this way: there, moving
   just that one vertex to reshape an adjacent edge remains the existing, intended behaviour. */
function expandRigidLineHits(hits) {
  const out = [], seen = new Set();
  hits.forEach(h => { rigidShapeHits(h.pi, h.ni).forEach(g => { const key = g.pi + ":" + g.ni; if (seen.has(key)) return; seen.add(key); out.push(g); }); });
  return out;
}
function setDimDist(di, newDist) {
  const m = ST.box.dims && ST.box.dims[di]; if (!m) return;
  const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]);
  if (!isFinite(newDist) || newDist <= 0 || Math.abs(newDist - L) < 0.005) return;
  /* RADIUS dimension: one end anchored to a circle's centre, the other to that SAME circle's edge --
     the most direct "measure the radius, type a new value" CAD workflow. Resize the whole circle
     around its own centre, same as the legacy same-circle-both-ends case below, just triggered by
     the anchor tags instead of requiring both ends to sit on literal tessellation vertices (which a
     centre, not being one of the 64 boundary points, never does). */
  const centerAnchor = (m.aAnchor && m.aAnchor.kind === "circleCenter") ? m.aAnchor : (m.bAnchor && m.bAnchor.kind === "circleCenter") ? m.bAnchor : null;
  const edgeAnchor = (m.aAnchor && m.aAnchor.kind === "circleEdge") ? m.aAnchor : (m.bAnchor && m.bAnchor.kind === "circleEdge") ? m.bAnchor : null;
  if (centerAnchor && edgeAnchor && centerAnchor.ref.pathId === edgeAnchor.ref.pathId) {
    const info = findCircle(centerAnchor.ref);
    if (info) {
      push();
      const p = ST.box.paths[info.pi], oldPts = p.pts.map(q => q.slice());
      p.pts = circlePts(info.cx, info.cy, Math.max(0.01, rnd2(newDist)), p.pts.length);
      syncDimsTo(oldPts.map((o, i) => [o, p.pts[i]]));
      solveConstraints(); syncSoon(); render(); return;
    }
  }
  /* DIAMETER dimension: both ends anchored to the SAME circle's edge, and genuinely on opposite sides
     of it (within 15°) -- a chord between two arbitrary rim points is NOT the diameter just because
     both ends happen to sit on the boundary, which is exactly what the client suspected ("no estoy muy
     seguro de que sea diámetro, y no sólo una cuerda, porque no está pasando por el centro"). Only the
     true opposite-side case resizes the circle; any other two-rim-point measurement is left as a plain
     distance, below, same as measuring between any two arbitrary points. */
  const edgeA = m.aAnchor && m.aAnchor.kind === "circleEdge" ? m.aAnchor : null;
  const edgeB = m.bAnchor && m.bAnchor.kind === "circleEdge" ? m.bAnchor : null;
  if (edgeA && edgeB && edgeA.ref.pathId === edgeB.ref.pathId) {
    let dAng = Math.abs(edgeA.angle - edgeB.angle) % (2 * Math.PI); if (dAng > Math.PI) dAng = 2 * Math.PI - dAng;
    if (Math.abs(dAng - Math.PI) < 15 * Math.PI / 180) {
      const info = findCircle(edgeA.ref);
      if (info) {
        push();
        const p = ST.box.paths[info.pi], oldPts = p.pts.map(q => q.slice());
        p.pts = circlePts(info.cx, info.cy, Math.max(0.01, rnd2(newDist / 2)), p.pts.length);
        syncDimsTo(oldPts.map((o, i) => [o, p.pts[i]]));
        solveConstraints(); syncSoon(); render(); return;
      }
    }
  }
  /* LINE-TO-LINE dimension: BOTH ends anchored to a line's INTERIOR (a perpendicular-foot
     projection, not a literal vertex on either side) -- e.g. the gap between a crease/flap edge and
     a cut line, clicked somewhere along each edge rather than exactly on a corner. Without this,
     neither end's dimNodesAt() lookup (below) finds any real geometry to move -- a point sitting in
     the middle of an edge is never one of that path's own vertices -- so editing the value only
     changed the Cota's own stored endpoint, never the actual line: "lo que se movió fue la cota, no
     el rectángulo". Keep "a"'s line fixed as the reference and move the WHOLE "b" line rigidly
     (moveLineByTracked -- which also drags along anything welded to its endpoints, e.g. the
     rectangle's adjacent sides) along the dimension's own current direction by the needed delta. */
  if (m.aAnchor && m.aAnchor.kind === "line" && m.bAnchor && m.bAnchor.kind === "line") {
    const foundA = findLine(m.aAnchor.ref), foundB = findLine(m.bAnchor.ref);
    if (foundA && foundB && !(m.aAnchor.ref.pathId === m.bAnchor.ref.pathId && m.aAnchor.ref.i === m.bAnchor.ref.i && m.aAnchor.ref.j === m.bAnchor.ref.j)) {
      const ux2 = (m.b[0] - m.a[0]) / L, uy2 = (m.b[1] - m.a[1]) / L, delta2 = newDist - L;
      /* Both ends on the SAME small rigid shape (e.g. a rectangle's own left edge vs. its right edge
         -- measuring its own width) is a SIZE dimension on that one part, not a distance to something
         else: moving "plain" (just the touched edge's own 2 corners) stretches it correctly, instead
         of rigid-whole-shape-translating (which would leave the measured distance unchanged while
         sliding the whole shape -- the same self-reference bug fixed below for plain node Cotas). */
      const samePart = foundA.pi === foundB.pi;
      /* Normally "b" (the second-clicked side) moves and "a" stays put. But if the user pinned every
         node on "b"'s side precisely so it CAN'T be dragged, try "a" instead (the opposite direction)
         rather than silently updating only the Cota's own number while nothing real changes -- that's
         the exact bug this whole branch exists to fix, just re-introduced via pins. If BOTH sides are
         pinned solid, there's genuinely nothing this Cota can move: say so and leave everything alone. */
      if (linkedMovableHits(foundB, samePart).length) {
        push();
        const moved = moveLineByTracked(foundB, rnd2(ux2 * delta2), rnd2(uy2 * delta2), samePart);
        m.b = [rnd2(m.b[0] + ux2 * delta2), rnd2(m.b[1] + uy2 * delta2)];   // own endpoint first, same reasoning as the generic fallback below
        syncDimsTo(moved);
        weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render(); return;
      } else if (linkedMovableHits(foundA, samePart).length) {
        push();
        const moved = moveLineByTracked(foundA, rnd2(-ux2 * delta2), rnd2(-uy2 * delta2), samePart);
        m.a = [rnd2(m.a[0] - ux2 * delta2), rnd2(m.a[1] - uy2 * delta2)];
        syncDimsTo(moved);
        weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render(); return;
      } else {
        toast(t("e_pinned"), true); return;
      }
    }
  }
  /* POINT/CENTRE-TO-LINE dimension: one end anchored to a line (its perpendicular foot), the other a
     free point (often a circle's centre). Move the free end -- and whatever real geometry it's
     attached to -- perpendicular to the line by the needed delta; the line itself doesn't move, and
     the foot re-projects onto it automatically next time syncDimAnchors() runs. */
  const lineAnchor = (m.aAnchor && m.aAnchor.kind === "line") ? m.aAnchor : (m.bAnchor && m.bAnchor.kind === "line") ? m.bAnchor : null;
  const freeIsA = m.bAnchor && m.bAnchor.kind === "line";
  if (lineAnchor && !(m.aAnchor && m.aAnchor.kind === "line" && m.bAnchor && m.bAnchor.kind === "line")) {
    const found = findLine(lineAnchor.ref);
    if (found) {
      const freeKey = freeIsA ? "a" : "b", freeAnchor = freeIsA ? m.aAnchor : m.bAnchor, freePt = m[freeKey];
      const dx = found.B[0] - found.A[0], dy = found.B[1] - found.A[1], len = Math.hypot(dx, dy) || 1e-6;
      const nx = -dy / len, ny = dx / len;
      const signed = (freePt[0] - found.A[0]) * nx + (freePt[1] - found.A[1]) * ny, dir = signed >= 0 ? 1 : -1;
      const delta = (newDist - Math.abs(signed)) * dir, ddx = nx * delta, ddy = ny * delta;
      push();
      if (freeAnchor && freeAnchor.kind === "circleCenter") {
        const info = findCircle(freeAnchor.ref);
        if (info) { const p = ST.box.paths[info.pi], oldPts = p.pts.map(q => q.slice());
          p.pts = p.pts.map(q => [rnd2(q[0] + ddx), rnd2(q[1] + ddy)]); syncDimsTo(oldPts.map((o, i) => [o, p.pts[i]])); }
      } else {
        // pinned nodes are excluded, same contract as moveLineByTracked -- a Cota can't drag a 📌
        // fijado point even when it's a plain free point rather than a whole line's endpoint.
        const hits = expandRigidLineHits(dimNodesAt(freePt)).filter(h => !isPinned(ST.box.paths[h.pi].pts[h.ni])), oldPts = hits.map(h => ST.box.paths[h.pi].pts[h.ni].slice());
        hits.forEach(h => { const q = ST.box.paths[h.pi].pts[h.ni]; ST.box.paths[h.pi].pts[h.ni] = [rnd2(q[0] + ddx), rnd2(q[1] + ddy)]; });
        syncDimsTo(oldPts.map((o, i) => [o, ST.box.paths[hits[i].pi].pts[hits[i].ni]]));
      }
      m[freeKey] = [rnd2(freePt[0] + ddx), rnd2(freePt[1] + ddy)];
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render(); return;
    }
  }
  const aNodes = dimNodesAt(m.a), bNodes = dimNodesAt(m.b);
  const aCirc = aNodes.length ? closedShapeInfo(aNodes[0].pi) : null;
  /* legacy path, kept for dims saved before circleEdge anchors existed: both ends sit on literal
     tessellation nodes of the same circle-like shape. Only treat this as a DIAMETER (scale the whole
     circle) when the two points are genuinely on opposite sides (within 15°) -- two arbitrary rim
     points are a CHORD, not a diameter, and scaling as if they were one gives the wrong size (exactly
     what the client flagged: "no estoy muy seguro de que sea diámetro, y no sólo una cuerda"). */
  const aOpposite = aCirc && aNodes.length && bNodes.length && aNodes[0].pi === bNodes[0].pi && (() => {
    const angA = Math.atan2(m.a[1] - aCirc.cy, m.a[0] - aCirc.cx), angB = Math.atan2(m.b[1] - aCirc.cy, m.b[0] - aCirc.cx);
    let dAng = Math.abs(angA - angB) % (2 * Math.PI); if (dAng > Math.PI) dAng = 2 * Math.PI - dAng;
    return Math.abs(dAng - Math.PI) < 15 * Math.PI / 180;
  })();
  if (aOpposite) {
    /* both ends sit on the same circle-like shape, genuinely opposite each other: scale the whole
       circle around its own centre, exactly the "drag the dimension value to resize the part"
       behaviour a CAD program gives you. */
    push();
    const scale = newDist / L, p = ST.box.paths[aCirc.pi], sc = q => [rnd2(aCirc.cx + (q[0] - aCirc.cx) * scale), rnd2(aCirc.cy + (q[1] - aCirc.cy) * scale)];
    const oldPts = p.pts.map(q => q.slice());
    p.pts = p.pts.map(sc); m.a = sc(m.a); m.b = sc(m.b);
    syncDimsTo(oldPts.map((o, i) => [o, p.pts[i]]));
    solveConstraints(); syncSoon(); render(); return;
  }
  /* otherwise: "a" anchors the measurement, "b" (and anything else sitting right on it -- including
     the REST of a standalone 2-point line, or every vertex of a small rigid shape, if "b" is one of
     its own nodes, see expandRigidLineHits) moves to match the new distance, along the line the
     dimension already runs on.
     EXCEPT: when "a" is ALSO a literal corner of that SAME rigid shape -- i.e. this Cota measures
     the shape's OWN size (its height/width, between two of its own corners), not its distance to
     something else. Rigid-whole-shape-translate would be wrong there: moving every corner together
     (including "a") by the same delta leaves the measured distance between them UNCHANGED (the edit
     would silently do nothing to the size) while still sliding the whole shape sideways, disturbing
     any OTHER dimension anchored to it -- exactly the client's follow-up report: "la cota de 15mm
     [distancia a la pared] se vio afectada sin que la tocaras" after editing the rectangle's own
     height. In that case, stretch the shape the old way instead: move "b"'s own corner plus its
     *other* neighbour (the one that ISN'T adjacent to "a"), so only the near edge moves and the far
     edge (through "a") stays put -- same as editing a rectangle's height in any CAD program. */
  const ux = (m.b[0] - m.a[0]) / L, uy = (m.b[1] - m.a[1]) / L, delta = newDist - L;
  const aSameRect = aNodes.length && bNodes.length && aNodes[0].pi === bNodes[0].pi && (() => { const pp = ST.box.paths[bNodes[0].pi]; return pp && pp.closed && pp.pts.length === 4; })();
  let moveNodes;
  if (aSameRect) {
    const pi = bNodes[0].pi, n = 4, ib = bNodes[0].ni, ia = aNodes[0].ni;
    const prev = (ib - 1 + n) % n, next = (ib + 1) % n;
    moveNodes = prev === ia ? [{ pi, ni: ib }, { pi, ni: next }] : next === ia ? [{ pi, ni: ib }, { pi, ni: prev }] : [{ pi, ni: ib }];   // diagonal pair -- ambiguous, just move the touched corner
  } else {
    moveNodes = expandRigidLineHits(bNodes);
  }
  moveNodes = moveNodes.filter(h => !isPinned(ST.box.paths[h.pi].pts[h.ni]));   // pinned nodes are excluded, same contract as moveLineByTracked
  push();
  const oldB = moveNodes.map(h => ST.box.paths[h.pi].pts[h.ni].slice());
  moveNodes.forEach(h => { const q = ST.box.paths[h.pi].pts[h.ni]; ST.box.paths[h.pi].pts[h.ni] = [rnd2(q[0] + ux * delta), rnd2(q[1] + uy * delta)]; });
  m.b = [rnd2(m.b[0] + ux * delta), rnd2(m.b[1] + uy * delta)];   // set this dim's own endpoint first, so the sync below (for any OTHER dim anchored to the same node) can't double-apply the shift to it
  syncDimsTo(oldB.map((o, i) => [o, ST.box.paths[moveNodes[i].pi].pts[moveNodes[i].ni]]));
  if (moveNodes.length) { weldCollinear(); autoIntersect(); solveConstraints(); }
  syncSoon(); render();
}
function showDimPanel(di) {
  const p = $("edPanel"), m = ST.box.dims && ST.box.dims[di]; if (!m) { p.style.display = "none"; return; }
  const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]);
  if (p.style.display !== "none" && p.contains(document.activeElement)) { const l = $("edmL"); if (l && document.activeElement !== l) l.value = L.toFixed(2); return; }
  p.style.display = "flex";
  p.innerHTML = `<b>${esc(t("e_dim"))}</b> ${esc(t("e_len"))} <input type="number" step="0.1" min="0.1" id="edmL" value="${L.toFixed(2)}" style="width:90px"> mm <button class="btn sm" id="edmDel">✕</button>`;
  $("edmL").onchange = () => { setDimDist(di, parseFloat($("edmL").value)); showDimPanel(di); };
  $("edmDel").onclick = () => { push(); ST.box.dims.splice(di, 1); E.selDim = null; p.style.display = "none"; syncSoon(); render(); };
}
function showFilletPanel() {
  const p = $("edPanel"), sel = E.filletSel; if (!sel) { p.style.display = "none"; return; }
  const pth = ST.box.paths[sel.pi]; if (!pth) { E.filletSel = null; p.style.display = "none"; return; }
  const n = pth.pts.length, prevI = sel.ni - 1 >= 0 ? sel.ni - 1 : (pth.closed ? n - 1 : -1), nextI = sel.ni + 1 < n ? sel.ni + 1 : (pth.closed ? 0 : -1);
  if (prevI < 0 || nextI < 0) { E.filletSel = null; p.style.display = "none"; return; }
  const V = pth.pts[sel.ni], l1 = Math.hypot(pth.pts[prevI][0] - V[0], pth.pts[prevI][1] - V[1]), l2 = Math.hypot(pth.pts[nextI][0] - V[0], pth.pts[nextI][1] - V[1]);
  if (p.style.display !== "none" && p.contains(document.activeElement)) return;
  p.style.display = "flex";
  const dflt = Math.max(2, Math.min(30, Math.min(l1, l2) * 0.3)).toFixed(1);
  p.innerHTML = `<b>${esc(t("e_fillet"))}</b> <span style="color:#868e96;font-size:12px">${esc(t("e_fillet_hint"))}</span>
    ${esc(t("e_fillet_radius"))} <input type="number" step="0.5" min="0.1" id="efR" value="${dflt}" style="width:80px"> mm
    <button class="btn sm pri" id="efApply">${esc(t("e_fillet_apply"))}</button>`;
  const apply = () => {
    const R = parseFloat($("efR").value); if (!isFinite(R) || R <= 0) return;
    const sel2 = E.filletSel; if (!sel2) return;
    if (applyFillet(sel2.pi, sel2.ni, R)) { E.filletSel = null; p.style.display = "none"; render(); }
  };
  $("efR").onkeydown = ev => { if (ev.key === "Enter") apply(); };
  $("efApply").onclick = apply;
}
function showBulgePanel() {
  const p = $("edPanel"), sel = E.bulgeSel; if (!sel) { p.style.display = "none"; return; }
  const pth = ST.box.paths[sel.pi]; if (!pth) { E.bulgeSel = null; p.style.display = "none"; return; }
  const A = pth.pts[sel.si], B = pth.pts[sel.sj]; if (!A || !B) { E.bulgeSel = null; p.style.display = "none"; return; }
  const L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 1e-6) { toast(t("e_bulge_straight"), true); E.bulgeSel = null; return; }
  if (p.style.display !== "none" && p.contains(document.activeElement)) return;
  p.style.display = "flex";
  const dflt = (Math.round((L / 2) * 100) / 100).toFixed(2); // default = exact semicircle
  p.innerHTML = `<b>${esc(t("e_bulge"))}</b> <span style="color:#868e96;font-size:12px">${esc(t("e_bulge_hint"))}</span>
    ${esc(t("e_fillet_radius"))} <input type="number" step="0.5" min="${dflt}" id="ebR" value="${dflt}" style="width:80px"> mm
    <label style="margin-left:8px;font-size:13px"><input type="checkbox" id="ebConcave"> ${esc(t("e_bulge_concave"))}</label>
    <button class="btn sm pri" id="ebApply">${esc(t("e_bulge_apply"))}</button>`;
  const apply = () => {
    const R = parseFloat($("ebR").value); if (!isFinite(R) || R <= 0) return;
    const sel2 = E.bulgeSel; if (!sel2) return;
    const pth2 = ST.box.paths[sel2.pi]; if (!pth2) return;
    const a2 = pth2.pts[sel2.si], b2 = pth2.pts[sel2.sj]; if (!a2 || !b2) return;
    const outward = segOutwardSign(pth2, a2, b2) * ($("ebConcave").checked ? -1 : 1);
    if (applyBulge(sel2.pi, sel2.si, sel2.sj, R, outward)) { E.bulgeSel = null; p.style.display = "none"; render(); }
  };
  $("ebR").onkeydown = ev => { if (ev.key === "Enter") apply(); };
  $("ebApply").onclick = apply;
}
function showOffsetPanel() {
  const p = $("edPanel"), sel = E.offsetSel; if (!sel) { p.style.display = "none"; return; }
  const ch = chainFromPath(sel.pi0); if (!ch) { E.offsetSel = null; p.style.display = "none"; return; }
  if (p.style.display !== "none" && p.contains(document.activeElement)) return;
  p.style.display = "flex";
  const dflt = E.lastOffsetDist || 2;
  p.innerHTML = `<b>${esc(t("e_offset"))}</b> <span style="color:#868e96;font-size:12px">${esc(t("e_offset_hint"))}</span>
    ${esc(t("e_offset_dist"))} <input type="number" step="0.1" min="0.01" id="eoD" value="${dflt}" style="width:80px"> mm
    <label style="margin-left:8px;font-size:13px"><input type="checkbox" id="eoInward"> ${esc(t("e_offset_inward"))}</label>
    <span class="lbl" style="margin-left:8px">${esc(t("e_offset_type"))}</span>
    <select id="eoRole">${["cut", "crease", "perf", "groove"].map(r => `<option value="${r}" ${E.role === r ? "selected" : ""}>${esc(t("e_" + r))}</option>`).join("")}</select>
    <button class="btn sm pri" id="eoApply">${esc(t("e_offset_apply"))}</button>`;
  const apply = () => {
    const D = parseFloat($("eoD").value); if (!isFinite(D) || D <= 0) return;
    const sel2 = E.offsetSel; if (!sel2) return;
    E.lastOffsetDist = D;
    if (applyOffset(sel2.pi0, D, $("eoInward").checked, $("eoRole").value)) { E.offsetSel = null; p.style.display = "none"; render(); }
  };
  $("eoD").onkeydown = ev => { if (ev.key === "Enter") apply(); };
  $("eoApply").onclick = apply;
}
function snapEd(px, py, ortho, from, skip) {
  let x = wx(px), y = wy(py), best = null, bd = 10;
  ST.box.paths.forEach((p, pi) => p.pts.forEach((q, ni) => { if (skip && skip.some(s => s.pi === pi && s.ni === ni)) return; const d = Math.hypot(sx(q[0]) - px, sy(q[1]) - py); if (d < bd) { bd = d; best = q; } }));
  /* a circle-like closed path's centre is a real reference point too (like a SolidWorks sketch
     centre point) -- let Línea/Rectángulo/Círculo/Cota snap onto it, not just onto its 64 nodes. */
  ST.box.paths.forEach((p, pi) => {
    if (!p.closed) return;
    const info = closedShapeInfo(pi); if (!info) return;
    const d = Math.hypot(sx(info.cx) - px, sy(info.cy) - py);
    if (d < bd) { bd = d; best = [info.cx, info.cy]; }
  });
  if (best) return [best[0], best[1], true];
  let gx = null, gy = null;
  ST.box.paths.forEach((p, pi) => p.pts.forEach((q, ni) => { if (skip && skip.some(s => s.pi === pi && s.ni === ni)) return; if (Math.abs(sx(q[0]) - px) < 6) gx = q[0]; if (Math.abs(sy(q[1]) - py) < 6) gy = q[1]; }));
  if (gx !== null) x = gx; if (gy !== null) y = gy;
  if (ortho && from) { if (Math.abs(x - from[0]) > Math.abs(y - from[1])) y = from[1]; else x = from[0]; }
  return [Math.round(x * 100) / 100, Math.round(y * 100) / 100, false];
}
/* Like snapEd, but for the Cota tool specifically: it recognises FOUR kinds of click target --
   a literal node, a circle's centre, a circle's BOUNDARY (not necessarily one of its 64 tessellation
   vertices, and not necessarily pixel-precise either -- see below), and a line's INTERIOR -- and picks
   whichever is genuinely the closest to the click, instead of checking them in a fixed order where an
   early, loosely-toleranced check (e.g. "any node within 9px") could win over something that's
   actually much closer (a line running right under the click, in a dense dieline where nodes are
   everywhere). That ordering bug is exactly what made "centre, then click a wall" keep landing on
   whatever corner node happened to be nearby instead of the wall itself.
   The circle-edge/ring check is deliberately generous about DISTANCE (not just "within a few px of the
   ring"): a real CAD radius dimension is routinely drawn with a witness line running well past the
   part's own edge, so a click anywhere "clearly in the vicinity" of a circle (not basically on top of
   its centre, not wildly far away either) is read as aiming at that circle's edge at the clicked
   angle -- the MEASURED point still snaps exactly onto the circle's current, true boundary; only the
   tolerance for RECOGNISING the click is generous, so the arrow's drawn length is always correct even
   when the click that placed it wasn't anywhere near the rim.
   Returns {p:[x,y], anchor} where anchor is null for an ordinary node/free-space click and otherwise
   one of the tags syncDimAnchors()/setDimDist() understand: {kind:"circleCenter", ref},
   {kind:"circleEdge", ref, angle} or {kind:"line", ref}. */
function dimClickPoint(px, py, ortho, from) {
  const k = sx(1) - sx(0);   // screen px per world mm
  const cands = [];

  { let best = null, bd = 9;   // 1) literal node -- tight tolerance, so it only wins when genuinely aimed at
    ST.box.paths.forEach((p, pi) => {
      if (p.closed && closedShapeInfo(pi)) return;   // a circle-like closed path's 64 tessellation vertices are NOT meaningful "corners" to anchor to -- any of them sits within a few px of countless others for a typically-sized circle, which would make almost every click on the rim resolve to an arbitrary vertex instead of the (semantically correct, resize/move-safe, chord-vs-diameter-aware) circleEdge anchor below
      p.pts.forEach((q, ni) => { const d = Math.hypot(sx(q[0]) - px, sy(q[1]) - py); if (d < bd) { bd = d; best = q; } });
    });
    if (best) cands.push({ d: bd, p: best.slice(), anchor: null }); }

  { let best = null, bd = 10;   // 2) circle centre -- tight tolerance, same idea
    ST.box.paths.forEach((p, pi) => { if (!p.closed) return; const info = closedShapeInfo(pi); if (!info) return;
      const d = Math.hypot(sx(info.cx) - px, sy(info.cy) - py); if (d < bd) { bd = d; best = info; } });
    if (best) cands.push({ d: bd, p: [best.cx, best.cy], anchor: { kind: "circleCenter", ref: circleRef(best) } }); }

  { let best = null, bestBand = Infinity;   // 3) circle edge/ring -- see the long comment above for why this is generous
    ST.box.paths.forEach((p, pi) => { if (!p.closed) return; const info = closedShapeInfo(pi); if (!info) return;
      const scx = sx(info.cx), scy = sy(info.cy), scr = info.r * k, dc = Math.hypot(px - scx, py - scy);
      if (dc < 0.1 * scr || dc > 3 * scr) return;   // too close to the centre (that's its own, separate anchor) or too far to plausibly mean this circle
      const band = Math.abs(dc - scr);   // how far THIS click is from THIS circle's ring, in px -- used only to pick the best circle among several candidates, never clamped away before that comparison
      if (band < bestBand) { bestBand = band; best = info; }
    });
    if (best) { const ang = Math.atan2(wy(py) - best.cy, wx(px) - best.cx);
      /* for competing against node/centre/line candidates (which all use real pixel distances to the
         click), cap this pick's score at a modest ceiling rather than letting the true (possibly huge,
         for a deliberate witness-line overshoot) ring-band count against it -- a legitimate overshoot
         must never lose to, say, a line that merely happens to be a little closer to the raw click.
         But an exact, precise on-ring click (the common case) keeps its real, even-smaller distance,
         so it still properly outcompetes a nearby line or node that's merely "close enough" rather
         than genuinely closer -- capping unconditionally at a flat value (the earlier bug here) let an
         unrelated line a few px away win even over a pixel-perfect ring hit. */
      cands.push({ d: Math.min(bestBand, 12), p: [rnd2(best.cx + best.r * Math.cos(ang)), rnd2(best.cy + best.r * Math.sin(ang))], anchor: { kind: "circleEdge", ref: circleRef(best), angle: ang } }); } }

  { let best = null, bd = 14;   // 4) line interior (its own endpoints are the node check's job, above)
    ST.box.paths.forEach((p, pi) => {
      if (p.closed && closedShapeInfo(pi)) return;   // a circle-like closed path's own 64 tiny tessellation edges are NOT "a line" for this purpose -- that's what the circleEdge check above is for, and without this a click near the rim would spuriously match one of those tiny chords instead
      segsOf(p).forEach(([i, j]) => {
        const A = p.pts[i], B = p.pts[j], [d, u] = dSeg(px, py, A, B);
        if (u > 0.04 && u < 0.96 && d < bd) { bd = d; best = { pi, i, j, A, B, u }; }
      });
    });
    if (best) {
      /* the stored point is the perpendicular foot of the dimension's OTHER end ("from", the first
         point already placed) projected onto this line -- not of the raw click -- so a centre-to-line
         Cota reads the true perpendicular distance from the moment it's placed, rather than only
         converging to it the next time something else triggers a sync pass. For the FIRST click of a
         new dimension there's no "from" yet, so fall back to the click's own projected position. */
      const foot = from ? projectOntoSeg(from, best.A, best.B) : [rnd2(best.A[0] + (best.B[0] - best.A[0]) * best.u), rnd2(best.A[1] + (best.B[1] - best.A[1]) * best.u)];
      cands.push({ d: bd, p: foot, anchor: { kind: "line", ref: lineRef(best.pi, best.i, best.j, best.A, best.B) } }); } }

  if (!cands.length) { const [sxp, syp] = snapEd(px, py, ortho, from); return { p: [sxp, syp], anchor: null }; }
  cands.sort((a, b) => a.d - b.d);
  return { p: cands[0].p, anchor: cands[0].anchor };
}
function deleteSeg(pi, si) {
  const P = ST.box.paths, p = P[pi], n = p.pts.length;
  if (p.closed) { const pts = []; for (let k = 1; k <= n; k++) pts.push(p.pts[(si + k) % n]); P[pi] = { g: p.g, closed: false, pts }; }
  else { const A = p.pts.slice(0, si + 1), B = p.pts.slice(si + 1), out = []; if (A.length > 1) out.push({ g: p.g, closed: false, pts: A }); if (B.length > 1) out.push({ g: p.g, closed: false, pts: B }); P.splice(pi, 1, ...out); }
}
function deleteNode(pi, ni) { const P = ST.box.paths, p = P[pi]; p.pts.splice(ni, 1); if (p.pts.length < (p.closed ? 3 : 2)) P.splice(pi, 1); }
function setSegRole(pi, si, role) { const p = ST.box.paths[pi]; if (p.g === role) return; const j = (si + 1) % p.pts.length, a = p.pts[si].slice(), b = p.pts[j].slice(); deleteSeg(pi, si); ST.box.paths.push({ g: role, closed: false, pts: [a, b] }); }
function splitSeg(pi, si, pt) { ST.box.paths[pi].pts.splice(si + 1, 0, pt); }
function linked(pi, ni) { const q = ST.box.paths[pi].pts[ni], out = []; ST.box.paths.forEach((p, a) => p.pts.forEach((r, b) => { if (Math.hypot(r[0] - q[0], r[1] - q[1]) < 0.06) out.push({ pi: a, ni: b }); })); return out; }
/* The full set of nodes that should move TOGETHER, rigidly, with the given one -- used by every
   "drag this edge to a new distance/length" path (a Cota's line-to-line move, moveLineByTracked's
   weld-following, and the plain node fallback's expandRigidLineHits) so a dimension FIXING a shape's
   own size (its height, its width -- another Cota measured between two of ITS OWN nodes/edges) keeps
   meaning what it says even after some OTHER Cota (say, its distance to a nearby wall) moves it:
   - a plain 4-point closed RECTANGLE, or a genuine CIRCLE (closedShapeInfo, which checks roundness,
     not just "closed") -- a small, self-contained "part" like a flap or crease cutout -- moves as a
     whole: every one of its own vertices shifts by the same amount, so its own size never silently
     changes just because something touched one of its edges. Deliberately NARROW: the box's own main
     outline is ALSO a closed path (every folding carton is one continuous contour), often with dozens
     of vertices for its flaps -- treating THAT as "one rigid part to drag whole" from a single Cota
     touching any one of its corners would be a disaster, so only the two genuinely unambiguous,
     simple-shape cases above qualify; closedShapeInfo's own roundness check is what keeps the main
     outline out of the circle case, and the exact-4-points check keeps it out of the rectangle case.
   - an OPEN path with exactly two points (a free-standing reference line) also moves as a whole --
     see expandRigidLineHits's original v0.10.36 reasoning: a 2-point line has no shape beyond its own
     position and angle, so moving only one end would bend it.
   - anything else (the box's main outline, or any other open multi-segment polyline) is left alone
     beyond the literal weld-linked point: there's no single well-defined "whole part" to drag along
     with it, and dragging dozens of unrelated vertices together would be worse than the bug this is
     fixing. */
function rigidShapeHits(pi, ni) {
  const p = ST.box.paths[pi];
  if (p && p.closed && (p.pts.length === 4 || closedShapeInfo(pi))) return p.pts.map((_, j) => ({ pi, ni: j }));
  if (p && !p.closed && p.pts.length === 2) return [{ pi, ni: 0 }, { pi, ni: 1 }];
  return linked(pi, ni);
}
/* Dragging a single corner of a plain 4-point rectangle used to just move that ONE point, free to
   warp the rectangle into any quadrilateral (or worse, a self-crossing shape) -- inconsistent with
   every OTHER way of touching a rectangle, which already treat it as one rigid, always-a-rectangle
   part: a size Cota resizes it keeping the opposite side fixed (rigidShapeHits), a distance Cota or a
   Paralelo/Perpendicular relation translates/rotates it whole. Client's report: "no debería mantener
   la forma rectangular? ... me permitió mover los nodos hasta hacer algo totalmente distinto a un
   rectángulo". This computes the OTHER 3 corners' new positions for a corner-handle resize (like
   dragging a selection-box handle in any vector editor): the diagonally OPPOSITE corner never moves;
   the two adjacent corners slide along their own current edge directions (so a rectangle that was
   rotated by a relation resizes along ITS OWN axes, not the world's); the dragged corner lands exactly
   on the requested point. Returns null if "pi" isn't a plain closed 4-point path (anything else keeps
   its previous, simple single-node-drag behaviour, e.g. the box's own multi-vertex outline). */
function rectCornerResize(pi, ni, newPt) {
  const p = ST.box.paths[pi]; if (!p || !p.closed || p.pts.length !== 4) return null;
  const n = 4, prev = (ni - 1 + n) % n, next = (ni + 1) % n, opp = (ni + 2) % n;
  const O = p.pts[opp];
  const unit = q => { const dx = q[0] - O[0], dy = q[1] - O[1], len = Math.hypot(dx, dy); return len < 1e-9 ? [1, 0] : [dx / len, dy / len]; };
  const u = unit(p.pts[prev]), v = unit(p.pts[next]);
  const dx = newPt[0] - O[0], dy = newPt[1] - O[1];
  const du = dx * u[0] + dy * u[1], dv = dx * v[0] + dy * v[1];
  const r2 = x => Math.round(x * 100) / 100;
  const newPrev = [r2(O[0] + du * u[0]), r2(O[1] + du * u[1])];
  const newNext = [r2(O[0] + dv * v[0]), r2(O[1] + dv * v[1])];
  const newNi = [r2(newPrev[0] + newNext[0] - O[0]), r2(newPrev[1] + newNext[1] - O[1])];
  const out = p.pts.map(q => q.slice());
  out[ni] = newNi; out[prev] = newPrev; out[next] = newNext;
  return out;
}
/* Fijar/desfijar ("pin") a node so it can't be dragged by accident -- useful above all for a circle's
   centre, kept as a fixed reference point to measure other things from. Pins are identified by their
   own coordinate (not a path/node index, which can shift as autoIntersect()/weldCollinear() insert or
   remove points elsewhere), live outside the undo/redo history on purpose (pinning is a standing
   choice, not a geometry edit to undo together with something else), and only block dragging that
   node/centre -- deleting the whole shape still works. */
function isPinned(pt) { return (ST.box.pins || []).some(q => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 0.03); }
function togglePin(pt) {
  ST.box.pins = ST.box.pins || [];
  const idx = ST.box.pins.findIndex(q => Math.hypot(q[0] - pt[0], q[1] - pt[1]) < 0.03);
  if (idx >= 0) ST.box.pins.splice(idx, 1); else ST.box.pins.push(pt.slice());
  syncSoon();
}
const rnd2 = v => Math.round(v * 100) / 100;
const samePt = (a, b, tol) => Math.hypot(a[0] - b[0], a[1] - b[1]) < (tol || 0.03);
/* perpendicular distance of B from the line A-C: ~0 means A, B, C lie on one straight line */
function collinear3(A, B, C, tol) {
  const dx = C[0] - A[0], dy = C[1] - A[1], len = Math.hypot(dx, dy); if (len < 1e-6) return true;
  return Math.abs((B[0] - A[0]) * dy - (B[1] - A[1]) * dx) / len < (tol || 0.03);
}
/* strict interior crossing of segments A-B and C-D: param t along A-B (0 < t < 1), or null (parallel / only touching at an endpoint) */
function segXParam(A, B, C, D) {
  const rx = B[0] - A[0], ry = B[1] - A[1], sx_ = D[0] - C[0], sy_ = D[1] - C[1], rxs = rx * sy_ - ry * sx_;
  if (Math.abs(rxs) < 1e-9) return null;
  const qpx = C[0] - A[0], qpy = C[1] - A[1], tt = (qpx * sy_ - qpy * sx_) / rxs, u = (qpx * ry - qpy * rx) / rxs, e = 1e-6;
  return (tt > e && tt < 1 - e && u > e && u < 1 - e) ? tt : null;
}
/* Auto-weld (after a line is drawn or a node is moved so it lines up with its neighbour):
   1) two separate open lines of the same role that now meet end-to-end and run straight become one line;
   2) a node that ends up exactly between its neighbours on one open line is dropped as redundant.
   Closed shapes (circles, imported outlines) are left alone — a fine curve tessellation is not "redundant". */
function weldCollinear() {
  const P = ST.box.paths; let changed = true, guard = 0;
  while (changed && guard++ < 200) {
    changed = false;
    for (let i = 0; i < P.length && !changed; i++) {
      const p = P[i]; if (p.closed || p.pts.length < 2) continue;
      for (let j = 0; j < P.length && !changed; j++) {
        if (i === j) continue;
        const q = P[j]; if (q.closed || q.g !== p.g || q.pts.length < 2) continue;
        const pA = p.pts[0], pB = p.pts[p.pts.length - 1], qA = q.pts[0], qB = q.pts[q.pts.length - 1];
        let merged = null;
        if (samePt(pB, qA) && collinear3(p.pts[p.pts.length - 2], pB, q.pts[1])) merged = p.pts.concat(q.pts.slice(1));
        else if (samePt(pB, qB) && collinear3(p.pts[p.pts.length - 2], pB, q.pts[q.pts.length - 2])) merged = p.pts.concat(q.pts.slice(0, -1).slice().reverse());
        else if (samePt(pA, qB) && collinear3(p.pts[1], pA, q.pts[q.pts.length - 2])) merged = q.pts.concat(p.pts.slice(1));
        else if (samePt(pA, qA) && collinear3(p.pts[1], pA, q.pts[1])) merged = q.pts.slice().reverse().concat(p.pts.slice(1));
        if (merged) {
          /* keep whichever of the two source paths already had a stable id (see ensurePathIds, used
             by sketch relations) -- otherwise welding two collinear lines into one silently orphans
             any relation that pointed at either of them, even though the line itself didn't really
             go anywhere. Point-array indices stored in a relation can still shift here (q's points
             may now come BEFORE p's), but findLine()'s within-path lookup re-finds the segment by
             its own coordinates when the index no longer lines up, so that part is already safe. */
          const np = { g: p.g, closed: false, pts: merged.map(pt => pt.slice()), id: p.id !== undefined ? p.id : q.id };
          if (np.pts.length > 2 && samePt(np.pts[0], np.pts[np.pts.length - 1])) { np.pts.pop(); np.closed = true; }
          const lo = Math.min(i, j), hi = Math.max(i, j); P.splice(hi, 1); P.splice(lo, 1, np); changed = true;
        }
      }
    }
    P.forEach(p => {
      if (p.closed || p.pts.length < 3) return;
      const keep = [p.pts[0]];
      for (let k = 1; k < p.pts.length - 1; k++) { if (collinear3(p.pts[k - 1], p.pts[k], p.pts[k + 1], 0.012)) { changed = true; continue; } keep.push(p.pts[k]); }
      keep.push(p.pts[p.pts.length - 1]);
      if (keep.length !== p.pts.length) p.pts = keep;
    });
  }
}
/* Auto-intersect (like SolidWorks splitting sketch entities where they cross): whenever one path's
   edge genuinely crosses through another path's edge, insert the exact same point into BOTH paths at
   that spot, so afterward it's a real, shared anchor node — not two lines that only look like they
   touch. This is what lets Recortar/Nodos/Cota act on the crossing. Only strict interior crossings
   count (segXParam already excludes merely touching at a shared endpoint or running tangent without
   truly crossing), so drawing something that just grazes another line does nothing here, same as a
   real CAD program wouldn't invent a relation where there isn't one. Runs after every draw/move,
   alongside weldCollinear(). */
function autoIntersect() {
  const P = ST.box.paths; let changed = true, guard = 0;
  while (changed && guard++ < 400) {
    changed = false;
    for (let pi = 0; pi < P.length && !changed; pi++) {
      const p = P[pi];
      for (const [i, j] of segsOf(p)) {
        if (changed) break;
        const A = p.pts[i], B = p.pts[j];
        for (let qi = 0; qi < P.length && !changed; qi++) {
          if (qi === pi) continue;
          const q = P[qi];
          for (const [k, l] of segsOf(q)) {
            const C = q.pts[k], D = q.pts[l];
            const tt = segXParam(A, B, C, D);
            if (tt === null) continue;
            const pt = [rnd2(A[0] + (B[0] - A[0]) * tt), rnd2(A[1] + (B[1] - A[1]) * tt)];
            if (samePt(pt, A) || samePt(pt, B) || samePt(pt, C) || samePt(pt, D)) continue;
            splitSeg(pi, i, pt.slice());
            splitSeg(qi, k, pt.slice());
            changed = true;
            break;
          }
        }
      }
    }
  }
}
/* Trim: remove the piece of the clicked sub-segment between the nearest crossings with any other line on each side
   (falling back to the segment's own ends when there's no crossing on that side), splitting the path there.
   Fast path: the clicked edge itself crosses some other path -- cut it precisely at the exact
   interpolated crossing point(s) either side of the click, same as always.
   Client's report: that fast path alone isn't enough for a circle (drawn as a 64-gon). A diameter-
   like line through it, or the circle itself, gets auto-split by autoIntersect() right where it
   crosses -- but EVERY OTHER tiny edge around the circle (or an already-isolated middle piece of a
   line that was split before) has no crossing of its own on that exact edge, even though the circle
   as a whole plainly does, a bit further around. SolidWorks' Trim Entities still removes "this whole
   side of it" in one click there; the fast path's purely-local segment math can't see that. Fallback:
   walk the path's own point chain away from the clicked edge in both directions until hitting a
   vertex that coincides with a point on some OTHER path (i.e. a real crossing autoIntersect already
   left there) -- that's the same two bounding points a human eye would use -- and remove everything
   between them. A closed shape (the circle) becomes an open arc running the OTHER way around, i.e.
   exactly the complementary half kept; nothing bounding it anywhere means it's an isolated entity on
   its own, which is simply deleted whole. */
function trimAt(pi, si, uClick) {
  const p = ST.box.paths[pi], n = p.pts.length, sj = (si + 1) % n, A = p.pts[si], B = p.pts[sj];
  const ts = [];
  ST.box.paths.forEach((q, qi) => segsOf(q).forEach(([i, j]) => { if (qi === pi && i === si) return; const tt = segXParam(A, B, q.pts[i], q.pts[j]); if (tt !== null) ts.push(tt); }));
  push();
  if (ts.length) {
    let tLo = 0, tHi = 1;
    ts.forEach(tt => { if (tt <= uClick && tt > tLo) tLo = tt; if (tt >= uClick && tt < tHi) tHi = tt; });
    const lerp = tt => [rnd2(A[0] + (B[0] - A[0]) * tt), rnd2(A[1] + (B[1] - A[1]) * tt)];
    const keepA = tLo > 1e-6 ? lerp(tLo) : null, keepB = tHi < 1 - 1e-6 ? lerp(tHi) : null;
    if (p.closed) {
      const mid = []; for (let k = (sj + 1) % n; k !== si; k = (k + 1) % n) mid.push(p.pts[k].slice());
      const pts = []; if (keepB) pts.push(keepB); pts.push(...mid); if (keepA) pts.push(keepA);
      if (pts.length > 1) P_setAt(pi, { g: p.g, closed: false, pts }); else ST.box.paths.splice(pi, 1);
    } else {
      const out = [];
      if (keepA) { const s = p.pts.slice(0, si + 1).map(q => q.slice()); s.push(keepA); if (s.length > 1) out.push({ g: p.g, closed: false, pts: s }); }
      if (keepB) { const s = p.pts.slice(sj).map(q => q.slice()); s.unshift(keepB); if (s.length > 1) out.push({ g: p.g, closed: false, pts: s }); }
      ST.box.paths.splice(pi, 1, ...out);
    }
  } else {
    const isXVert = k => ST.box.paths.some((q, qi) => qi !== pi && q.pts.some(r => samePt(r, p.pts[k])));
    let lo = null, hi = null;
    if (p.closed) {
      for (let k = si, steps = 0; steps <= n; k = (k - 1 + n) % n, steps++) { if (isXVert(k)) { lo = k; break; } }
      for (let k = sj, steps = 0; steps <= n; k = (k + 1) % n, steps++) { if (isXVert(k)) { hi = k; break; } }
    } else {
      for (let k = si; k >= 0; k--) { if (isXVert(k)) { lo = k; break; } }
      for (let k = sj; k < n; k++) { if (isXVert(k)) { hi = k; break; } }
    }
    if (lo === null && hi === null) { ST.box.paths.splice(pi, 1); }
    else if (p.closed) {
      if (lo === null || hi === null || lo === hi) { ST.box.paths.splice(pi, 1); }
      else { const kept = []; for (let k = hi; k !== lo; k = (k + 1) % n) kept.push(p.pts[k].slice()); kept.push(p.pts[lo].slice());
        if (kept.length > 1) P_setAt(pi, { g: p.g, closed: false, pts: kept }); else ST.box.paths.splice(pi, 1); }
    } else {
      const out = [];
      if (lo !== null && lo > 0) out.push({ g: p.g, closed: false, pts: p.pts.slice(0, lo + 1).map(q => q.slice()) });
      if (hi !== null && hi < n - 1) out.push({ g: p.g, closed: false, pts: p.pts.slice(hi).map(q => q.slice()) });
      ST.box.paths.splice(pi, 1, ...out);
    }
  }
  weldCollinear();
  return true;
}
function P_setAt(pi, path) { ST.box.paths.splice(pi, 1, path); }
/* Client's report: manually drawing a circle near a corner, eyeballing it tangent to both edges, and
   then using Recortar (Trim) to cut the corner was "muy difícil" (there's no relation that links a
   circle to a LINE for exact tangency) -- and when the circle fell even slightly short of truly
   touching the line, Trim correctly found no crossing and refused, which READ as a bug but was really
   the awkward workaround failing. A dedicated "Redondear esquina" (fillet) tool removes the whole
   workaround: pick one corner (a vertex with exactly two straight edges meeting there) and a radius,
   and it computes and inserts the exact tangent arc itself -- no manual circle, no tangency-by-eye,
   no separate trim step.
   Standard fillet construction: at corner V between neighbours P and N, let u1/u2 be the unit
   directions from V towards each neighbour. The tangent points sit a distance d = R / tan(angle/2)
   back along each edge from V; the arc's centre sits on the angle's bisector, at R / sin(angle/2) from
   V. Returns { T1, T2, pts } (pts = the tangent points plus the sampled arc BETWEEN them, replacing V)
   or null (with an i18n reason key) if this corner can't be rounded at this radius. */
function filletCornerPts(P, V, N, R) {
  const u1x = P[0] - V[0], u1y = P[1] - V[1], l1 = Math.hypot(u1x, u1y);
  const u2x = N[0] - V[0], u2y = N[1] - V[1], l2 = Math.hypot(u2x, u2y);
  if (l1 < 1e-6 || l2 < 1e-6) return { err: "e_fillet_straight" };
  const ux1 = u1x / l1, uy1 = u1y / l1, ux2 = u2x / l2, uy2 = u2y / l2;
  const dot = Math.max(-1, Math.min(1, ux1 * ux2 + uy1 * uy2)), theta = Math.acos(dot);
  if (theta < 0.01 || theta > Math.PI - 0.01) return { err: "e_fillet_straight" };
  const d = R / Math.tan(theta / 2);
  if (d > l1 - 0.01 || d > l2 - 0.01) return { err: "e_fillet_toolarge" };
  const T1 = [V[0] + ux1 * d, V[1] + uy1 * d], T2 = [V[0] + ux2 * d, V[1] + uy2 * d];
  const bx = ux1 + ux2, by = uy1 + uy2, bl = Math.hypot(bx, by); if (bl < 1e-6) return { err: "e_fillet_straight" };
  const cdist = R / Math.sin(theta / 2), C = [V[0] + bx / bl * cdist, V[1] + by / bl * cdist];
  const a1 = Math.atan2(T1[1] - C[1], T1[0] - C[0]), a2 = Math.atan2(T2[1] - C[1], T2[0] - C[0]);
  let delta = a2 - a1; while (delta > Math.PI) delta -= 2 * Math.PI; while (delta < -Math.PI) delta += 2 * Math.PI;
  const steps = Math.max(4, Math.round(Math.abs(delta) * 180 / Math.PI / 6));
  const arc = []; for (let k = 1; k < steps; k++) { const a = a1 + delta * k / steps; arc.push([rnd2(C[0] + R * Math.cos(a)), rnd2(C[1] + R * Math.sin(a))]); }
  return { pts: [[rnd2(T1[0]), rnd2(T1[1])], ...arc, [rnd2(T2[0]), rnd2(T2[1])]] };
}
/* Applies filletCornerPts() to vertex "ni" of path "pi", replacing that one sharp corner with the
   tangent arc in place. Returns true on success; on failure, toasts the reason and returns false. */
function applyFillet(pi, ni, R) {
  const p = ST.box.paths[pi]; if (!p) return false;
  const n = p.pts.length, prevI = ni - 1 >= 0 ? ni - 1 : (p.closed ? n - 1 : -1), nextI = ni + 1 < n ? ni + 1 : (p.closed ? 0 : -1);
  if (prevI < 0 || nextI < 0 || prevI === nextI) { toast(t("e_fillet_straight"), true); return false; }
  const res = filletCornerPts(p.pts[prevI], p.pts[ni], p.pts[nextI], R);
  if (res.err) { toast(t(res.err), true); return false; }
  push();
  p.pts.splice(ni, 1, ...res.pts);
  weldCollinear(); autoIntersect(); solveConstraints(); syncSoon();
  return true;
}
function circlePts(cx, cy, r, n) { n = n || 64; const o = []; for (let k = 0; k < n; k++) { const a = k / n * 2 * Math.PI; o.push([rnd2(cx + r * Math.cos(a)), rnd2(cy + r * Math.sin(a))]); } return o; }

/* Client's next report: wanting one whole straight SIDE to become a curve (e.g. a rectangle with
   one rounded end, like a stadium shape) ran into the exact same wall the fillet tool above was
   built to remove -- drawing a full circle to overlap TWO other edges and trimming away the
   excess depends on the 64-gon "circle" happening to cross those edges at a clean, unambiguous
   point; a near-miss either refuses to trim ("no se encontró un cruce") or leaves a stray sliver
   node right where the user didn't want one. Same fix, same shape: a one-step "Lado curvo" tool
   that computes the arc directly -- pick one straight edge and a radius (R >= half the edge's
   length), and it replaces that edge, in place, with a circular arc through the SAME two
   endpoints. No separate circle, no eyeballing, no trim.
   Unlike filletCornerPts (which rounds a CORNER between two edges and needs their angle), this
   only has ONE edge and its two fixed endpoints A/B, so the construction is simpler: work in
   local coordinates with the chord's midpoint M at the origin, the chord along local +x and
   "outward" along local +y. For a chord of half-length h=L/2 and radius R (R>=h), the arc's
   centre sits on the INSIDE at local (0,-d), d=sqrt(R^2-h^2) -- 0 exactly when R=h, i.e. a true
   semicircle with the centre ON the chord itself, which is also the common case (R omitted ->
   this tool defaults to it). A point at local x then has local y = -d + sqrt(R^2-x^2): always the
   point on the OUTWARD side of the circle, with no angle/atan2 bookkeeping and no ambiguity in
   that R=h case (where going via centre-relative angles alone can't tell outward from inward). */
function bulgeSegPts(A, B, R, outward) {
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
  if (L < 1e-6) return { err: "e_bulge_straight" };
  if (R < L / 2 - 0.01) return { err: "e_bulge_toosmall" };
  const ux = dx / L, uy = dy / L, nx = -uy * outward, ny = ux * outward;
  const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2, h = L / 2;
  const d = Math.sqrt(Math.max(0, R * R - h * h));
  const halfAngle = Math.asin(Math.min(1, h / R)), steps = Math.max(6, Math.round(2 * halfAngle * 180 / Math.PI / 6));
  const pts = [];
  for (let k = 1; k < steps; k++) {
    const x = -h + (L * k) / steps, y = -d + Math.sqrt(Math.max(0, R * R - x * x));
    pts.push([rnd2(mx + ux * x + nx * y), rnd2(my + uy * x + ny * y)]);
  }
  return { pts };
}
/* Which of the two normal directions to a segment counts as "outward": away from the shape's own
   centre (a plain vertex average, not a true area centroid -- plenty good enough to tell which
   side is "outside" for the box/dieline shapes this tool is for; same spirit as closedShapeInfo's
   own bbox-centre heuristic elsewhere in this file). Returns +1 or -1 to scale the unit normal by. */
function segOutwardSign(p, A, B) {
  const dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, nx = -uy, ny = ux;
  let cx = 0, cy = 0; p.pts.forEach(q => { cx += q[0]; cy += q[1]; }); cx /= p.pts.length; cy /= p.pts.length;
  const mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
  return ((mx - cx) * nx + (my - cy) * ny) >= 0 ? 1 : -1;
}
/* Applies bulgeSegPts() to the edge (si,sj) of path pi, splicing the arc's own points in between
   -- A and B themselves are untouched, same as a DXF polyline segment's "bulge" factor. Returns
   true on success; on failure, toasts the reason and returns false. */
function applyBulge(pi, si, sj, R, outward) {
  const p = ST.box.paths[pi]; if (!p) return false;
  const res = bulgeSegPts(p.pts[si], p.pts[sj], R, outward);
  if (res.err) { toast(t(res.err), true); return false; }
  push();
  p.pts.splice(si + 1, 0, ...res.pts);
  weldCollinear(); autoIntersect(); solveConstraints(); syncSoon();
  return true;
}
/* Desfase (offset): the user's own complaint was that drawing a parallel line next to a cut that
   bends at a corner meant placing every node by hand and dimensioning EACH straight stretch to the
   same distance separately -- tedious, and only as accurate as each individual Cota. This walks the
   WHOLE connected run of same-role open lines through the one clicked (stopping at any branch or
   dead end, so it never guesses past an ambiguous junction), and offsets every stretch of it by one
   distance in one shot, mitering the corners properly (as a true line-line intersection of each
   pair of neighbouring offset segments, not just two disconnected parallel stretches) -- the same
   thing a CAD "offset" tool does to a polyline. The clicked lines themselves are left untouched; the
   result is added as one brand-new path. Only paths that are still exactly 2+ points and share the
   SAME role as the one you clicked are followed -- mixing a cut and a crease into one offset run
   wouldn't mean anything. */
function chainFromPath(pi0) {
  const P = ST.box.paths, p0 = P[pi0]; if (!p0 || p0.pts.length < 2) return null;
  if (p0.closed) return { pis: [pi0], pts: p0.pts.map(q => q.slice()), closed: true, role: p0.g };
  const role = p0.g, used = new Set([pi0]);
  let chain = p0.pts.map(q => q.slice());
  const neighborsOf = end => P.map((q, i) => ({ q, i })).filter(({ q, i }) => !used.has(i) && !q.closed && q.g === role && q.pts.length >= 2
    && (samePt(q.pts[0], end) || samePt(q.pts[q.pts.length - 1], end)));
  const extend = fromFront => {
    let guard = 0;
    while (guard++ < 500) {
      const end = fromFront ? chain[0] : chain[chain.length - 1];
      const hits = neighborsOf(end); if (hits.length !== 1) break; // 0 = dead end, 2+ = branch -> stop either way
      const { q, i } = hits[0]; used.add(i);
      // Orient q's own points so the end that matches `end` lands where it needs to for a clean
      // concat (last, when prepending; first, when appending) -- then drop that duplicate point.
      if (fromFront) {
        const seq = (samePt(q.pts[q.pts.length - 1], end) ? q.pts : q.pts.slice().reverse()).map(pt => pt.slice());
        chain = seq.slice(0, -1).concat(chain);
      } else {
        const seq = (samePt(q.pts[0], end) ? q.pts : q.pts.slice().reverse()).map(pt => pt.slice());
        chain = chain.concat(seq.slice(1));
      }
    }
  };
  extend(false); extend(true);
  return { pis: Array.from(used), pts: chain, closed: false, role };
}
/* +1/-1 scaling for a segment's (A,B) direction rotated 90° -- "outward" meaning per offsetChainPts'
   own convention below (so the two always agree on which literal direction counts as which). */
function chainOutwardSign(pts) {
  let cx = 0, cy = 0; pts.forEach(q => { cx += q[0]; cy += q[1]; }); cx /= pts.length; cy /= pts.length;
  const A = pts[0], B = pts[1] || pts[0], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
  const ux = dx / L, uy = dy / L, nx = uy, ny = -ux, mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
  return ((mx - cx) * nx + (my - cy) * ny) >= 0;
}
/* Offsets an (open or closed) chain of points by `dist` along one consistent side -- the SAME
   rotation of each segment's own direction for every segment, not re-derived per segment (that's
   what keeps a concave corner from flipping to the wrong side). Each new vertex is the actual
   line-line intersection of its two neighbouring offset segments (a true CAD miter join), falling
   back to the raw offset endpoint only in the degenerate case of two near-parallel segments. */
function offsetChainPts(pts, dist, outward, closed) {
  // Real-world chains -- especially a circle's 64-point tessellation after it's been through
  // autoIntersect/weldCollinear a few times, or any hand-edited polygon -- can pick up a near-
  // duplicate point (two vertices a hair apart) that produces a zero-length segment having
  // nothing to do with the offset itself. Drop those first so one stray duplicate doesn't block
  // the whole operation; this never changes the shape's actual outline.
  const DUP = 1e-3;
  pts = pts.filter((q, i) => i === 0 || Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]) > DUP);
  if (closed && pts.length > 1 && Math.hypot(pts[0][0] - pts[pts.length - 1][0], pts[0][1] - pts[pts.length - 1][1]) <= DUP) pts = pts.slice(0, -1);
  const n = pts.length; if (n < 2) return null;
  const nseg = closed ? n : n - 1, segs = [];
  for (let i = 0; i < nseg; i++) {
    const A = pts[i], B = pts[(i + 1) % n], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy);
    if (L < 1e-6) return null;
    const ux = dx / L, uy = dy / L, nx = outward ? uy : -uy, ny = outward ? -ux : ux;
    segs.push([[A[0] + nx * dist, A[1] + ny * dist], [B[0] + nx * dist, B[1] + ny * dist]]);
  }
  const lineX = (a1, a2, b1, b2) => {
    const d1x = a2[0] - a1[0], d1y = a2[1] - a1[1], d2x = b2[0] - b1[0], d2y = b2[1] - b1[1], den = d1x * d2y - d1y * d2x;
    if (Math.abs(den) < 1e-9) return null;
    const tt = ((b1[0] - a1[0]) * d2y - (b1[1] - a1[1]) * d2x) / den;
    return [a1[0] + tt * d1x, a1[1] + tt * d1y];
  };
  const R = p => [rnd2(p[0]), rnd2(p[1])], out = [];
  if (!closed) out.push(R(segs[0][0]));
  for (let i = 0; i < nseg; i++) {
    if (closed || i < nseg - 1) { const j = (i + 1) % nseg, ip = lineX(segs[i][0], segs[i][1], segs[j][0], segs[j][1]); out.push(R(ip || segs[i][1])); }
  }
  if (!closed) out.push(R(segs[nseg - 1][1]));
  return out;
}
function applyOffset(pi0, dist, inward, role) {
  const ch = chainFromPath(pi0); if (!ch) { toast(t("e_offset_nochain"), true); return false; }
  const outward = inward ? !chainOutwardSign(ch.pts) : chainOutwardSign(ch.pts);
  const pts = offsetChainPts(ch.pts, dist, outward, ch.closed);
  if (!pts) { toast(t("e_offset_degenerate"), true); return false; }
  push();
  ST.box.paths.push({ g: role, closed: ch.closed, pts });
  weldCollinear(); autoIntersect(); solveConstraints(); syncSoon();
  return true;
}
/* CAD-style pencil cursor: a small crosshair through the exact point the next click will land on,
   plus a ring around it (bigger when it has snapped onto an existing node, like a drafting program). */
function cursorMark(pt) {
  const cx = sx(pt[0]), cy = sy(pt[1]), rad = pt[2] ? 7 : 4;
  return `<line x1="${cx - 9}" y1="${cy}" x2="${cx + 9}" y2="${cy}" stroke="#f59f00" stroke-width="1"/><line x1="${cx}" y1="${cy - 9}" x2="${cx}" y2="${cy + 9}" stroke="#f59f00" stroke-width="1"/><circle cx="${cx}" cy="${cy}" r="${rad}" fill="none" stroke="#f59f00" stroke-width="2"/>`;
}
/* small "pin" glyph drawn just above a fijado (pinned) node or circle centre, class="pinmark" so
   Lite's DOM-only tests can count it despite identifier minification. */
function pinMark(cx, cy) {
  return `<g class="pinmark" style="pointer-events:none"><circle cx="${cx}" cy="${cy}" r="3.2" fill="#b54708" stroke="#fff" stroke-width="0.8"/><line x1="${cx}" y1="${cy + 2.5}" x2="${cx}" y2="${cy + 6}" stroke="#b54708" stroke-width="1.4"/></g>`;
}

svg.addEventListener("pointerdown", e => {
  if (!E.on || state.tab !== "die" || e.button !== 0 || E.space) return;
  ensurePathIds();
  const r = gbr(svg), px = (e.clientX - r.left) / r.k, py = (e.clientY - r.top) / r.k;
  if (e.target.closest && e.target.closest("#edPanel")) return;
  const hn = hitNode(px, py), hs = hitSeg(px, py);
  if (E.tool === "move") {
    if (hn && hn.circle) {   /* the centre handle: drag moves the whole circle as one object */
      const info = closedShapeInfo(hn.pi);
      e.stopImmediatePropagation(); E.sel = { pi: hn.pi, circle: true }; E.seg = null; E.selDim = null; E.selRel = null;
      if (info && isPinned([info.cx, info.cy])) { toast(t("e_pinned"), true); showNodePanel(); render(); return; }
      E.drag = { circleMove: true, pi: hn.pi, orig: ST.box.paths[hn.pi].pts.map(q => q.slice()), w0: [wx(px), wy(py)], moved: false, id: e.pointerId };
      svg.setPointerCapture(e.pointerId); showNodePanel(); render(); return;
    }
    if (hn) {
      e.stopImmediatePropagation(); E.sel = hn; E.seg = null; E.selDim = null; E.selRel = null;
      if (isPinned(ST.box.paths[hn.pi].pts[hn.ni])) { toast(t("e_pinned"), true); showNodePanel(); render(); return; }
      /* a plain rectangle's corner resizes the whole shape (see rectCornerResize) unless Alt is held,
         which lets you deliberately warp it into an arbitrary quadrilateral when you really want to */
      if (!e.altKey && ST.box.paths[hn.pi] && ST.box.paths[hn.pi].closed && ST.box.paths[hn.pi].pts.length === 4 && linked(hn.pi, hn.ni).length === 1) {
        E.drag = { rectCorner: true, pi: hn.pi, ni: hn.ni, orig: ST.box.paths[hn.pi].pts.map(q => q.slice()), moved: false, id: e.pointerId };
        svg.setPointerCapture(e.pointerId); showNodePanel(); render(); return;
      }
      const grp = e.altKey ? [hn] : linked(hn.pi, hn.ni);
      E.drag = { grp, start: ST.box.paths[hn.pi].pts[hn.ni].slice(), moved: false, id: e.pointerId }; svg.setPointerCapture(e.pointerId); showNodePanel(); render(); return;
    }
    if (hs) {
      const circ = ST.box.paths[hs.pi] && ST.box.paths[hs.pi].closed ? closedShapeInfo(hs.pi) : null;
      if (circ) {   /* the ring itself: drag resizes the radius uniformly; a plain click (no drag) just selects the circle */
        e.stopImmediatePropagation(); E.sel = { pi: hs.pi, circle: true }; E.seg = null; E.selDim = null; E.selRel = null;
        E.drag = { circleResize: true, pi: hs.pi, orig: ST.box.paths[hs.pi].pts.map(q => q.slice()), cx: circ.cx, cy: circ.cy, r0: circ.r, moved: false, id: e.pointerId };
        svg.setPointerCapture(e.pointerId); showNodePanel(); render(); return;
      }
    }
    if (hs) {   /* a whole line: drag to move it, click to see / change its length */
      e.stopImmediatePropagation(); const P = ST.box.paths, p = P[hs.pi], a = { pi: hs.pi, ni: hs.si }, b = { pi: hs.pi, ni: hs.sj };
      const grp = []; [...linked(a.pi, a.ni), ...linked(b.pi, b.ni)].forEach(g => { if (!grp.some(h => h.pi === g.pi && h.ni === g.ni)) grp.push(g); });
      const A = p.pts[hs.si], B = p.pts[hs.sj], axis = Math.abs(A[1] - B[1]) < 0.05 ? "h" : Math.abs(A[0] - B[0]) < 0.05 ? "v" : "free";
      E.sel = null; E.selDim = null; E.selRel = null; E.lastMove = null; E.seg = { pi: hs.pi, si: hs.si, sj: hs.sj }; E.drag = { seg: true, oa: A.slice(), ob: B.slice(), dx: 0, dy: 0, grp, orig: grp.map(g => P[g.pi].pts[g.ni].slice()), w0: [wx(px), wy(py)], axis, moved: false, id: e.pointerId };
      svg.setPointerCapture(e.pointerId); showNodePanel(); render(); return;
    }
    /* nothing else there: a manually-placed dimension (Cota) can be selected straight from Nodos too,
       like any other sketch entity in a CAD program — no need to switch into the Cota tool just to
       pick one up, delete it, or edit its value. */
    { const diHit = hitDim(px, py);
      /* a plain click just selects it (same as before); a DRAG pushes the dimension's own line+label
         off to either side, like dragging a dimension in SolidWorks -- see E.drag.dimOffset below and
         dimOffsetLine()/hitDim() above, which already draw/hit-test at the offset position. */
      if (diHit !== null) {
        e.stopImmediatePropagation(); E.sel = null; E.seg = null; E.selDim = diHit; E.selRel = null; showDimPanel(diHit);
        const m = ST.box.dims[diHit];
        E.drag = { dimOffset: true, mi: diHit, a: m.a.slice(), b: m.b.slice(), moved: false, id: e.pointerId };
        svg.setPointerCapture(e.pointerId); render(); return;
      } }
    { const riHit = hitRel(px, py);
      if (riHit !== null) { e.stopImmediatePropagation(); E.sel = null; E.seg = null; E.selDim = null; E.selRel = riHit; showRelPanel(riHit); render(); return; } }
    E.sel = null; E.seg = null; E.selDim = null; E.selRel = null; $("edPanel").style.display = "none"; showNodePanel(); return;
  }
  e.stopImmediatePropagation();
  if (E.tool === "line") { const p = snapEd(px, py, e.shiftKey, E.pend); if (!E.pend) E.pend = [p[0], p[1]]; else { push(); ST.box.paths.push({ g: E.role, closed: false, pts: [E.pend, [p[0], p[1]]] }); E.pend = null; weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); } render(); return; }
  if (E.tool === "circle") {
    const p = snapEd(px, py, false, null);
    if (!E.pend) { E.pend = [p[0], p[1]]; }
    else {
      const rad = Math.hypot(p[0] - E.pend[0], p[1] - E.pend[1]);
      if (rad > 0.1) { push(); ST.box.paths.push({ g: E.role, closed: true, pts: circlePts(E.pend[0], E.pend[1], rnd2(rad)) }); autoIntersect(); syncSoon(); }
      /* a circle is one finished element, not a chain to keep drawing — drop straight into
         Nodes so the user can immediately select, move or delete what they just made */
      E.pend = null; E.tool = "move"; renderEdTools(); hintEd();
    }
    render(); return;
  }
  if (E.tool === "rect") {
    const p = snapEd(px, py, false, null);
    if (!E.pend) { E.pend = [p[0], p[1]]; }
    else {
      const x0 = Math.min(E.pend[0], p[0]), x1 = Math.max(E.pend[0], p[0]), y0 = Math.min(E.pend[1], p[1]), y1 = Math.max(E.pend[1], p[1]);
      if (x1 - x0 > 0.1 && y1 - y0 > 0.1) { push(); ST.box.paths.push({ g: E.role, closed: true, pts: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]] }); weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); }
      /* a rectangle is one finished element too — same reasoning as the circle tool above */
      E.pend = null; E.tool = "move"; renderEdTools(); hintEd();
    }
    render(); return;
  }
  if (E.tool === "dim") {
    const diHit = hitDim(px, py);
    if (e.shiftKey) { if (diHit !== null) { push(); ST.box.dims.splice(diHit, 1); E.hovDim = null; E.selDim = null; $("edPanel").style.display = "none"; syncSoon(); render(); } return; }
    /* a plain click that lands on a dimension you already placed (and you're not mid-placement of a
       new one) selects it instead, with a panel to type a new value — this is what lets you resize a
       circle, or nudge a distance, by editing the number instead of dragging. */
    if (!E.pend && diHit !== null) {
      E.selDim = diHit; showDimPanel(diHit);
      const m = ST.box.dims[diHit];
      E.drag = { dimOffset: true, mi: diHit, a: m.a.slice(), b: m.b.slice(), moved: false, id: e.pointerId };
      svg.setPointerCapture(e.pointerId); e.stopImmediatePropagation(); render(); return;
    }
    E.selDim = null; $("edPanel").style.display = "none";
    const pick = dimClickPoint(px, py, e.shiftKey, E.pend);
    if (!E.pend) { E.pend = pick.p; E.pendAnchor = pick.anchor; E.pendPx = [px, py]; }
    else {
      /* "did the user actually click a second, different spot" has to be judged from the raw
         screen click, NOT from the final (possibly anchor-projected) world point: when the second
         click is tagged with a "line" anchor, its stored point is the perpendicular FOOT OF THE
         FIRST POINT onto that line -- if the first point already sits on that very line (e.g. both
         clicks landed near the same existing line), that foot is the first point itself, a spurious
         zero world-distance that would otherwise silently swallow an entirely legitimate dimension. */
      const d = Math.hypot(px - E.pendPx[0], py - E.pendPx[1]);
      if (d > 3) {
        push();
        const dim = { a: E.pend, b: pick.p };
        if (E.pendAnchor) dim.aAnchor = E.pendAnchor;
        if (pick.anchor) dim.bAnchor = pick.anchor;
        /* measuring a line's OWN two endpoints directly (both clicks landed on literal, adjacent
           nodes of the very same edge) used to draw the Cota right on top of that line -- give it a
           sensible default offset instead (like SolidWorks auto-placing a new dimension just outside
           the sketch), so it's legible from the start; still fully draggable afterwards either way. */
        if (!E.pendAnchor && !pick.anchor) { const off = defaultDimOffset(E.pend, pick.p); if (off !== null) dim.offset = off; }
        (ST.box.dims = ST.box.dims || []).push(dim); syncSoon();
      }
      E.pend = null; E.pendAnchor = null; E.pendPx = null;   /* a dimension tool stays active, like Smart Dimension in a CAD program, so several can be placed in a row */
    }
    render(); return;
  }
  if (E.tool === "rel") {
    const riHit = hitRel(px, py);
    if (e.shiftKey) { if (riHit !== null) { push(); ST.box.constraints.splice(riHit, 1); E.selRel = null; $("edPanel").style.display = "none"; syncSoon(); render(); } return; }
    if (!E.relPicks.length && riHit !== null) { E.selRel = riHit; showRelPanel(riHit); render(); return; }
    E.selRel = null; $("edPanel").style.display = "none";
    /* collect the entities a relation needs, one click at a time: Simétrico needs two points and a
       reference line (3 clicks); every other relation needs two lines/circles (2 clicks). Each click
       is checked against what that relation type actually allows (relPickOk) before it's accepted, so
       picking the wrong kind of thing just shows a toast instead of silently creating something odd. */
    let pick = null;
    if (E.relType === "symmetric" && E.relPicks.length >= 2) { if (hs) pick = { kind: "line", ref: lineRef(hs.pi, hs.si, hs.sj, ST.box.paths[hs.pi].pts[hs.si], ST.box.paths[hs.pi].pts[hs.sj]) }; }
    else if (hn && hn.circle) pick = { kind: "circle", ref: circleRef(closedShapeInfo(hn.pi)) };
    else if (hn && E.relType === "symmetric") pick = { kind: "point", ref: pointRef(hn.pi, hn.ni, ST.box.paths[hn.pi].pts[hn.ni]) };
    else if (hs) pick = { kind: "line", ref: lineRef(hs.pi, hs.si, hs.sj, ST.box.paths[hs.pi].pts[hs.si], ST.box.paths[hs.pi].pts[hs.sj]) };
    if (!pick || !relPickOk(E.relType, E.relPicks, pick)) { toast(t("e_rel_pick_invalid"), true); render(); return; }
    E.relPicks.push(pick);
    const need = E.relType === "symmetric" ? 3 : 2;
    if (E.relPicks.length === need) { createRelation(); E.relPicks = []; }
    hintEd(); render(); return;
  }
  if (E.tool === "trim" && hs) { trimAt(hs.pi, hs.si, hs.u); syncSoon(); render(); return; }
  if (E.tool === "del") {
    const pi = hs ? hs.pi : (hn ? hn.pi : null), closedHit = pi !== null && ST.box.paths[pi] && ST.box.paths[pi].closed;
    /* a closed shape (a circle, an imported contour) reads as ONE element to the user, not a loose
       bag of segments — a plain click anywhere on it removes the whole thing. An open hand-drawn
       line still deletes one stretch at a time, with Shift+click as the "delete the whole stroke"
       override for those too. */
    if ((e.shiftKey && (hs || hn)) || closedHit) { push(); ST.box.paths.splice(pi, 1); E.sel = null; E.hov = null; syncSoon(); }
    else if (hn) { push(); deleteNode(hn.pi, hn.ni); E.hov = null; syncSoon(); }
    else if (hs) { push(); deleteSeg(hs.pi, hs.si); E.hov = null; syncSoon(); }
    render(); return;
  }
  if (E.tool === "role" && hs) {
    const p = ST.box.paths[hs.pi];
    /* a closed shape (circle, rectangle, imported outline) is ONE element to the user, same reasoning
       as the Borrar tool: changing its type should recolor it all at once, not just the one tiny
       tessellation segment that happened to be clicked. An open hand-drawn line still lets you give
       different stretches of it different types, one segment at a time. */
    if (p.closed) { if (p.g !== E.role) { push(); p.g = E.role; syncSoon(); } }
    else { push(); setSegRole(hs.pi, hs.si, E.role); syncSoon(); }
    render(); return;
  }
  if (E.tool === "split" && hs) { const p = ST.box.paths[hs.pi], a = p.pts[hs.si], b = p.pts[hs.sj]; push(); splitSeg(hs.pi, hs.si, [Math.round((a[0] + (b[0] - a[0]) * hs.u) * 100) / 100, Math.round((a[1] + (b[1] - a[1]) * hs.u) * 100) / 100]); syncSoon(); render(); }
  if (E.tool === "fillet" && hn && !hn.circle) {
    const p = ST.box.paths[hn.pi], n = p.pts.length, ni = hn.ni;
    const prevI = ni - 1 >= 0 ? ni - 1 : (p.closed ? n - 1 : -1), nextI = ni + 1 < n ? ni + 1 : (p.closed ? 0 : -1);
    if (prevI < 0 || nextI < 0 || prevI === nextI) { toast(t("e_fillet_straight"), true); return; }
    E.filletSel = { pi: hn.pi, ni }; showFilletPanel(); render(); return;
  }
  if (E.tool === "bulge" && hs) { E.bulgeSel = { pi: hs.pi, si: hs.si, sj: hs.sj }; showBulgePanel(); render(); return; }
  if (E.tool === "offset" && hs) { E.offsetSel = { pi0: hs.pi }; showOffsetPanel(); render(); return; }
}, true);
svg.addEventListener("pointermove", e => {
  if (!E.on || state.tab !== "die" || E.space) return;
  const r = gbr(svg), px = (e.clientX - r.left) / r.k, py = (e.clientY - r.top) / r.k;
  if (E.drag && E.drag.circleMove) {
    const d = E.drag, dx = wx(px) - d.w0[0], dy = wy(py) - d.w0[1];
    if (!d.moved && Math.hypot(dx, dy) * V().s < 3) { e.stopImmediatePropagation(); return; }
    if (!d.moved) { push(); d.moved = true; }
    const r2 = v => Math.round(v * 100) / 100;
    ST.box.paths[d.pi].pts = d.orig.map(q => [r2(q[0] + dx), r2(q[1] + dy)]);
    e.stopImmediatePropagation(); showNodePanel(); render(); return;
  }
  if (E.drag && E.drag.circleResize) {
    const d = E.drag, nr = Math.max(0.1, Math.hypot(wx(px) - d.cx, wy(py) - d.cy));
    if (!d.moved && Math.abs(nr - d.r0) * V().s < 3) { e.stopImmediatePropagation(); return; }
    if (!d.moved) { push(); d.moved = true; }
    const n = ST.box.paths[d.pi].pts.length;
    ST.box.paths[d.pi].pts = circlePts(d.cx, d.cy, Math.round(nr * 100) / 100, n);
    e.stopImmediatePropagation(); showNodePanel(); render(); return;
  }
  if (E.drag && E.drag.seg) {
    const d = E.drag; let dx = wx(px) - d.w0[0], dy = wy(py) - d.w0[1];
    if (!d.moved && Math.hypot(dx, dy) * V().s < 3) { e.stopImmediatePropagation(); return; }
    if (!e.shiftKey) { if (d.axis === "h") dx = 0; else if (d.axis === "v") dy = 0; }
    if (!d.moved) { push(); d.moved = true; }
    /* magnet: line coordinate lines up with another node (6 px) */
    const th = 6 / V().s; let bx = th, by = th, sxn = 0, syn = 0;
    ST.box.paths.forEach((pp, pi) => pp.pts.forEach((q, ni) => { if (d.grp.some(g => g.pi === pi && g.ni === ni)) return;
      d.orig.forEach(o => { if (dx !== 0 || d.axis === "free") { const t_ = q[0] - (o[0] + dx); if (Math.abs(t_) < bx) { bx = Math.abs(t_); sxn = t_; } } if (dy !== 0 || d.axis === "free") { const t_ = q[1] - (o[1] + dy); if (Math.abs(t_) < by) { by = Math.abs(t_); syn = t_; } } }); }));
    if (dx !== 0 || d.axis === "free") dx += sxn; if (dy !== 0 || d.axis === "free") dy += syn;
    const r2 = v => Math.round(v * 100) / 100;
    d.grp.forEach((g, k) => { ST.box.paths[g.pi].pts[g.ni] = [r2(d.orig[k][0] + dx), r2(d.orig[k][1] + dy)]; }); d.dx = r2(dx); d.dy = r2(dy);
    e.stopImmediatePropagation(); showNodePanel(); render(); return;
  }
  if (E.drag && E.drag.dimOffset) {
    const d = E.drag, m = ST.box.dims[d.mi]; if (!m) { E.drag = null; return; }
    const wxp = wx(px), wyp = wy(py), L = Math.hypot(d.b[0] - d.a[0], d.b[1] - d.a[1]);
    if (L > 1e-6) {
      const ux = (d.b[0] - d.a[0]) / L, uy = (d.b[1] - d.a[1]) / L, nx = -uy, ny = ux;
      const off = (wxp - d.a[0]) * nx + (wyp - d.a[1]) * ny;
      if (!d.moved && Math.abs(off - (m.offset || 0)) > 0.15) { push(); d.moved = true; }
      if (d.moved) m.offset = Math.round(off * 100) / 100;
    }
    e.stopImmediatePropagation(); render(); return;
  }
  if (E.drag && E.drag.rectCorner) {
    const d = E.drag, p = snapEd(px, py, e.shiftKey, d.orig[d.ni], [{ pi: d.pi, ni: d.ni }]);
    const np = rectCornerResize(d.pi, d.ni, [p[0], p[1]]);
    if (np) {
      if (!d.moved) { push(); d.moved = true; }
      ST.box.paths[d.pi].pts = np; d.cur = [p[0], p[1]];
    }
    e.stopImmediatePropagation(); showNodePanel(); render(); return;
  }
  if (E.drag) {
    const d = E.drag, skip = d.grp, p = snapEd(px, py, e.shiftKey, d.start, skip);
    if (!d.moved) { push(); d.moved = true; }
    d.grp.forEach(g => { ST.box.paths[g.pi].pts[g.ni] = [p[0], p[1]]; }); d.cur = [p[0], p[1]]; e.stopImmediatePropagation(); showNodePanel(); render(); return;
  }
  E.cur = snapEd(px, py, e.shiftKey, E.pend);
  if (E.tool === "move") {
    let h = hitNode(px, py);
    if (!h) { const hsv = hitSeg(px, py); if (hsv && ST.box.paths[hsv.pi] && ST.box.paths[hsv.pi].closed && closedShapeInfo(hsv.pi)) h = { pi: hsv.pi, ring: true }; }
    E.hov = h || null;
  } else { E.hov = hitSeg(px, py) || null; }
  E.hovDim = (E.tool === "dim" || E.tool === "move") ? hitDim(px, py) : null; scheduleRender();
}, true);
svg.addEventListener("pointerup", e => {
  if (E.drag) {
    const dd = E.drag;
    if (dd.seg && dd.moved) E.lastMove = ((dd.dx ? "x " + (dd.dx > 0 ? "+" : "") + dd.dx.toFixed(2) + " " : "") + (dd.dy ? "y " + (dd.dy > 0 ? "+" : "") + dd.dy.toFixed(2) + " " : "")).trim() + " mm";
    if (dd.moved) {
      /* keep any dimension (Cota) whose endpoint sat on a node/centre that just moved "anchored" to
         it -- otherwise a dimension drawn from a node to a circle's centre, say, stays frozen in
         place even after the circle is dragged elsewhere, which is not how a CAD dimension behaves. */
      if (dd.circleMove) { const np = ST.box.paths[dd.pi].pts; syncDimsTo(dd.orig.map((o, i) => [o, np[i]]).concat([[centerOfPts(dd.orig), centerOfPts(np)]])); }
      else if (dd.circleResize) { const np = ST.box.paths[dd.pi].pts; syncDimsTo(dd.orig.map((o, i) => [o, np[i]])); }
      else if (dd.rectCorner) { const np = ST.box.paths[dd.pi].pts; syncDimsTo(dd.orig.map((o, i) => [o, np[i]])); }
      else if (dd.seg) { syncDimsTo(dd.grp.map((g, k) => [dd.orig[k], ST.box.paths[g.pi].pts[g.ni]])); }
      else if (dd.grp && dd.start) { syncDimsTo([[dd.start, ST.box.paths[dd.grp[0].pi].pts[dd.grp[0].ni]]]); }
    }
    if (dd.dimOffset) { if (dd.moved) syncSoon(); E.drag = null; render(); return; }
    const m = E.drag.moved || !E.drag.seg; E.drag = null;
    if (m) { weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); }
    showNodePanel(); render();
  }
}, true);
document.addEventListener("keydown", e => {
  if (!E.on || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); e.shiftKey ? redoEd() : undoEd(); }
  else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "y") { e.preventDefault(); redoEd(); }
  else if (e.key === "Escape") { E.pend = null; E.pendAnchor = null; E.pendPx = null; E.sel = null; E.seg = null; E.selDim = null; E.selRel = null; E.relPicks = []; E.filletSel = null; E.bulgeSel = null; E.offsetSel = null; E.tool = "move"; $("edPanel").style.display = "none"; renderEdTools(); hintEd(); showNodePanel(); render(); }
  else if ((e.key === "Delete" || e.key === "Backspace") && E.selDim !== null && E.selDim !== undefined) { push(); ST.box.dims.splice(E.selDim, 1); E.selDim = null; $("edPanel").style.display = "none"; syncSoon(); render(); }
  else if ((e.key === "Delete" || e.key === "Backspace") && E.selRel !== null && E.selRel !== undefined) { push(); ST.box.constraints.splice(E.selRel, 1); E.selRel = null; $("edPanel").style.display = "none"; syncSoon(); render(); }
  else if ((e.key === "Delete" || e.key === "Backspace") && E.sel && E.sel.circle) { push(); ST.box.paths.splice(E.sel.pi, 1); E.sel = null; $("edPanel").style.display = "none"; syncSoon(); render(); }
  else if ((e.key === "Delete" || e.key === "Backspace") && E.sel) { push(); deleteNode(E.sel.pi, E.sel.ni); E.sel = null; showNodePanel(); syncSoon(); render(); }
  else { const k = { v: "move", l: "line", c: "circle", b: "rect", t: "trim", x: "del", r: "role", s: "split", d: "dim" }[e.key.toLowerCase()]; if (k && !e.ctrlKey) { E.tool = k; E.pend = null; E.pendAnchor = null; E.pendPx = null; E.selDim = null; E.selRel = null; E.relPicks = []; $("edPanel").style.display = "none"; renderEdTools(); hintEd(); render(); } }
});
function segInfo() {
  if (!E.seg) return null; const p = ST.box.paths[E.seg.pi]; if (!p || !p.pts[E.seg.si] || !p.pts[E.seg.sj]) return null;
  const A = p.pts[E.seg.si], B = p.pts[E.seg.sj], L = Math.hypot(B[0] - A[0], B[1] - A[1]); return { A, B, L, ang: ((Math.atan2(B[1] - A[1], B[0] - A[0]) * 180 / Math.PI) + 360) % 360 };
}
let SEGFIX = "A";
/* nearest parallel lines on both sides (the distances a draughtsman would dimension) */
function refDists(si) {
  if (!si || !E.seg) return null;
  const horiz = Math.abs(si.A[1] - si.B[1]) < 0.05, vert = Math.abs(si.A[0] - si.B[0]) < 0.05; if (!horiz && !vert) return null;
  const k = horiz ? 1 : 0, m = horiz ? 0 : 1, c = si.A[k], lo = Math.min(si.A[m], si.B[m]), hi = Math.max(si.A[m], si.B[m]); let neg = null, pos = null;
  ST.box.paths.forEach((p, pi) => segsOf(p).forEach(([i, j]) => {
    if (pi === E.seg.pi && i === E.seg.si) return; const P = p.pts[i], Q = p.pts[j]; if (Math.abs(P[k] - Q[k]) > 0.05) return;
    const a = Math.max(lo, Math.min(P[m], Q[m])), b = Math.min(hi, Math.max(P[m], Q[m])); if (b - a < 0.5) return;
    const d = P[k] - c; if (Math.abs(d) < 0.05) return;
    const r = { d: Math.abs(d), at: P[k], mid: (a + b) / 2 };
    if (d < 0) { if (!neg || r.d < neg.d) neg = r; } else if (!pos || r.d < pos.d) pos = r;
  }));
  return { horiz, c, neg, pos };
}
/* the nodes that continue the chain on both sides of the selected line (for angles and "is it centred?") */
/* What LOOKS like one straight line on screen is often several small segments under the hood (a
   crossing or a weld point can split it without putting any visible kink in it). segInfo() -- used
   by the Largo/Ángulo/Mover fields -- deliberately stays scoped to just the one physical segment you
   clicked, since sometimes you really do want to resize only that piece. But the one-click "📏 Cota"
   button (see $("esDim") below) means to dimension the WHOLE visible line, so it walks outward from
   the clicked segment through any collinear neighbours (in both directions) to find its true visual
   extent. Client's report: the button was dimensioning just the clicked sub-segment, landing its far
   end "en el aire" at an invisible internal split point instead of the line's real, visible end. */
function visualLineExtent(pi, si, sj) {
  const p = ST.box.paths[pi]; if (!p) return null;
  const n = p.pts.length, cl = !!p.closed;
  const dx0 = p.pts[sj][0] - p.pts[si][0], dy0 = p.pts[sj][1] - p.pts[si][1], L0 = Math.hypot(dx0, dy0);
  if (L0 < 1e-6) return { A: p.pts[si], B: p.pts[sj] };
  const ux = dx0 / L0, uy = dy0 / L0;
  const parallelSame = (P, Q) => { const dx = Q[0] - P[0], dy = Q[1] - P[1], L = Math.hypot(dx, dy); if (L < 1e-6) return false; const cross = (dx * uy - dy * ux) / L, dot = (dx * ux + dy * uy) / L; return Math.abs(cross) < 0.01 && dot > 0.999; };
  let i = si;
  while (true) { const pv = i - 1 >= 0 ? i - 1 : (cl ? n - 1 : -1); if (pv < 0 || pv === sj || !parallelSame(p.pts[pv], p.pts[i])) break; i = pv; }
  let j = sj;
  while (true) { const nx = j + 1 < n ? j + 1 : (cl ? 0 : -1); if (nx < 0 || nx === si || !parallelSame(p.pts[j], p.pts[nx])) break; j = nx; }
  return { A: p.pts[i], B: p.pts[j] };
}
function segNeighbors(si) {
  const p = ST.box.paths[E.seg.pi], n = p.pts.length, i = E.seg.si, j = E.seg.sj, cl = !!p.closed;
  const pv = i - 1 >= 0 ? i - 1 : (cl ? n - 1 : -1), nx = j + 1 < n ? j + 1 : (cl ? 0 : -1);
  return { prev: pv >= 0 && pv !== j ? p.pts[pv] : null, next: nx >= 0 && nx !== i ? p.pts[nx] : null };
}
const _ang = (P, Q, R) => { const a = [Q[0] - P[0], Q[1] - P[1]], b = [R[0] - P[0], R[1] - P[1]], la = Math.hypot(...a), lb = Math.hypot(...b); if (!la || !lb) return null; return Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / (la * lb)))) * 180 / Math.PI; };
function angleDim(P, Q, R, col, sgn) {   // angle at P between P→Q and P→R, drawn as an arc with its value
  const th = _ang(P, Q, R); if (th === null || th < 1 || th > 179) return ""; const cx = sx(P[0]), cy = sy(P[1]);
  const v = Z => { const x = sx(Z[0]) - cx, y = sy(Z[1]) - cy, l = Math.hypot(x, y); return [x / l, y / l]; }, d1 = v(Q), d2 = v(R), r = 26;
  const cross = d1[0] * d2[1] - d1[1] * d2[0], bis = [d1[0] + d2[0], d1[1] + d2[1]], bl = Math.hypot(...bis) || 1, lab = th.toFixed(1) + "°", tw = lab.length * 7 + 8;
  const lx = cx + bis[0] / bl * (r + 20) + (sgn || 0) * (tw / 2 + 4), ly = cy + bis[1] / bl * (r + 20);
  return `<g style="pointer-events:none"><path d="M${cx + d1[0] * r} ${cy + d1[1] * r} A${r} ${r} 0 0 ${cross > 0 ? 1 : 0} ${cx + d2[0] * r} ${cy + d2[1] * r}" fill="none" stroke="${col}" stroke-width="1.4"/>
    <rect x="${lx - tw / 2}" y="${ly - 9}" width="${tw}" height="17" rx="4" fill="#fff" fill-opacity=".92" stroke="${col}" stroke-width=".8"/>` + TX(lx, ly + 4, lab, { s: 11.5, c: col, w: 700 }) + "</g>";
}
function cadDim(x1, y1, x2, y2, label, col) {   // screen coordinates, arrows at both ends, label on a white plate
  const L = Math.hypot(x2 - x1, y2 - y1); if (L < 4) return ""; const ux = (x2 - x1) / L, uy = (y2 - y1) / L, nx = -uy, ny = ux, a = 7, w = 3;
  const arrow = (x, y, sgn) => `<polygon points="${x},${y} ${x + sgn * ux * a + nx * w},${y + sgn * uy * a + ny * w} ${x + sgn * ux * a - nx * w},${y + sgn * uy * a - ny * w}" fill="${col}"/>`;
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, tw = label.length * 7.2 + 10;
  return `<g style="pointer-events:none"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${col}" stroke-width="1.2"/>${arrow(x1, y1, 1)}${arrow(x2, y2, -1)}
    <rect x="${mx - tw / 2}" y="${my - 9}" width="${tw}" height="18" rx="4" fill="#fff" fill-opacity=".92" stroke="${col}" stroke-width=".8"/>` + TX(mx, my + 4.5, label, { s: 12, c: col, w: 700 }) + "</g>";
}
function showSegPanel(force) {
  const p = $("edPanel"), si = segInfo(); if (!si) { E.seg = null; p.style.display = "none"; return; }
  if (!force && p.style.display !== "none" && p.contains(document.activeElement)) {
    const l = $("esL"); if (l && document.activeElement !== l) l.value = si.L.toFixed(2);
    const a = $("esA"); if (a && document.activeElement !== a) a.value = si.ang.toFixed(1);
    return;
  }
  p.style.display = "flex";
  p.innerHTML = `<b>${esc(t("e_seg"))}</b> ${esc(t("e_len"))} <input type="number" step="0.1" min="0.1" id="esL" value="${si.L.toFixed(2)}" style="width:80px"> mm
    ${esc(t("e_fix"))} <select id="esF"><option value="A" ${SEGFIX === "A" ? "selected" : ""}>${esc(t("e_fixA"))}</option><option value="C" ${SEGFIX === "C" ? "selected" : ""}>${esc(t("e_fixC"))}</option><option value="B" ${SEGFIX === "B" ? "selected" : ""}>${esc(t("e_fixB"))}</option></select>
    · ${esc(t("e_shift"))} <input type="number" step="0.1" id="esM" value="0" style="width:70px"> mm ${esc(t("e_up"))} <button class="btn sm" id="esMb">↵</button>
    · ${esc(t("e_ang"))} <input type="number" step="0.1" id="esA" value="${si.ang.toFixed(1)}" style="width:70px">°${(() => { const nb = segNeighbors(si), a = nb.prev ? _ang(si.A, si.B, nb.prev) : null, b = nb.next ? _ang(si.B, si.A, nb.next) : null; return (a !== null ? ` <span style="color:#b45309">∠A ${a.toFixed(1)}°</span>` : "") + (b !== null ? ` <span style="color:#b45309">∠B ${b.toFixed(1)}°</span>` : ""); })()}
    ${(() => { const rd = refDists(si); if (!rd) return ""; const nm = rd.horiz ? [t("e_below"), t("e_above")] : [t("e_left"), t("e_right")];
      return [["esDn", rd.neg, nm[0]], ["esDp", rd.pos, nm[1]]].filter(x => x[1]).map(([id, r, n]) => `<span>· ${esc(n)} <input type="number" step="0.1" min="0" id="${id}" value="${r.d.toFixed(2)}" style="width:76px"> mm</span>`).join(""); })()}
    ${E.lastMove ? `<span style="color:#6d28d9;font-weight:600">Δ ${esc(E.lastMove)}</span>` : ""}
    <button class="btn sm" id="esPin">${esc(t(isPinned(si.A) && isPinned(si.B) ? "e_unpin" : "e_pin"))}</button>
    <button class="btn sm" id="esDim" title="${esc(t("e_dimline_hint"))}">${esc(t("e_dimline"))}</button>`;
  p.style.flexWrap = "wrap"; p.style.maxWidth = "820px";
  const nodesOf = k => { const q = ST.box.paths[E.seg.pi], n = k === "A" ? E.seg.si : E.seg.sj; return linked(E.seg.pi, n); };
  /* 📌 fijado (pinned) nodes are skipped here too -- the same rule a Cota edit, Paralelo/Perpendicular
     relation and a direct node-drag all already follow -- so "Fijar" this line (below) genuinely
     anchors it against every other editing path, not just the one you happened to pin it from. */
  const moveNodes = (list, dx, dy) => { const seen = new Set(); list.forEach(g => { const key = g.pi + "_" + g.ni; if (seen.has(key)) return; seen.add(key); const q = ST.box.paths[g.pi].pts[g.ni]; if (isPinned(q)) return; const nq = [Math.round((q[0] + dx) * 100) / 100, Math.round((q[1] + dy) * 100) / 100]; syncDimsTo([[q, nq]]); ST.box.paths[g.pi].pts[g.ni] = nq; }); };
  $("esF").onchange = e => { SEGFIX = e.target.value; };
  /* "Fijar línea" pins BOTH of this segment's own endpoints at once (📌, same mechanism as pinning a
     node from the Nodos panel or a circle's centre) -- a one-click way to lock a reference line (a
     cut wall, say) so no Cota edit or Paralelo/Perpendicular/Tangente relation can drag it later,
     without having to go find and pin each of its endpoints individually. "Desfijar línea" only
     appears once BOTH ends are already pinned, and un-pins both. */
  $("esPin").onclick = () => {
    const s1 = segInfo(); if (!s1) return;
    const bothPinned = isPinned(s1.A) && isPinned(s1.B);
    [s1.A, s1.B].forEach(pt => { if (isPinned(pt) === bothPinned) togglePin(pt); });
    showSegPanel(true); render();
  };
  /* "📏 Cota" places a length dimension for the SELECTED line's own two endpoints in one click --
     the whole point being that you don't have to switch to the Cota tool and click each node by hand
     just to measure something you already have selected. Dimensions the whole VISIBLE line (see
     visualLineExtent), not just the one physical segment under the click, so it doesn't stop short at
     an invisible internal split point. Same default-offset placement as a Cota placed the normal way
     (see defaultDimOffset), and just as draggable afterwards. */
  $("esDim").onclick = () => {
    const s1 = segInfo(); if (!s1) return;
    const ext = visualLineExtent(E.seg.pi, E.seg.si, E.seg.sj) || s1;
    push();
    const dim = { a: ext.A.slice(), b: ext.B.slice() };
    const off = defaultDimOffset(dim.a, dim.b); if (off !== null) dim.offset = off;
    (ST.box.dims = ST.box.dims || []).push(dim);
    E.sel = null; E.seg = null; E.selDim = ST.box.dims.length - 1; $("edPanel").style.display = "none";
    syncSoon(); showDimPanel(E.selDim); render();
  };
  $("esL").onchange = () => {
    const nl = parseFloat($("esL").value), s0 = segInfo(); if (!s0 || !isFinite(nl) || nl <= 0 || Math.abs(nl - s0.L) < 0.005) return;
    /* end A = left (or lower) end, end B = right (or upper) end, so "fixed" has a visible meaning */
    const aFirst = s0.A[0] < s0.B[0] - 0.05 || (Math.abs(s0.A[0] - s0.B[0]) <= 0.05 && s0.A[1] <= s0.B[1]); const lo = aFirst ? "A" : "B", hi = aFirst ? "B" : "A";
    const ux = (s0.B[0] - s0.A[0]) / s0.L, uy = (s0.B[1] - s0.A[1]) / s0.L, d = nl - s0.L;   // along A→B
    push(); const gA = nodesOf("A"), gB = nodesOf("B");
    const fix = SEGFIX === "A" ? lo : SEGFIX === "B" ? hi : "C";
    if (fix === "C") { moveNodes(gA, -ux * d / 2, -uy * d / 2); moveNodes(gB, ux * d / 2, uy * d / 2); }
    else if (fix === "A") moveNodes(gB, ux * d, uy * d); else moveNodes(gA, -ux * d, -uy * d);
    weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); showSegPanel(true); render();
  };
  const shift = () => {
    const m = parseFloat($("esM").value), s0 = segInfo(); if (!s0 || !isFinite(m) || !m) return;
    let nx, ny; if (Math.abs(s0.A[1] - s0.B[1]) < 0.05) { nx = 0; ny = 1; } else if (Math.abs(s0.A[0] - s0.B[0]) < 0.05) { nx = 1; ny = 0; } else { nx = -(s0.B[1] - s0.A[1]) / s0.L; ny = (s0.B[0] - s0.A[0]) / s0.L; }
    push(); moveNodes([...nodesOf("A"), ...nodesOf("B")], nx * m, ny * m); E.lastMove = (nx ? "x " : ny && Math.abs(nx) < 1e-9 && ny === 1 ? "y " : "") + (m > 0 ? "+" : "") + m.toFixed(2) + " mm"; $("esM").value = 0; weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); showSegPanel(true); render();
  };
  $("esM").onchange = shift; $("esMb").onclick = shift;
  /* type an exact angle for the line, same idea as SolidWorks letting you dimension a sketch line's
     direction directly instead of only dragging it close by eye. Rotates around whichever end "Fijo"
     currently says is fixed (or the midpoint for "centro"), exactly like e_len's Fijo already does
     for length changes. */
  $("esA").onchange = () => {
    const na = parseFloat($("esA").value), s0 = segInfo(); if (!s0 || !isFinite(na)) return;
    let d = na - s0.ang; while (d > 180) d -= 360; while (d < -180) d += 360;
    if (Math.abs(d) < 0.01) return;
    const pivot = SEGFIX === "A" ? s0.A : SEGFIX === "B" ? s0.B : [(s0.A[0] + s0.B[0]) / 2, (s0.A[1] + s0.B[1]) / 2];
    const rad = d * Math.PI / 180, cosA = Math.cos(rad), sinA = Math.sin(rad);
    const rot = q => { const dx = q[0] - pivot[0], dy = q[1] - pivot[1]; return [Math.round((pivot[0] + dx * cosA - dy * sinA) * 100) / 100, Math.round((pivot[1] + dx * sinA + dy * cosA) * 100) / 100]; };
    push();
    const groups = SEGFIX === "A" ? [nodesOf("B")] : SEGFIX === "B" ? [nodesOf("A")] : [nodesOf("A"), nodesOf("B")];
    const seen = new Set();
    groups.forEach(list => list.forEach(g => {
      const key = g.pi + "_" + g.ni; if (seen.has(key)) return; seen.add(key);
      const q = ST.box.paths[g.pi].pts[g.ni], nq = rot(q); syncDimsTo([[q, nq]]); ST.box.paths[g.pi].pts[g.ni] = nq;
    }));
    weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); showSegPanel(true); render();
  };
  const setDist = (which, el) => {
    const s0 = segInfo(), rd = refDists(s0); if (!s0 || !rd || !rd[which]) return; const nv = parseFloat(el.value); if (!isFinite(nv) || nv < 0) return;
    const delta = which === "neg" ? nv - rd.neg.d : -(nv - rd.pos.d); if (Math.abs(delta) < 0.005) return;
    const nx = rd.horiz ? 0 : delta, ny = rd.horiz ? delta : 0; push(); moveNodes([...nodesOf("A"), ...nodesOf("B")], nx, ny);
    E.lastMove = (rd.horiz ? "y " : "x ") + (delta > 0 ? "+" : "") + delta.toFixed(2) + " mm"; weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); showSegPanel(true); render();
  };
  if ($("esDn")) $("esDn").onchange = () => setDist("neg", $("esDn")); if ($("esDp")) $("esDp").onchange = () => setDist("pos", $("esDp"));
}
function showCirclePanel() {
  const p = $("edPanel"), info = E.sel && E.sel.circle ? closedShapeInfo(E.sel.pi) : null;
  if (!info) { E.sel = null; p.style.display = "none"; return; }
  if (p.style.display !== "none" && p.contains(document.activeElement)) { const l = $("ecR"); if (l && document.activeElement !== l) l.value = info.r.toFixed(2); return; }
  const pinned = isPinned([info.cx, info.cy]);
  p.style.display = "flex";
  p.innerHTML = `<b>${esc(t("e_circle"))}</b> ${esc(t("e_rad"))} <input type="number" step="0.1" min="0.1" id="ecR" value="${info.r.toFixed(2)}" style="width:80px"> mm <button class="btn sm" id="ecPin">${esc(t(pinned ? "e_unpin" : "e_pin"))}</button> <button class="btn sm" id="ecDel">✕</button>`;
  $("ecR").onchange = () => {
    /* re-check E.sel fresh: the browser can fire this "change" event on blur, which can land right
       after a click elsewhere already cleared the selection (e.g. clicking empty space to deselect
       while this input still had focus) — never trust the "info" this handler closed over. */
    const cur = E.sel && E.sel.circle ? closedShapeInfo(E.sel.pi) : null; if (!cur) return;
    const nr = parseFloat($("ecR").value); if (!isFinite(nr) || nr <= 0 || Math.abs(nr - cur.r) < 0.005) return;
    push(); const n = ST.box.paths[E.sel.pi].pts.length, oldPts = ST.box.paths[E.sel.pi].pts.map(q => q.slice());
    const newPts = circlePts(cur.cx, cur.cy, Math.round(nr * 100) / 100, n);
    syncDimsTo(oldPts.map((o, i) => [o, newPts[i]]));
    ST.box.paths[E.sel.pi].pts = newPts;
    solveConstraints(); syncSoon(); showCirclePanel(); render();
  };
  $("ecPin").onclick = () => { const cur = E.sel && E.sel.circle ? closedShapeInfo(E.sel.pi) : null; if (!cur) return; togglePin([cur.cx, cur.cy]); showCirclePanel(); render(); };
  $("ecDel").onclick = () => { if (!E.sel || !E.sel.circle) return; push(); ST.box.paths.splice(E.sel.pi, 1); E.sel = null; p.style.display = "none"; syncSoon(); render(); };
}
function showNodePanel() {
  if (E.on && E.seg) { showSegPanel(); return; }
  if (E.on && E.sel && E.sel.circle) { showCirclePanel(); return; }
  const p = $("edPanel"); if (!E.on || !E.sel || E.sel.ni === undefined || !ST.box.paths[E.sel.pi] || !ST.box.paths[E.sel.pi].pts[E.sel.ni]) { p.style.display = "none"; return; }
  const q = ST.box.paths[E.sel.pi].pts[E.sel.ni];
  if (p.style.display !== "none" && p.contains(document.activeElement)) return;
  const pinned = isPinned(q);
  p.style.display = "flex";
  p.innerHTML = `<b>${esc(t("e_sel"))}</b> x <input type="number" step="0.1" id="enx" value="${q[0]}"> y <input type="number" step="0.1" id="eny" value="${q[1]}"> mm <button class="btn sm" id="enPin">${esc(t(pinned ? "e_unpin" : "e_pin"))}</button> <button class="btn sm" id="enDel">✕</button>`;
  const apply = () => {
    const x = parseFloat($("enx").value), y = parseFloat($("eny").value); if (!isFinite(x) || !isFinite(y)) return;
    const cur = ST.box.paths[E.sel.pi] && ST.box.paths[E.sel.pi].pts[E.sel.ni]; if (!cur) return;
    if (isPinned(cur)) { toast(t("e_pinned"), true); showNodePanel(); return; }
    push(); syncDimsTo([[cur, [x, y]]]); linked(E.sel.pi, E.sel.ni).forEach(g => { ST.box.paths[g.pi].pts[g.ni] = [x, y]; }); weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
  };
  $("enx").onchange = apply; $("eny").onchange = apply;
  $("enPin").onclick = () => { if (!E.sel || E.sel.ni === undefined || !ST.box.paths[E.sel.pi]) return; const cur = ST.box.paths[E.sel.pi].pts[E.sel.ni]; if (!cur) return; togglePin(cur); showNodePanel(); render(); };
  $("enDel").onclick = () => { push(); deleteNode(E.sel.pi, E.sel.ni); E.sel = null; showNodePanel(); syncSoon(); render(); };
}
function editorSvg() {
  let o = ""; const P = ST.box.paths, v = V();
  const bb = bboxPaths(P);
  if (isFinite(bb[0])) {
    o += `<rect x="${sx(bb[0])}" y="${sy(bb[3])}" width="${(bb[2] - bb[0]) * v.s}" height="${(bb[3] - bb[1]) * v.s}" fill="none" stroke="#98a2b3" stroke-dasharray="3 4"/>`;
    o += TX(sx((bb[0] + bb[2]) / 2), sy(bb[1]) + 22, `${fmt(bb[2] - bb[0])} mm`, { s: 12, c: "#475467", w: 700 }) + TX(sx(bb[2]) + 12, sy((bb[1] + bb[3]) / 2), `${fmt(bb[3] - bb[1])} mm`, { s: 12, c: "#475467", w: 700, a: "start" });
  }
  P.forEach((p, pi) => {
    const pts = p.pts.map(q => `${sx(q[0])},${sy(q[1])}`).join(" "), col = ROLE_COL[p.g] || "#e60000", dash = p.g === "crease" || p.g === "perf";
    o += `<${p.closed ? "polygon" : "polyline"} points="${pts}" fill="none" stroke="${col}" stroke-width="${p.g === "cut" ? 2 : 1.6}" ${dash ? 'stroke-dasharray="7 4"' : ""} stroke-linejoin="round"/>`;
  });
  if (E.hov && E.hov.si !== undefined) { const p = P[E.hov.pi]; if (p) { const a = p.pts[E.hov.si], b = p.pts[E.hov.sj]; if (a && b) { o += `<line x1="${sx(a[0])}" y1="${sy(a[1])}" x2="${sx(b[0])}" y2="${sy(b[1])}" stroke="#f59f00" stroke-width="4" stroke-opacity=".7"/>` + TX((sx(a[0]) + sx(b[0])) / 2, (sy(a[1]) + sy(b[1])) / 2 - 8, `${Math.hypot(a[0] - b[0], a[1] - b[1]).toFixed(1)} mm`, { s: 12, c: "#b54708", w: 700 }); } } }
  if (E.tool === "del" && E.hov) { const p = P[E.hov.pi]; if (p && p.closed) o += `<path d="M${p.pts.map(q => `${sx(q[0])},${sy(q[1])}`).join("L")}Z" fill="#e03131" fill-opacity=".08" stroke="#e03131" stroke-width="3" stroke-opacity=".75"/>`; }
  if (E.tool === "role" && E.hov) { const p = P[E.hov.pi]; if (p && p.closed) o += `<path d="M${p.pts.map(q => `${sx(q[0])},${sy(q[1])}`).join("L")}Z" fill="${ROLE_COL[E.role]}" fill-opacity=".1" stroke="${ROLE_COL[E.role]}" stroke-width="3" stroke-opacity=".8"/>`; }
  { const si = E.tool === "move" ? segInfo() : null; if (si) { const ax = sx(si.A[0]), ay = sy(si.A[1]), bx = sx(si.B[0]), by = sy(si.B[1]);
      o += `<line x1="${ax}" y1="${ay}" x2="${bx}" y2="${by}" stroke="#7c3aed" stroke-width="4" stroke-opacity=".75" stroke-linecap="round"/>` + TX((ax + bx) / 2 + 14, (ay + by) / 2 - 8, `${si.L.toFixed(1)} mm`, { s: 13, c: "#6d28d9", w: 700 }); } }
  { const si = E.tool === "move" ? segInfo() : null, rd = si ? refDists(si) : null;
    if (rd) { const col = "#0f766e";
      [rd.neg, rd.pos].forEach(r => { if (!r) return; const m = r.mid;
        o += rd.horiz ? cadDim(sx(m), sy(rd.c), sx(m), sy(r.at), `${r.d.toFixed(2)}`, col) : cadDim(sx(rd.c), sy(m), sx(r.at), sy(m), `${r.d.toFixed(2)}`, col); }); }
    if (si) {
      const nb = segNeighbors(si), horiz = Math.abs(si.A[1] - si.B[1]) < 0.05, vert = Math.abs(si.A[0] - si.B[0]) < 0.05;
      /* angles at both ends of the selected line */
      const sg = sx(si.A[0]) <= sx(si.B[0]) ? 1 : -1;   // labels go outwards so they never overlap
      if (nb.prev) o += angleDim(si.A, si.B, nb.prev, "#b45309", -sg);
      if (nb.next) o += angleDim(si.B, si.A, nb.next, "#b45309", sg);
      /* offsets of both ends to the chain that continues (is the line centred?) */
      if (horiz || vert) {
        const k = horiz ? 0 : 1, o2 = horiz ? 1 : 0, lo = si.A[k] <= si.B[k] ? si.A : si.B, hi = lo === si.A ? si.B : si.A, nLo = lo === si.A ? nb.prev : nb.next, nHi = hi === si.B ? nb.next : nb.prev;
        const avg = [nLo, nHi].filter(Boolean).reduce((acc, q) => acc + (q[o2] - si.A[o2]), 0);
        const dirPx = horiz ? (avg > 0 ? 28 : -28) : (avg > 0 ? -28 : 28);                 // dimension line on the side away from the chain
        const lineAt = horiz ? sy(si.A[1]) + dirPx : sx(si.A[0]) + dirPx, colA = "#b45309";
        const mk = (P, q) => q ? { d: Math.abs(q[k] - P[k]), a: [sx(P[0]), sy(P[1])], b: [sx(q[0]), sy(q[1])] } : null, dl = mk(lo, nLo), dh = mk(hi, nHi);
        const ext = q => horiz ? `<line x1="${q[0]}" y1="${q[1]}" x2="${q[0]}" y2="${lineAt}" stroke="${colA}" stroke-width=".8" stroke-dasharray="3 3" style="pointer-events:none"/>` : `<line x1="${q[0]}" y1="${q[1]}" x2="${lineAt}" y2="${q[1]}" stroke="${colA}" stroke-width=".8" stroke-dasharray="3 3" style="pointer-events:none"/>`;
        [dl, dh].forEach(m => { if (m && m.d > 0.005) o += ext(m.a) + ext(m.b) + (horiz ? cadDim(m.a[0], lineAt, m.b[0], lineAt, m.d.toFixed(2), colA) : cadDim(lineAt, m.a[1], lineAt, m.b[1], m.d.toFixed(2), colA)); });
        if (dl && dh) {
          const diff = Math.abs(dl.d - dh.d), ok = diff < 0.05, lab = ok ? "✓ centrado" : "Δ " + diff.toFixed(2) + " mm", w = lab.length * 7 + 14;
          const mx = horiz ? (sx(si.A[0]) + sx(si.B[0])) / 2 : lineAt + (dirPx > 0 ? 1 : -1) * (w / 2 + 10), my = horiz ? lineAt + (dirPx > 0 ? 1 : -1) * 22 : (sy(si.A[1]) + sy(si.B[1])) / 2;
          o += `<rect x="${mx - w / 2}" y="${my - 9}" width="${w}" height="18" rx="9" fill="${ok ? "#d1fadf" : "#fef0c7"}" stroke="${ok ? "#079455" : "#dc6803"}" style="pointer-events:none"/>` + TX(mx, my + 4, lab, { s: 11.5, c: ok ? "#067647" : "#b54708", w: 700 });
        }
      }
    }
    const d = E.drag;
    if (d && d.moved && d.seg) {   // ghost of the original position + live displacement
      o += `<line x1="${sx(d.oa[0])}" y1="${sy(d.oa[1])}" x2="${sx(d.ob[0])}" y2="${sy(d.ob[1])}" stroke="#667085" stroke-width="1.6" stroke-dasharray="5 4" style="pointer-events:none"/>`;
      const lab = [d.dx ? `Δx ${d.dx > 0 ? "+" : ""}${d.dx.toFixed(2)}` : "", d.dy ? `Δy ${d.dy > 0 ? "+" : ""}${d.dy.toFixed(2)}` : ""].filter(Boolean).join("  ") + " mm", cx = sx((d.oa[0] + d.ob[0]) / 2) + d.dx * v.s, cy = sy((d.oa[1] + d.ob[1]) / 2) - d.dy * v.s;
      o += `<rect x="${cx + 16}" y="${cy + 14}" width="${lab.length * 7 + 12}" height="20" rx="4" fill="#6d28d9"/>` + TX(cx + 22, cy + 28, lab, { s: 12, c: "#fff", w: 700, a: "start", h: false });
    } else if (d && d.moved && d.cur && d.start) {
      const ddx = d.cur[0] - d.start[0], ddy = d.cur[1] - d.start[1], lab = `Δx ${ddx >= 0 ? "+" : ""}${ddx.toFixed(2)}  Δy ${ddy >= 0 ? "+" : ""}${ddy.toFixed(2)} mm`;
      o += `<line x1="${sx(d.start[0])}" y1="${sy(d.start[1])}" x2="${sx(d.cur[0])}" y2="${sy(d.cur[1])}" stroke="#667085" stroke-width="1.4" stroke-dasharray="5 4" style="pointer-events:none"/><circle cx="${sx(d.start[0])}" cy="${sy(d.start[1])}" r="4" fill="none" stroke="#667085"/>`;
      o += `<rect x="${sx(d.cur[0]) + 12}" y="${sy(d.cur[1]) - 30}" width="${lab.length * 7 + 12}" height="20" rx="4" fill="#6d28d9"/>` + TX(sx(d.cur[0]) + 18, sy(d.cur[1]) - 16, lab, { s: 12, c: "#fff", w: 700, a: "start", h: false });
    } }
  if (E.drag && E.drag.circleResize && E.drag.moved) {
    const info = closedShapeInfo(E.drag.pi);
    if (info) o += TX(sx(info.cx), sy(info.cy) - info.r * v.s - 10, `r ${fmt(info.r)} mm`, { s: 12, c: "#6d28d9", w: 700 });
  }
  if (E.drag && E.drag.circleMove && E.drag.moved) {
    const info = closedShapeInfo(E.drag.pi);
    if (info) o += TX(sx(info.cx), sy(info.cy) - info.r * v.s - 10, `x ${fmt(info.cx)}, y ${fmt(info.cy)} mm`, { s: 12, c: "#6d28d9", w: 700 });
  }
  if (E.tool === "move" || E.tool === "del") P.forEach((p, pi) => {
    const circ = p.closed ? closedShapeInfo(pi) : null;
    if (circ) {
      /* one object, one handle: its centre. Dragging the centre moves the whole circle; dragging the
         ring itself (highlighted on hover) resizes it. No 64 little tessellation nodes to fight with. */
      const sel = E.sel && E.sel.pi === pi && E.sel.circle, hovC = E.hov && E.hov.pi === pi && E.hov.circle, hovRing = E.hov && E.hov.pi === pi && E.hov.ring;
      const cx = sx(circ.cx), cy = sy(circ.cy);
      if (sel || hovC || hovRing) o += `<circle cx="${cx}" cy="${cy}" r="${circ.r * V().s}" fill="none" stroke="${sel ? "#7c3aed" : "#f59f00"}" stroke-width="2" stroke-dasharray="4 3" style="pointer-events:none"/>`;
      const hcol = sel ? "#7c3aed" : hovC ? "#f59f00" : "#fff", scol = sel ? "#4c1d95" : "#344054";
      o += `<rect x="${cx - 4}" y="${cy - 4}" width="8" height="8" fill="${hcol}" stroke="${scol}" stroke-width="1.2"/><line x1="${cx - 6}" y1="${cy}" x2="${cx + 6}" y2="${cy}" stroke="${scol}" stroke-width="1"/><line x1="${cx}" y1="${cy - 6}" x2="${cx}" y2="${cy + 6}" stroke="${scol}" stroke-width="1"/>`;
      if (isPinned([circ.cx, circ.cy])) o += pinMark(cx, cy - 10);
      return;
    }
    p.pts.forEach((q, ni) => {
      const sel = E.sel && E.sel.pi === pi && E.sel.ni === ni, hov = E.hov && E.hov.pi === pi && E.hov.ni === ni;
      o += `<rect x="${sx(q[0]) - 3.5}" y="${sy(q[1]) - 3.5}" width="7" height="7" fill="${sel ? "#7c3aed" : hov ? "#f59f00" : "#fff"}" stroke="${sel ? "#4c1d95" : "#344054"}" stroke-width="1.2"/>`;
      if (isPinned(q)) o += pinMark(sx(q[0]), sy(q[1]) - 9);
    });
  });
  else P.forEach((p, pi) => {
    /* Not in Nodos/Borrar: the big purple handle above is hidden, but the user still needs to SEE
       where a circle's centre is to snap Cota/Línea/Rectángulo/Círculo onto it (SolidWorks always
       shows a sketch circle's centre point regardless of the active tool). Draw a small permanent
       reference cross — distinct from the bold interactive handle, and non-interactive itself. */
    const circ = p.closed ? closedShapeInfo(pi) : null;
    if (!circ) return;
    const cx = sx(circ.cx), cy = sy(circ.cy);
    o += `<g style="pointer-events:none"><circle cx="${cx}" cy="${cy}" r="2.6" fill="none" stroke="#6d28d9" stroke-width="1.1"/><line x1="${cx - 5}" y1="${cy}" x2="${cx + 5}" y2="${cy}" stroke="#6d28d9" stroke-width="1"/><line x1="${cx}" y1="${cy - 5}" x2="${cx}" y2="${cy + 5}" stroke="#6d28d9" stroke-width="1"/></g>`;
  });
  if (E.tool === "line") { if (E.pend) { const q = E.cur || E.pend; o += `<line x1="${sx(E.pend[0])}" y1="${sy(E.pend[1])}" x2="${sx(q[0])}" y2="${sy(q[1])}" stroke="${ROLE_COL[E.role]}" stroke-width="2" stroke-dasharray="5 3"/>` + TX((sx(E.pend[0]) + sx(q[0])) / 2, (sy(E.pend[1]) + sy(q[1])) / 2 - 8, `${Math.hypot(q[0] - E.pend[0], q[1] - E.pend[1]).toFixed(1)} mm`, { s: 12, c: "#6d28d9", w: 700 }); } if (E.cur) o += cursorMark(E.cur); }
  if (E.tool === "circle") {
    if (E.pend) { const q = E.cur || E.pend, rad = Math.hypot(q[0] - E.pend[0], q[1] - E.pend[1]);
      o += `<circle cx="${sx(E.pend[0])}" cy="${sy(E.pend[1])}" r="${rad * v.s}" fill="none" stroke="${ROLE_COL[E.role]}" stroke-width="2" stroke-dasharray="5 3"/><line x1="${sx(E.pend[0])}" y1="${sy(E.pend[1])}" x2="${sx(q[0])}" y2="${sy(q[1])}" stroke="#98a2b3" stroke-width="1" stroke-dasharray="2 3"/><circle cx="${sx(E.pend[0])}" cy="${sy(E.pend[1])}" r="2.5" fill="#6d28d9"/>`
        + TX(sx(E.pend[0]), sy(E.pend[1]) - rad * v.s - 8, `r ${rad.toFixed(1)} mm`, { s: 12, c: "#6d28d9", w: 700 }); }
    if (E.cur) o += cursorMark(E.cur);
  }
  if (E.tool === "rect") {
    if (E.pend) { const q = E.cur || E.pend, x0 = Math.min(E.pend[0], q[0]), x1 = Math.max(E.pend[0], q[0]), y0 = Math.min(E.pend[1], q[1]), y1 = Math.max(E.pend[1], q[1]);
      o += `<rect x="${sx(x0)}" y="${sy(y1)}" width="${(x1 - x0) * v.s}" height="${(y1 - y0) * v.s}" fill="none" stroke="${ROLE_COL[E.role]}" stroke-width="2" stroke-dasharray="5 3"/><circle cx="${sx(E.pend[0])}" cy="${sy(E.pend[1])}" r="2.5" fill="#6d28d9"/>`
        + TX(sx((x0 + x1) / 2), sy(y0) + 16, `${(x1 - x0).toFixed(1)} mm`, { s: 12, c: "#6d28d9", w: 700 }) + TX(sx(x1) + 8, sy((y0 + y1) / 2), `${(y1 - y0).toFixed(1)} mm`, { s: 12, c: "#6d28d9", w: 700, a: "start" }); }
    if (E.cur) o += cursorMark(E.cur);
  }
  if ((E.tool === "trim" || E.tool === "bulge") && E.hov && E.hov.si !== undefined) { const p = P[E.hov.pi]; if (p) { const a = p.pts[E.hov.si], b = p.pts[E.hov.sj]; if (a && b) o += `<line x1="${sx(a[0])}" y1="${sy(a[1])}" x2="${sx(b[0])}" y2="${sy(b[1])}" stroke="#e03131" stroke-width="4" stroke-opacity=".55" stroke-dasharray="6 4"/>`; } }
  // Offset highlights the WHOLE chain a click would act on (not just the one hovered segment) --
  // that's the point of the tool: show, before committing to anything, exactly how far one click
  // reaches through connected corners, so there's no surprise about how much is about to be offset.
  if (E.tool === "offset" && E.hov && E.hov.si !== undefined) {
    const ch = chainFromPath(E.hov.pi);
    if (ch) { const segN = ch.closed ? ch.pts.length : ch.pts.length - 1;
      for (let i = 0; i < segN; i++) { const a = ch.pts[i], b = ch.pts[(i + 1) % ch.pts.length];
        o += `<line x1="${sx(a[0])}" y1="${sy(a[1])}" x2="${sx(b[0])}" y2="${sy(b[1])}" stroke="#7048e8" stroke-width="4" stroke-opacity=".5" stroke-dasharray="6 4"/>`; } }
  }
  /* manually-placed dimensions: permanent CAD-style annotations the user drops with the "dim" tool,
     kept separate from the cut/crease/perf/groove geometry so they never affect the dieline itself. */
  (ST.box.dims || []).forEach((m, mi) => {
    const L = Math.hypot(m.b[0] - m.a[0], m.b[1] - m.a[1]), active = E.hovDim === mi || E.selDim === mi;
    const col = active ? "#e03131" : "#d6336c", { A, B } = dimOffsetLine(m);
    /* witness/extension lines: thin, from the actual measured point out to the (possibly offset)
       dimension line -- only drawn when there IS an offset, so an old/default on-the-line dimension
       looks exactly as it always did. */
    const ext = (p, q) => (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.01) ? "" : `<line x1="${sx(p[0])}" y1="${sy(p[1])}" x2="${sx(q[0])}" y2="${sy(q[1])}" stroke="${col}" stroke-width="0.7" stroke-dasharray="2 2"/>`;
    o += `<g class="mdim${E.selDim === mi ? " sel" : ""}">` + ext(m.a, A) + ext(m.b, B) + cadDim(sx(A[0]), sy(A[1]), sx(B[0]), sy(B[1]), `${fmt(L)} mm`, col) + `</g>`;
  });
  if (E.tool === "dim") {
    if (E.pend) { const q = E.cur || E.pend, L = Math.hypot(q[0] - E.pend[0], q[1] - E.pend[1]);
      o += `<g class="mdim pend">` + cadDim(sx(E.pend[0]), sy(E.pend[1]), sx(q[0]), sy(q[1]), `${L.toFixed(2)} mm`, "#d6336c") + `</g>`; }
    if (E.cur) o += cursorMark(E.cur);
  }
  /* geometric relations (Paralelo/Perpendicular/Tangente/Concéntrico/Igual/Simétrico): a small badge
     at the midpoint between the two related entities, selectable/deletable from Nodos just like a
     dimension -- clicking it opens a tiny panel with just a delete button (the relation itself has
     nothing to type a number into, unlike a dimension). */
  (ST.box.constraints || []).forEach((c, ci) => {
    const pos = relGlyphPos(c); if (!pos) return;
    const sel = E.selRel === ci, gx = sx(pos[0]), gy = sy(pos[1]);
    o += `<g class="mrel${sel ? " sel" : ""}"><circle cx="${gx}" cy="${gy}" r="9" fill="${sel ? "#7c3aed" : "#fff"}" stroke="${sel ? "#4c1d95" : "#0f766e"}" stroke-width="1.3"/>` + TX(gx, gy + 4, REL_GLYPH[c.type] || "?", { s: 11, c: sel ? "#fff" : "#0f766e", w: 700 }) + `</g>`;
  });
  if (E.tool === "rel") {
    /* highlight every entity already picked for the relation being built, so it's clear what's
       been clicked so far while collecting the 2 (or 3, for Simétrico) clicks it needs. */
    E.relPicks.forEach(pk => {
      if (pk.kind === "line") { const f = findLine(pk.ref, 1e9); if (f) o += `<line x1="${sx(f.A[0])}" y1="${sy(f.A[1])}" x2="${sx(f.B[0])}" y2="${sy(f.B[1])}" stroke="#7c3aed" stroke-width="4" stroke-opacity=".6" style="pointer-events:none"/>`; }
      else if (pk.kind === "circle") { const f = findCircle(pk.ref, 1e9); if (f) o += `<circle cx="${sx(f.cx)}" cy="${sy(f.cy)}" r="${f.r * V().s}" fill="none" stroke="#7c3aed" stroke-width="3" stroke-dasharray="4 3" style="pointer-events:none"/>`; }
      else if (pk.kind === "point") { const f = findPoint(pk.ref, 1e9); if (f) o += `<circle cx="${sx(f.pt[0])}" cy="${sy(f.pt[1])}" r="6" fill="none" stroke="#7c3aed" stroke-width="2.4" style="pointer-events:none"/>`; }
    });
    if (E.cur) o += cursorMark(E.cur);
  }
  return o;
}
const _render2 = render;
render = function () {
  _render2();
  const ed = E.on && state.tab === "die" && ST.box;
  EL.style.display = edAvailable() ? "inline-flex" : "none"; if (edAvailable() && !EL.innerHTML) renderEdTools();
  // #edOn ("Editar líneas") only ever does anything in "design" mode (startEdit() bails out
  // otherwise) -- render() runs on every meaningful state change, so this is the one place
  // guaranteed to catch a switch into/out of "carton" mode and keep the button's visibility
  // honest, instead of leaving it stale from whenever renderEdTools() last happened to run.
  if (!E.on) edEntry.style.display = edAvailable() ? "" : "none";
  if (ed) { gWorld.innerHTML = ""; gOv.innerHTML = editorSvg(); hintEd(); }
};
const _setTab = setTab;
setTab = function (tab) { if (E.on && tab !== "die") endEdit(); _setTab(tab); EL.style.display = edAvailable() ? "inline-flex" : "none"; if (edAvailable()) renderEdTools(); };

/* ------------------------------------------------------------------ home */
document.body.insertAdjacentHTML("beforeend", `<div id="home" style="display:none"></div>`);
const TILES = [["design", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>', "hm_design"], ["boxes", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 8l9-5 9 5-9 5-9-5z"/><path d="M3 8v8l9 5 9-5V8"/></svg>', "hm_boxes"], ["carton", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/></svg>', "hm_carton"], ["labels", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12V4h8l10 10-8 8z"/><circle cx="7.5" cy="8.5" r="1.3"/></svg>', "hm_labels"], ["parts", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20L20 4"/><path d="M4 14l6 6M8 10l6 6M12 6l6 6"/></svg>', "hm_parts"], ["stock", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18M3 14h18"/></svg>', "hm_stock"]];
function renderHome() {
  const h = $("home"); if (!h) return;
  h.innerHTML = `<div class="hwrap"><div class="hlogo"><i></i>NestBox</div><h1>${esc(t("home_h"))}</h1><p>${esc(t("home_sub"))}</p>
    <div class="hflow">${["flow_design", "flow_catalog", "flow_nest", "flow_files"].map((k, i) => `${i ? "<em>→</em>" : ""}<span>${esc(t(k))}</span>`).join("")}</div>
    <div class="htiles">${TILES.map(([k, ic, tx]) => `<button class="htile" data-k="${k}"><span class="hic">${ic}</span><b>${esc(t(tx))}</b><small>${esc(t(tx + "_d"))}</small>${k === "boxes" ? `<i class="hcnt" id="hCount"></i>` : ""}</button>`).join("")}</div>
    <div class="hfoot"><label class="chk"><input type="checkbox" id="hSkip" ${localStorage.getItem("nestbox2.skiphome") ? "checked" : ""}><span>${esc(t("home_skip"))}</span></label><div class="lang"><button data-lang="es" class="${lang === "es" ? "on" : ""}">ES</button><button data-lang="en" class="${lang === "en" ? "on" : ""}">EN</button></div></div></div>`;
  h.querySelectorAll(".htile").forEach(b => b.onclick = () => pickTile(b.dataset.k));
  $("hSkip").onchange = e => { e.target.checked ? localStorage.setItem("nestbox2.skiphome", "1") : localStorage.removeItem("nestbox2.skiphome"); };
  h.querySelectorAll(".lang button").forEach(b => b.onclick = () => { lang = b.dataset.lang; localStorage.setItem("nestbox.lang", lang); applyLang(); });
  refreshHomeCount();
}
async function refreshHomeCount() { try { const n = (await api("/api/boxes")).length, e = $("hCount"); if (e) e.textContent = n ? `${n} ${t("n_boxes")}` : ""; } catch (e) { /* ignore */ } }
function showHome() { renderHome(); $("home").style.display = "flex"; }
function hideHome() { $("home").style.display = "none"; }
async function pickTile(k) {
  hideHome();
  if (k === "design") { setMode("design", true); }
  else if (k === "boxes") { setMode("design", true); setTimeout(openCatalog, 50); }
  else if (k === "stock") { setMode("parts", true); setTimeout(() => $("btnStock").click(), 50); }
  else setMode(k, true);
}
document.querySelector("header .logo").style.cursor = "pointer"; document.querySelector("header .logo").onclick = showHome;
ST.tpl.length || api("/api/box/templates").then(x => { ST.tpl = x; renderDesigner(); }).catch(() => {});
if (!localStorage.getItem("nestbox2.skiphome")) showHome();

/* trays open upwards when folded: tell the 3D view */
const _load3D = load3D;
load3D = function () { if (!window.Fold3D) return _load3D(); Fold3D.cb.coll = list => { state.coll3 = list; const e = document.getElementById("h3coll"); if (e) paintColl(e); };
  const fam = state.mode === "design" && ST.box && ST.box.template ? (ST.tpl.find(x => x.key === ST.box.template) || {}).family : ""; Fold3D.opt.orient = fam === "tray";
  if (state.mode === "design" && ST.box && ST.box.params && ST.box.params.t) { f3.thick = ST.box.params.t; $("t3Thick").value = f3.thick; }
  _load3D(); };

/* ------------------------------------------------------------------ each tool is its own workspace (no mode switcher) */
document.getElementById("modeSeg").style.display = "none";
$("modeSeg").insertAdjacentHTML("afterend", `<div id="toolHead"><button class="btn sm" id="thBack">← <span id="thBackT"></span></button><div class="thn"><b id="thName"></b></div></div>`);
$("thBack").onclick = showHome;
const HM_KEY = { design: "hm_design", carton: "hm_carton", labels: "hm_labels", parts: "hm_parts" };
function applyFocus() {
  const m = state.mode, sfx = m === "labels" || m === "parts" ? "_" + m : "";
  ["s_designs", "drop1", "drop2", "s_sheet", "sg_hint", "empty1", "empty2", "x_dxf"].forEach(base => { const e = document.querySelector(`[data-fk="${base}"]`) || document.querySelector(`[data-t="${base}"],[data-t^="${base}_"]`); if (!e) return; const k = I18N[lang][base + sfx] ? base + sfx : base; e.dataset.fk = base; e.dataset.t = k; e.textContent = t(k); });
  document.querySelector("header .tag").dataset.t = "tag_" + m; document.querySelector("header .tag").textContent = t("tag_" + m);
  $("thName").textContent = t(HM_KEY[m] || "hm_carton"); $("thBackT").textContent = t("back_home");
  document.title = "NestBox — " + t(HM_KEY[m] || "hm_carton");
}
const _setMode2 = setMode;
setMode = function (m, a) { _setMode2(m, a); applyFocus(); };
const _applyLang3 = applyLang;
applyLang = function () { _applyLang3(); applyFocus(); };
applyFocus();

/* ------------------------------------------------------------------ catalogue ships with boxes */
const STARTER = [
  ["tuck_end", "Tuck-end 50×30×90", { L: 50, W: 30, H: 90 }], ["tuck_end", "Tuck-end 60×40×120", { L: 60, W: 40, H: 120 }], ["tuck_end", "Tuck-end 80×50×120", { L: 80, W: 50, H: 120 }],
  ["tuck_end", "Tuck-end 100×60×150 (invertida)", { L: 100, W: 60, H: 150, reverse: 1 }], ["tuck_end", "Tuck-end 120×40×180", { L: 120, W: 40, H: 180 }],
  ["auto_bottom", "Fondo automático 80×60×120", { L: 80, W: 60, H: 120 }], ["auto_bottom", "Fondo automático 120×80×200", { L: 120, W: 80, H: 200 }],
  ["sleeve", "Funda 90×60×40", { L: 90, W: 60, H: 40 }], ["sleeve", "Funda 200×30×120", { L: 200, W: 30, H: 120 }],
  ["tray", "Bandeja 200×150×40", { L: 200, W: 150, H: 40 }], ["tray", "Bandeja 120×80×30", { L: 120, W: 80, H: 30 }], ["tray_lid", "Tapa para bandeja 200×150×40", { L: 200, W: 150, H: 40 }]];
async function seedStarter() {
  if (!ST.tpl.length) ST.tpl = await api("/api/box/templates");
  await jpost("/api/boxes/seed", {});
  localStorage.setItem("nestbox2.seeded", "1");
}
$("cSeed").onclick = async () => { try { $("cSeed").disabled = true; await seedStarter(); } catch (e) { toast(e.message, true); } $("cSeed").disabled = false; renderCatalog(); };
const _openCatalog = openCatalog;
openCatalog = async function () {
  $("mBoxes").classList.add("on");
  try { const n = (await api("/api/boxes")).length; if (!n && !localStorage.getItem("nestbox2.seeded")) { $("cGrid").innerHTML = `<div class="hint" style="padding:20px">${esc(t("seeding"))}</div>`; await seedStarter(); } } catch (e) { toast(e.message, true); }
  await renderCatalog(true);
};

/* wording of the result per tool */
const KUP0 = { en: I18N.en.k_up, es: I18N.es.k_up };
const _applyFocus = applyFocus;
applyFocus = function () {
  const m = state.mode;
  I18N.en.k_up = m === "labels" ? "Labels per sheet" : m === "parts" ? "Parts per board" : KUP0.en;
  I18N.es.k_up = m === "labels" ? "Etiquetas por pliego" : m === "parts" ? "Piezas por tablero" : KUP0.es;
  _applyFocus();
};

/* collision report in the 3D info */
function paintColl(e) {
  const L = state.coll3 || [], bad = L.filter(c => c[3] !== "tight"), tight = L.filter(c => c[3] === "tight"), list = xs => xs.slice(0, 4).map(c => esc(c[0] + " ↔ " + c[1] + (c[2] != null ? " (" + c[2] + " mm)" : ""))).join("; ") + (xs.length > 4 ? " …" : "");
  e.className = "h3coll " + (bad.length ? "bad" : tight.length ? "tight" : "ok");
  e.innerHTML = bad.length ? `${esc(t("coll_bad"))}: ${list(bad)}` : tight.length ? `${esc(t("coll_tight"))} (${tight.length}): ${list(tight)}` : esc(t("coll_ok"));
}
const _renderH3 = renderH3;
renderH3 = function () { _renderH3(); $("h3info").insertAdjacentHTML("beforeend", `<div id="h3coll"></div>`); const e = document.getElementById("h3coll"); if (e) paintColl(e); };