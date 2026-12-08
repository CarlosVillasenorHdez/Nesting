/* Corte CNC (v0.10): G-code GRBL para fresadora / láser a partir del acomodo + simulador animado + revisión de un G-code ajeno.
   El diseñador prepara el trabajo; el fabricante lo abre, lo revisa con SU perfil de máquina y lo verifica antes de correrlo. */
Object.assign(I18N.es, { xp_cnc_t: "G-code para CNC (fresadora / láser)", xp_cnc_d: "Recorrido de corte del acomodo, simulación y verificación para enviarlo al fabricante.", cnc_btn: "CNC", cnc_title: "Corte CNC — G-code y simulación", cnc_machine: "Máquina", cnc_router: "Fresadora (router)", cnc_laser: "Láser", cnc_preset: "Perfil rápido", cnc_bed: "Mesa de la máquina (mm)", cnc_tool: "Ø fresa (mm)", cnc_depth: "Espesor + sobrecorte (mm)", cnc_pass: "Profundidad por pasada (mm)", cnc_feed: "Avance de corte (mm/min)", cnc_plunge: "Avance de bajada (mm/min)", cnc_rpm: "RPM", cnc_crease: "Profundidad de hendidos (mm)", cnc_tabs: "Puentes de sujeción", cnc_tabn: "Cantidad", cnc_tabw: "Ancho (mm)", cnc_tabh: "Alto (mm)", cnc_cutp: "Potencia de corte (%)", cnc_cuts: "Velocidad de corte (mm/min)", cnc_cutn: "Pasadas de corte", cnc_scorep: "Potencia de marcado (%)", cnc_scores: "Velocidad de marcado (mm/min)", cnc_kerf: "Ancho de corte / kerf (mm)", cnc_smax: "S máx. (GRBL $30)", cnc_air: "Asistencia de aire (M8)", cnc_crs: "Cortar también hendidos y perforados (marcados)", cnc_gen: "Generar y simular", cnc_dl: "Descargar G-code", cnc_load: "Cargar un G-code para revisarlo…", cnc_nolayout: "Calcula un nesting para generar el G-code, o carga un archivo para revisarlo.", cnc_play: "▶ Reproducir", cnc_pause: "⏸ Pausa", cnc_restart: "⏮", cnc_speed: "Velocidad", cnc_checks: "Verificación", cnc_time: "Tiempo estimado", cnc_cut: "Corte", cnc_score: "Marcado", cnc_lines: "líneas", cnc_warn: "Antes de cortar: haz una corrida en vacío (sin material y con el husillo/láser apagado) y prueba parámetros en material de desecho. Esta verificación no sustituye la revisión del operador.", cnc_src_gen: "Generado desde el acomodo actual", cnc_src_file: "Archivo cargado", cnc_empty: "Aún no hay recorrido.", cnc_pr_mdf3: "MDF 3 mm · fresa 3.175", cnc_pr_mdf6: "MDF 6 mm · fresa 3.175", cnc_pr_card: "Cartón / cartulina · láser", cnc_pr_acr: "Acrílico 3 mm · láser", cnc_pr_ply: "Triplay 3 mm · láser", cnc_note_tool: "La herramienta se dibuja con el diámetro indicado.", pk_sec: "Paquete para el fabricante", pk_job: "Nombre del trabajo", pk_from: "De (diseñador / empresa)", pk_contact: "Contacto", pk_mat: "Material y notas para el fabricante", pk_save: "Guardar paquete (.nestbox)", pk_open: "Abrir paquete o G-code…", pk_in: "Paquete recibido", pk_sug: "Perfil sugerido por el diseñador", pk_use: "Usar el sugerido", pk_hash: "Huella del trabajo", pk_hash_h: "Si ambos ven la misma huella, están revisando exactamente la misma geometría.", pk_bad: "El archivo no es un paquete NestBox válido.", pk_needgen: "Genera primero el recorrido para guardar el paquete.", pk_proc: "El paquete se procesó con TU perfil de máquina (no el del diseñador).", cnc_machine_lbl: "Revisión del G-code" });
Object.assign(I18N.en, { xp_cnc_t: "G-code for CNC (router / laser)", xp_cnc_d: "Cutting toolpath from the layout, simulation and verification to send to the manufacturer.", cnc_btn: "CNC", cnc_title: "CNC cutting — G-code and simulation", cnc_machine: "Machine", cnc_router: "Router", cnc_laser: "Laser", cnc_preset: "Quick profile", cnc_bed: "Machine bed (mm)", cnc_tool: "Tool Ø (mm)", cnc_depth: "Thickness + overcut (mm)", cnc_pass: "Depth per pass (mm)", cnc_feed: "Cutting feed (mm/min)", cnc_plunge: "Plunge feed (mm/min)", cnc_rpm: "RPM", cnc_crease: "Score depth (mm)", cnc_tabs: "Holding tabs", cnc_tabn: "Count", cnc_tabw: "Width (mm)", cnc_tabh: "Height (mm)", cnc_cutp: "Cut power (%)", cnc_cuts: "Cut speed (mm/min)", cnc_cutn: "Cut passes", cnc_scorep: "Score power (%)", cnc_scores: "Score speed (mm/min)", cnc_kerf: "Kerf (mm)", cnc_smax: "S max (GRBL $30)", cnc_air: "Air assist (M8)", cnc_crs: "Also mark creases and perforations", cnc_gen: "Generate and simulate", cnc_dl: "Download G-code", cnc_load: "Load a G-code to review it…", cnc_nolayout: "Calculate a nesting to generate G-code, or load a file to review it.", cnc_play: "▶ Play", cnc_pause: "⏸ Pause", cnc_restart: "⏮", cnc_speed: "Speed", cnc_checks: "Verification", cnc_time: "Estimated time", cnc_cut: "Cut", cnc_score: "Score", cnc_lines: "lines", cnc_warn: "Before cutting: do a dry run (no material, spindle/laser off) and test settings on scrap. This check does not replace the operator's review.", cnc_src_gen: "Generated from the current layout", cnc_src_file: "Loaded file", cnc_empty: "No toolpath yet.", cnc_pr_mdf3: "MDF 3 mm · 3.175 bit", cnc_pr_mdf6: "MDF 6 mm · 3.175 bit", cnc_pr_card: "Card / paperboard · laser", cnc_pr_acr: "Acrylic 3 mm · laser", cnc_pr_ply: "Plywood 3 mm · laser", cnc_note_tool: "The tool is drawn with the diameter given.", pk_sec: "Package for the manufacturer", pk_job: "Job name", pk_from: "From (designer / company)", pk_contact: "Contact", pk_mat: "Material and notes for the manufacturer", pk_save: "Save package (.nestbox)", pk_open: "Open package or G-code…", pk_in: "Received package", pk_sug: "Profile suggested by the designer", pk_use: "Use the suggested one", pk_hash: "Job fingerprint", pk_hash_h: "If both sides see the same fingerprint, you are reviewing exactly the same geometry.", pk_bad: "The file is not a valid NestBox package.", pk_needgen: "Generate the toolpath first to save the package.", pk_proc: "The package was processed with YOUR machine profile (not the designer's).", cnc_machine_lbl: "G-code review" });

const CNC = { gcode: "", segs: [], T: 0, total: 0, playing: false, speed: 20, src: "", prof: null, server: [], raf: 0, last: 0, cursor: 0 };
const CNC_PRESETS = {
  mdf3: { machine: "router", tool_dia: 3.175, depth_total: 3.3, pass_depth: 1.0, feed: 900, plunge: 250, rpm: 12000, crease_depth: 0.4, tabs: true, tab_count: 4, tab_w: 4, tab_h: 1 },
  mdf6: { machine: "router", tool_dia: 3.175, depth_total: 6.3, pass_depth: 1.0, feed: 700, plunge: 200, rpm: 12000, crease_depth: 0.4, tabs: true, tab_count: 4, tab_w: 5, tab_h: 1.5 },
  card: { machine: "laser", cut_power: 60, cut_speed: 1200, cut_passes: 1, score_power: 12, score_speed: 3000, kerf: 0.1, air: true },
  acr: { machine: "laser", cut_power: 100, cut_speed: 150, cut_passes: 2, score_power: 25, score_speed: 1500, kerf: 0.2, air: true },
  ply: { machine: "laser", cut_power: 100, cut_speed: 250, cut_passes: 1, score_power: 20, score_speed: 1500, kerf: 0.2, air: true },
};
const CNC_FIELDS = { bed_w: 400, bed_h: 400, tool_dia: 3.175, depth_total: 3.3, pass_depth: 1, feed: 900, plunge: 250, rpm: 12000, crease_depth: 0.4, tab_count: 4, tab_w: 4, tab_h: 1, cut_power: 100, cut_speed: 300, cut_passes: 1, score_power: 20, score_speed: 1500, kerf: 0.15, laser_smax: 1000 };

document.body.insertAdjacentHTML("beforeend", `<div class="modal" id="mCnc" role="dialog" aria-modal="true"><div class="mbox" style="width:min(1320px,100%)">
  <div class="mh"><h3 id="cnTitle"></h3><button class="btn sm" id="cnClose"></button></div>
  <div class="mb2" style="display:grid;grid-template-columns:minmax(300px,360px) 1fr;gap:14px;align-items:start">
    <div id="cnForm"></div>
    <div><div class="row" style="gap:6px;align-items:center;flex-wrap:wrap">
        <button class="btn sm" id="cnPlay"></button><button class="btn sm" id="cnRestart"></button>
        <label class="lt" style="display:flex;align-items:center;gap:6px"><span id="cnSpeedL"></span><input type="range" id="cnSpeed" min="1" max="300" value="20" style="width:140px"><b id="cnSpeedV">20×</b></label>
        <span id="cnClock" class="hint" style="margin-left:auto"></span></div>
      <input type="range" id="cnScrub" min="0" max="1000" value="0" style="width:100%;margin:4px 0">
      <canvas id="cnCv" style="width:100%;height:480px;border:1px solid #d0d5dd;border-radius:8px;background:#f8f9fb;display:block"></canvas>
      <div class="hint" id="cnInfo" style="margin-top:4px"></div><div id="cnChecks" style="margin-top:8px"></div><div class="hint" id="cnWarn" style="margin-top:8px"></div></div>
  </div></div></div>`);

function cnField(id, key, step) { return `<label class="f"><span class="lt">${esc(t(key))}</span><input type="number" id="cn_${id}" step="${step || "any"}" value="${CNC_FIELDS[id]}"></label>`; }
function cnBuildForm() {
  const sv = (() => { try { return JSON.parse(localStorage.getItem("nestbox.cnc.profile")) || {}; } catch (e) { return {}; } })();
  $("cnForm").innerHTML = `<div class="grainbox"><div class="row">
      <label class="f"><span class="lt">${esc(t("cnc_machine"))}</span><select id="cn_machine"><option value="router">${esc(t("cnc_router"))}</option><option value="laser">${esc(t("cnc_laser"))}</option></select></label>
      <label class="f"><span class="lt">${esc(t("cnc_preset"))}</span><select id="cn_preset"><option value="">—</option>${["mdf3", "mdf6", "card", "acr", "ply"].map(k => `<option value="${k}">${esc(t("cnc_pr_" + k))}</option>`).join("")}</select></label></div>
    <div class="row">${cnField("bed_w", "cnc_bed", 1)}${cnField("bed_h", "cnc_bed", 1)}</div>
    <div id="cnRouter"><div class="row">${cnField("tool_dia", "cnc_tool", 0.001)}${cnField("depth_total", "cnc_depth", 0.1)}</div><div class="row">${cnField("pass_depth", "cnc_pass", 0.1)}${cnField("crease_depth", "cnc_crease", 0.1)}</div>
      <div class="row">${cnField("feed", "cnc_feed", 10)}${cnField("plunge", "cnc_plunge", 10)}</div><div class="row">${cnField("rpm", "cnc_rpm", 100)}</div>
      <label class="chk"><input type="checkbox" id="cn_tabs" checked><span>${esc(t("cnc_tabs"))}</span></label><div class="row">${cnField("tab_count", "cnc_tabn", 1)}${cnField("tab_w", "cnc_tabw", 0.5)}${cnField("tab_h", "cnc_tabh", 0.1)}</div></div>
    <div id="cnLaser"><div class="row">${cnField("cut_power", "cnc_cutp", 1)}${cnField("cut_speed", "cnc_cuts", 10)}${cnField("cut_passes", "cnc_cutn", 1)}</div>
      <div class="row">${cnField("score_power", "cnc_scorep", 1)}${cnField("score_speed", "cnc_scores", 10)}</div><div class="row">${cnField("kerf", "cnc_kerf", 0.01)}${cnField("laser_smax", "cnc_smax", 1)}</div>
      <label class="chk"><input type="checkbox" id="cn_air" checked><span>${esc(t("cnc_air"))}</span></label></div>
    <label class="chk"><input type="checkbox" id="cn_crs" checked><span>${esc(t("cnc_crs"))}</span></label>
    <div class="row" style="margin-top:8px;gap:6px;flex-wrap:wrap"><button class="btn primary" id="cnGen">${esc(t("cnc_gen"))}</button><button class="btn" id="cnDl">${esc(t("cnc_dl"))}</button></div>
    <div class="lt" style="font-weight:600;margin-top:10px">${esc(t("pk_sec"))}</div>
    <label class="f"><span class="lt">${esc(t("pk_job"))}</span><input id="pk_name" value="${esc(CNC.pk ? CNC.pk.name : (state.layout && state.layout.names ? state.layout.names.join(" + ") : ""))}"></label>
    <div class="row"><label class="f"><span class="lt">${esc(t("pk_from"))}</span><input id="pk_from" value="${esc(CNC.pk ? CNC.pk.from : (localStorage.getItem("nestbox.pk.from") || ""))}"></label><label class="f"><span class="lt">${esc(t("pk_contact"))}</span><input id="pk_contact" value="${esc(CNC.pk ? CNC.pk.contact : (localStorage.getItem("nestbox.pk.contact") || ""))}"></label></div>
    <label class="f"><span class="lt">${esc(t("pk_mat"))}</span><textarea id="pk_notes" rows="3" style="width:100%">${esc(CNC.pk ? CNC.pk.notes : "")}</textarea></label>
    <div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn sm" id="pkSave">${esc(t("pk_save"))}</button></div>
    <div id="pkIn" class="hint" style="margin-top:6px"></div>
    <div class="row" style="margin-top:6px"><button class="btn sm" id="cnLoad">${esc(t("pk_open"))}</button><input type="file" id="cnFile" accept=".nestbox,.json,.nc,.gcode,.gc,.ngc,.tap,.txt,.cnc" style="display:none"></div>
    <div class="hint" id="cnNo" style="margin-top:6px"></div></div>`;
  const apply = o => { Object.keys(o).forEach(k => { const e = $("cn_" + k); if (!e) return; if (e.type === "checkbox") e.checked = !!o[k]; else e.value = o[k]; }); };
  apply(sv); if (sv.machine) $("cn_machine").value = sv.machine;
  const show = () => { const r = $("cn_machine").value === "router"; $("cnRouter").style.display = r ? "" : "none"; $("cnLaser").style.display = r ? "none" : ""; };
  $("cn_machine").onchange = show; show();
  $("cn_preset").onchange = () => { const p = CNC_PRESETS[$("cn_preset").value]; if (p) { apply(p); $("cn_machine").value = p.machine; show(); } };
  $("cnGen").onclick = cnGenerate; $("pkSave").onclick = pkSave; pkShowIn(); $("cnDl").onclick = cnDownload;
  $("cnLoad").onclick = () => $("cnFile").click();
  $("cnFile").onchange = async e => { const f = e.target.files[0]; if (!f) return; const txt = await f.text(); e.target.value = ""; if (/^\s*\{/.test(txt)) { await pkOpen(txt, f.name); return; } CNC.src = t("cnc_src_file") + ": " + f.name; CNC.name = f.name.replace(/\.[^.]+$/, ""); CNC.server = []; cnLoadText(txt); };
  $("cnNo").textContent = (state.layout || CNC.job) ? "" : t("cnc_nolayout"); $("cnGen").disabled = !(state.layout || CNC.job);
}
function cnProfile() {
  const v = id => parseFloat($("cn_" + id).value), p = { machine: $("cn_machine").value, tabs: $("cn_tabs").checked, air: $("cn_air").checked, use_crease: $("cn_crs").checked };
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
  const ck = [], S = P.segs; if (!S.length) return [{ status: "fail", title: t("cnc_empty"), detail: "" }];
  let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, zmin = 0, fmax = 0; S.forEach(s => { [[s.x0, s.y0], [s.x1, s.y1]].forEach(([x, y]) => { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }); zmin = Math.min(zmin, s.z0, s.z1); if (!s.rp) fmax = Math.max(fmax, s.f); });
  const bw = prof ? prof.bed_w : +$("cn_bed_w").value, bh = prof ? prof.bed_h : +$("cn_bed_h").value, over = Math.max(-x0, -y0, x1 - bw, y1 - bh, 0);
  ck.push({ status: over > 0.01 ? "fail" : "ok", title: "Programa dentro de la mesa", detail: `Recorrido ${x0.toFixed(1)}…${x1.toFixed(1)} × ${y0.toFixed(1)}…${y1.toFixed(1)} mm en una mesa de ${bw} × ${bh} mm.` + (over > 0.01 ? ` Se sale ${over.toFixed(1)} mm.` : "") });
  ck.push({ status: P.spindleBeforeCut ? "ok" : "fail", title: "Husillo / láser encendido antes de cortar", detail: P.spindleBeforeCut ? "El programa enciende (M3/M4) antes del primer corte." : "Hay movimientos de corte sin M3/M4 previo." });
  ck.push({ status: P.unsetFeed ? "fail" : "ok", title: "Avance definido", detail: P.unsetFeed ? `${P.unsetFeed} movimiento(s) de corte sin avance (F) definido.` : "Todos los cortes tienen avance." });
  ck.push({ status: P.rapidThrough ? "fail" : "ok", title: "Movimientos rápidos a profundidad", detail: P.rapidThrough ? `${P.rapidThrough} desplazamiento(s) rápido(s) con la herramienta dentro del material (riesgo de rotura).` : "No hay desplazamientos rápidos dentro del material." });
  if (!P.laser) { const dmax = prof ? prof.depth_total : +($("cn_depth_total") || { value: 0 }).value; ck.push({ status: dmax && -zmin > dmax + 0.5 ? "warn" : "ok", title: "Profundidad máxima", detail: `Baja hasta Z ${zmin.toFixed(2)} mm.` + (dmax && -zmin > dmax + 0.5 ? ` Es más que espesor + sobrecorte (${dmax} mm): puede marcar la mesa de sacrificio.` : "") }); }
  else { const sm = prof ? prof.laser_smax : +$("cn_laser_smax").value; ck.push({ status: sm && P.smaxSeen > sm ? "warn" : "ok", title: "Potencia S", detail: `S máxima usada: ${P.smaxSeen}` + (sm && P.smaxSeen > sm ? ` (mayor que S máx. configurado ${sm}).` : ".") }); }
  ck.push({ status: fmax > 12000 ? "warn" : "ok", title: "Avance máximo", detail: `${Math.round(fmax)} mm/min` + (fmax > 12000 ? " — muy alto para la mayoría de máquinas de escritorio." : ".") });
  ck.push({ status: P.hasM5 ? "ok" : "warn", title: "Apagado al final", detail: P.hasM5 ? "El programa apaga el husillo/láser (M5)." : "No encontré M5 al final." });
  if (P.unitsIn) ck.push({ status: "warn", title: "Unidades", detail: "El archivo usa pulgadas (G20); se convirtió a mm para la simulación." });
  return ck;
}
function cnLoadText(txt) {
  CNC.gcode = txt; const rapid = (CNC.prof && CNC.prof.rapid) || 3000; CNC.P = cnParse(txt, rapid); CNC.segs = CNC.P.segs; CNC.total = CNC.P.total; CNC.T = 0; CNC.playing = false; CNC.cursor = 0;
  cnRenderChecks(); cnFit(); cnRedraw(true); cnUi();
  const st = CNC.serverStats; $("cnInfo").textContent = `${CNC.src} · ${CNC.P.nlines} ${t("cnc_lines")}` + (st ? ` · ${t("cnc_time")}: ${st.minutes} min · ${t("cnc_cut")}: ${(st.cut_mm / 1000).toFixed(2)} m · ${t("cnc_score")}: ${(st.score_mm / 1000).toFixed(2)} m` : ` · ${t("cnc_time")}: ${(CNC.total / 60).toFixed(1)} min`);
}
function cnRenderChecks() {
  const ico = { ok: "✓", warn: "⚠", fail: "✕" }, col = { ok: "#067647", warn: "#b54708", fail: "#b42318" }, bg = { ok: "#ecfdf3", warn: "#fffaeb", fail: "#fef3f2" };
  const all = [...(CNC.server || []), ...cnLint(CNC.P, CNC.prof)];
  const worst = all.some(c => c.status === "fail") ? "fail" : all.some(c => c.status === "warn") ? "warn" : "ok";
  $("cnChecks").innerHTML = `<div class="lt" style="font-weight:600;margin-bottom:4px">${esc(t("cnc_checks"))} <span style="color:${col[worst]}">${ico[worst]}</span></div><div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:6px">` +
    all.map(c => `<div style="background:${bg[c.status]};border-radius:8px;padding:6px 9px;font-size:12px"><b style="color:${col[c.status]}">${ico[c.status]} ${esc(c.title)}</b><div style="color:#475467">${esc(c.detail)}</div></div>`).join("") + "</div>";
  $("cnWarn").textContent = t("cnc_warn");
}

/* ---- simulator ---- */
let cnView = { s: 1, ox: 0, oy: 0, w: 0, h: 0 }, cnCut = null;
function cnFit() {
  const cv = $("cnCv"), dpr = Math.min(devicePixelRatio || 1, 2), w = cv.clientWidth || 800, h = cv.clientHeight || 480; cv.width = w * dpr; cv.height = h * dpr;
  const bw = CNC.prof ? CNC.prof.bed_w : +$("cn_bed_w").value || 400, bh = CNC.prof ? CNC.prof.bed_h : +$("cn_bed_h").value || 400; let x1 = bw, y1 = bh;
  CNC.segs.forEach(s => { x1 = Math.max(x1, s.x1); y1 = Math.max(y1, s.y1); }); const pad = 24, sc = Math.min((w - 2 * pad) / x1, (h - 2 * pad) / y1);
  cnView = { s: sc * dpr, ox: pad * dpr, oy: pad * dpr, w: w * dpr, h: h * dpr, dpr, bw, bh }; cnCut = document.createElement("canvas"); cnCut.width = cv.width; cnCut.height = cv.height;
}
const cnX = x => cnView.ox + x * cnView.s, cnY = y => cnView.h - (cnView.oy + y * cnView.s);
function cnTool() { const e = $("cn_tool_dia"), k = $("cn_kerf"); const lasr = CNC.P && CNC.P.laser; return lasr ? Math.max(0.1, +(k && k.value) || 0.15) : Math.max(0.5, +(e && e.value) || 3.175); }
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
  cnUi();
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
  $("cnTitle").textContent = t("cnc_title"); $("cnClose").textContent = t("close"); $("cnSpeedL").textContent = t("cnc_speed"); $("cnRestart").textContent = t("cnc_restart"); cnBuildForm(); $("mCnc").classList.add("on");
  if (!CNC.segs.length) { $("cnInfo").textContent = t("cnc_nolayout"); }
  setTimeout(() => { cnFit(); cnRedraw(true); }, 50); cnUi();
}
$("cnClose").onclick = () => { CNC.playing = false; cancelAnimationFrame(CNC.raf); $("mCnc").classList.remove("on"); };
$("cnPlay").onclick = () => { if (!CNC.segs.length) return; if (CNC.T >= CNC.total) CNC.T = 0; CNC.playing = !CNC.playing; CNC.last = 0; if (CNC.playing) CNC.raf = requestAnimationFrame(cnTick); cnUi(); };
$("cnRestart").onclick = () => { CNC.T = 0; CNC.cursor = 0; cnRedraw(true); };
$("cnSpeed").oninput = e => { CNC.speed = +e.target.value; $("cnSpeedV").textContent = CNC.speed + "×"; };
$("cnScrub").oninput = e => { CNC.T = CNC.total * (+e.target.value / 1000); cnRedraw(false); };
window.addEventListener("resize", () => { if ($("mCnc").classList.contains("on")) { cnFit(); cnRedraw(true); } });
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
  e.innerHTML = `<div style="background:#eff8ff;border-radius:8px;padding:6px 9px;font-size:12px"><b>${esc(t("pk_in"))}:</b> ${esc(p.name)}<br>${p.from ? esc(p.from) + (p.contact ? " · " + esc(p.contact) : "") + "<br>" : ""}${p.notes ? "<i>" + esc(p.notes) + "</i><br>" : ""}<span title="${esc(t("pk_hash_h"))}">${esc(t("pk_hash"))}: <b>${esc(p.hash || "—")}</b> ${ok ? "✓" : "<b style='color:#b42318'>✕ ≠ " + esc(p.hash0) + "</b>"}</span><br>${p.sug ? `<button class="btn sm" id="pkUse" style="margin-top:4px">${esc(t("pk_use"))}</button>` : ""}</div>`;
  const u = $("pkUse"); if (u) u.onclick = () => { const o = p.sug, ap = k => { const el = $("cn_" + k); if (!el || o[k] === undefined) return; if (el.type === "checkbox") el.checked = !!o[k]; else el.value = o[k]; }; Object.keys(CNC_FIELDS).forEach(ap); ["machine", "tabs", "air"].forEach(k => { const el = $("cn_" + k); if (el && o[k] !== undefined) { if (el.type === "checkbox") el.checked = !!o[k]; else el.value = o[k]; } }); $("cn_machine").dispatchEvent(new Event("change")); };
}
