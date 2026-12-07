/* Plano para suajero: campos prellenados con los datos del archivo + vista previa en vivo del PDF antes de generarlo. */
Object.assign(I18N.es, { pp_prev: "Vista previa del plano", pp_loading: "Actualizando vista previa…", pp_err: "No se pudo generar la vista previa", pp_auto: "Prellenado con los datos del archivo; edítalo si hace falta.", pp_dims_note: "Medidas estimadas del suaje cerrado (sin solapas de pegado, polvo ni lengüeta)." });
Object.assign(I18N.en, { pp_prev: "Drawing preview", pp_loading: "Updating preview…", pp_err: "Could not build the preview", pp_auto: "Pre-filled from the file data; edit if needed.", pp_dims_note: "Estimated closed size from the dieline (without glue, dust and tuck flaps)." });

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
  pv.innerHTML = `<div class="lt" style="font-weight:600;margin-bottom:4px">${esc(t("pp_prev"))} <span id="plPvSt" class="hint" style="font-weight:400"></span></div><iframe id="plFrame" title="preview" style="width:100%;height:62vh;min-height:480px;border:1px solid var(--line,#d0d5dd);border-radius:8px;background:#f2f4f7"></iframe>`;
  body.appendChild(pv);
  $("mPlan").firstElementChild.style.width = "min(1280px,100%)";
  const hint = document.createElement("div"); hint.className = "hint"; hint.textContent = t("pp_auto") + (filled.includes("dims") ? " " + t("pp_dims_note") : ""); form.insertBefore(hint, form.children[1] || null);
  form.addEventListener("input", plSchedule); form.addEventListener("change", plSchedule);
  plSchedule(0);
};
let plTimer = null, plSeq = 0, plUrl = null;
function plInfo() {
  const info = {}; PLF.forEach(([k]) => info[k] = ($("pl_" + k).value || "").trim()); info.notes = $("pl_notes").value; info.lang = $("pl_lang").value;
  if (!info.client) info.client = "—"; if (!info.product) info.product = "—"; return info;
}
function plSchedule(ms) { clearTimeout(plTimer); plTimer = setTimeout(plPreview, ms === 0 ? 50 : 900); }
async function plPreview() {
  if (!$("mPlan").classList.contains("on") || !state.layout) return;
  const my = ++plSeq, st = $("plPvSt"); if (st) st.textContent = "· " + t("pp_loading");
  try {
    const r = await fetch(`/api/layouts/${state.layout.layout_id}/plan`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(plInfo()) });
    if (!r.ok) throw new Error(r.status);
    const blob = await r.blob(); if (my !== plSeq) return;
    const old = plUrl; plUrl = URL.createObjectURL(blob); $("plFrame").src = plUrl + "#toolbar=0&navpanes=0&view=Fit"; if (old) setTimeout(() => URL.revokeObjectURL(old), 3000);
    if (st) st.textContent = "";
  } catch (e) { if (my === plSeq && st) st.textContent = "· " + t("pp_err"); }
}
$("plClose").addEventListener("click", () => { plSeq++; clearTimeout(plTimer); });
