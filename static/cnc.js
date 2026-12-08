/* Corte CNC (v0.10): G-code GRBL para fresadora / láser a partir del acomodo + simulador animado + revisión de un G-code ajeno.
   El diseñador prepara el trabajo; el fabricante lo abre, lo revisa con SU perfil de máquina y lo verifica antes de correrlo. */
Object.assign(I18N.es, { xp_cnc_t: "G-code para CNC (suaje o piezas)", xp_cnc_d: "Tabla de suaje (ranuras para las reglas de acero) o corte de piezas en MDF/acrílico, con simulación y verificación para enviarlo al fabricante.", cnc_btn: "CNC", cnc_title: "Corte CNC — G-code y simulación", cnc_machine: "Máquina", cnc_router: "Fresadora (router)", cnc_laser: "Láser", cnc_preset: "Perfil rápido", cnc_bed: "Mesa de la máquina (mm)", cnc_tool: "Ø fresa (mm)", cnc_depth: "Espesor + sobrecorte (mm)", cnc_pass: "Profundidad por pasada (mm)", cnc_feed: "Avance de corte (mm/min)", cnc_plunge: "Avance de bajada (mm/min)", cnc_rpm: "RPM", cnc_crease: "Profundidad de hendidos (mm)", cnc_tabs: "Puentes de sujeción", cnc_tabn: "Cantidad", cnc_tabw: "Ancho (mm)", cnc_tabh: "Alto (mm)", cnc_cutp: "Potencia de corte (%)", cnc_cuts: "Velocidad de corte (mm/min)", cnc_cutn: "Pasadas de corte", cnc_scorep: "Potencia de marcado (%)", cnc_scores: "Velocidad de marcado (mm/min)", cnc_kerf: "Ancho de corte / kerf (mm)", cnc_smax: "S máx. (GRBL $30)", cnc_air: "Asistencia de aire (M8)", cnc_crs: "Cortar también hendidos y perforados (marcados)", cnc_gen: "Generar y simular", cnc_dl: "Descargar G-code", cnc_load: "Cargar un G-code para revisarlo…", cnc_nolayout: "Calcula un nesting para generar el G-code, o carga un archivo para revisarlo.", cnc_play: "Reproducir", cnc_pause: "Pausa", cnc_restart: "↺", cnc_speed: "Velocidad", cnc_checks: "Verificación", cnc_time: "Tiempo estimado", cnc_cut: "Corte", cnc_score: "Marcado", cnc_lines: "líneas", cnc_warn: "Antes de cortar: haz una corrida en vacío (sin material y con el husillo/láser apagado) y prueba parámetros en material de desecho. Esta verificación no sustituye la revisión del operador.", cnc_src_gen: "Generado desde el acomodo actual", cnc_src_file: "Archivo cargado", cnc_empty: "Aún no hay recorrido.", cnc_pr_mdf3: "MDF 3 mm · fresa 3.175", cnc_pr_mdf6: "MDF 6 mm · fresa 3.175", cnc_pr_card: "Cartón / cartulina · láser", cnc_pr_acr: "Acrílico 3 mm · láser", cnc_pr_ply: "Triplay 3 mm · láser", cnc_note_tool: "La herramienta se dibuja con el diámetro indicado.", pk_sec: "Paquete para el fabricante", pk_job: "Nombre del trabajo", pk_from: "De (diseñador / empresa)", pk_contact: "Contacto", pk_mat: "Material y notas para el fabricante", pk_save: "Guardar paquete (.nestbox)", pk_open: "Abrir paquete o G-code…", pk_in: "Paquete recibido", pk_sug: "Perfil sugerido por el diseñador", pk_use: "Usar el sugerido", pk_hash: "Huella del trabajo", pk_hash_h: "Si ambos ven la misma huella, están revisando exactamente la misma geometría.", pk_bad: "El archivo no es un paquete NestBox válido.", pk_needgen: "Genera primero el recorrido para guardar el paquete.", pk_proc: "El paquete se procesó con TU perfil de máquina (no el del diseñador).", cnc_machine_lbl: "Revisión del G-code", cnc_open: "Abrir…", cnc_gap_lt: "menor que la fresa: las cajas se cortarían entre sí", cnc_goal: "¿Qué vas a fabricar?", cnc_g_die: "Suaje (tabla)", cnc_g_parts: "Piezas", cnc_h_die: "Hace la TABLA del suaje: una ranura del ancho de la regla de acero sobre cada línea de corte, hendido y perforado, con puentes que mantienen unida la tabla. Para producción real se usa láser CO2 de alta potencia.", cnc_h_parts: "Corta el contorno de cada pieza (MDF, acrílico, adornos…). Los hendidos solo se marcan sin cortar.", cnc_die_t: "Reglas y puentes", cnc_r_cut: "Regla de corte (mm)", cnc_r_crease: "Regla de hendido (mm)", cnc_r_perf: "Regla de perforado (mm)", cnc_b_pitch: "Puente cada (mm)", cnc_b_w: "Ancho del puente (mm)", cnc_mirror: "Espejo en X (tabla vista por el lado de la regla)", cnc_slots: "Ranuras", cnc_bridges: "Puentes", cnc_fit: "Ajustar", cnc_hint2: "Rueda = zoom · arrastrar = mover · doble clic = ajustar", cnc_hint3: "Arrastrar = girar · Mayús/clic derecho = mover · rueda = zoom", cnc_tool_t: "Fresa", cnc_tool_custom: "Otro diámetro…", cnc_fixgap: "Ajustar el nesting a la fresa", cnc_fixgap_h: "Recalcula el acomodo con una separación entre cajas mayor que el diámetro de la fresa.", cnc_gap_now: "Separación del nesting", cnc_bed_t: "Mesa de la máquina", cnc_bedx: "Ancho X (mm)", cnc_bedy: "Largo Y (mm)", cnc_n_fail: "fallo(s)", cnc_n_warn: "aviso(s)", cnc_n_ok: "correcto(s)", cnc_path: "Recorrido", cnc_status: "Estado", cnc_st_ok: "Listo", cnc_st_warn: "Con avisos", cnc_st_fail: "Con fallos", cnc_v_iso: "Iso", cnc_v_top: "Superior", cnc_v_front: "Frontal", cnc_v_back: "Trasera", cnc_v_left: "Izquierda", cnc_v_right: "Derecha", cnc_views: "Vistas", cnc_big: "Ampliar", cnc_small: "Reducir", cnc_thick: "Espesor del material (mm)", cnc_follow: "Seguir la herramienta", cnc_thick_lbl: "Espesor", cnc_beam: "Haz láser", cnc_stock: "Material" });
Object.assign(I18N.en, { xp_cnc_t: "G-code for CNC (die or parts)", xp_cnc_d: "Die board (slots for the steel rules) or cutting parts in MDF/acrylic, with simulation and verification to send to the manufacturer.", cnc_btn: "CNC", cnc_title: "CNC cutting — G-code and simulation", cnc_machine: "Machine", cnc_router: "Router", cnc_laser: "Laser", cnc_preset: "Quick profile", cnc_bed: "Machine bed (mm)", cnc_tool: "Tool Ø (mm)", cnc_depth: "Thickness + overcut (mm)", cnc_pass: "Depth per pass (mm)", cnc_feed: "Cutting feed (mm/min)", cnc_plunge: "Plunge feed (mm/min)", cnc_rpm: "RPM", cnc_crease: "Score depth (mm)", cnc_tabs: "Holding tabs", cnc_tabn: "Count", cnc_tabw: "Width (mm)", cnc_tabh: "Height (mm)", cnc_cutp: "Cut power (%)", cnc_cuts: "Cut speed (mm/min)", cnc_cutn: "Cut passes", cnc_scorep: "Score power (%)", cnc_scores: "Score speed (mm/min)", cnc_kerf: "Kerf (mm)", cnc_smax: "S max (GRBL $30)", cnc_air: "Air assist (M8)", cnc_crs: "Also mark creases and perforations", cnc_gen: "Generate and simulate", cnc_dl: "Download G-code", cnc_load: "Load a G-code to review it…", cnc_nolayout: "Calculate a nesting to generate G-code, or load a file to review it.", cnc_play: "Play", cnc_pause: "Pause", cnc_restart: "↺", cnc_speed: "Speed", cnc_checks: "Verification", cnc_time: "Estimated time", cnc_cut: "Cut", cnc_score: "Score", cnc_lines: "lines", cnc_warn: "Before cutting: do a dry run (no material, spindle/laser off) and test settings on scrap. This check does not replace the operator's review.", cnc_src_gen: "Generated from the current layout", cnc_src_file: "Loaded file", cnc_empty: "No toolpath yet.", cnc_pr_mdf3: "MDF 3 mm · 3.175 bit", cnc_pr_mdf6: "MDF 6 mm · 3.175 bit", cnc_pr_card: "Card / paperboard · laser", cnc_pr_acr: "Acrylic 3 mm · laser", cnc_pr_ply: "Plywood 3 mm · laser", cnc_note_tool: "The tool is drawn with the diameter given.", pk_sec: "Package for the manufacturer", pk_job: "Job name", pk_from: "From (designer / company)", pk_contact: "Contact", pk_mat: "Material and notes for the manufacturer", pk_save: "Save package (.nestbox)", pk_open: "Open package or G-code…", pk_in: "Received package", pk_sug: "Profile suggested by the designer", pk_use: "Use the suggested one", pk_hash: "Job fingerprint", pk_hash_h: "If both sides see the same fingerprint, you are reviewing exactly the same geometry.", pk_bad: "The file is not a valid NestBox package.", pk_needgen: "Generate the toolpath first to save the package.", pk_proc: "The package was processed with YOUR machine profile (not the designer's).", cnc_machine_lbl: "G-code review", cnc_open: "Open…", cnc_gap_lt: "smaller than the bit: cartons would cut into each other", cnc_goal: "What are you making?", cnc_g_die: "Die (board)", cnc_g_parts: "Parts", cnc_h_die: "Makes the die BOARD: a slot as wide as the steel rule along every cut, crease and perforation line, with bridges that keep the board in one piece. Real production uses a high-power CO2 laser.", cnc_h_parts: "Cuts the outline of each part (MDF, acrylic, ornaments…). Creases are only scored, not cut through.", cnc_die_t: "Rules and bridges", cnc_r_cut: "Cutting rule (mm)", cnc_r_crease: "Creasing rule (mm)", cnc_r_perf: "Perforating rule (mm)", cnc_b_pitch: "Bridge every (mm)", cnc_b_w: "Bridge width (mm)", cnc_mirror: "Mirror in X (board seen from the rule side)", cnc_slots: "Slots", cnc_bridges: "Bridges", cnc_fit: "Fit", cnc_hint2: "Wheel = zoom · drag = pan · double-click = fit", cnc_hint3: "Drag = orbit · Shift/right-click = pan · wheel = zoom", cnc_tool_t: "Bit", cnc_tool_custom: "Other diameter…", cnc_fixgap: "Adjust nesting to the bit", cnc_fixgap_h: "Recalculates the layout with a spacing between cartons larger than the bit diameter.", cnc_gap_now: "Nesting spacing", cnc_bed_t: "Machine bed", cnc_bedx: "Width X (mm)", cnc_bedy: "Length Y (mm)", cnc_n_fail: "failed", cnc_n_warn: "warning(s)", cnc_n_ok: "passed", cnc_path: "Toolpath", cnc_status: "Status", cnc_st_ok: "Ready", cnc_st_warn: "Warnings", cnc_st_fail: "Failures", cnc_v_iso: "Iso", cnc_v_top: "Top", cnc_v_front: "Front", cnc_v_back: "Back", cnc_v_left: "Left", cnc_v_right: "Right", cnc_views: "Views", cnc_big: "Enlarge", cnc_small: "Shrink", cnc_thick: "Material thickness (mm)", cnc_follow: "Follow the tool", cnc_thick_lbl: "Thickness", cnc_beam: "Laser beam", cnc_stock: "Stock" });

const CNC = { gcode: "", segs: [], T: 0, total: 0, playing: false, speed: 20, src: "", prof: null, server: [], raf: 0, last: 0, cursor: 0 };
const CNC_PRESETS = {
  mdf3: { machine: "router", tool_dia: 3.175, depth_total: 3.3, pass_depth: 1.0, feed: 900, plunge: 250, rpm: 12000, crease_depth: 0.4, tabs: true, tab_count: 4, tab_w: 4, tab_h: 1 },
  mdf6: { machine: "router", tool_dia: 3.175, depth_total: 6.3, pass_depth: 1.0, feed: 700, plunge: 200, rpm: 12000, crease_depth: 0.4, tabs: true, tab_count: 4, tab_w: 5, tab_h: 1.5 },
  card: { machine: "laser", cut_power: 60, cut_speed: 1200, cut_passes: 1, score_power: 12, score_speed: 3000, kerf: 0.1, air: true, thick: 0.5 },
  acr: { machine: "laser", cut_power: 100, cut_speed: 150, cut_passes: 2, score_power: 25, score_speed: 1500, kerf: 0.2, air: true, thick: 3 },
  ply: { machine: "laser", cut_power: 100, cut_speed: 250, cut_passes: 1, score_power: 20, score_speed: 1500, kerf: 0.2, air: true, thick: 3 },
};
const CNC_FIELDS = { rule_cut: 0.71, rule_crease: 0.71, rule_perf: 0.71, bridge_pitch: 60, bridge_w: 2, bed_w: 400, bed_h: 400, tool_dia: 3.175, depth_total: 3.3, pass_depth: 1, feed: 900, plunge: 250, rpm: 12000, crease_depth: 0.4, tab_count: 4, tab_w: 4, tab_h: 1, cut_power: 100, cut_speed: 300, cut_passes: 1, score_power: 20, score_speed: 1500, kerf: 0.15, laser_smax: 1000, thick: 3 };

document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mCnc" role="dialog" aria-modal="true"><div class="mbox cnc">
  <div class="mh"><h3 id="cnTitle"></h3><span class="hint" id="cnSub" style="margin:0;flex:1"></span><button class="btn sm" id="cnClose"></button></div>
  <div class="cnc-body">
    <div class="cnc-side"><div class="cnc-scroll" id="cnForm"></div>
      <div class="cnc-foot"><button class="btn pri" id="cnGen"></button><div class="two"><button class="btn" id="cnDl"></button><button class="btn" id="cnLoad"></button></div><input type="file" id="cnFile" accept=".nestbox,.json,.nc,.gcode,.gc,.ngc,.tap,.txt,.cnc" hidden></div></div>
    <div class="cnc-main">
      <div class="cnc-bar"><button class="btn sm" id="cnPlay"></button><button class="btn sm" id="cnRestart"></button>
        <span class="spd"><span id="cnSpeedL"></span><input type="range" id="cnSpeed" min="1" max="300" value="20" style="width:130px"><b id="cnSpeedV">20×</b></span><span class="sp"></span>
        <div class="seg h" id="cnViewSeg" style="width:auto"><button data-v="2d" class="on">2D</button><button data-v="3d">3D</button></div>
        <span class="zgrp"><button class="ib" id="cnZout" title="−">−</button><button class="ib" id="cnZin" title="+">+</button><button class="ib" id="cnZfit"></button></span>
        <button class="ib" id="cnBig" aria-pressed="false"></button><span class="cnc-clock" id="cnClock">00:00 / 00:00</span></div>
      <div class="cnc-scrub"><input type="range" id="cnScrub" min="0" max="1000" value="0"></div>
      <div class="cnc-view"><canvas id="cnCv"></canvas><div id="cn3d" hidden></div><div class="cnc-hint" id="cnViewHint"></div><div class="cnc-views" id="cnViews" hidden>${["iso","top","front","back","left","right"].map(v=>`<button class="ib" data-v3="${v}" id="cnv_${v}"></button>`).join("")}</div><label class="cnc-follow" id="cnFollowW" hidden><input type="checkbox" id="cnFollow"><span id="cnFollowT"></span></label></div>
      <div class="cnc-info" id="cnInfo"></div><div class="cnc-kpis" id="cnKpis"></div><div class="cnc-checks" id="cnChecks"></div>
    </div></div></div></div>`);

function cnField(id, key, step) { return `<label class="f"><span class="lt">${esc(t(key))}</span><input type="number" id="cn_${id}" step="${step || "any"}" value="${CNC_FIELDS[id]}"></label>`; }
function cnBuildForm() {
  const sv = (() => { try { return JSON.parse(localStorage.getItem("nestbox.cnc.profile")) || {}; } catch (e) { return {}; } })();
  const lbl = (id, key, step) => cnField(id, key, step);
  const mode0 = CNC.modeTouched && (sv.mode === "die" || sv.mode === "parts") ? sv.mode : (CNC.pk && CNC.pk.sug && CNC.pk.sug.mode) || (document.body.dataset.mode === "carton" ? "die" : "parts");
  $("cnForm").innerHTML = `
    <div class="cnc-sec"><div class="st">${esc(t("cnc_goal"))}</div>
      <div class="seg" id="cnModeSeg"><button data-m="die">${esc(t("cnc_g_die"))}</button><button data-m="parts">${esc(t("cnc_g_parts"))}</button></div>
      <select id="cn_mode" hidden><option value="die">die</option><option value="parts">parts</option></select>
      <div class="hint" id="cnModeHint" style="margin:0"></div>
      <label class="f"><span class="lt">${esc(t("cnc_preset"))}</span><select id="cn_preset"><option value="">—</option>${["mdf3", "mdf6", "card", "acr", "ply"].map(k => `<option value="${k}">${esc(t("cnc_pr_" + k))}</option>`).join("")}</select></label></div>
    <div class="cnc-sec" id="cnMachSec"><div class="st">${esc(t("cnc_machine"))}</div>
      <div class="seg" id="cnMachSeg"><button data-m="router">${esc(t("cnc_router"))}</button><button data-m="laser">${esc(t("cnc_laser"))}</button></div>
      <select id="cn_machine" hidden><option value="router">router</option><option value="laser">laser</option></select></div>
    <div class="cnc-sec"><div class="st">${esc(t("cnc_bed_t"))}</div><div class="row">${lbl("bed_w", "cnc_bedx", 1)}${lbl("bed_h", "cnc_bedy", 1)}</div></div>
    <div class="cnc-sec" id="cnDie"><div class="st">${esc(t("cnc_die_t"))}</div>
      <div class="row">${lbl("rule_cut", "cnc_r_cut", 0.01)}${lbl("rule_crease", "cnc_r_crease", 0.01)}</div>
      <div class="row">${lbl("rule_perf", "cnc_r_perf", 0.01)}</div>
      <div class="row">${lbl("bridge_pitch", "cnc_b_pitch", 5)}${lbl("bridge_w", "cnc_b_w", 0.5)}</div>
      <label class="chk"><input type="checkbox" id="cn_mirror"><span>${esc(t("cnc_mirror"))}</span></label></div>
    <div class="cnc-sec" id="cnRouter"><div class="st">${esc(t("cnc_router"))}</div>
      <label class="f"><span class="lt">${esc(t("cnc_tool_t"))}</span><select id="cn_tool_sel">${[[1, "Ø 1 mm"], [1.5, "Ø 1.5 mm"], [2, "Ø 2 mm"], [3, "Ø 3 mm"], [3.175, "1/8″ · 3.175 mm"], [4, "Ø 4 mm"], [6, "Ø 6 mm"], [6.35, "1/4″ · 6.35 mm"], [8, "Ø 8 mm"]].map(([v, l]) => `<option value="${v}">${l}</option>`).join("")}<option value="custom">${esc(t("cnc_tool_custom"))}</option></select></label>
      <div class="row">${lbl("tool_dia", "cnc_tool", 0.001)}${lbl("rpm", "cnc_rpm", 100)}</div><div class="hint" id="cnGapHint" style="margin:-4px 0 0"></div>
      <div class="row">${lbl("depth_total", "cnc_depth", 0.1)}${lbl("pass_depth", "cnc_pass", 0.1)}</div>
      <div class="row">${lbl("feed", "cnc_feed", 10)}${lbl("plunge", "cnc_plunge", 10)}</div>
      <div class="row">${lbl("crease_depth", "cnc_crease", 0.1)}</div>
      <label class="chk"><input type="checkbox" id="cn_tabs" checked><span>${esc(t("cnc_tabs"))}</span></label>
      <div class="row">${lbl("tab_count", "cnc_tabn", 1)}${lbl("tab_w", "cnc_tabw", 0.5)}${lbl("tab_h", "cnc_tabh", 0.1)}</div></div>
    <div class="cnc-sec" id="cnLaser"><div class="st">${esc(t("cnc_laser"))}</div>
      <div class="row">${lbl("cut_power", "cnc_cutp", 1)}${lbl("cut_speed", "cnc_cuts", 10)}</div>
      <div class="row">${lbl("score_power", "cnc_scorep", 1)}${lbl("score_speed", "cnc_scores", 10)}</div>
      <div class="row">${lbl("thick", "cnc_thick", 0.1)}${lbl("kerf", "cnc_kerf", 0.01)}</div>
      <div class="row">${lbl("cut_passes", "cnc_cutn", 1)}</div>
      <div class="row">${lbl("laser_smax", "cnc_smax", 1)}</div>
      <label class="chk"><input type="checkbox" id="cn_air" checked><span>${esc(t("cnc_air"))}</span></label></div>
    <label class="chk" style="margin:0"><input type="checkbox" id="cn_crs" checked><span>${esc(t("cnc_crs"))}</span></label>
    <div class="cnc-sec"><div class="st">${esc(t("pk_sec"))}</div>
      <label class="f"><span class="lt">${esc(t("pk_job"))}</span><input type="text" id="pk_name" value="${esc(CNC.pk ? CNC.pk.name : (state.layout && state.layout.names ? state.layout.names.join(" + ") : ""))}"></label>
      <div class="row"><label class="f"><span class="lt">${esc(t("pk_from"))}</span><input type="text" id="pk_from" value="${esc(CNC.pk ? CNC.pk.from : (localStorage.getItem("nestbox.pk.from") || ""))}"></label><label class="f"><span class="lt">${esc(t("pk_contact"))}</span><input type="text" id="pk_contact" value="${esc(CNC.pk ? CNC.pk.contact : (localStorage.getItem("nestbox.pk.contact") || ""))}"></label></div>
      <label class="f"><span class="lt">${esc(t("pk_mat"))}</span><textarea id="pk_notes" rows="3">${esc(CNC.pk ? CNC.pk.notes : "")}</textarea></label>
      <button class="btn sm" id="pkSave" style="align-self:flex-start">${esc(t("pk_save"))}</button><div id="pkIn"></div></div>
    <div class="cnc-warn" id="cnWarn">${esc(t("cnc_warn"))}</div>`;
  const apply = o => { Object.keys(o).forEach(k => { const e = $("cn_" + k); if (!e) return; if (e.type === "checkbox") e.checked = !!o[k]; else e.value = o[k]; }); };
  const sv2 = Object.assign({}, sv); delete sv2.mode; if (mode0 === "die" && !(sv && sv.thick)) sv2.thick = 15; apply(sv2); if (sv.machine) $("cn_machine").value = sv.machine; $("cn_mode").value = mode0;
  const show = () => {
    const die = $("cn_mode").value === "die"; if (die) $("cn_machine").value = "laser";
    const r = $("cn_machine").value === "router";
    $("cnRouter").style.display = r ? "" : "none"; $("cnLaser").style.display = r ? "none" : ""; $("cnDie").style.display = die ? "" : "none"; $("cnMachSec").style.display = die ? "none" : "";
    document.querySelectorAll("#cnMachSeg button").forEach(b => b.classList.toggle("on", b.dataset.m === $("cn_machine").value));
    document.querySelectorAll("#cnModeSeg button").forEach(b => b.classList.toggle("on", b.dataset.m === $("cn_mode").value));
    $("cnModeHint").textContent = t(die ? "cnc_h_die" : "cnc_h_parts");
  };
  document.querySelectorAll("#cnMachSeg button").forEach(b => { b.onclick = () => { $("cn_machine").value = b.dataset.m; show(); if (CNC.segs.length) cnRedraw(true); }; });
  document.querySelectorAll("#cnModeSeg button").forEach(b => { b.onclick = () => { $("cn_mode").value = b.dataset.m; CNC.modeTouched = true; const th = $("cn_thick"); if (th && !th.dataset.touched) th.value = b.dataset.m === "die" ? 15 : 3; show(); if (CNC.segs.length) cn3dLoad(); }; });
  { const th = $("cn_thick"); if (th) th.addEventListener("input", () => { th.dataset.touched = "1"; if (CNC.segs.length) cn3dLoad(); }); }
  $("cn_machine").onchange = show; show();
  $("cn_preset").onchange = () => { const p = CNC_PRESETS[$("cn_preset").value]; if (p) { apply(p); $("cn_machine").value = p.machine; show(); } };
  const syncTool = () => { const v = +$("cn_tool_dia").value, o = [...$("cn_tool_sel").options].find(x => x.value !== "custom" && Math.abs(+x.value - v) < 1e-6); $("cn_tool_sel").value = o ? o.value : "custom";
    const g = parseFloat(($("gap") || {}).value), h = $("cnGapHint"); if (h && isFinite(g)) { const bad = g < v - 1e-6; h.innerHTML = `${esc(t("cnc_gap_now"))}: <b>${g} mm</b> ${bad ? `· <span style="color:var(--bad)">${esc(t("cnc_gap_lt"))}</span>` : "✓"}`; } };
  $("cn_tool_sel").onchange = () => { if ($("cn_tool_sel").value !== "custom") $("cn_tool_dia").value = $("cn_tool_sel").value; syncTool(); }; $("cn_tool_dia").oninput = syncTool; $("cn_preset").addEventListener("change", syncTool); syncTool();
  $("pkSave").onclick = pkSave; pkShowIn();
  const has = !!(state.layout || CNC.job); $("cnGen").disabled = !has; $("cnSub").textContent = has ? "" : t("cnc_nolayout");
}
function cnProfile() {
  const v = id => parseFloat($("cn_" + id).value), p = { mode: $("cn_mode").value, mirror: $("cn_mirror").checked, lang: lang === "es" ? "es" : "en", machine: $("cn_machine").value, tabs: $("cn_tabs").checked, air: $("cn_air").checked, use_crease: $("cn_crs").checked };
  Object.keys(CNC_FIELDS).forEach(k => { p[k] = v(k); }); p.tab_count = Math.round(p.tab_count); p.cut_passes = Math.round(p.cut_passes); p.laser_smax = Math.round(p.laser_smax); p.rpm = Math.round(p.rpm);
  try { localStorage.setItem("nestbox.cnc.profile", JSON.stringify(p)); } catch (e) { }
  return p;
}
async function cnGenerate() {
  if (!state.layout && !CNC.job) return; const prof = cnProfile(); CNC.prof = prof; $("cnGen").disabled = true;
  try {
    let r;
    if (CNC.job) r = await fetch("/api/cam/job", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ job: CNC.job, profile: prof }) });
    else r = await fetch(`/api/layouts/${state.layout.layout_id}/cam`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(prof) });
    const j = await r.json(); if (!r.ok) throw new Error(j.detail || r.status);
    CNC.src = CNC.job ? t("pk_in") + (CNC.pk && CNC.pk.name ? ": " + CNC.pk.name : "") + " — " + t("pk_proc") : t("cnc_src_gen"); CNC.name = ((CNC.pk && CNC.pk.name) || (state.layout && state.layout.name) || "nestbox").replace(/[^\w\-]+/g, "_").slice(0, 40) + "_" + prof.machine; CNC.server = j.checks; CNC.serverStats = j.stats; cnLoadText(j.gcode);
  } catch (e) { toast(String(e.message || e), true); } finally { $("cnGen").disabled = !(state.layout || CNC.job); }
}
function cnDownload() {
  if (!CNC.gcode) { toast(t("cnc_empty"), true); return; }
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([CNC.gcode], { type: "text/plain" })); a.download = (CNC.name || "nestbox") + ".nc"; document.body.appendChild(a); a.click(); a.remove();
}

/* ---- G-code parser (G0/G1/G2/G3, G20/G21, G90/G91, M3/M4/M5, S, F, G4) ---- */
function cnParse(txt, rapid) {
  const segs = [], st = { x: 0, y: 0, z: 0, f: 0, s: 0, on: false, laser: false, abs: true, inch: false, mode: 0 }; let T = 0, firstF = null, nlines = 0, hasM5 = false, spindleBeforeCut = true, unsetFeed = 0, rapidThrough = 0, unitsIn = false, smaxSeen = 0, toolOnAt = null;
  const add = (x1, y1, z1, rp, arc) => {
    const dx = x1 - st.x, dy = y1 - st.y, dz = z1 - st.z, len = Math.hypot(dx, dy, dz); if (len < 1e-9) return;
    const f = rp ? rapid : (st.f || 0); if (!rp && !st.f) unsetFeed++;
    const dt = len / Math.max(f || rapid, 1) * 60;
    const cutting = !rp && (st.laser ? st.s > 0 && st.on : (st.z < 0 || z1 < 0));
    if (cutting && !st.on) spindleBeforeCut = false;
    if (rp && Math.hypot(dx, dy) > 1e-6 && (st.z < -1e-6 || z1 < -1e-6)) rapidThrough++;
    segs.push({ x0: st.x, y0: st.y, z0: st.z, x1, y1, z1, rp, f, s: st.s, on: st.on, cut: cutting, t0: T, t1: T + dt, laser: st.laser }); T += dt; st.x = x1; st.y = y1; st.z = z1;
  };
  for (let raw of txt.split(/\r?\n/)) {
    raw = raw.replace(/\([^)]*\)/g, "").replace(/;.*$/, "").trim().toUpperCase(); if (!raw) continue; nlines++;
    const w = {}, codes = []; raw.replace(/([A-Z])\s*(-?\d*\.?\d+)/g, (m, c, v) => { if (c === "G" || c === "M") codes.push(c + parseFloat(v)); else w[c] = parseFloat(v); return m; });
    const k = st.inch ? 25.4 : 1;
    for (const c of codes) { if (c === "G20") { st.inch = true; unitsIn = true; } else if (c === "G21") st.inch = false; else if (c === "G90") st.abs = true; else if (c === "G91") st.abs = false; else if (c === "M3") { st.on = true; st.laser = false; toolOnAt = T; } else if (c === "M4") { st.on = true; st.laser = true; toolOnAt = T; } else if (c === "M5") { st.on = false; hasM5 = true; } else if (c === "G0") st.mode = 0; else if (c === "G1") st.mode = 1; else if (c === "G2") st.mode = 2; else if (c === "G3") st.mode = 3; else if (c === "G4") T += (w.P !== undefined ? w.P : (w.S || 0)) * (w.P !== undefined && w.P > 50 ? 0.001 : 1); }
    if (w.F !== undefined) { st.f = w.F * k; if (firstF === null) firstF = st.f; }
    if (w.S !== undefined) { st.s = w.S; smaxSeen = Math.max(smaxSeen, w.S); }
    const has = w.X !== undefined || w.Y !== undefined || w.Z !== undefined;
    if (has && codes.every(c => !/^G(4|20|21|90|91)$/.test(c) || codes.some(d => /^G[0-3]$/.test(d))) || (has && !codes.length)) {
      const nx = w.X !== undefined ? (st.abs ? w.X * k : st.x + w.X * k) : st.x, ny = w.Y !== undefined ? (st.abs ? w.Y * k : st.y + w.Y * k) : st.y, nz = w.Z !== undefined ? (st.abs ? w.Z * k : st.z + w.Z * k) : st.z;
      if (st.mode >= 2 && (w.I !== undefined || w.J !== undefined)) {
        const cx = st.x + (w.I || 0) * k, cy = st.y + (w.J || 0) * k, r = Math.hypot(st.x - cx, st.y - cy); let a0 = Math.atan2(st.y - cy, st.x - cx), a1 = Math.atan2(ny - cy, nx - cx), da = a1 - a0;
        if (st.mode === 3 && da <= 0) da += 2 * Math.PI; if (st.mode === 2 && da >= 0) da -= 2 * Math.PI; if (Math.abs(da) < 1e-9) da = st.mode === 3 ? 2 * Math.PI : -2 * Math.PI;
        const n = Math.max(2, Math.ceil(Math.abs(da) / (Math.PI / 36))), z0 = st.z;
        for (let i = 1; i <= n; i++) { const a = a0 + da * i / n; add(i === n ? nx : cx + r * Math.cos(a), i === n ? ny : cy + r * Math.sin(a), z0 + (nz - z0) * i / n, false, true); }
      } else add(nx, ny, nz, st.mode === 0);
    } else if (w.F !== undefined && st.mode === 1 && false) { /* feed-only line */ }
  }
  return { segs, total: T, nlines, firstF, hasM5, spindleBeforeCut, unsetFeed, rapidThrough, unitsIn, smaxSeen, laser: segs.some(s => s.laser) };
}
function cnLint(P, prof) {
  const L = (es, en) => (lang === "es" ? es : en), ck = [], S = P.segs; if (!S.length) return [{ status: "fail", title: t("cnc_empty"), detail: "" }];
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, zmin = 0, fmax = 0; S.forEach(s => { [[s.x0, s.y0], [s.x1, s.y1]].forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); zmin = Math.min(zmin, s.z0, s.z1); if (!s.rp) fmax = Math.max(fmax, s.f); });
  const bw = prof ? prof.bed_w : +$("cn_bed_w").value, bh = prof ? prof.bed_h : +$("cn_bed_h").value, over = Math.max(-x0, -y0, x1 - bw, y1 - bh, 0), f1 = v => v.toFixed(1);
  ck.push({ status: over > 0.01 ? "fail" : "ok", title: L("Programa dentro de la mesa", "Program inside the bed"), detail: L(`Recorrido ${f1(x0)}…${f1(x1)} × ${f1(y0)}…${f1(y1)} mm en una mesa de ${bw} × ${bh} mm.`, `Path ${f1(x0)}…${f1(x1)} × ${f1(y0)}…${f1(y1)} mm on a ${bw} × ${bh} mm bed.`) + (over > 0.01 ? L(` Se sale ${f1(over)} mm.`, ` It exceeds the bed by ${f1(over)} mm.`) : "") });
  ck.push({ status: P.spindleBeforeCut ? "ok" : "fail", title: L("Husillo / láser encendido antes de cortar", "Spindle / laser on before cutting"), detail: P.spindleBeforeCut ? L("El programa enciende (M3/M4) antes del primer corte.", "The program turns on (M3/M4) before the first cut.") : L("Hay movimientos de corte sin M3/M4 previo.", "There are cutting moves with no earlier M3/M4.") });
  ck.push({ status: P.unsetFeed ? "fail" : "ok", title: L("Avance definido", "Feed rate defined"), detail: P.unsetFeed ? L(`${P.unsetFeed} movimiento(s) de corte sin avance (F) definido.`, `${P.unsetFeed} cutting move(s) with no feed (F) defined.`) : L("Todos los cortes tienen avance.", "Every cut has a feed rate.") });
  ck.push({ status: P.rapidThrough ? "fail" : "ok", title: L("Movimientos rápidos a profundidad", "Rapid moves at depth"), detail: P.rapidThrough ? L(`${P.rapidThrough} desplazamiento(s) rápido(s) con la herramienta dentro del material (riesgo de rotura).`, `${P.rapidThrough} rapid move(s) with the tool inside the material (breakage risk).`) : L("No hay desplazamientos rápidos dentro del material.", "No rapid moves inside the material.") });
  if (!P.laser) { const dmax = prof ? prof.depth_total : +($("cn_depth_total") || { value: 0 }).value, deep = dmax && -zmin > dmax + 0.5; ck.push({ status: deep ? "warn" : "ok", title: L("Profundidad máxima", "Maximum depth"), detail: L(`Baja hasta Z ${zmin.toFixed(2)} mm.`, `Plunges to Z ${zmin.toFixed(2)} mm.`) + (deep ? L(` Es más que espesor + sobrecorte (${dmax} mm): puede marcar la mesa de sacrificio.`, ` More than thickness + overcut (${dmax} mm): it may mark the spoilboard.`) : "") }); }
  else { const sm = prof ? prof.laser_smax : +$("cn_laser_smax").value, hi = sm && P.smaxSeen > sm; ck.push({ status: hi ? "warn" : "ok", title: L("Potencia S", "Power S"), detail: L(`S máxima usada: ${P.smaxSeen}`, `Highest S used: ${P.smaxSeen}`) + (hi ? L(` (mayor que S máx. configurado ${sm}).`, ` (above the configured S max ${sm}).`) : ".") }); }
  ck.push({ status: fmax > 12000 ? "warn" : "ok", title: L("Avance máximo", "Maximum feed"), detail: `${Math.round(fmax)} mm/min` + (fmax > 12000 ? L(" — muy alto para la mayoría de máquinas de escritorio.", " — very high for most desktop machines.") : ".") });
  ck.push({ status: P.hasM5 ? "ok" : "warn", title: L("Apagado al final", "Shut-off at the end"), detail: P.hasM5 ? L("El programa apaga el husillo/láser (M5).", "The program turns the spindle/laser off (M5).") : L("No encontré M5 al final.", "No M5 found at the end.") });
  if (P.unitsIn) ck.push({ status: "warn", title: L("Unidades", "Units"), detail: L("El archivo usa pulgadas (G20); se convirtió a mm para la simulación.", "The file uses inches (G20); it was converted to mm for the simulation.") });
  return ck;
}
function cnLoadText(txt) {
  CNC.gcode = txt; const rapid = (CNC.prof && CNC.prof.rapid) || 3000; CNC.P = cnParse(txt, rapid); CNC.segs = CNC.P.segs; CNC.total = CNC.P.total; CNC.T = 0; CNC.playing = false; CNC.cursor = 0;
  cnRenderChecks(); cnFit(); cnRedraw(true); cn3dLoad(); cnUi();
  $("cnInfo").innerHTML = `<span class="src">${esc(CNC.src.split(" — ")[0])}</span>` + (CNC.src.includes(" — ") ? `<span>${esc(CNC.src.split(" — ").slice(1).join(" — "))}</span>` : "");
}
function cnRenderChecks() {
  const ico = { ok: "✓", warn: "!", fail: "✕" };
  const all = [...(CNC.server || []), ...cnLint(CNC.P, CNC.prof)];
  const n = k => all.filter(c => c.status === k).length, worst = n("fail") ? "fail" : n("warn") ? "warn" : "ok";
  const order = { fail: 0, warn: 1, ok: 2 }; all.sort((a, b) => order[a.status] - order[b.status]);
  $("cnChecks").innerHTML = `<div class="cnc-checks-h" style="font-weight:650;margin-bottom:4px;font-size:13px">${esc(t("cnc_checks"))} <span class="hint" style="margin:0 0 0 6px">${n("fail") ? n("fail") + " " + esc(t("cnc_n_fail")) + " · " : ""}${n("warn") ? n("warn") + " " + esc(t("cnc_n_warn")) + " · " : ""}${n("ok")} ${esc(t("cnc_n_ok"))}</span></div><div class="vgrid2">` +
    all.map(c => `<div class="vchk st-${c.status}"><i>${ico[c.status]}</i><div><b>${esc(c.title)}</b><span>${esc(c.detail)}</span>${c.id === "gap" && c.status === "fail" && state.layout && !CNC.job ? `<br><button class="btn sm" data-fixgap title="${esc(t("cnc_fixgap_h"))}" style="margin-top:5px">${esc(t("cnc_fixgap"))}</button>` : ""}</div></div>`).join("") + "</div>";
  const fg = $("cnChecks").querySelector("[data-fixgap]"); if (fg) fg.onclick = cnFixGap;
  CNC.worst = worst; cnKpis();
}
function cnKpis() {
  const P = CNC.P, st = CNC.serverStats; if (!P) { $("cnKpis").innerHTML = ""; return; }
  let cut = 0; P.segs.forEach(s => { if (s.cut) cut += Math.hypot(s.x1 - s.x0, s.y1 - s.y0); });
  const k = (l, v, c) => `<div class="kpi ${c || ""}"><small>${esc(l)}</small><b>${v}</b></div>`, wl = { ok: t("cnc_st_ok"), warn: t("cnc_st_warn"), fail: t("cnc_st_fail") };
  $("cnKpis").innerHTML = k(t("cnc_time"), (st ? st.minutes : CNC.total / 60).toFixed(1) + " min") + (st && st.mode === "die" ? k(t("cnc_slots"), (st.cut_mm / 1000).toFixed(2) + " m") + k(t("cnc_bridges"), st.tabs) : st ? k(t("cnc_cut"), (st.cut_mm / 1000).toFixed(2) + " m") + k(t("cnc_score"), (st.score_mm / 1000).toFixed(2) + " m") : k(t("cnc_path"), (cut / 1000).toFixed(2) + " m")) + k(t("cnc_lines"), P.nlines) + k(t("cnc_status"), wl[CNC.worst || "ok"], "st-" + (CNC.worst || "ok"));
}

/* ---- simulator ---- */
let cnView = { s: 1, ox: 0, oy: 0, w: 0, h: 0 }, cnCut = null;
function cnFit() {
  const cv = $("cnCv"), dpr = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth || 800, h = cv.clientHeight || 480; cv.width = w * dpr; cv.height = h * dpr;
  const bw = CNC.prof ? CNC.prof.bed_w : +$("cn_bed_w").value || 400, bh = CNC.prof ? CNC.prof.bed_h : +$("cn_bed_h").value || 400; let x1 = bw, y1 = bh;
  CNC.segs.forEach(s => { x1 = Math.max(x1, s.x1); y1 = Math.max(y1, s.y1); }); const pad = 24, sc = Math.min((w - 2 * pad) / x1, (h - 2 * pad) / y1);
  cnView = { s0: sc * dpr, s: sc * dpr, ox: Math.max(pad, (w - x1 * sc) / 2) * dpr, oy: pad * dpr, w: w * dpr, h: h * dpr, dpr, bw, bh }; cnCut = document.createElement("canvas"); cnCut.width = cv.width; cnCut.height = cv.height;
}
const cnX = x => cnView.ox + x * cnView.s, cnY = y => cnView.h - (cnView.oy + y * cnView.s);
function cnZoomAt(cx, cy, f) {
  const v = cnView, wx = (cx - v.ox) / v.s, wy = (v.h - cy - v.oy) / v.s, s2 = Math.min(Math.max(v.s * f, v.s0 * 0.5), v.s0 * 60);
  v.ox = cx - wx * s2; v.oy = v.h - cy - wy * s2; v.s = s2; cnRedraw(true);
}
function cnZoomBtn(f) { if (CNC.view === "3d") { if (CNC.m3) CNC.m3.zoom(f > 1 ? 0.8 : 1.25); } else cnZoomAt(cnView.w / 2, cnView.h / 2, f); }
function cnZoomFit() { if (CNC.view === "3d") { if (CNC.m3) { CNC.m3.home(); $("cnFollow").checked = false; } } else { cnFit(); cnRedraw(true); } }
(function () {
  const cv = $("cnCv"); let drag = null;
  cv.addEventListener("wheel", e => { e.preventDefault(); const r = cv.getBoundingClientRect(), k = cv.width / r.width; cnZoomAt((e.clientX - r.left) * k, (e.clientY - r.top) * k, e.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
  cv.addEventListener("pointerdown", e => { drag = { x: e.clientX, y: e.clientY, ox: cnView.ox, oy: cnView.oy }; cv.setPointerCapture(e.pointerId); cv.style.cursor = "grabbing"; });
  cv.addEventListener("pointermove", e => { if (!drag) return; const r = cv.getBoundingClientRect(), k = cv.width / r.width; cnView.ox = drag.ox + (e.clientX - drag.x) * k; cnView.oy = drag.oy - (e.clientY - drag.y) * k; cnRedraw(true); });
  cv.addEventListener("pointerup", e => { drag = null; cv.style.cursor = "grab"; });
  cv.addEventListener("dblclick", () => cnZoomFit()); cv.style.cursor = "grab";
})();
async function cnSetView(v) {
  CNC.view = v; document.querySelectorAll("#cnViewSeg button").forEach(b => b.classList.toggle("on", b.dataset.v === v));
  $("cnCv").style.display = v === "2d" ? "" : "none"; $("cn3d").hidden = v !== "3d"; $("cnViewHint").textContent = t(v === "3d" ? "cnc_hint3" : "cnc_hint2"); $("cnFollowW").hidden = v !== "3d"; $("cnViews").hidden = v !== "3d"; ["iso","top","front","back","left","right"].forEach(k => { const b = $("cnv_" + k); b.textContent = t("cnc_v_" + k); b.title = t("cnc_views") + ": " + t("cnc_v_" + k); }); $("cnFollowT").textContent = t("cnc_follow");
  if (v === "3d") { try { if (!CNC.m3) CNC.m3 = await import("/static/cnc3d.js"); CNC.m3.init($("cn3d")); $("cn3d").onviewchange = () => { $("cnFollow").checked = false; }; cn3dLoad(); } catch (e) { toast(String(e.message || e), true); CNC.view = "2d"; cnSetView("2d"); } } else { cnFit(); cnRedraw(true); }
}
function cn3dLoad() {
  if (!CNC.m3 || !CNC.segs.length) return; const pr = CNC.prof || {}, laser = CNC.P && CNC.P.laser, sh = CNC.job ? CNC.job.sheet : (state.layout && state.layout.spec ? { w: state.layout.spec.W || state.layout.spec.width, h: state.layout.spec.H || state.layout.spec.height } : null);
  let x1 = 0, y1 = 0; CNC.segs.forEach(s => { x1 = Math.max(x1, s.x1); y1 = Math.max(y1, s.y1); });
  CNC.m3.load(CNC.segs, { w: sh ? sh.w : x1, h: sh ? sh.h : y1, bedW: pr.bed_w || +$("cn_bed_w").value || x1, bedH: pr.bed_h || +$("cn_bed_h").value || y1, thick: laser ? Math.max(0.1, +$("cn_thick").value || pr.thick || 3) : Math.max(0.5, (pr.depth_total || +$("cn_depth_total").value || 3) - 0.3), dia: cnTool(), laser, die: pr.mode === "die", L: { thick: t("cnc_thick_lbl"), stock: t("cnc_stock") } });
  cn3dSync();
}
function cn3dSync() { if (CNC.view !== "3d" || !CNC.m3) return; const p = cnPos(CNC.T); CNC.m3.setProgress(CNC.T <= 0 ? 0 : p.i, CNC.T <= 0 ? { x: 0, y: 0, z: 5 } : p); }
function cnTool() { if (CNC.prof && CNC.prof.mode === "die") return Math.max(0.3, CNC.prof.rule_cut || 0.71); const e = $("cn_tool_dia"), k = $("cn_kerf"); const lasr = CNC.P && CNC.P.laser; return lasr ? Math.max(0.1, +(k && k.value) || 0.15) : Math.max(0.5, +(e && e.value) || 3.175); }
function cnDrawSeg(g, s) {
  const dia = cnTool();
  if (s.rp) { if (Math.hypot(s.x1 - s.x0, s.y1 - s.y0) < 1e-6) return; g.strokeStyle = "rgba(100,116,139,.45)"; g.lineWidth = Math.max(1, cnView.dpr); g.setLineDash([4 * cnView.dpr, 4 * cnView.dpr]); g.beginPath(); g.moveTo(cnX(s.x0), cnY(s.y0)); g.lineTo(cnX(s.x1), cnY(s.y1)); g.stroke(); g.setLineDash([]); return; }
  if (!s.cut) { return; }
  if (s.laser) { const hi = s.s >= 0.5 * (+($("cn_laser_smax") || { value: 1000 }).value || 1000); g.strokeStyle = hi ? "#d92d20" : "#f79009"; g.lineWidth = Math.max(1.2 * cnView.dpr, dia * cnView.s); }
  else { const depth = -Math.min(s.z0, s.z1), dm = (CNC.prof && CNC.prof.depth_total) || +($("cn_depth_total") || { value: 3 }).value || 3, k = Math.min(1, depth / dm); g.strokeStyle = `rgb(${Math.round(222 - 110 * k)},${Math.round(176 - 100 * k)},${Math.round(120 - 80 * k)})`; g.lineWidth = Math.max(1.5 * cnView.dpr, dia * cnView.s); }
  g.lineCap = "round"; g.beginPath(); g.moveTo(cnX(s.x0), cnY(s.y0)); g.lineTo(cnX(s.x1), cnY(s.y1)); g.stroke();
}
function cnPos(T) {
  const S = CNC.segs; if (!S.length) return { x: 0, y: 0, i: 0 }; let lo = 0, hi = S.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (S[m].t1 < T) lo = m + 1; else hi = m; }
  const s = S[lo], f = s.t1 > s.t0 ? Math.min(1, Math.max(0, (T - s.t0) / (s.t1 - s.t0))) : 1; return { x: s.x0 + (s.x1 - s.x0) * f, y: s.y0 + (s.y1 - s.y0) * f, z: s.z0 + (s.z1 - s.z0) * f, i: lo, s };
}
function cnRedraw(full) {
  if (CNC.view === "3d") { cn3dSync(); cnUi(); return; }
  const cv = $("cnCv"), g = cv.getContext("2d"); if (!cnCut) cnFit();
  if (full || CNC.cursor > 0 && CNC.cursor > CNC.segs.length) { cnCut.getContext("2d").clearRect(0, 0, cnCut.width, cnCut.height); CNC.cursor = 0; }
  const p = cnPos(CNC.T), cg = cnCut.getContext("2d"); const target = CNC.T <= 0 ? 0 : p.i;
  if (target < CNC.cursor) { cg.clearRect(0, 0, cnCut.width, cnCut.height); CNC.cursor = 0; }
  for (let i = CNC.cursor; i < target; i++) cnDrawSeg(cg, CNC.segs[i]);
  if (CNC.T > 0 && p.s) { const s = p.s, part = { x0: s.x0, y0: s.y0, z0: s.z0, x1: p.x, y1: p.y, z1: p.z, rp: s.rp, cut: s.cut, laser: s.laser, s: s.s }; cnDrawSeg(cg, part); }
  CNC.cursor = target;
  g.clearRect(0, 0, cv.width, cv.height); g.fillStyle = "#fff"; g.fillRect(cnX(0), cnY(cnView.bh), cnView.bw * cnView.s, cnView.bh * cnView.s);
  g.strokeStyle = "#98a2b3"; g.lineWidth = cnView.dpr; g.strokeRect(cnX(0), cnY(cnView.bh), cnView.bw * cnView.s, cnView.bh * cnView.s);
  g.fillStyle = "#98a2b3"; g.font = `${11 * cnView.dpr}px sans-serif`; g.fillText(`${cnView.bw} × ${cnView.bh} mm`, cnX(0) + 4, cnY(cnView.bh) + 14 * cnView.dpr);
  // planned path (faint)
  g.strokeStyle = "rgba(2,132,199,.28)"; g.lineWidth = Math.max(1, cnView.dpr * .8); g.beginPath(); CNC.segs.forEach(s => { if (!s.rp) { g.moveTo(cnX(s.x0), cnY(s.y0)); g.lineTo(cnX(s.x1), cnY(s.y1)); } }); g.stroke();
  g.drawImage(cnCut, 0, 0);
  if (CNC.segs.length) { const dia = cnTool(); g.strokeStyle = "#1d4ed8"; g.fillStyle = "rgba(29,78,216,.18)"; g.lineWidth = 1.5 * cnView.dpr; g.beginPath(); g.arc(cnX(p.x), cnY(p.y), Math.max(4 * cnView.dpr, dia * cnView.s / 2), 0, 7); g.fill(); g.stroke(); g.beginPath(); g.moveTo(cnX(p.x) - 8 * cnView.dpr, cnY(p.y)); g.lineTo(cnX(p.x) + 8 * cnView.dpr, cnY(p.y)); g.moveTo(cnX(p.x), cnY(p.y) - 8 * cnView.dpr); g.lineTo(cnX(p.x), cnY(p.y) + 8 * cnView.dpr); g.stroke(); }
  cn3dSync(); cnUi();
}
function cnUi() {
  const m = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
  $("cnClock").textContent = `${m(CNC.T)} / ${m(CNC.total)}` + (CNC.segs.length && cnPos(CNC.T).z !== undefined ? `  ·  Z ${cnPos(CNC.T).z.toFixed(2)}` : "");
  $("cnScrub").value = CNC.total ? Math.round(CNC.T / CNC.total * 1000) : 0; $("cnPlay").textContent = CNC.playing ? t("cnc_pause") : t("cnc_play");
}
function cnTick(ts) {
  if (!CNC.playing) return; const dt = Math.min(0.1, (ts - (CNC.last || ts)) / 1000); CNC.last = ts; CNC.T = Math.min(CNC.total, CNC.T + dt * CNC.speed);
  if (CNC.T >= CNC.total) CNC.playing = false; cnRedraw(false); if (CNC.playing) CNC.raf = requestAnimationFrame(cnTick);
}
function cnOpen(mode) {
  $("cnTitle").textContent = t("cnc_title"); $("cnClose").textContent = t("close"); $("cnSpeedL").textContent = t("cnc_speed"); $("cnRestart").textContent = t("cnc_restart");
  $("cnZfit").textContent = t("cnc_fit"); $("cnViewHint").textContent = t(CNC.view === "3d" ? "cnc_hint3" : "cnc_hint2"); $("cnGen").textContent = t("cnc_gen"); $("cnDl").textContent = t("cnc_dl"); $("cnLoad").textContent = t("cnc_open"); $("cnLoad").title = t("pk_open"); cnBuildForm(); $("mCnc").classList.add("on");
  if (!CNC.segs.length) $("cnInfo").innerHTML = `<span>${esc(t("cnc_empty"))}</span>`;
  setTimeout(() => { cnFit(); cnRedraw(true); }, 60); cnUi();
}
document.querySelectorAll("#cnViewSeg button").forEach(b => b.onclick = () => cnSetView(b.dataset.v)); document.querySelectorAll("#cnViews [data-v3]").forEach(b => b.onclick = () => { if (CNC.m3) CNC.m3.setView(b.dataset.v3); $("cnFollow").checked = false; });
$("cnBig").onclick = () => { const m = document.querySelector("#mCnc .mbox.cnc"), on = !m.classList.contains("cnc-big"); m.classList.toggle("cnc-big", on); cnBigLabel(); setTimeout(() => { if (CNC.view === "2d") { cnFit(); cnRedraw(true); } else if (CNC.m3) CNC.m3.home(); }, 60); };
function cnBigLabel() { const on = document.querySelector("#mCnc .mbox.cnc").classList.contains("cnc-big"), b = $("cnBig"); b.textContent = t(on ? "cnc_small" : "cnc_big"); b.setAttribute("aria-pressed", on); }
cnBigLabel();
$("cnFollow").onchange = () => { if (CNC.m3) CNC.m3.setFollow($("cnFollow").checked); }; $("cnZin").onclick = () => cnZoomBtn(1.3); $("cnZout").onclick = () => cnZoomBtn(1 / 1.3); $("cnZfit").onclick = () => cnZoomFit();
$("cnGen").onclick = () => cnGenerate(); $("cnDl").onclick = () => cnDownload(); $("cnLoad").onclick = () => $("cnFile").click();
$("cnFile").onchange = async e => { const f = e.target.files[0]; if (!f) return; const txt = await f.text(); e.target.value = ""; if (/^\s*\{/.test(txt)) { await pkOpen(txt, f.name); return; } CNC.src = t("cnc_src_file") + ": " + f.name; CNC.name = f.name.replace(/\.[^.]+$/, ""); CNC.server = []; CNC.serverStats = null; CNC.job = null; CNC.pk = null; cnLoadText(txt); };
$("cnClose").onclick = () => { CNC.playing = false; cancelAnimationFrame(CNC.raf); $("mCnc").classList.remove("on"); };
$("cnPlay").onclick = () => { if (!CNC.segs.length) return; if (CNC.T >= CNC.total) CNC.T = 0; CNC.playing = !CNC.playing; CNC.last = 0; if (CNC.playing) CNC.raf = requestAnimationFrame(cnTick); cnUi(); };
$("cnRestart").onclick = () => { CNC.T = 0; CNC.cursor = 0; cnRedraw(true); };
$("cnSpeed").oninput = e => { CNC.speed = +e.target.value; $("cnSpeedV").textContent = CNC.speed + "×"; };
$("cnScrub").oninput = e => { CNC.T = CNC.total * (+e.target.value / 1000); cnRedraw(false); };
window.addEventListener("resize", () => { if ($("mCnc").classList.contains("on") && CNC.view !== "3d") { cnFit(); cnRedraw(true); } });
// entry points: header button + export chooser
(function () {
  const g = $("btnGuide"); if (g) { const b = document.createElement("button"); b.className = "hb"; b.id = "btnCnc"; g.parentNode.insertBefore(b, g); b.onclick = () => cnOpen(); const pt = () => { b.textContent = t("cnc_btn"); b.title = t("cnc_title"); }; pt(); const _al = applyLang; applyLang = function () { _al.apply(this, arguments); pt(); }; }
})();
window.openCnc = cnOpen;

/* ---- package for the manufacturer ---- */
async function cnHash(job) {
  try { const b = new TextEncoder().encode(JSON.stringify(job)), h = await crypto.subtle.digest("SHA-256", b); return Array.from(new Uint8Array(h)).slice(0, 6).map(x => x.toString(16).padStart(2, "0")).join("").toUpperCase().replace(/(.{4})/g, "$1-").slice(0, -1); } catch (e) { return ""; }
}
async function pkSave() {
  try {
    let job = CNC.job;
    if (!job) { if (!state.layout) { toast(t("cnc_nolayout"), true); return; } const r = await fetch(`/api/layouts/${state.layout.layout_id}/camjob`); if (!r.ok) throw new Error((await r.json()).detail || r.status); job = await r.json(); }
    const pk = { name: $("pk_name").value.trim() || job.name, from: $("pk_from").value.trim(), contact: $("pk_contact").value.trim(), notes: $("pk_notes").value.trim() };
    try { localStorage.setItem("nestbox.pk.from", pk.from); localStorage.setItem("nestbox.pk.contact", pk.contact); } catch (e) { }
    const pack = { format: "nestbox-pack", version: 1, created: new Date().toISOString(), app: "NestBox", ...pk, suggested_profile: cnProfile(), job, hash: await cnHash(job) };
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(pack)], { type: "application/json" })); a.download = pk.name.replace(/[^\w\-]+/g, "_").slice(0, 40) + ".nestbox"; document.body.appendChild(a); a.click(); a.remove();
    toast((pack.hash ? t("pk_hash") + " " + pack.hash : "OK"));
  } catch (e) { toast(String(e.message || e), true); }
}
async function pkOpen(txt, fname) {
  let pk; try { pk = JSON.parse(txt); } catch (e) { toast(t("pk_bad"), true); return; }
  if (!pk || pk.format !== "nestbox-pack" || !pk.job || !Array.isArray(pk.job.parts) || !pk.job.sheet) { toast(t("pk_bad"), true); return; }
  CNC.job = pk.job; CNC.pk = { name: pk.name || pk.job.name, from: pk.from || "", contact: pk.contact || "", notes: pk.notes || "", sug: pk.suggested_profile, hash: await cnHash(pk.job), hash0: pk.hash || "", created: pk.created || "" };
  CNC.segs = []; CNC.gcode = ""; CNC.server = []; CNC.serverStats = null; CNC.prof = null;
  const bw = pk.job.sheet.w, bh = pk.job.sheet.h; cnBuildForm();
  // the manufacturer's own machine profile; only the bed defaults to the sheet if theirs is smaller than the sheet and none saved
  pkShowIn(); await cnGenerate();
}
function pkShowIn() {
  const e = $("pkIn"); if (!e) return; const p = CNC.pk; if (!p) { e.textContent = ""; return; }
  const ok = !p.hash0 || !p.hash || p.hash0 === p.hash;
  e.innerHTML = `<div class="cnc-pk"><b>${esc(t("pk_in"))}:</b> ${esc(p.name)}<br>${p.from ? esc(p.from) + (p.contact ? " · " + esc(p.contact) : "") + "<br>" : ""}${p.notes ? "<i>" + esc(p.notes) + "</i><br>" : ""}<span title="${esc(t("pk_hash_h"))}">${esc(t("pk_hash"))}: <b>${esc(p.hash || "—")}</b> ${ok ? "✓" : "<b style='color:var(--bad)'>✕ ≠ " + esc(p.hash0) + "</b>"}</span><br>${p.sug ? `<button class="btn sm" id="pkUse" style="margin-top:4px">${esc(t("pk_use"))}</button>` : ""}</div>`;
  const u = $("pkUse"); if (u) u.onclick = () => { const o = p.sug, ap = k => { const el = $("cn_" + k); if (!el || o[k] === undefined) return; if (el.type === "checkbox") el.checked = !!o[k]; else el.value = o[k]; }; Object.keys(CNC_FIELDS).forEach(ap); ["machine", "tabs", "air", "mode", "mirror", "use_crease"].forEach(k => { const el = $("cn_" + k); if (el && o[k] !== undefined) { if (el.type === "checkbox") el.checked = !!o[k]; else el.value = o[k]; } }); $("cn_machine").dispatchEvent(new Event("change")); const mm = $("cn_mode"); if (mm && o.mode) { mm.value = o.mode; document.querySelector(`#cnModeSeg [data-m="${o.mode}"]`) && document.querySelector(`#cnModeSeg [data-m="${o.mode}"]`).click(); } };
}

/* the bit is wider than the gap between cartons: re-nest with a spacing that fits the bit, then come back here */
async function cnFixGap() {
  const dia = +$("cn_tool_dia").value || 3.175, gap = Math.ceil((dia + 0.2) * 10) / 10, sleep = ms => new Promise(r => setTimeout(r, ms));
  CNC.playing = false; cancelAnimationFrame(CNC.raf); $("mCnc").classList.remove("on");
  $("gap").value = gap; toast((lang === "es" ? "Separación del nesting: " : "Nesting spacing: ") + gap + " mm · " + (lang === "es" ? "recalculando…" : "recalculating…"));
  $("go").click(); const t0 = Date.now(); await sleep(900); while (state.busy && Date.now() - t0 < 240000) await sleep(400);
  if (state.layout) { cnOpen(); setTimeout(() => cnGenerate(), 350); }
}
