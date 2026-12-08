/* Manual nesting (v0.9.4): move / rotate / copy / delete cartons on the sheet by hand, with exact collision,
   spacing and margin detection (the server checks the real geometry) and undo. Every change is stored as a new
   layout, so the exports, the verification and the die-maker drawing use the manual arrangement. */
const MN = { on: false, hist: [], flags: null, L: null, seq: 0, raw: {}, drag: null, t: 0, tc: 0 };
Object.assign(I18N.es, {
  mn_btn: "Acomodar a mano", mn_exit: "Terminar acomodo", mn_hint: "Arrastra una caja para moverla · flechas = 1 mm (Shift 10, Alt 0.1) · R gira 90° · D copia · Supr quita · Ctrl+Z deshace",
  mn_undo: "Deshacer", mn_rot: "Girar 90°", mn_dup: "Copiar", mn_del: "Quitar", mn_ok: "✔ Sin colisiones", mn_busy: "revisando…",
  mn_col: "colisión(es)", mn_out: "fuera del área útil", mn_tight: "con separación menor a la mínima", mn_blk: "en zona bloqueada",
  mn_off_plan: "El acomodo manual no está disponible en el plan de varios pliegos; cálculo por pliego individual sí.", mn_none: "Primero calcula el nesting.", mn_snap: "Imán", mn_nosel: "", mn_add: "Añadir caja:",
});
Object.assign(I18N.en, {
  mn_btn: "Arrange by hand", mn_exit: "Finish arranging", mn_hint: "Drag a carton to move it · arrows = 1 mm (Shift 10, Alt 0.1) · R rotates 90° · D copies · Del removes · Ctrl+Z undoes",
  mn_undo: "Undo", mn_rot: "Rotate 90°", mn_dup: "Copy", mn_del: "Remove", mn_ok: "✔ No collisions", mn_busy: "checking…",
  mn_col: "collision(s)", mn_out: "outside the usable area", mn_tight: "closer than the minimum spacing", mn_blk: "in a blocked zone",
  mn_off_plan: "Manual arrangement is not available in the multi-sheet plan; single-sheet results are.", mn_none: "Calculate the nesting first.", mn_snap: "Snap", mn_add: "Add carton:",
});
(function () {
  $("toolMeas").insertAdjacentHTML("afterend", `<button class="ib" id="mnBtn" style="display:none"></button>`);
  $("hintbar").parentNode.insertAdjacentHTML("beforeend", `<div class="ov" id="mnBar" style="left:12px;top:44px;pointer-events:auto;display:none;gap:5px;align-items:center;flex-wrap:wrap;max-width:620px;background:#fffe;border:1px solid var(--line);border-radius:12px;padding:5px 8px;font-size:12px"></div>`);
  const btn = $("mnBtn"), bar = $("mnBar"), svgEl = $("view");
  const L = () => state.layout, localIdx = p => (L().sepIdx !== undefined ? 0 : p.design);
  const sepFix = () => { if (L().sepIdx !== undefined) L().placements.forEach(p => { p.design = L().sepIdx; }); };
  const SNAP = { on: true };

  /* ---------- geometry helpers ---------- */
  function rawBox(di) {
    const d = state.designs[di]; if (!d || !d.die) return { x: 0, y: 0, w: 1, h: 1 };
    const key = d.die.id + "|" + d.die.groups.map(g => g.role).join(""); if (MN.raw[di] && MN.raw[di].k === key) return MN.raw[di].b;
    const NS = "http://www.w3.org/2000/svg", sv = document.createElementNS(NS, "svg"); document.body.appendChild(sv);
    const pth = document.createElementNS(NS, "path"); pth.setAttribute("d", d.die.groups.filter(g => g.role === "cut" || (g.role === "bleed" && d.use_bleed !== false)).map(g => g.d).join(" ")); sv.appendChild(pth);
    const q = pth.getBBox(), b = { x: q.x, y: q.y, w: q.width, h: q.height }; sv.remove(); MN.raw[di] = { k: key, b }; return b;
  }
  function bboxOf(p) {
    const r = rawBox(p.design), c = cs(p.rot), s = sn(p.rot);
    const pts = [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]].map(([x, y]) => [c * x - s * y + p.tx, s * x + c * y + p.ty]);
    return [Math.min(...pts.map(a => a[0])), Math.min(...pts.map(a => a[1])), Math.max(...pts.map(a => a[0])), Math.max(...pts.map(a => a[1]))];
  }
  const refresh = p => { p.bbox = bboxOf(p); };
  const spec_ = () => L().spec;

  /* ---------- talking to the server ---------- */
  function body(commit) { return JSON.stringify({ placements: L().placements.map(p => ({ design: localIdx(p), rot: p.rot, tx: p.tx, ty: p.ty })), commit }); }
  async function check(commit) {
    const my = ++MN.seq, lay = L(); if (!lay) return;
    try {
      const r = await api(`/api/layouts/${lay.layout_id}/edit`, { method: "POST", headers: { "Content-Type": "application/json" }, body: body(commit) });
      if (my !== MN.seq || L() !== lay) return;
      r.placements.forEach((q, i) => { const p = lay.placements[i]; if (p) { p.bbox = q.bbox; p.nn = q.nn; } });
      MN.flags = r;
      if (commit) { lay.layout_id = r.layout_id; lay.stats = r.stats; lay.notes = r.notes; lay.method = "manual"; try { if (window.afterNest) await afterNest(lay); renderResults(); setExports(); } catch (e) { /* ignore */ } }
    } catch (e) { if (my === MN.seq) toast(e.message, true); }
    paint(); try { renderInfo(); } catch (e) { /* ignore */ } render();
  }
  function soon(commit, ms) { clearTimeout(MN.t); MN.flags = commit ? MN.flags : MN.flags; MN.t = setTimeout(() => check(commit), ms); }

  /* ---------- history ---------- */
  const snap = () => JSON.stringify(L().placements.map(p => ({ design: p.design, rot: p.rot, tx: p.tx, ty: p.ty })));
  function push() { MN.hist.push(snap()); if (MN.hist.length > 100) MN.hist.shift(); }
  function undo() {
    if (!MN.on || !L() || !MN.hist.length) return;
    L().placements = JSON.parse(MN.hist.pop()).map(a => { const p = Object.assign({ bbox: [0, 0, 0, 0], nn: [] }, a); refresh(p); return p; });
    state.sel = -1; MN.flags = null; paint(); render(); soon(true, 0);
  }

  /* ---------- operations ---------- */
  const sel = () => (state.sel >= 0 ? L().placements[state.sel] : null);
  function centre(p) { const r = rawBox(p.design), c = cs(p.rot), s = sn(p.rot), x = r.x + r.w / 2, y = r.y + r.h / 2; return [c * x - s * y + p.tx, s * x + c * y + p.ty]; }
  function rotate(deg) {
    const p = sel(); if (!p) return; push();
    const C = centre(p), r = rawBox(p.design), x = r.x + r.w / 2, y = r.y + r.h / 2; p.rot = ((p.rot + deg) % 360 + 360) % 360;
    const c = cs(p.rot), s = sn(p.rot); p.tx = C[0] - (c * x - s * y); p.ty = C[1] - (s * x + c * y); refresh(p); afterEdit();
  }
  function dup() {
    const p = sel(); if (!p) return; push(); const sp = spec_(), g = Math.max(+$("gap").value || 0, 1), w = p.bbox[2] - p.bbox[0], h = p.bbox[3] - p.bbox[1];
    const q = Object.assign({}, p, { nn: [] });
    if (p.bbox[2] + g + w <= sp.ux1) q.tx += w + g; else if (p.bbox[3] + g + h <= sp.uy1) q.ty += h + g; else { q.tx += 12; q.ty += 12; }
    refresh(q); L().placements.push(q); state.sel = L().placements.length - 1; afterEdit();
  }
  function addPiece(k) {
    const lay = L(); if (!lay || lay.sepIdx !== undefined || !state.designs[k]) return; push();
    const r = rawBox(k), sp = spec_(), g = Math.max(+$("gap").value || 0, 1); let at = [sp.ux0, sp.uy0];
    search: for (let y = sp.uy0; y + r.h <= sp.uy1 + 1e-6; y += 5) for (let x = sp.ux0; x + r.w <= sp.ux1 + 1e-6; x += 5) {
      if (!lay.placements.some(q => q.bbox[0] < x + r.w + g && q.bbox[2] > x - g && q.bbox[1] < y + r.h + g && q.bbox[3] > y - g)) { at = [x, y]; break search; }
    }
    const q = { design: k, rot: 0, tx: at[0] - r.x, ty: at[1] - r.y, nn: [] }; refresh(q); lay.placements.push(q); state.sel = lay.placements.length - 1; afterEdit();
  }
  function del() { if (state.sel < 0) return; push(); L().placements.splice(state.sel, 1); state.sel = -1; afterEdit(); }
  function move(dx, dy, p) { p = p || sel(); if (!p) return; p.tx += dx; p.ty += dy; refresh(p); }
  function afterEdit() { sepFix(); state.remn = []; MN.flags = null; paint(); try { renderInfo(); } catch (e) { /* ignore */ } render(); soon(true, 250); }

  /* ---------- pointer: drag a carton ---------- */
  function snapMove(p, ox, oy, dx, dy, free) {
    let nx = ox + dx, ny = oy + dy; if (free || !SNAP.on) { p.tx = nx; p.ty = ny; return; }
    const b0 = p.bbox, w = b0[2] - b0[0], h = b0[3] - b0[1], sp = spec_(), g = Math.max(+$("gap").value || 0, 0), th = 7 / V().s;
    const cur = bboxOf(Object.assign({}, p, { tx: nx, ty: ny })); let sx = 0, sy = 0, bx = th, by = th;
    const tryX = (mine, target) => { const d = target - mine; if (Math.abs(d) < bx) { bx = Math.abs(d); sx = d; } };
    const tryY = (mine, target) => { const d = target - mine; if (Math.abs(d) < by) { by = Math.abs(d); sy = d; } };
    tryX(cur[0], sp.ux0); tryX(cur[2], sp.ux1); tryY(cur[1], sp.uy0); tryY(cur[3], sp.uy1);
    L().placements.forEach(q => { if (q === p) return; const o = q.bbox;
      tryX(cur[0], o[2] + g); tryX(cur[2], o[0] - g); tryX(cur[0], o[0]); tryX(cur[2], o[2]);
      tryY(cur[1], o[3] + g); tryY(cur[3], o[1] - g); tryY(cur[1], o[1]); tryY(cur[3], o[3]); });
    p.tx = nx + sx; p.ty = ny + sy;
  }
  svgEl.addEventListener("pointerdown", e => {
    if (!MN.on || state.tab !== "sheet" || !L() || e.button !== 0 || state.tool === "meas") return;
    const el = e.target.closest && e.target.closest("[data-i]"); if (!el) return;
    const i = +el.dataset.i, p = L().placements[i]; if (!p) return;
    e.stopImmediatePropagation(); svgEl.setPointerCapture(e.pointerId);
    state.sel = i; const r = gbr(svgEl);
    MN.drag = { i, wx: wx((e.clientX - r.left) / r.k), wy: wy((e.clientY - r.top) / r.k), ox: p.tx, oy: p.ty, moved: false, pid: e.pointerId };
    try { renderInfo(); } catch (er) { /* ignore */ } render();
  }, true);
  svgEl.addEventListener("pointermove", e => {
    const d = MN.drag; if (!d) return; e.stopImmediatePropagation();
    const r = gbr(svgEl), p = L().placements[d.i]; if (!p) return;
    const dx = wx((e.clientX - r.left) / r.k) - d.wx, dy = wy((e.clientY - r.top) / r.k) - d.wy;
    if (!d.moved && Math.hypot(dx, dy) * V().s < 3) return;
    if (!d.moved) { d.moved = true; push(); state.remn = []; }
    snapMove(p, d.ox, d.oy, dx, dy, e.altKey); refresh(p); state.cursor = [(e.clientX - r.left) / r.k, (e.clientY - r.top) / r.k];
    $("coords").textContent = `x ${wx((e.clientX - r.left) / r.k).toFixed(1)} · y ${wy((e.clientY - r.top) / r.k).toFixed(1)} mm`;
    scheduleRender(); clearTimeout(MN.tc); MN.tc = setTimeout(() => check(false), 90);
  }, true);
  svgEl.addEventListener("pointerup", e => {
    const d = MN.drag; if (!d) return; MN.drag = null; e.stopImmediatePropagation();
    if (d.moved) { MN.flags = null; paint(); try { renderInfo(); } catch (er) { /* ignore */ } render(); soon(true, 60); } else { try { renderInfo(); } catch (er) { /* ignore */ } render(); }
  }, true);

  /* ---------- keyboard ---------- */
  document.addEventListener("keydown", e => {
    if (!MN.on || state.tab !== "sheet" || !L() || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
    const k = e.key, mod = e.ctrlKey || e.metaKey;
    if (k === "Escape") { if (state.sel >= 0) { state.sel = -1; paint(); render(); } else leave(); return; }
    if (mod && k.toLowerCase() === "z") { e.preventDefault(); undo(); return; }
    if (mod || !sel()) return;
    const st = e.altKey ? 0.1 : e.shiftKey ? 10 : 1;
    if (k.startsWith("Arrow")) { e.preventDefault(); if (!MN.nudging) { push(); MN.nudging = true; } move({ ArrowLeft: -st, ArrowRight: st }[k] || 0, { ArrowUp: st, ArrowDown: -st }[k] || 0); afterEdit(); }
    else if (k === "r" || k === "R") { rotate(k === "R" ? -90 : 90); }
    else if (k === "d" || k === "D") { dup(); }
    else if (k === "Delete" || k === "Backspace") { e.preventDefault(); del(); }
  }, true);
  document.addEventListener("keyup", e => { if (e.key.startsWith("Arrow")) MN.nudging = false; });

  /* ---------- toolbar / status ---------- */
  function statusText() {
    const f = MN.flags; if (!f) return `<span style="color:#667085">${t("mn_busy")}</span>`;
    const bad = [];
    if (f.n_overlap) bad.push(`${f.n_overlap} ${t("mn_col")}`); if (f.n_outside) bad.push(`${f.n_outside} ${t("mn_out")}`);
    if (f.n_tight) bad.push(`${f.n_tight} ${t("mn_tight")}`); if (f.n_blocked) bad.push(`${f.n_blocked} ${t("mn_blk")}`);
    return bad.length ? `<b style="color:#d92d20">✕ ${bad.join(" · ")}</b>` : `<b style="color:#079455">${t("mn_ok")}</b>` + (f.min_gap != null ? ` <span style="color:#667085">min ${f.min_gap.toFixed(2)} mm</span>` : "");
  }
  function paint() {
    const ok = !!L() && state.tab === "sheet" && state.mode === "carton";
    btn.style.display = ok ? "" : "none"; btn.textContent = t(MN.on ? "mn_exit" : "mn_btn"); btn.classList.toggle("on", MN.on);
    const show = ok && MN.on; bar.style.display = show ? "flex" : "none"; if (!show) return;
    const p = sel(), foc = document.activeElement && bar.contains(document.activeElement);
    if (foc) { const st = bar.querySelector("#mnSt"); if (st) st.innerHTML = statusText(); return; }
    const b = p && p.bbox;
    bar.innerHTML = `<button class="btn sm pri" data-a="exit">${t("mn_exit")}</button><button class="btn sm" data-a="undo" ${MN.hist.length ? "" : "disabled"}>↶ ${t("mn_undo")}</button>
      <button class="btn sm" data-a="rot" ${p ? "" : "disabled"}>${t("mn_rot")}</button><button class="btn sm" data-a="dup" ${p ? "" : "disabled"}>${t("mn_dup")}</button><button class="btn sm" data-a="del" ${p ? "" : "disabled"}>🗑 ${t("mn_del")}</button>
      ${L().sepIdx === undefined && state.designs.length ? `<span style="color:#667085">${t("mn_add")}</span>` + state.designs.map((d, i) => `<button class="btn sm" data-add="${i}"><span class="sw" style="background:${COLORS[i % 6]}"></span>${LET[i]}</button>`).join("") : ""}
      <label class="chk" style="display:flex;gap:3px;align-items:center"><input type="checkbox" id="mnSnap" ${SNAP.on ? "checked" : ""}>${t("mn_snap")}</label>
      ${p ? `<span>X <input type="number" id="mnX" step="0.5" value="${b[0].toFixed(1)}" style="width:68px"> Y <input type="number" id="mnY" step="0.5" value="${b[1].toFixed(1)}" style="width:68px"> ${p.rot.toFixed(0)}°</span>` : ""}
      <span id="mnSt">${statusText()}</span><div style="flex-basis:100%;color:#667085">${t("mn_hint")}</div>`;
    bar.querySelectorAll("[data-a]").forEach(x => x.onclick = () => { ({ undo, exit: leave, rot: () => rotate(90), dup, del })[x.dataset.a](); });
    bar.querySelectorAll("[data-add]").forEach(x => x.onclick = () => addPiece(+x.dataset.add));
    const sn_ = bar.querySelector("#mnSnap"); if (sn_) sn_.onchange = () => { SNAP.on = sn_.checked; };
    const mv = () => { const q = sel(); if (!q) return; const nx = +bar.querySelector("#mnX").value, ny = +bar.querySelector("#mnY").value; push(); move(nx - q.bbox[0], ny - q.bbox[1], q); afterEdit(); };
    ["#mnX", "#mnY"].forEach(id => { const el = bar.querySelector(id); if (el) el.onchange = mv; });
  }
  /* start a layout by hand (no automatic nesting): the pieces are where the preview shows them */
  const mkReq = (designs, placements) => Object.assign({
    designs, sheet_w: num("sheet_w"), sheet_h: num("sheet_h"), gripper: num("gripper"), tail: num("tail"), left: num("left"), right: num("right"), bar: num("bar"), bar_edge: $("bar_edge").value,
    gap: num("gap"), sheet_grain: sheetGrainAxis(), rot_step: +$("rot_step").value, mode: $("mode").value, effort: "fast", center: false, resolution: 0, price_per_m2: num("price"), placements
  }, window.extraBody ? extraBody() : {});
  /* the server lost a layout (restart, serverless instance…): rebuild it from the placements the page already has */
  window.nbRebuildLayout = async function (lay) {
    const sep = lay.sepIdx !== undefined;
    const b = mkReq(sep ? [designBody(state.designs[lay.sepIdx])] : state.designs.map(designBody), lay.placements.map(p => ({ design: sep ? 0 : p.design, rot: p.rot, tx: p.tx, ty: p.ty })));
    const r = await fetch("/api/nest_manual", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
    if (!r.ok) throw new Error("rebuild " + r.status);
    const res = await r.json(); const old = lay.layout_id; lay.layout_id = res.layout_id; return [old, res.layout_id];
  };
  window.mnStart = async function () {
    if (state.busy || !state.designs.length) return;
    for (const d of state.designs) if (!d.die.groups.some(g => g.role === "cut")) { toast("“" + d.die.name + "”: " + t("no_cut"), true); return; }
    const sep = SM.sep && state.designs.length > 1;
    const mk = mkReq;
    const post = async b => api("/api/nest_manual", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(b) });
    try {
      let out = [], res;
      if (sep) {   /* every carton gets its own sheet, each one starting with one piece */
        for (let i = 0; i < state.designs.length; i++) {
          const it = previewItems(String(i))[0], b = mk([designBody(state.designs[i])], [{ design: 0, rot: 0, tx: it.x, ty: it.y }]), r = await post(b);
          r.spec = spec(); r.sgrain = b.sheet_grain; r.gap = b.gap; r.names = [state.designs[i].die.name]; r.sepIdx = i; r.method = "manual";
          const one = r.stats.designs[0] || {}; r.placements.forEach(pl => { pl.design = i; });
          r.outlines = state.designs.map((_, k) => k === i ? r.outlines[0] : ""); r.grooves = state.designs.map((_, k) => k === i ? (r.grooves || [])[0] || "" : "");
          r.stats.designs = state.designs.map((dd, k) => k === i ? Object.assign({}, one, { index: i, letter: LET[i] }) : { index: k, name: dd.die.name, letter: LET[k], count: 0, net_area_mm2: 0, bbox_mm: [0, 0], quantity: dd.quantity || 0 });
          out.push(r);
        }
        res = out[Math.min(+PV.sel || 0, out.length - 1)]; SM.list = out;
      } else {
        const items = previewItems(); if (!items.length) return;
        const b = mk(state.designs.map(designBody), items.map(it => ({ design: it.i, rot: 0, tx: it.x, ty: it.y })));
        res = await post(b); res.spec = spec(); res.sgrain = b.sheet_grain; res.gap = b.gap; res.names = state.designs.map(d => d.die.name); res.method = "manual"; SM.list = null;
      }
      state.plan = null; if (window.afterNest) await afterNest(res);
      state.layout = res; state.stale = false; state.sel = -1; snapCache.key = ""; state.views.sheet.init = false; $("stale").style.display = "none";
      renderResults(); renderInfo(); setExports(); setTab("sheet"); render(); MN.on = true; MN.hist = []; check(false); requestAnimationFrame(fit);
    } catch (e) { toast(e.message, true); }
  };
  function leave() { MN.on = false; MN.drag = null; state.sel = -1; MN.flags = null; paint(); try { renderInfo(); } catch (e) { /* ignore */ } render(); }
  window.mnLeave = leave;
  btn.onclick = () => {
    if (!L()) { toast(t("mn_none"), true); return; }
    if (L().designs_map) { toast(t("mn_off_plan"), true); return; }
    MN.on = !MN.on; if (MN.on) { MN.hist = []; MN.flags = null; MN.raw = {}; check(false); } else { state.sel = -1; }
    paint(); try { renderInfo(); } catch (e) { /* ignore */ } render();
  };

  /* ---------- overlay: paint the pieces that have a problem ---------- */
  const _render = render;
  render = function () {
    if (MN.L !== state.layout) {
      MN.L = state.layout; MN.hist = []; MN.flags = null; MN.raw = {}; if (!state.layout) MN.on = false;
      if (state.layout && MN.on) setTimeout(() => check(false), 0);
      if (state.layout && typeof SM !== "undefined" && SM.list && SM.list.includes(state.layout) && window.afterNest) setTimeout(() => afterNest(state.layout), 0);
    }
    const r = _render.apply(this, arguments); paint();
    if (MN.on && state.tab === "sheet" && state.layout && MN.flags && MN.flags.flags) {
      const Ly = state.layout; let w = "";
      MN.flags.flags.forEach((f, i) => {
        const p = Ly.placements[i]; if (!p || !Ly.outlines[p.design]) return;
        const bad = f.overlap.length || f.outside || f.blocked, tight = f.tight.length; if (!bad && !tight) return;
        w += `<path d="${Ly.outlines[p.design]}" transform="matrix(${cs(p.rot)} ${sn(p.rot)} ${-sn(p.rot)} ${cs(p.rot)} ${p.tx} ${p.ty})" fill="${bad ? "#f0443866" : "#f7900966"}" stroke="${bad ? "#d92d20" : "#dc6803"}" stroke-width="2.5" vector-effect="non-scaling-stroke" style="pointer-events:none"/>`;
      });
      if (w) gWorld.insertAdjacentHTML("beforeend", w);
    }
    return r;
  };
  const _setTab = setTab; setTab = function () { const r = _setTab.apply(this, arguments); paint(); return r; };
  paint();
})();
