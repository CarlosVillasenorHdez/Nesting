/* Plano para suajero: campos prellenados con los datos del archivo + vista previa en vivo del PDF antes de generarlo. */
Object.assign(I18N.es, { pp_3d: "Vista 3D de la caja", pp_pose: "Estado de la caja", pp_pose_closed: "Cerrada", pp_pose_open: "Abierta (cuerpo armado, solapas abiertas)", pp_pose_flat: "Plana (desplegada)", pp_pose_part: "Plegado parcial…", pp_fold: "Plegado", pp_ds: "Ficha del suaje (como la pide el suajero)", pp_ds_on: "Incluir la hoja de ficha técnica del suaje", pp_ds_hint: "Alto de regla en pulgadas. Edita lo que corresponda; lo que quede en n/a se imprime así.", pp_ds_cut: "Corte", pp_ds_crease: "Doblez", pp_ds_half: "Medio corte", pp_ds_glue: "Glue flap", pp_ds_perfA: "Perforado A", pp_ds_perfB: "Perforado B", pp_ds_perfC: "Perforado C", pp_ds_precut: "Precorte", pp_ds_caliper: "Calibre", pp_ds_board: "Madera", pp_ds_gripper: "Pinza", pp_ds_punch: "Sacabocados", pp_live: "Vista previa 3D en vivo", pp_live_hint: "Arrastra sobre la imagen para girar la caja. Se actualiza al instante; el PDF se regenera al soltar.", pp_stale: "cambios pendientes…", pp_now: "Actualizar PDF ahora", pp_pose_note: "El estado y la vista elegidos se aplican a la imagen principal; las vistas de la hoja del cliente (frente, lateral, superior) van con la caja cerrada.", pp_inset: "Mostrarla en el plano de detalle (fabricante de suajes)", pp_cust: "Añadir hoja de presentación para el cliente (isométrica, frente, lateral y superior)", pp_vw: "Vista principal", pp_iso: "Isométrica", pp_front: "Frente", pp_back: "Atrás", pp_side: "Lateral", pp_top: "Superior", pp_az: "Giro horizontal", pp_el: "Elevación", pp_3dwait: "Generando vista 3D…", pp_3derr: "No se pudo generar la vista 3D", pp_paper: "Formato de papel del plano", pp_postab: "Tabla de posiciones", pp_tab_same: "En la misma hoja del pliego", pp_tab_page: "En hoja aparte", pp_scalewarn: "El plano se reduce al {k} % de su tamaño A3; las cotas y notas quedan pequeñas. Para taller conviene Doble carta o A3.", pp_zoom: "Zoom", pp_fit: "Ajustar", pp_full: "⛶ Ampliar", pp_back: "← Volver al formulario",
  pp_prev: "Vista previa del plano", pp_loading: "Actualizando vista previa…", pp_err: "No se pudo generar la vista previa", pp_auto: "Prellenado con los datos del archivo; edítalo si hace falta.", pp_dims_note: "Medidas estimadas del suaje cerrado (sin solapas de pegado, polvo ni lengüeta)." });
Object.assign(I18N.en, { pp_3d: "3D view of the box", pp_pose: "Box state", pp_pose_closed: "Closed", pp_pose_open: "Open (body formed, flaps open)", pp_pose_flat: "Flat (unfolded)", pp_pose_part: "Partly folded…", pp_fold: "Folding", pp_ds: "Die specification (as the die maker asks for it)", pp_ds_on: "Include the die specification sheet", pp_ds_hint: "Rule height in inches. Edit what applies; anything left as n/a is printed as is.", pp_ds_cut: "Cut", pp_ds_crease: "Crease", pp_ds_half: "Half cut", pp_ds_glue: "Glue flap", pp_ds_perfA: "Perforation A", pp_ds_perfB: "Perforation B", pp_ds_perfC: "Perforation C", pp_ds_precut: "Pre-cut", pp_ds_caliper: "Caliper", pp_ds_board: "Die board", pp_ds_gripper: "Gripper", pp_ds_punch: "Punches", pp_live: "Live 3D preview", pp_live_hint: "Drag on the image to rotate the box. It updates instantly; the PDF is rebuilt when you let go.", pp_stale: "changes pending…", pp_now: "Update PDF now", pp_pose_note: "The chosen state and view apply to the main image; the customer-sheet views (front, side, top) show the closed box.", pp_inset: "Show it on the detail drawing (die maker)", pp_cust: "Add a customer presentation sheet (isometric, front, side and top)", pp_vw: "Main view", pp_iso: "Isometric", pp_front: "Front", pp_back: "Back", pp_side: "Side", pp_top: "Top", pp_az: "Horizontal rotation", pp_el: "Elevation", pp_3dwait: "Rendering 3D view…", pp_3derr: "Could not render the 3D view", pp_paper: "Drawing paper size", pp_postab: "Position table", pp_tab_same: "On the layout sheet", pp_tab_page: "On its own page", pp_scalewarn: "The drawing is reduced to {k} % of its A3 size; dimensions and notes get small. For the shop floor use Tabloid or A3.", pp_zoom: "Zoom", pp_fit: "Fit", pp_full: "⛶ Enlarge", pp_back: "← Back to the form",
  pp_prev: "Drawing preview", pp_loading: "Updating preview…", pp_err: "Could not build the preview", pp_auto: "Pre-filled from the file data; edit if needed.", pp_dims_note: "Estimated closed size from the dieline (without glue, dust and tuck flaps)." });

/* closed-pose size of a fold model (every crease 90°, same chain as the 3D view), body + base + closing panels only */
function closedDims(fold) {
  if (!fold || !fold.panels || !fold.panels.length) return null;
  const P = fold.panels, memo = {};
  const rot = (v, h, u) => { const x = v[0] - h[0], y = v[1] - h[1], z = v[2], d = u[0] * x + u[1] * y; return [h[0] + u[0] * d + u[1] * z, h[1] + u[1] * d - u[0] * z, u[0] * y - u[1] * x]; };
  const place = (k, pt) => {
    let v = [pt[0], pt[1], 0], c = k, guard = 0;
    while (c !== null && c !== undefined && guard++ < 50) {
      const p = P[c]; if (!p.hinge || p.parent === null || p.parent === undefined) break;
      const u = Math.hypot(p.hinge.u[0], p.hinge.u[1]) || 1, uu = [p.hinge.u[0] / u, p.hinge.u[1] / u];
      if (!p.flat) v = rot(v, p.hinge.p, uu); c = p.parent;
    }
    return v;
  };
  const lo = [1e18, 1e18, 1e18], hi = [-1e18, -1e18, -1e18]; let n = 0;
  P.forEach((p, k) => { if (!["root", "body", "close"].includes(p.role)) return; (p.poly || []).forEach(pt => { const v = place(k, pt); n++; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], v[i]); hi[i] = Math.max(hi[i], v[i]); } }); });
  if (!n) return null;
  return [0, 1, 2].map(i => hi[i] - lo[i]).sort((a, b) => b - a);
}
function ppNiceName(n) { return String(n || "").replace(/\.(svg|pdf|dxf)$/i, "").replace(/[_]+/g, " ").replace(/\s*\(\d+\)\s*$/, "").trim(); }
async function ppDefaults() {
  const ds = state.designs.filter(d => d.die || d.shape), out = { product: [], dims: [], material: [], die_no: "" };
  for (let i = 0; i < state.designs.length; i++) {
    const d = state.designs[i]; if (!d) continue;
    try { if (!d.shape) await ensureFold(i); } catch (e) { /* ignore */ }
    const nm = ppNiceName(d.die ? d.die.name : d.label || "");
    out.product.push(nm);
    const cd = d.shape ? null : closedDims(d.fold);
    out.dims.push(cd ? cd.map(v => fmt(v)).join(" × ") + " mm" : "");
    if (!d.shape) out.material.push(calText(d));
  }
  const one = ds.length === 1, tag = i => (one ? "" : String.fromCharCode(65 + i) + ": ");
  const uniq = a => [...new Set(a)];
  return {
    product: uniq(out.product.filter(Boolean)).join(" + "),
    dims: out.dims.map((v, i) => v ? tag(i) + v : "").filter(Boolean).join(" · "),
    material: uniq(out.material).join(" / "),
  };
}
const _openPlanPP = openPlan;
openPlan = async function () {
  const def = await ppDefaults(), prev = PL.auto || {};
  _openPlanPP.apply(this, arguments);
  // fill a field when it is empty or still holds the value we filled last time (so it follows the current file, never overwrites what the engineer typed)
  const filled = [];
  ["product", "dims", "material"].forEach(k => { const el = $("pl_" + k); if (!el || !def[k]) return; if (!el.value.trim() || el.value === prev[k]) { el.value = def[k]; filled.push(k); } });
  PL.auto = Object.assign({}, prev, Object.fromEntries(["product", "dims", "material"].map(k => [k, def[k]])));
  const body = $("plBody"), form = document.createElement("div"); form.id = "plForm"; while (body.firstChild) form.appendChild(body.firstChild);
  body.style.cssText = "display:grid;grid-template-columns:minmax(360px,440px) 1fr;gap:14px;align-items:start";
  body.appendChild(form);
  const pv = document.createElement("div"); pv.id = "plPrev"; pv.style.cssText = "position:sticky;top:0;min-height:520px";
  pv.innerHTML = `<div class="lt" style="font-weight:600;margin-bottom:4px">${esc(t("pp_prev"))} <span id="plPvSt" class="hint" style="font-weight:400"></span></div><div class="row" style="gap:4px;margin-bottom:4px;flex-wrap:wrap" id="plZoom"><span class="lt">${esc(t("pp_zoom"))}</span><button class="btn sm" data-z="fit">${esc(t("pp_fit"))}</button><button class="btn sm" data-z="100">100 %</button><button class="btn sm" data-z="150">150 %</button><button class="btn sm" data-z="200">200 %</button><button class="btn sm" data-z="300">300 %</button><button class="btn sm" id="plBig" style="margin-left:auto">${esc(t("pp_full"))}</button></div><iframe id="plFrame" title="preview" style="width:100%;height:62vh;min-height:480px;border:1px solid var(--line,#d0d5dd);border-radius:8px;background:#f2f4f7"></iframe>`;
  body.appendChild(pv);
  $("mPlan").firstElementChild.style.width = "min(1280px,100%)";
  const sv = (() => { try { return JSON.parse(localStorage.getItem("nestbox.plan.fmt")) || []; } catch (e) { return []; } })();
  const lang = state.lang === "en" ? "en" : "es", PAP = [["tabloid", lang === "en" ? "Tabloid 11×17 in" : "Doble carta 11×17 in", 431.8, 279.4], ["letter", lang === "en" ? "Letter 8.5×11 in" : "Carta 8.5×11 in", 279.4, 215.9], ["legal", lang === "en" ? "Legal 8.5×14 in" : "Oficio 8.5×14 in", 355.6, 215.9], ["a4", "A4", 297, 210], ["a3", "A3", 420, 297], ["a2", "A2", 594, 420]];
  const lastRow = form.querySelector("#pl_lang").closest("label");
  lastRow.insertAdjacentHTML("afterend", `<label class="f"><span class="lt">${esc(t("pp_paper"))}</span><select id="pl_paper">${PAP.map(p => `<option value="${p[0]}" ${(sv[0] || "a3") === p[0] ? "selected" : ""}>${esc(p[1])}</option>`).join("")}</select></label>
    <label class="f"><span class="lt">${esc(t("pp_postab"))}</span><select id="pl_postab"><option value="same" ${(sv[1] || "same") === "same" ? "selected" : ""}>${esc(t("pp_tab_same"))}</option><option value="page" ${sv[1] === "page" ? "selected" : ""}>${esc(t("pp_tab_page"))}</option></select></label>
    <div class="hint" id="plPapHint" style="grid-column:span 2"></div>`);
  const papHint = () => { const p = PAP.find(x => x[0] === $("pl_paper").value), k = Math.min(p[2] / 420, p[3] / 297); $("plPapHint").textContent = k < 0.8 ? t("pp_scalewarn").replace("{k}", Math.round(k * 100)) : ""; };
  papHint(); $("pl_paper").addEventListener("change", papHint);
  const VW = { iso: [33, 28], front: [0, 0], back: [180, 0], side: [90, 0], top: [0, 89] };
  $("plPapHint").insertAdjacentHTML("afterend", `<div class="grainbox" style="grid-column:span 2"><div class="gb-t">${esc(t("pp_3d"))}</div>
    <div class="pl-live" style="position:sticky;top:-1px;z-index:3;background:var(--card,#f8fafc);padding:4px 0 6px;margin-bottom:4px"><div class="lt" style="margin:2px 0 3px"><b>${esc(t("pp_live"))}</b></div>
      <img id="plThumb" alt="" draggable="false" style="display:none;margin:0 auto;width:100%;max-height:230px;object-fit:contain;border:1px solid #e4e7ec;border-radius:8px;background:#fff;cursor:grab;touch-action:none;user-select:none">
      <div class="hint" style="margin-top:3px">${esc(t("pp_live_hint"))}</div></div>
    <label class="chk"><input type="checkbox" id="pl_inset" checked><span>${esc(t("pp_inset"))}</span></label>
    <label class="chk"><input type="checkbox" id="pl_cust" checked><span>${esc(t("pp_cust"))}</span></label>
    <div class="row"><label class="f"><span class="lt">${esc(t("pp_pose"))}</span><select id="pl_pose">${["closed", "open", "flat", "part"].map(k => `<option value="${k}">${esc(t("pp_pose_" + k))}</option>`).join("")}</select></label>
      <label class="f" id="pl_pfw" style="display:none"><span class="lt">${esc(t("pp_fold"))}: <b id="pl_pfv">60</b>%</span><input type="range" id="pl_pf" min="0" max="100" step="1" value="60"></label></div>
    <div class="hint" style="margin:-2px 0 2px">${esc(t("pp_pose_note"))}</div>
    <div class="row"><label class="f"><span class="lt">${esc(t("pp_vw"))}</span><select id="pl_vw">${Object.keys(VW).map(k => `<option value="${k}">${esc(t("pp_" + (k === "iso" ? "iso" : k)))}</option>`).join("")}</select></label>
      <label class="f"><span class="lt">${esc(t("pp_az"))}: <b id="pl_azv">33</b>°</span><input type="range" id="pl_az" min="-180" max="180" step="1" value="33"></label>
      <label class="f"><span class="lt">${esc(t("pp_el"))}: <b id="pl_elv">28</b>°</span><input type="range" id="pl_el" min="0" max="89" step="1" value="28"></label></div>
</div>`);
  /* die specification: the fields the die maker prints on his own label (rule type/height, caliper, board, gripper…) */
  { const DK = ["cut", "crease", "half", "glue", "perfA", "perfB", "perfC", "precut", "caliper", "board", "gripper", "punch"];
    let sd = {}; try { sd = JSON.parse(localStorage.getItem("nestbox.diespec") || "{}"); } catch (e) { }
    const dd = state.designs.find(x => x && !x.shape), hasPerf = state.designs.some(x => x && x.die && x.die.groups.some(g => g.role === "perf" && !g.removed)), hasGrv = state.designs.some(x => x && x.grooves);
    const auto = { cut: "2 pt · 0.937", crease: "2 pt · 0.915", half: "n/a", glue: hasGrv ? "Zurcos de pegado" : "n/a", perfA: hasPerf ? "ver plano" : "n/a", perfB: "n/a", perfC: "n/a", precut: "n/a",
      caliper: dd ? Math.round(calMm(dd) / 0.0254) + " pt" : "", board: "18 mm Birch", gripper: ($("gripper") ? $("gripper").value : "") + " mm", punch: "n/a" };
    const KEEP = ["cut", "crease", "board"];   // the user's own rule heights / board survive between jobs; the rest follows the job
    $("pl_pose").closest(".grainbox").insertAdjacentHTML("afterend", `<div class="grainbox" style="grid-column:span 2"><div class="gb-t">${esc(t("pp_ds"))}</div>
      <label class="chk"><input type="checkbox" id="pl_ds_on" checked><span>${esc(t("pp_ds_on"))}</span></label>
      <div class="row" style="flex-wrap:wrap">${DK.map(k => `<label class="f" style="min-width:46%"><span class="lt">${esc(t("pp_ds_" + k))}</span><input id="pl_ds_${k}" value="${esc(KEEP.includes(k) && sd[k] ? sd[k] : auto[k])}" list="dl_ds_${k}"></label>`).join("")}</div>
      <datalist id="dl_ds_cut"><option value="2 pt · 0.937"><option value="3 pt · 0.937"><option value="2 pt · 0.918"></datalist><datalist id="dl_ds_crease"><option value="2 pt · 0.915"><option value="3 pt · 0.915"></datalist>
      <div class="hint">${esc(t("pp_ds_hint"))}</div></div>`);
    DK.forEach(k => $("pl_ds_" + k).addEventListener("change", () => { try { const o = JSON.parse(localStorage.getItem("nestbox.diespec") || "{}"); o[k] = $("pl_ds_" + k).value; localStorage.setItem("nestbox.diespec", JSON.stringify(o)); } catch (e) { } }));
    window.__plDK = DK; }
  const setAE = (a, e) => { $("pl_az").value = a; $("pl_el").value = e; $("pl_azv").textContent = Math.round(a); $("pl_elv").textContent = Math.round(e); };
  $("pl_vw").onchange = () => { const v = VW[$("pl_vw").value]; setAE(v[0], v[1]); plLive(); plSchedule(); };
  $("pl_pose").addEventListener("change", () => { $("pl_pfw").style.display = $("pl_pose").value === "part" ? "" : "none"; plLive(); });
  $("pl_pf").addEventListener("input", () => { $("pl_pfv").textContent = $("pl_pf").value; plLive(); });
  ["pl_az", "pl_el"].forEach(id => $(id).addEventListener("input", () => { $("pl_azv").textContent = $("pl_az").value; $("pl_elv").textContent = $("pl_el").value; plLive(); }));
  /* drag on the live image = orbit (azimuth / elevation) */
  { const th = $("plThumb"); let dr = null;
    th.addEventListener("pointerdown", e => { dr = { x: e.clientX, y: e.clientY, a: +$("pl_az").value, e: +$("pl_el").value }; th.setPointerCapture(e.pointerId); th.style.cursor = "grabbing"; });
    th.addEventListener("pointermove", e => { if (!dr) return; let a = dr.a - (e.clientX - dr.x) * 0.5, el = dr.e + (e.clientY - dr.y) * 0.4; a = ((a + 180) % 360 + 360) % 360 - 180; el = Math.max(0, Math.min(89, el)); setAE(a, el); plLive(); });
    const up = () => { if (!dr) return; dr = null; th.style.cursor = "grab"; plSchedule(); }; th.addEventListener("pointerup", up); th.addEventListener("pointercancel", up); }
  const hint = document.createElement("div"); hint.className = "hint"; hint.textContent = t("pp_auto") + (filled.includes("dims") ? " " + t("pp_dims_note") : ""); form.insertBefore(hint, form.children[1] || null);
  plZ = "fit";
  pv.querySelectorAll("[data-z]").forEach(b => b.onclick = () => { plZ = b.dataset.z; plShow(); });
  $("plBig").onclick = () => { const big = body.dataset.big !== "1"; body.dataset.big = big ? "1" : ""; form.style.display = big ? "none" : ""; body.style.gridTemplateColumns = big ? "1fr" : "minmax(360px,440px) 1fr"; $("plFrame").style.height = big ? "80vh" : "62vh"; $("plBig").textContent = big ? t("pp_back") : t("pp_full"); };
  /* the 3D controls redraw the live image at once; the PDF is rebuilt only when the change is released */
  const LIVE = new Set(["pl_az", "pl_el", "pl_pf"]);
  form.addEventListener("input", e => { if (!LIVE.has(e.target.id)) plSchedule(); else plStale(); }); form.addEventListener("change", () => plSchedule());
  plLive(); plSchedule(0);
};
let plTimer = null, plSeq = 0, plUrl = null, plZ = "fit";
function plShow() { if (plUrl) $("plFrame").src = plUrl + "#toolbar=1&navpanes=0&zoom=" + (plZ === "fit" ? "page-fit" : plZ); }
/* ---- off-screen renders of the closed box (three.js is loaded only when this is needed) ---- */
const PP3D = new Map();
function ppCrop(url) {
  return new Promise(res => {
    const im = new Image(); im.onload = () => {
      const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d"); g.drawImage(im, 0, 0);
      const d = g.getImageData(0, 0, c.width, c.height).data; let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
      for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) { const i = (y * c.width + x) * 4; if (d[i] < 244 || d[i + 1] < 244 || d[i + 2] < 244) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } }
      if (x1 <= x0 || y1 <= y0) { res(url.split(",")[1]); return; }
      const m = 14; x0 = Math.max(0, x0 - m); y0 = Math.max(0, y0 - m); x1 = Math.min(c.width, x1 + m); y1 = Math.min(c.height, y1 + m);
      const o = document.createElement("canvas"); o.width = x1 - x0; o.height = y1 - y0; o.getContext("2d").drawImage(c, x0, y0, o.width, o.height, 0, 0, o.width, o.height);
      res(o.toDataURL("image/jpeg", 0.9).split(",")[1]);
    }; im.onerror = () => res(null); im.src = url;
  });
}
async function ppImages(info) {
  const inset = !!($("pl_inset") && $("pl_inset").checked), cust = !!($("pl_cust") && $("pl_cust").checked);
  info.inset = inset; info.customer = cust; info.images = [];
  if (!inset && !cust) return;
  try {
    await loadFold3D(); Fold3D.init($("c3d"));
    const az = +$("pl_az").value, el = +$("pl_el").value, pose = $("pl_pose") ? $("pl_pose").value : "closed", views = [["main", az, el]]; if (cust) views.push(["front", 0, 0], ["side", 90, 0], ["top", 0, 89]);
    info.pose = pose === "part" ? (+$("pl_pf").value >= 99 ? "closed" : +$("pl_pf").value <= 1 ? "flat" : "part") : pose;
    for (let i = 0; i < state.designs.length; i++) {
      const d = state.designs[i]; if (!d || d.shape) continue; await ensureFold(i); if (!d.fold || !d.fold.panels || !d.fold.panels.length) continue;
      const sig = [d.die.id, d.foldKey, calMm(d), d.glueSide || "in"].join("|"); let set = false;
      const setM = () => { if (!set) { Fold3D.opt.orient = false; Fold3D.setModel(Object.assign({}, d.fold), { thickness: calMm(d), colour: false, grooves: false, glueGlow: false, glueSide: d.glueSide || "in" }, true); set = true; } };
      let pMain = 1; if (pose === "flat") pMain = 0; else if (pose === "part") pMain = +$("pl_pf").value / 100; else if (pose === "open") { setM(); pMain = Fold3D.openP(); }
      for (const [vk, a, e] of views) {
        const pv = vk === "main" ? pMain : 1, key = sig + "|" + vk + a + e + "|" + pv.toFixed(3); let img = PP3D.get(key);
        if (!img) {
          setM();
          const raw = Fold3D.capture({ az: a, el: e, w: 1000, h: 760, p: pv }); img = raw ? await ppCrop(raw) : null; if (img) { PP3D.set(key, img); if (PP3D.size > 40) PP3D.delete(PP3D.keys().next().value); }
        }
        if (img) info.images.push({ design: i, view: vk, data: img });
      }
    }
    if (state.tab === "3d") load3D(); Fold3D.liveStamp = "";
    const th = $("plThumb"), m0 = info.images.find(x => x.view === "main"); if (th && th.dataset.live !== "1") { th.style.display = m0 ? "" : "none"; if (m0) th.src = "data:image/jpeg;base64," + m0.data; }
  } catch (e) { info.images = []; info.inset = false; info.customer = false; try { toast(t("pp_3derr"), true); } catch (er) { } }
}
window.ppExtra = async info => { info.die_spec_on = !$("pl_ds_on") || $("pl_ds_on").checked; info.die_spec = {}; (window.__plDK || []).forEach(k => { const e = $("pl_ds_" + k); if (e) info.die_spec[k] = e.value; }); return ppImages(info); };
function plInfo() {
  const info = {}; PLF.forEach(([k]) => info[k] = ($("pl_" + k).value || "").trim()); info.notes = $("pl_notes").value; info.lang = $("pl_lang").value; info.paper = $("pl_paper") ? $("pl_paper").value : "a3"; info.pos_table = $("pl_postab") ? $("pl_postab").value : "same";
  info.die_spec_on = !$("pl_ds_on") || $("pl_ds_on").checked; info.die_spec = {}; (window.__plDK || []).forEach(k => { const e = $("pl_ds_" + k); if (e) info.die_spec[k] = e.value; });
  if (!info.client) info.client = "—"; if (!info.product) info.product = "—"; return info;
}
function plSchedule(ms) {
  clearTimeout(plTimer); plTimer = setTimeout(plPreview, ms === 0 ? 50 : 900);
  if (ms !== 0) plStale();
}
function plStale() { const st = $("plPvSt"), fr = $("plFrame"); if (st) st.textContent = "· " + t("pp_stale"); if (fr) fr.style.opacity = ".5"; }
/* ---- live 3D preview: same camera/pose as the PDF image, drawn straight away at low resolution (no PDF round trip) ---- */
let liveRaf = 0, liveSig = "", liveBusy = false, livePending = false;
function plPose() { const pose = $("pl_pose") ? $("pl_pose").value : "closed"; return pose === "flat" ? 0 : pose === "part" ? +$("pl_pf").value / 100 : 1; }
function plLive() {
  if (liveRaf) return; liveRaf = requestAnimationFrame(async () => {
    liveRaf = 0; if (liveBusy) { livePending = true; return; } liveBusy = true;
    try {
      const th = $("plThumb"); if (!th || !$("mPlan").classList.contains("on")) return;
      await loadFold3D(); Fold3D.init($("c3d"));
      let i = state.dieIdx; if (!state.designs[i] || state.designs[i].shape) i = state.designs.findIndex(d => d && !d.shape); if (i < 0) return;
      const d = state.designs[i]; await ensureFold(i); if (!d.fold || !d.fold.panels || !d.fold.panels.length) return;
      const sig = [d.die.id, d.foldKey, calMm(d), d.glueSide || "in"].join("|");
      if (sig !== liveSig || Fold3D.liveStamp !== liveSig) { Fold3D.opt.orient = false; Fold3D.setModel(Object.assign({}, d.fold), { thickness: calMm(d), colour: false, grooves: false, glueGlow: false, glueSide: d.glueSide || "in" }, true); liveSig = sig; Fold3D.liveStamp = sig; }
      const pose = $("pl_pose").value; let p = plPose(); if (pose === "open") p = Fold3D.openP();
      const raw = Fold3D.capture({ az: +$("pl_az").value, el: +$("pl_el").value, w: 560, h: 420, p });
      if (raw) { th.src = raw; th.style.display = ""; th.dataset.live = "1"; }
    } catch (e) { /* the PDF path reports 3D errors */ }
    finally { liveBusy = false; if (livePending) { livePending = false; plLive(); } }
  });
}
async function plPreview() {
  if (!$("mPlan").classList.contains("on") || !state.layout) return;
  const my = ++plSeq, st = $("plPvSt"); if (st) st.textContent = "· " + t("pp_loading");
  try {
    const inf = plInfo(); if (st) st.textContent = "· " + t("pp_3dwait"); await ppImages(inf); if (my !== plSeq) return; if (st) st.textContent = "· " + t("pp_loading");
    const r = await fetch(`/api/layouts/${state.layout.layout_id}/plan`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(inf) });
    if (!r.ok) throw new Error(r.status);
    const blob = await r.blob(); if (my !== plSeq) return;
    const old = plUrl; plUrl = URL.createObjectURL(blob); plShow(); if (old) setTimeout(() => URL.revokeObjectURL(old), 3000);
    if (st) st.textContent = ""; $("plFrame").style.opacity = "";
  } catch (e) { if (my === plSeq) { if (st) st.textContent = "· " + t("pp_err"); $("plFrame").style.opacity = ""; } }
}
$("plClose").addEventListener("click", () => { plSeq++; clearTimeout(plTimer); liveSig = ""; });
