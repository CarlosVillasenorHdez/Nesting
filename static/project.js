/* Guardar / abrir proyecto (v1): empaca el dibujo completo (geometría de cada diseño, roles de línea,
   sangrado, grano, cantidades…) en un solo archivo portátil, para retomarlo después — en esta misma
   computadora, en otra, o más adelante en una versión con más funciones. No depende de que el servidor
   siga teniendo el dieline: cada diseño lleva su propia geometría (igual que la recuperación automática
   de sesión en session.js, pero en un archivo que el usuario puede guardar y mandar). */
Object.assign(I18N.es, { x_save: "💾 Guardar proyecto", x_open: "📂 Abrir proyecto" });
Object.assign(I18N.en, { x_save: "💾 Save project", x_open: "📂 Open project" });
(function () {
  const es = () => (typeof lang !== "undefined" && lang === "es");
  const say = (m, err) => { try { toast(m, err); } catch (e) { /* ignore */ } };
  const OPT = ["box_id", "label", "caliperMm", "glueSide", "carton_grain", "rot_mode", "quantity", "max_up", "use_bleed", "glue_flap", "role_overrides", "grooves", "groove_pitch", "groove_angle", "groove_margin"];

  async function buildProject() {
    const out = [];
    for (const d of (state.designs || [])) {
      if (d.shape || !d.die) { try { out.push({ shape: true, d: JSON.parse(JSON.stringify(d, (k, v) => (k === "fold" || k === "foldKey") ? undefined : v)) }); } catch (e) { /* skip */ } continue; }
      const snap = await api(`/api/dielines/${d.die.id}/snapshot`);
      out.push({ snap, unit: d.die.unit, cleaned: !!d._cleaned, roles: window.NBRoles.rolesOf(d.die), opt: Object.fromEntries(OPT.map(k => [k, d[k]])) });
    }
    return { v: 1, app: "NestBox", savedAt: new Date().toISOString(), designs: out };
  }

  async function saveProject() {
    if (!(state.designs || []).length) { say(es() ? "Primero carga o dibuja algo." : "Load or draw something first.", true); return; }
    try {
      const proj = await buildProject();
      const blob = new Blob([JSON.stringify(proj)], { type: "application/json" });
      const name = "nestbox-proyecto-" + new Date().toISOString().slice(0, 10) + ".nestbox.json";
      if (typeof nbDownloadBlob === "function") nbDownloadBlob(blob, name);   // .exe de escritorio: ver lite.js
      else { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(a.href); }
      say(es() ? "Proyecto guardado." : "Project saved.");
    } catch (e) { say(es() ? "No se pudo guardar el proyecto." : "Could not save the project.", true); }
  }

  async function openProject(file) {
    let proj; try { proj = JSON.parse(await file.text()); } catch (e) { say(es() ? "Ese archivo no es un proyecto válido." : "That file is not a valid project.", true); return; }
    if (!proj || !Array.isArray(proj.designs) || !proj.designs.length) { say(es() ? "Ese archivo no es un proyecto válido." : "That file is not a valid project.", true); return; }
    if ((state.designs || []).length && !confirm(es() ? "Esto reemplaza el dibujo actual por el del proyecto. ¿Continuar?" : "This replaces the current drawing with the project's. Continue?")) return;
    const out = []; let lost = 0;
    for (const it of proj.designs) {
      if (it.shape) { out.push(Object.assign(it.d, { fold: null, foldKey: "" })); continue; }
      let die = null;
      try { die = await api("/api/dielines/restore", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(it.snap) }); } catch (e) { die = null; }
      if (!die) { lost++; continue; }
      window.NBRoles.keepRoles(die, it.roles); die.unit_guess = false;
      const d = Object.assign(mkDesign(die), it.opt || {}); d._cleaned = !!it.cleaned; out.push(d);
    }
    if (!out.length) { say(es() ? "No se pudo abrir ningún diseño del proyecto." : "Could not open any design from the project.", true); return; }
    state.designs = out; state.layout = null; state.sel = -1; state.stale = false; snapCache.key = ""; state.dieIdx = 0;
    state.views.die.init = false; state.views.sheet.init = false;
    renderDesigns(); renderDSel(); renderResults(); renderInfo(); updateGoHint(); setTab(state.tab); setExports();
    out.forEach((_, i) => ensureFold(i));
    say((es() ? "Proyecto abierto: " : "Project opened: ") + out.length + (es() ? " diseño(s)" : " design(s)") + (lost ? (es() ? ` (${lost} no se pudo recuperar)` : ` (${lost} could not be recovered)`) : ""), !!lost);
  }

  const b = $("xSave"); if (b) b.onclick = saveProject;
  const inp = $("xOpenFile"); if (inp) inp.onchange = () => { if (inp.files[0]) openProject(inp.files[0]); inp.value = ""; };
  window.NBProject = { saveProject, openProject };
})();
