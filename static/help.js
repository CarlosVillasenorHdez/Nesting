"use strict";
/* Texts (ES/EN), glossary and little illustrations. */

const I18N = {
en: {
  tagline: "Folding carton die nesting", guide: "Quick guide", glossary: "Glossary",
  s_designs: "Cartons (dielines)", s_sheet: "Paper sheet", s_press: "Press borders", s_nest: "Nesting",
  drop1: "Drop dieline files here", drop2: "SVG, PDF, AI or DXF — one or several designs", remove: "Remove",
  qty: "Requested qty", max_up: "Max per sheet", cgrain: "Carton grain", cg_any: "No rule", cg_y: "Vertical", cg_x: "Horizontal",
  cg_hint: "Direction the paper fibres must run on the carton, as drawn in the file.",
  units: "File units", size: "Size", layers: "Lines of the dieline", roles_hint: "Each colour/layer is a group of lines. Tell the tool what each group is. Hover a row to see those lines highlighted.",
  del_line: "Remove this line group", line_removed: "Line group removed (restore it under the list)", lines_removed: "group(s) removed", restore_lines: "Restore", r_cut: "Cut", r_crease: "Crease", r_perf: "Perforation", r_bleed: "Bleed", r_ignore: "Ignore",
  k_outline: "Outer contour of the carton", k_outer: "Line around the whole carton, outside the cut (usually the bleed)",
  k_interior: "Open lines inside the carton (folds)", k_hole: "Closed shapes inside (windows / holes)", k_mixed: "Mixed or unclear — check it",
  auto: "auto", paths: "paths", use_bleed: "Keep the bleed inside the sheet and spaced (measure gaps from the bleed line)",
  preset: "Standard size", custom: "Custom", w: "Width (mm)", h: "Height / feed (mm)", sgrain: "Sheet grain (fibre direction)",
  sg_long: "Long grain", sg_short: "Short grain", sg_any: "Not important", sg_hint: "Printed on the paper pack: fibres run along the long or the short side.",
  gripper: "Gripper", tail: "Tail", left: "Left", right: "Right", bar: "Colour bar strip (mm)", bar_edge: "Strip at", tailedge: "Tail edge", gripedge: "Gripper edge",
  press_hint: "Margins are kept free of cartons. The gripper edge is at the bottom of the drawing.",
  gap: "Spacing between cartons (mm)", price: "Board price / m² (optional)", rot: "Allowed rotations", rot_90: "0° / 90° / 180° / 270° (recommended)",
  rot_45: "Every 45°", rot_15: "Every 15° (slower)", rot_5: "Every 5° (slowest)", rot_hint: "With a grain rule only the rotations that keep the grain are used.",
  mode: "Method", m_auto: "Automatic (best of both)", m_shape: "True shape (interlock)", m_rect: "Rectangular (bounding box)",
  effort: "Search effort", e_fast: "Fast (~5 s)", e_normal: "Normal (~15 s)", e_thorough: "Thorough (~1 min)", center: "Centre the layout in the usable area",
  s_prof: "Press profiles", load: "Load", delete: "Delete", save: "Save", prof_hint: "Saves sheet size, borders, strip and spacing in this browser.", ph_name: "e.g. Press 1 – B2",
  calc: "Calculate nesting", calculating: "Calculating…", go_hint: "Upload at least one dieline to start.", go_ready: "Ready.",
  tab_sheet: "Sheet", tab_die: "Dieline", fit: "Fit", zin: "Zoom in", zout: "Zoom out", z100: "1:1",
  tool_select: "Select", tool_measure: "Measure", tog_dims: "Dimensions", tog_margins: "Margins", tog_numbers: "Numbers", tog_grain: "Grain", tog_gaps: "Gaps", clear_meas: "Clear measures",
  export: "Export", x_pdf: "PDF proof", x_dxf: "DXF (die maker)", x_csv: "CSV report", stale: "Parameters changed — recalculate",
  k_up: "Cartons per sheet", k_util: "Sheet utilisation", k_waste: "Waste", k_gap: "Min. spacing", k_sheets: "Sheets per 1000", k_sheets_q: "Sheets for the order",
  k_c1000: "Board / 1000", k_method: "Method", k_rot: "Rotations", m_rect_n: "Rectangular", m_shape_n: "True shape",
  th_design: "Design", th_up: "Up", th_size: "Carton size", th_qty: "Requested", th_sheets: "Sheets", th_over: "Over-run", th_cost: "Board / 1000",
  empty1: "Upload a dieline to begin", empty2: "Drop one or more files on the left. Then set the sheet and press limits and press Calculate.",
  hint_zoom: "Wheel = zoom · drag = move · double click = fit", hint_measure: "Click two points (they snap to corners). Esc cancels.",
  carton: "Carton", angle: "Angle", at: "Position", edges: "Free distance to the usable edge", e_l: "left", e_r: "right", e_b: "bottom", e_t: "top",
  nearest: "Nearest cartons", usable: "Usable area", free: "free", meas_total: "Distance", fail: "Something went wrong", uploading: "Reading file…",
  no_cut: "Assign at least one line group as “cut”.", grain_warn: "The sheet grain is set but a design has no carton-grain rule, so its rotation is not restricted.",
  grain_sheet: "Sheet grain", grain_carton: "Carton grain", bleed_line: "bleed", help_title: "Help", back: "Back", close: "Close",
  tab_3d: "3D", tog_panels: "Panels", glue_sec: "Glue flap & grooves", glue_flap: "Glue flap", gf_auto: "Auto-detect", gf_none: "None (no glue)",
  grooves: "Glue grooves (special knives)", g_pitch: "Pitch (mm)", g_angle: "Angle (°)", g_margin: "Margin (mm)", grooves_file: "Grooves found in the file (role “Glue groove”) — they are kept as drawn.", r_groove: "Glue groove", lg_groove: "Glue groove",
  p3_play: "Play", p3_pause: "Pause", p3_flat: "Flat", p3_closed: "Closed", p3_step: "Step", st_body: "Body tube", st_glue: "Glue flap", st_dust: "Dust flaps", st_close: "Closing panels", st_tuck: "Tuck flaps",
  v_iso: "Iso", v_front: "Front", v_back: "Back", v_top: "Top", t3_colour: "Colour by function", t3_grooves: "Grooves", t3_thick: "Board (mm)", t3_size: "Closed size ≈", t3_png: "Save image",
  t3_note: "Simplified simulation: every crease folds 90°, no board stiffness; panel collisions are checked on the closed box. Click a panel to choose what it is.", no_panels: "Panels could not be detected. Check that the cut contour and the creases are assigned correctly.",
  pr_root: "Base panel", pr_body: "Body panel", pr_glue: "Glue flap", pr_dust: "Dust flap", pr_close: "Closing panel", pr_tuck: "Tuck flap", pr_none: "None", glue_set: "Glue flap set to", panels_n: "panels", loading3d: "Building 3D model…", glue_none_found: "No glue flap detected — choose one",
  rm_title: "What is this panel?", rm_auto: "Auto-detect", rm_set: "set to", rm_window_note: "A circular (or any fully enclosed) cut loop with no crease touching it is detected automatically as a window/opening — it doesn't need a role here, it's not listed as a panel at all.",
  guide_h: "How to use NestBox in 5 steps",
  g1t: "1 · Load your dielines", g1d: "Drop the SVG / PDF / DXF from Pacdora or your CAD. You can load several different cartons. Check the detected size.",
  g2t: "2 · Check the lines", g2d: "Every colour is a group of lines. Cut = the outer contour that the die cuts. Crease = fold lines. Bleed = the line just outside the cut. The tool guesses them; correct what is wrong.",
  g3t: "3 · Define the sheet and the press", g3d: "Sheet size and grain, plus the margins the press needs (gripper, tail, sides) and the colour-bar strip. Cartons never enter those zones.",
  g4t: "4 · Calculate", g4d: "Choose the spacing and press Calculate. With several designs, add the requested quantity so the tool balances them and tells you how many sheets you need.",
  g5t: "5 · Inspect and export", g5d: "Zoom, turn on Dimensions, click a carton to see its distances or use Measure. Export the PDF proof, the DXF for the die maker, SVG or CSV."
},
es: {
  tagline: "Nesting de suajes para cartón plegadizo", guide: "Guía rápida", glossary: "Glosario",
  s_designs: "Cajas (suajes)", s_sheet: "Pliego de papel", s_press: "Márgenes de la prensa", s_nest: "Acomodo",
  drop1: "Suelta aquí los archivos del suaje", drop2: "SVG, PDF, AI o DXF — uno o varios diseños", remove: "Quitar",
  qty: "Cantidad pedida", max_up: "Máx. por pliego", cgrain: "Fibra de la caja", cg_any: "Sin regla", cg_y: "Vertical", cg_x: "Horizontal",
  cg_hint: "Dirección en que deben correr las fibras del cartón en la caja, tal como está dibujada en el archivo.",
  units: "Unidades del archivo", size: "Tamaño", layers: "Líneas del suaje", roles_hint: "Cada color/capa es un grupo de líneas. Indica qué es cada grupo. Pasa el cursor sobre una fila para ver esas líneas resaltadas.",
  del_line: "Eliminar este grupo de líneas", line_removed: "Grupo de líneas eliminado (puedes restaurarlo bajo la lista)", lines_removed: "grupo(s) eliminado(s)", restore_lines: "Restaurar", r_cut: "Corte", r_crease: "Hendido", r_perf: "Perforado", r_bleed: "Sangrado", r_ignore: "Ignorar",
  k_outline: "Contorno exterior de la caja", k_outer: "Línea que rodea toda la caja, afuera del corte (normalmente el sangrado)",
  k_interior: "Líneas abiertas dentro de la caja (dobleces)", k_hole: "Figuras cerradas dentro (ventanas / huecos)", k_mixed: "Mezcla o poco claro — revísalo",
  auto: "auto", paths: "trazos", use_bleed: "Mantener el sangrado dentro del pliego y separado (la separación se mide desde la línea de sangrado)",
  preset: "Tamaño estándar", custom: "Personalizado", w: "Ancho (mm)", h: "Alto / avance (mm)", sgrain: "Fibra del pliego (dirección de las fibras)",
  sg_long: "Fibra larga", sg_short: "Fibra corta", sg_any: "No importa", sg_hint: "Viene indicada en el empaque del papel: las fibras corren a lo largo del lado largo o del corto.",
  gripper: "Pinza", tail: "Cola", left: "Izquierda", right: "Derecha", bar: "Franja de control de color (mm)", bar_edge: "Franja en", tailedge: "Borde de cola", gripedge: "Borde de pinza",
  press_hint: "Los márgenes quedan libres de cajas. El borde de pinza está en la parte inferior del dibujo.",
  gap: "Separación entre cajas (mm)", price: "Precio del cartón / m² (opcional)", rot: "Rotaciones permitidas", rot_90: "0° / 90° / 180° / 270° (recomendado)",
  rot_45: "Cada 45°", rot_15: "Cada 15° (más lento)", rot_5: "Cada 5° (el más lento)", rot_hint: "Si defines la fibra, solo se usan las rotaciones que la respetan.",
  mode: "Método", m_auto: "Automático (el mejor de ambos)", m_shape: "Forma real (encaje)", m_rect: "Rectangular (caja envolvente)",
  effort: "Esfuerzo de búsqueda", e_fast: "Rápido (~5 s)", e_normal: "Normal (~15 s)", e_thorough: "Profundo (~1 min)", center: "Centrar el acomodo en el área útil",
  s_prof: "Perfiles de prensa", load: "Cargar", delete: "Borrar", save: "Guardar", prof_hint: "Guarda pliego, márgenes, franja y separación en este navegador.", ph_name: "p. ej. Prensa 1 – B2",
  calc: "Calcular nesting", calculating: "Calculando…", go_hint: "Sube al menos un suaje para comenzar.", go_ready: "Listo.",
  tab_sheet: "Pliego", tab_die: "Suaje", fit: "Ajustar", zin: "Acercar", zout: "Alejar", z100: "1:1",
  tool_select: "Seleccionar", tool_measure: "Medir", tog_dims: "Cotas", tog_margins: "Márgenes", tog_numbers: "Números", tog_grain: "Fibra", tog_gaps: "Separaciones", clear_meas: "Borrar medidas",
  export: "Exportar", x_pdf: "PDF de prueba", x_dxf: "DXF (suajador)", x_csv: "Reporte CSV", stale: "Parámetros cambiados — recalcula",
  k_up: "Cajas por pliego", k_util: "Aprovechamiento", k_waste: "Merma", k_gap: "Separación mín.", k_sheets: "Pliegos por 1000", k_sheets_q: "Pliegos para el pedido",
  k_c1000: "Cartón / 1000", k_method: "Método", k_rot: "Rotaciones", m_rect_n: "Rectangular", m_shape_n: "Forma real",
  th_design: "Diseño", th_up: "Up", th_size: "Tamaño de caja", th_qty: "Pedido", th_sheets: "Pliegos", th_over: "Sobreproducción", th_cost: "Cartón / 1000",
  empty1: "Sube un suaje para comenzar", empty2: "Suelta uno o varios archivos a la izquierda. Luego define el pliego y los límites de la prensa y presiona Calcular.",
  hint_zoom: "Rueda = zoom · arrastrar = mover · doble clic = ajustar", hint_measure: "Haz clic en dos puntos (se pegan a las esquinas). Esc cancela.",
  carton: "Caja", angle: "Ángulo", at: "Posición", edges: "Distancia libre al borde del área útil", e_l: "izq.", e_r: "der.", e_b: "abajo", e_t: "arriba",
  nearest: "Cajas más cercanas", usable: "Área útil", free: "libre", meas_total: "Distancia", fail: "Algo salió mal", uploading: "Leyendo archivo…",
  no_cut: "Asigna al menos un grupo de líneas como “corte”.", grain_warn: "La fibra del pliego está definida pero un diseño no tiene regla de fibra de caja, así que su rotación no está restringida.",
  grain_sheet: "Fibra del pliego", grain_carton: "Fibra de la caja", bleed_line: "sangrado", help_title: "Ayuda", back: "Volver", close: "Cerrar",
  tab_3d: "3D", tog_panels: "Paneles", glue_sec: "Solapa de pegado y zurcos", glue_flap: "Solapa de pegado", gf_auto: "Detectar automático", gf_none: "Ninguna (sin pegamento)",
  grooves: "Zurcos de pegado (cuchillas especiales)", g_pitch: "Paso (mm)", g_angle: "Ángulo (°)", g_margin: "Margen (mm)", grooves_file: "Zurcos detectados en el archivo (rol «Zurco») — se respetan tal como vienen.", r_groove: "Zurco", lg_groove: "Zurco",
  p3_play: "Reproducir", p3_pause: "Pausa", p3_flat: "Plano", p3_closed: "Cerrada", p3_step: "Paso", st_body: "Tubo (cuerpo)", st_glue: "Solapa de pegado", st_dust: "Solapas de polvo", st_close: "Tapas", st_tuck: "Lengüetas",
  v_iso: "Iso", v_front: "Frente", v_back: "Atrás", v_top: "Arriba", t3_colour: "Color por función", t3_grooves: "Zurcos", t3_thick: "Cartón (mm)", t3_size: "Tamaño cerrado ≈", t3_png: "Guardar imagen",
  t3_note: "Simulación simplificada: todos los hendidos doblan 90°, sin rigidez del cartón; las colisiones entre paneles se revisan en la caja cerrada. Haz clic en un panel para elegir qué es.", no_panels: "No se pudieron detectar los paneles. Revisa que el contorno de corte y los hendidos estén bien asignados.",
  pr_root: "Panel base", pr_body: "Panel del cuerpo", pr_glue: "Solapa de pegado", pr_dust: "Solapa de polvo", pr_close: "Tapa", pr_tuck: "Lengüeta", pr_none: "Ninguno", glue_set: "Solapa de pegado:", panels_n: "paneles", loading3d: "Armando modelo 3D…", glue_none_found: "No se detectó solapa de pegado — elige una",
  rm_title: "¿Qué es este panel?", rm_auto: "Detectar automático", rm_set: "ahora es", rm_window_note: "Un hueco circular (o cualquier contorno de Corte totalmente encerrado y sin ningún doblez tocándolo) se detecta solo como ventana/abertura — no necesita rol aquí, ni siquiera aparece en la lista de paneles.",
  guide_h: "Cómo usar NestBox en 5 pasos",
  g1t: "1 · Carga tus suajes", g1d: "Suelta el SVG / PDF / DXF de Pacdora o de tu CAD. Puedes cargar varias cajas distintas. Revisa el tamaño detectado.",
  g2t: "2 · Revisa las líneas", g2d: "Cada color es un grupo de líneas. Corte = el contorno exterior que corta el suaje. Hendido = líneas de doblez. Sangrado = la línea justo afuera del corte. La herramienta lo adivina; corrige lo que esté mal.",
  g3t: "3 · Define el pliego y la prensa", g3d: "Tamaño y fibra del pliego, más los márgenes que necesita la prensa (pinza, cola, laterales) y la franja de control de color. Las cajas nunca entran a esas zonas.",
  g4t: "4 · Calcula", g4d: "Elige la separación y presiona Calcular. Con varios diseños, captura la cantidad pedida para que la herramienta los equilibre y te diga cuántos pliegos necesitas.",
  g5t: "5 · Inspecciona y exporta", g5d: "Haz zoom, activa las Cotas, haz clic en una caja para ver sus distancias o usa Medir. Exporta el PDF de prueba, el DXF para el suajador, SVG o CSV."
}
};

/* ---------- illustrations (240x130) ---------- */
const IC = { cut: "#e60000", cr: "#0050ff", bl: "#2f9e44", gr: "#8a94a2", ink: "#1c2430", pu: "#7c3aed", or: "#b54708" };
const ill = inner => `<svg viewBox="0 0 240 130" xmlns="http://www.w3.org/2000/svg" class="ill">${inner}</svg>`;
const OUT = "M0,15 L10,15 L12,0 L68,0 L70,15 L80,15 L80,75 L70,75 L68,90 L12,90 L10,75 L0,75 Z";
const T = (s, x, y, o = {}) => `<text x="${x}" y="${y}" font-size="${o.s || 9}" fill="${o.c || IC.ink}" text-anchor="${o.a || 'middle'}" font-family="system-ui,sans-serif" ${o.b ? 'font-weight="600"' : ''}>${s}</text>`;
const fibers = (x, y, w, h, gap = 7, vertical = false) => {
  let s = ""; const n = Math.floor((vertical ? w : h) / gap);
  for (let i = 1; i < n; i++) s += vertical ? `<line x1="${x + i * gap}" y1="${y + 2}" x2="${x + i * gap}" y2="${y + h - 2}"/>` : `<line x1="${x + 2}" y1="${y + i * gap}" x2="${x + w - 2}" y2="${y + i * gap}"/>`;
  return `<g stroke="#c9b48f" stroke-width=".8">${s}</g>`;
};
const arr = (x1, y1, x2, y2, c = IC.pu) => {
  const a = Math.atan2(y2 - y1, x2 - x1), h = (x, y, k) => `<polygon fill="${c}" points="${x},${y} ${x - 7 * Math.cos(a - k)},${y - 7 * Math.sin(a - k)} ${x - 7 * Math.cos(a + k)},${y - 7 * Math.sin(a + k)}"/>`;
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="1.6"/>` + h(x2, y2, .4);
};
const IL = {
  roles: () => ill(`<g transform="translate(20,18)"><g transform="translate(40 45) scale(1.09) translate(-40 -45)"><path d="${OUT}" fill="none" stroke="${IC.bl}" stroke-width="1.2"/></g>
    <path d="${OUT}" fill="#fff6f6" stroke="${IC.cut}" stroke-width="1.6"/>
    <g stroke="${IC.cr}" stroke-width="1.4" stroke-dasharray="4 3"><path d="M0,15H80M0,75H80M27,15V75M53,15V75"/></g></g>
    ${T("Cut", 150, 40, { c: IC.cut, a: "start", b: 1 })}<line x1="108" y1="36" x2="146" y2="40" stroke="${IC.cut}"/>
    ${T("Crease", 150, 66, { c: IC.cr, a: "start", b: 1 })}<line x1="74" y1="63" x2="146" y2="66" stroke="${IC.cr}"/>
    ${T("Bleed", 150, 92, { c: IC.bl, a: "start", b: 1 })}<line x1="112" y1="95" x2="146" y2="92" stroke="${IC.bl}"/>`),
  grain: () => ill(`<rect x="45" y="14" width="150" height="100" fill="#fbf5e8" stroke="${IC.gr}" stroke-width="1.5"/>${fibers(45, 14, 150, 100, 8)}
    ${arr(60, 64, 180, 64)}${arr(180, 64, 60, 64)}${T("fibres", 120, 56, { c: IC.pu, b: 1 })}${T("Long side", 120, 128, { c: IC.gr })}`),
  fold: () => ill(`<g><rect x="12" y="20" width="96" height="76" fill="#fbf5e8" stroke="${IC.gr}"/>${fibers(12, 20, 96, 76, 8)}
      <line x1="12" y1="58" x2="108" y2="58" stroke="${IC.cr}" stroke-width="2" stroke-dasharray="5 3"/>${T("✓ crease ∥ fibres", 60, 112, { c: "#157347", b: 1 })}${T("clean fold", 60, 123, { c: IC.gr })}</g>
    <g><rect x="132" y="20" width="96" height="76" fill="#fbf5e8" stroke="${IC.gr}"/>${fibers(132, 20, 96, 76, 8)}
      <line x1="180" y1="20" x2="180" y2="96" stroke="${IC.cr}" stroke-width="2" stroke-dasharray="5 3"/>${T("✗ crease ⟂ fibres", 180, 112, { c: "#b42318", b: 1 })}${T("may crack", 180, 123, { c: IC.gr })}</g>`),
  gripper: () => ill(`<rect x="70" y="8" width="90" height="114" fill="#fff" stroke="${IC.gr}" stroke-width="1.5"/>
    <rect x="70" y="106" width="90" height="16" fill="#d9dee5"/><rect x="70" y="8" width="90" height="10" fill="#d9dee5"/><rect x="70" y="8" width="10" height="114" fill="#d9dee5"/><rect x="150" y="8" width="10" height="114" fill="#d9dee5"/>
    <rect x="80" y="18" width="70" height="88" fill="none" stroke="${IC.gr}" stroke-dasharray="3 2"/>
    ${T("Gripper", 115, 118, { b: 1 })}${T("Tail", 115, 16, { b: 1 })}${T("usable", 115, 66, { c: IC.gr })}${arr(185, 100, 185, 30, IC.ink)}${T("feed", 205, 68, { c: IC.ink })}`),
  area: () => ill(`<rect x="50" y="8" width="140" height="114" fill="#e9ecf0" stroke="${IC.gr}" stroke-width="1.5"/><rect x="60" y="22" width="120" height="88" fill="#fff" stroke="${IC.cr}" stroke-dasharray="4 3"/>
    <rect x="60" y="14" width="120" height="8" fill="#fff3c4" stroke="#d5b100"/>${T("colour bar", 120, 20.5, { s: 7, c: "#8a6d00" })}${T("USABLE AREA", 120, 70, { b: 1 })}${T("cartons stay inside", 120, 82, { c: IC.gr })}`),
  gap: () => ill(`<path d="M30,30h70v70h-70z" fill="#eaf1ff" stroke="${IC.cut}" stroke-width="1.5"/><path d="M110,30h70v70h-70z" fill="#eaf1ff" stroke="${IC.cut}" stroke-width="1.5"/>
    <line x1="100" y1="116" x2="110" y2="116" stroke="${IC.ink}"/><line x1="100" y1="110" x2="100" y2="122" stroke="${IC.ink}"/><line x1="110" y1="110" x2="110" y2="122" stroke="${IC.ink}"/>${T("spacing (gap)", 105, 14, { b: 1 })}${T("3 mm", 105, 107, { s: 8 })}`),
  rot: () => ill([0, 90, 180, 15].map((a, i) => `<g transform="translate(${34 + i * 54} 64) rotate(${a})"><path d="M-14,-20h28v40h-28z" fill="#eaf1ff" stroke="${IC.cut}" stroke-width="1.4"/><path d="M-14,-20l14,-8l14,8" fill="none" stroke="${IC.cut}" stroke-width="1.4"/></g>${T(a + "°", 34 + i * 54, 118, { b: 1 })}`).join("")),
  method: () => ill(`<g>${[0, 1].map(r => [0, 1].map(c => `<rect x="${14 + c * 44}" y="${22 + r * 44}" width="40" height="40" fill="#eaf1ff" stroke="${IC.cut}"/>`).join("")).join("")}${T("Rectangular", 56, 120, { b: 1 })}</g>
    <g transform="translate(124 0)">${[0, 1, 2].map(i => `<path d="M${6 + i * 34},22 h30 v18 h10 v28 h-10 v18 h-30 z" fill="#eaf1ff" stroke="${IC.cut}"/>`).join("")}<path d="M12,86 h30 v18 h-30z" fill="#eaf1ff" stroke="${IC.cut}" transform="translate(0 0)"/>${T("True shape", 56, 120, { b: 1 })}</g>`),
  dims: () => ill(`<rect x="50" y="30" width="140" height="60" fill="#eaf1ff" stroke="${IC.cut}" stroke-width="1.5"/>
    <line x1="50" y1="110" x2="190" y2="110" stroke="${IC.ink}"/><line x1="50" y1="94" x2="50" y2="116" stroke="${IC.ink}" stroke-dasharray="2 2"/><line x1="190" y1="94" x2="190" y2="116" stroke="${IC.ink}" stroke-dasharray="2 2"/>${T("242 mm", 120, 104, { b: 1 })}
    <line x1="30" y1="30" x2="30" y2="90" stroke="${IC.ink}"/>${T("240", 20, 62, { b: 1 })}`),
  qty: () => ill(`${T("Requested: A 3000 · B 5000", 120, 30, { b: 1 })}${T("Up per sheet: A 5 · B 7", 120, 52)}${T("Sheets: A 600 · B 715", 120, 74)}${T("→ 715 sheets", 120, 98, { c: IC.cr, b: 1 })}${T("A over-run: 575", 120, 116, { c: IC.or })}`),
  measure: () => ill(`<rect x="30" y="30" width="80" height="70" fill="#eaf1ff" stroke="${IC.cut}"/><rect x="130" y="40" width="80" height="70" fill="#eaf1ff" stroke="${IC.cut}"/>
    <line x1="110" y1="65" x2="130" y2="75" stroke="${IC.pu}" stroke-width="2"/><circle cx="110" cy="65" r="3.5" fill="${IC.pu}"/><circle cx="130" cy="75" r="3.5" fill="${IC.pu}"/>${T("23.6 mm", 120, 58, { c: IC.pu, b: 1 })}`)
};

/* ---------- glossary ---------- */
const GLOSS = [
  { id: "die", ill: "roles",
    en: ["Dieline (die cut file)", "The flat drawing of the carton: where the die will cut, where it will crease (fold) and, sometimes, the bleed. Pacdora and CAD programs export it as SVG, PDF, AI or DXF."],
    es: ["Suaje (dieline)", "El dibujo plano de la caja: dónde corta el suaje, dónde hace hendido (doblez) y, a veces, el sangrado. Pacdora y los programas CAD lo exportan como SVG, PDF, AI o DXF."] },
  { id: "cut", ill: "roles",
    en: ["Cut", "The solid outer contour (and any windows or holes) that the die blade cuts through. The nesting is built from this line. Shown in solid red."],
    es: ["Corte", "El contorno exterior sólido (y las ventanas o huecos) por donde la cuchilla del suaje corta. El acomodo se construye con esta línea. Se muestra en rojo continuo."] },
  { id: "crease", ill: "roles",
    en: ["Crease (score)", "Lines where the die presses a groove so the carton folds cleanly. They do not cut. Always inside the cut contour. Shown in blue dashes."],
    es: ["Hendido (doblez)", "Líneas donde el suaje marca un surco para que la caja doble limpiamente. No cortan. Siempre quedan dentro del contorno de corte. Se muestran en azul punteado."] },
  { id: "perf", ill: "roles",
    en: ["Perforation", "A cut line broken into small ties (like a tear-off strip). Shown in green dots."],
    es: ["Perforado", "Una línea de corte interrumpida por pequeños puentes (como una tira para desprender). Se muestra en verde punteado."] },
  { id: "bleed", ill: "roles",
    en: ["Bleed", "The artwork is printed a few mm beyond the cut so that no white edge shows if the cut shifts. In the file it is usually a line just outside the cut. If you keep “bleed” on, the tool spaces cartons by this outer line so printed bleed never leaves the sheet or touches a neighbour."],
    es: ["Sangrado", "El arte se imprime unos mm más allá del corte para que no aparezca borde blanco si el corte se desplaza. En el archivo suele ser una línea justo afuera del corte. Si mantienes el sangrado activo, la herramienta separa las cajas usando esa línea exterior, así el sangrado impreso no se sale del pliego ni toca a otra caja."] },
  { id: "gripper", ill: "gripper",
    en: ["Gripper and tail", "The press pulls the sheet by one edge with metal grippers: the gripper edge. That strip cannot be printed or cut, so it is kept free. The opposite edge is the tail. Typical values are a few millimetres to ~12 mm; use your press's real values."],
    es: ["Pinza y cola", "La prensa jala el pliego de un borde con pinzas metálicas: el borde de pinza. Esa franja no se puede imprimir ni suajar, así que se deja libre. El borde opuesto es la cola. Los valores típicos van de unos milímetros a ~12 mm; usa los valores reales de tu prensa."] },
  { id: "sides", ill: "area",
    en: ["Side margins", "Free strip on the left and right edges of the sheet (guides, safe zone for the press). Cartons never enter it."],
    es: ["Márgenes laterales", "Franja libre en los bordes izquierdo y derecho del pliego (guías, zona segura de la prensa). Las cajas nunca entran ahí."] },
  { id: "bar", ill: "area",
    en: ["Colour bar strip", "A band reserved for colour-control bars and registration marks. Choose at which edge it goes; no carton is placed there."],
    es: ["Franja de control de color", "Una banda reservada para las barras de control de color y marcas de registro. Elige en qué borde va; ahí no se coloca ninguna caja."] },
  { id: "usable", ill: "area",
    en: ["Usable area", "What is left of the sheet after removing gripper, tail, side margins and the colour bar. The dashed line is its limit. This is why cartons can look close to the sheet edge: they are only close to the limit of the usable area, and the margins are still outside it. Turn on Dimensions to see each margin."],
    es: ["Área útil", "Lo que queda del pliego después de quitar pinza, cola, márgenes laterales y la franja de color. La línea punteada es su límite. Por eso las cajas pueden verse cerca de la orilla del pliego: solo están cerca del límite del área útil, y los márgenes siguen afuera. Activa las Cotas para ver cada margen."] },
  { id: "grain_sheet", ill: "grain",
    en: ["Sheet grain", "Paper and board are made of fibres that mostly run in one direction. “Long grain” means the fibres run parallel to the long side of the sheet; “short grain”, to the short side. It is printed on the paper pack. If it does not matter for your job, choose “Not important”."],
    es: ["Fibra del pliego", "El papel y el cartón están hechos de fibras que corren casi todas en una dirección. “Fibra larga” significa que las fibras corren paralelas al lado largo del pliego; “fibra corta”, al lado corto. Viene impresa en el empaque del papel. Si no importa para tu trabajo, elige “No importa”."] },
  { id: "grain_carton", ill: "fold",
    en: ["Carton grain", "Paper folds cleanly when the crease runs parallel to the fibres, and may crack when it runs across them. Cartons are also stiffer when the fibres run along the panels' height. As a general rule the grain goes parallel to the main creases of the carton, but confirm it with your structural designer or board supplier. Here you tell the tool along which direction of the drawing (vertical or horizontal) the fibres must run; it will then rotate the carton only in ways that respect it, together with the sheet grain."],
    es: ["Fibra de la caja", "El papel dobla limpio cuando el hendido corre paralelo a las fibras, y puede agrietarse cuando las cruza. Además, la caja es más rígida cuando las fibras corren a lo alto de los paneles. Como regla general, la fibra va paralela a los hendidos principales de la caja, pero confírmalo con tu diseñador estructural o proveedor de cartón. Aquí indicas en qué dirección del dibujo (vertical u horizontal) deben correr las fibras; la herramienta solo girará la caja de formas que la respeten, junto con la fibra del pliego."] },
  { id: "gap", ill: "gap",
    en: ["Spacing between cartons", "Minimum distance between neighbouring cartons (or between their bleed lines). Leaves room for the die rules and for stripping the waste. Typical: 3–5 mm. The tool measures it exactly and reports the minimum."],
    es: ["Separación entre cajas", "Distancia mínima entre cajas vecinas (o entre sus líneas de sangrado). Deja espacio para las cuchillas del suaje y para el desbaste del desperdicio. Típico: 3–5 mm. La herramienta lo mide con exactitud y reporta el mínimo."] },
  { id: "rot", ill: "rot",
    en: ["Allowed rotations", "How the carton may be turned on the sheet. 0/90/180/270° keeps everything square (recommended). Finer steps (45°, 15°…) allow tilted cartons that can fill gaps, but make the die harder to build and take longer to compute. When two layouts tie, the square one wins."],
    es: ["Rotaciones permitidas", "Cómo se puede girar la caja en el pliego. 0/90/180/270° mantiene todo en escuadra (recomendado). Pasos más finos (45°, 15°…) permiten cajas inclinadas que rellenan huecos, pero el suaje es más difícil de construir y el cálculo tarda más. Si dos acomodos empatan, gana el que está en escuadra."] },
  { id: "method", ill: "method",
    en: ["Rectangular vs true shape", "Rectangular treats each carton as its bounding box (fast, simple die). True shape uses the real outline so flaps interlock, usually fitting more cartons. Automatic computes both and keeps the better one."],
    es: ["Rectangular vs forma real", "Rectangular trata cada caja como su caja envolvente (rápido, suaje simple). Forma real usa el contorno verdadero para que las solapas encajen, y normalmente caben más cajas. Automático calcula ambos y se queda con el mejor."] },
  { id: "util", ill: "area",
    en: ["Utilisation and waste", "Utilisation = area of the carton cut outlines ÷ area of the whole sheet. Waste is the rest (margins, gaps, offcuts)."],
    es: ["Aprovechamiento y merma", "Aprovechamiento = área de los contornos de corte de las cajas ÷ área del pliego completo. La merma es el resto (márgenes, separaciones, recortes)."] },
  { id: "qty", ill: "qty",
    en: ["Requested quantity and over-run", "If you give the quantity ordered for each design, the tool balances the designs on the sheet to minimise the sheets needed and tells you the over-run (extra cartons printed). “Max per sheet” caps how many of a design go on one sheet."],
    es: ["Cantidad pedida y sobreproducción", "Si capturas la cantidad pedida de cada diseño, la herramienta equilibra los diseños en el pliego para minimizar los pliegos necesarios y te dice la sobreproducción (cajas extra impresas). “Máx. por pliego” limita cuántas cajas de un diseño van en un pliego."] },
  { id: "dims", ill: "dims",
    en: ["Dimensions (cotas)", "Turn on Dimensions to see the sheet size, each margin, the free space around the layout, and — by clicking a carton — its size, its distance to the usable edges and to its neighbours. “Gaps” shows the distance between every pair of neighbours."],
    es: ["Cotas", "Activa las Cotas para ver el tamaño del pliego, cada margen, el espacio libre alrededor del acomodo y — al hacer clic en una caja — su tamaño, su distancia a los bordes del área útil y a sus vecinas. “Separaciones” muestra la distancia entre cada par de vecinas."] },
  { id: "measure", ill: "measure",
    en: ["Measure tool", "Click two points to measure the distance, Δx, Δy and angle. Points snap to corners of the lines and of the sheet. Works on the sheet and on the dieline view."],
    es: ["Herramienta de medir", "Haz clic en dos puntos para medir la distancia, Δx, Δy y ángulo. Los puntos se pegan a las esquinas de las líneas y del pliego. Funciona en el pliego y en la vista del suaje."] }
];

/* ---------- 3D / glue illustrations and glossary ---------- */
IL.glue = () => ill(`<g transform="translate(20,18)"><rect x="0" y="0" width="30" height="80" fill="#fff6f6" stroke="${IC.cut}" stroke-width="1.4"/><rect x="30" y="0" width="60" height="80" fill="#fff6f6" stroke="${IC.cut}" stroke-width="1.4"/><rect x="90" y="0" width="60" height="80" fill="#fff6f6" stroke="${IC.cut}" stroke-width="1.4"/>
  <rect x="0" y="0" width="30" height="80" fill="#ffb454" fill-opacity=".7" stroke="${IC.cut}" stroke-width="1.4"/><g stroke="${IC.cr}" stroke-width="1.3" stroke-dasharray="4 3"><path d="M30,0V80M90,0V80"/></g></g>
  ${T("glue flap", 35, 124, { b: 1, c: IC.or })}${arr(35, 112, 35, 100, IC.or)}${T("glue goes here", 190, 62, { c: IC.gr })}${T("(inside the first panel)", 190, 74, { c: IC.gr })}`);
IL.groove = () => ill(`<rect x="60" y="14" width="64" height="100" fill="#ffb45466" stroke="${IC.cut}" stroke-width="1.5"/><g stroke="#c026d3" stroke-width="1.2">${Array.from({length: 11}, (_, i) => `<line x1="${64}" y1="${20 + i * 9}" x2="${120}" y2="${20 + i * 9 - 24}"/>`).join("")}</g>
  ${T("glue grooves", 190, 50, { b: 1, c: "#c026d3" })}${T("(special blades)", 190, 62, { c: IC.gr })}${T("keep the glue", 190, 80, { c: IC.gr })}${T("from sliding", 190, 92, { c: IC.gr })}`);
IL.fold3d = () => ill(`<g><path d="M30,100 L110,100 L140,70 L60,70 Z" fill="#8ab4f8" stroke="${IC.ink}"/><path d="M110,100 L140,70 L140,30 L110,60 Z" fill="#6f9de8" stroke="${IC.ink}"/><path d="M60,70 L140,70 L140,30 L60,30 Z" fill="#c3e88d" fill-opacity=".8" stroke="${IC.ink}"/></g>${arr(180, 100, 200, 70, IC.pu)}${T("fold 90°", 200, 112, { c: IC.pu, b: 1 })}`);
GLOSS.push(
  { id: "glue", ill: "glue",
    en: ["Glue flap", "The narrow panel at one end of the body that is glued to the inside of the first panel to form the tube. The tool detects it automatically (a narrow panel at the end of the body row); if it is wrong, choose the right panel in the design card or click it in the dieline / 3D view."],
    es: ["Solapa de pegado", "El panel angosto en un extremo del cuerpo que se pega por dentro del primer panel para formar el tubo. La herramienta lo detecta sola (un panel angosto al final de la fila del cuerpo); si se equivoca, elige el panel correcto en la tarjeta del diseño o haz clic en él en la vista de suaje / 3D."] },
  { id: "groove", ill: "groove",
    en: ["Glue grooves (zurcos)", "Small grooves cut by special blades in the die over the glue flap so the glue grips better. They are not always needed. If your file already has them (role “Glue groove”) they are kept; otherwise you can generate them here with a pitch, angle and margin. They are drawn on the sheet and exported to a separate GLUE_GROOVE layer in the DXF."],
    es: ["Zurcos de pegado", "Pequeños surcos hechos con cuchillas especiales del suaje sobre la solapa de pegado para que el pegamento agarre mejor. No siempre se requieren. Si tu archivo ya los trae (rol «Zurco») se respetan; si no, puedes generarlos aquí con paso, ángulo y margen. Se dibujan en el pliego y se exportan en una capa GLUE_GROOVE aparte en el DXF."] },
  { id: "fold3d", ill: "fold3d",
    en: ["3D folding simulation", "Shows how the carton folds from flat: first the body tube, then the glue flap, dust flaps, closing panels and tuck flaps. It is a simplified model: each crease folds 90°, there are no collisions and no board stiffness, so complex locks (crash-lock bottoms) are not simulated. Use it to check panels, glue flap position and the closed size."],
    es: ["Simulación 3D del plegado", "Muestra cómo se pliega la caja desde plano: primero el tubo del cuerpo, luego la solapa de pegado, las solapas de polvo, las tapas y las lengüetas. Es un modelo simplificado: cada hendido dobla 90°, sin colisiones ni rigidez del cartón, así que los cierres complejos (fondos automáticos) no se simulan. Úsalo para revisar los paneles, la posición de la solapa de pegado y el tamaño cerrado."] }
);
