/* Session safety net (v0.9.1)
   1. The open work (designs, roles, units, grain, quantities) is saved in the browser and restored after a reload.
   2. The original files are kept in IndexedDB, so if the server ever loses a dieline it is re-created automatically —
      with the same units and clean-up — and the failed request is repeated. The engineer never re-uploads anything.
   3. Covers every fetch (api(), plain fetch, exports done with fetch). */
(function () {
  const KEY = "nestbox.session.v1", _fetch = window.fetch.bind(window);
  const es = () => (typeof lang !== "undefined" && lang === "es");
  const say = (m, err) => { try { toast(m, err); } catch (e) { /* ignore */ } };

  /* ---------- IndexedDB file store ---------- */
  const IDB = {
    db: null,
    open() {
      if (this.db) return this.db;
      this.db = new Promise(res => {
        try {
          const rq = indexedDB.open("nestbox", 1);
          rq.onupgradeneeded = () => rq.result.createObjectStore("files");
          rq.onsuccess = () => res(rq.result); rq.onerror = () => res(null);
        } catch (e) { res(null); }
      });
      return this.db;
    },
    async put(id, file) {
      const db = await this.open(); if (!db) return;
      await new Promise(r => { try { const tx = db.transaction("files", "readwrite"); tx.objectStore("files").put({ name: file.name, type: file.type, blob: file, t: Date.now() }, id); tx.oncomplete = tx.onerror = tx.onabort = () => r(); } catch (e) { r(); } });
    },
    async get(id) {
      const db = await this.open(); if (!db) return null;
      return new Promise(r => { try { const q = db.transaction("files").objectStore("files").get(id); q.onsuccess = () => { const v = q.result; r(v ? new File([v.blob], v.name, { type: v.type }) : null); }; q.onerror = () => r(null); } catch (e) { r(null); } });
    },
    async putRaw(key, obj) {
      const db = await this.open(); if (!db) return;
      await new Promise(r => { try { const tx = db.transaction("files", "readwrite"); tx.objectStore("files").put({ snap: obj, t: Date.now() }, key); tx.oncomplete = tx.onerror = tx.onabort = () => r(); } catch (e) { r(); } });
    },
    async getRaw(key) {
      const db = await this.open(); if (!db) return null;
      return new Promise(r => { try { const q = db.transaction("files").objectStore("files").get(key); q.onsuccess = () => r(q.result && q.result.snap || null); q.onerror = () => r(null); } catch (e) { r(null); } });
    },
    async prune(keep = 80) {
      const db = await this.open(); if (!db) return;
      try { const tx = db.transaction("files", "readwrite"), st = tx.objectStore("files"), all = []; st.openCursor().onsuccess = e => { const c = e.target.result; if (c) { all.push([c.key, c.value.t || 0]); c.continue(); } else { all.sort((a, b) => b[1] - a[1]).slice(keep).forEach(([k]) => st.delete(k)); } }; } catch (e) { /* ignore */ }
    },
  };
  const files = () => (window.NB_FILES = window.NB_FILES || {});

  /* ---------- helpers ---------- */
  async function jget(url) { const r = await _fetch(url); if (!r.ok) throw new Error(r.status); return r.json(); }
  async function jpost(url, body) { const r = await _fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body || {}) }); if (!r.ok) throw new Error(r.status); return r.json(); }
  const rolesOf = die => Object.fromEntries((die.groups || []).map(g => [g.key, g.removed ? "removed" : g.role]));
  const keepRoles = (nd, roles) => { (nd.groups || []).forEach(g => { const r = roles && roles[g.key]; if (r === "removed") { g.role = "ignore"; g.removed = true; } else if (r) g.role = r; }); return nd; };
  window.NBRoles = { rolesOf, keepRoles };   // shared: every place that rebuilds a dieline keeps the user's line roles AND deleted lines

  /* Full geometry snapshot of every dieline on screen, kept in the browser (IndexedDB). It is what makes recovery definitive:
     the server gets the dieline back under the SAME id even for catalogue / designer / edited designs that have no original file. */
  const snapped = new Set();
  async function saveSnap(id) { try { const sn = await jget(`/api/dielines/${id}/snapshot`); await IDB.putRaw("snap:" + id, sn); snapped.add(id); } catch (e) { /* retry next tick */ } }
  async function restoreSnap(id) {
    const sn = await IDB.getRaw("snap:" + id); if (!sn) return null;
    try { const r = await _fetch("/api/dielines/restore", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(sn) }); return r.ok ? await r.json() : null; } catch (e) { return null; }
  }

  /* re-create a dieline on the server from its original file, replaying the unit and the clean-up */
  async function rebuildDie(f, unit, cleaned) {
    const fd = new FormData(); fd.append("file", f);
    const r = await _fetch("/api/upload", { method: "POST", body: fd }); if (!r.ok) throw new Error("upload " + r.status);
    let nd = await r.json();
    if (unit && unit !== "custom" && nd.unit !== unit) { nd = await jpost(`/api/dielines/${nd.id}/units`, { unit }); nd.unit_guess = false; }
    if (cleaned) { const c = await jpost(`/api/dielines/${nd.id}/clean`); nd = c.dieline; nd.unit_guess = false; }
    files()[nd.id] = f; IDB.put(nd.id, f);
    return nd;
  }

  /* ---------- self-healing ---------- */
  let healing = null;
  function heal(force) {
    if (healing) return healing;
    healing = (async () => {
      const map = {};
      for (const d of (state.designs || [])) {
        if (!d.die || !d.die.id || d.shape || map[d.die.id]) continue;
        const id = d.die.id;
        if (!force) { try { await jget("/api/dielines/" + id); continue; } catch (e) { /* lost: rebuild below */ } }
        const sn = await restoreSnap(id);
        if (sn) { keepRoles(sn, rolesOf(d.die)); sn.unit_guess = false; d.die = sn; d.fold = null; d.foldKey = ""; map[id] = id; continue; }
        const f = files()[id] || await IDB.get(id); if (!f) continue;
        try {
          const nd = keepRoles(await rebuildDie(f, d.die.unit, d._cleaned), rolesOf(d.die));
          d.die = nd; d.fold = null; d.foldKey = ""; map[id] = nd.id;
        } catch (e) { /* leave it */ }
      }
      if (Object.keys(map).length) {
        try { snapCache.key = ""; renderDesigns(); renderDSel(); renderInfo(); setExports(); render(); state.designs.forEach((_, i) => ensureFold(i)); } catch (e) { /* ignore */ }
        say(es() ? "El suaje se restauró automáticamente; no hace falta volver a cargarlo." : "The dieline was restored automatically; no need to upload it again.");
      }
      return map;
    })().finally(() => { healing = null; });
    return healing;
  }
  window.NBS = { heal, IDB };

  /* layouts the server no longer has are rebuilt from the placements shown on screen */
  const layoutsOnScreen = () => [state.layout, ...((typeof SM !== "undefined" && SM.list) || [])].filter(Boolean);
  async function healLayout(id) {
    const lay = layoutsOnScreen().find(l => l.layout_id === id); if (!lay || lay.designs_map || !window.nbRebuildLayout) return null;
    try { await heal(); return await window.nbRebuildLayout(lay); } catch (e) { return null; }
  }
  window.NBS.healLayout = healLayout;
  window.fetch = async function (input, init) {
    const res = await _fetch(input, init);
    if (res.status !== 404 || typeof input !== "string") return res;
    let txt = ""; try { txt = await res.clone().text(); } catch (e) { /* ignore */ }
    if (/Layout not found/i.test(txt)) {
      const m = /\/api\/layouts\/([0-9a-f]+)/.exec(input); if (!m) return res;
      const r = await healLayout(m[1]); if (!r) return res;
      let body = init && init.body; if (typeof body === "string") body = body.split(r[0]).join(r[1]);
      try { setExports(); } catch (e) { /* ignore */ }
      return _fetch(input.split(r[0]).join(r[1]), Object.assign({}, init || {}, body === undefined ? {} : { body }));
    }
    if (!/Dieline not found/i.test(txt)) return res;
    /* Another request may have restored the dieline a moment ago, or the host may serve us from an instance that does not have it
       yet (serverless): restore + replay, up to three times, before giving up. */
    let url = input, body = init && init.body, map = await heal(), r2;
    for (let k = 0; k < 3; k++) {
      Object.keys(map).forEach(id => { if (map[id] !== id) { url = url.split(id).join(map[id]); if (typeof body === "string") body = body.split(id).join(map[id]); } });
      r2 = await _fetch(url, Object.assign({}, init || {}, body === undefined ? {} : { body }));
      if (r2.status !== 404) return r2;
      let t2 = ""; try { t2 = await r2.clone().text(); } catch (e) { /* ignore */ }
      if (!/Dieline not found/i.test(t2)) return r2;
      map = await heal(true); if (!Object.keys(map).length) return r2;
    }
    return r2;
  };
  /* What is drawn must be what the server nested. If a drawn dieline does not match the server's geometry (stale units,
     another tab changed it, restored copy…), reload it from the server before the layout is painted. */
  async function syncDrawing(r, body) {
    let idx = null; try { const ids = (JSON.parse(body).designs || []).map(x => x.dieline_id); idx = ids.map(id => state.designs.findIndex(d => d.die && d.die.id === id)); } catch (e) { /* ignore */ }
    const gi = k => (idx && idx[k] !== undefined ? idx[k] : k);
    const NS = "http://www.w3.org/2000/svg", sv = document.createElementNS(NS, "svg"); document.body.appendChild(sv);
    const bb = dd => { const p = document.createElementNS(NS, "path"); p.setAttribute("d", dd); sv.appendChild(p); const b = p.getBBox(); sv.removeChild(p); return b; };
    let bad = new Set();
    try {
      const raw = state.designs.map(d => d.die && !d.shape ? bb(d.die.groups.filter(g => g.role === "cut" || (g.role === "bleed" && d.use_bleed !== false)).map(g => g.d).join(" ")) : null);
      r.placements.forEach(p => {
        const q = raw[gi(p.design)]; if (!q || !p.bbox || Math.abs(p.rot % 90) > 0.01) return;
        const c = Math.cos(p.rot * Math.PI / 180), s = Math.sin(p.rot * Math.PI / 180);
        const pts = [[q.x, q.y], [q.x + q.width, q.y], [q.x, q.y + q.height], [q.x + q.width, q.y + q.height]].map(([x, y]) => [c * x - s * y + p.tx, s * x + c * y + p.ty]);
        const e = Math.max(Math.abs(Math.min(...pts.map(a => a[0])) - p.bbox[0]), Math.abs(Math.min(...pts.map(a => a[1])) - p.bbox[1]), Math.abs(Math.max(...pts.map(a => a[0])) - p.bbox[2]), Math.abs(Math.max(...pts.map(a => a[1])) - p.bbox[3]));
        if (e > 0.6) bad.add(gi(p.design));
      });
    } finally { sv.remove(); }
    for (const i of bad) {
      const d = state.designs[i]; if (!d || !d.die) continue;
      try { const nd = keepRoles(await jget("/api/dielines/" + d.die.id), rolesOf(d.die)); nd.unit_guess = d.die.unit_guess; d.die = nd; d.fold = null; d.foldKey = ""; } catch (e) { /* ignore */ }
    }
    if (bad.size) { try { renderDesigns(); } catch (e) { /* ignore */ } }
  }

  /* the cleaning of stray lines is a change the server remembers: note it so it can be replayed */
  const _api0 = api;
  api = async function (url, opt) {
    const r = await _api0(url, opt);
    if (url === "/api/nest" && r && r.placements) { try { await syncDrawing(r, opt && opt.body); } catch (e) { /* never block the result */ } }
    const mu = /^\/api\/dielines\/([0-9a-f]+)\/(units|clean)$/.exec(url || ""); if (mu) { snapped.delete(mu[1]); }
    const m = /^\/api\/dielines\/([0-9a-f]+)\/clean$/.exec(url || "");
    if (m) (state.designs || []).forEach(d => { if (d.die && d.die.id === r.dieline.id) d._cleaned = true; });
    return r;
  };

  /* exports are plain links: check the layout still exists (and rebuild it) before the browser navigates */
  document.addEventListener("click", async e => {
    const a = e.target.closest && e.target.closest('a[href^="/api/layouts/"]'); if (!a || a.classList.contains("dis") || a.dataset.nb) return;
    const m = /^\/api\/layouts\/([0-9a-f]+)\//.exec(a.getAttribute("href")); if (!m) return;
    e.preventDefault(); e.stopImmediatePropagation(); let href = a.getAttribute("href");
    const r = await _fetch(`/api/layouts/${m[1]}/exists`);
    if (!r.ok) { const h = await healLayout(m[1]); if (!h) { say(es() ? "El nesting ya no está en el servidor: vuelve a calcular." : "The nesting is no longer on the server: calculate again.", true); return; } href = href.split(h[0]).join(h[1]); try { setExports(); } catch (er) { /* ignore */ } }
    /* NestBox Lite (.exe de escritorio, pywebview): este listener intercepta el clic ANTES que
       cualquier otro (stopImmediatePropagation arriba), así que si no se redirige aquí al puente
       nativo, el <a> cae al click-por-anchor normal de abajo, que en pywebview/edgechromium no
       muestra diálogo de "Guardar como" — el clic no hace nada visible. */
    if (typeof nbDownloadUrl === "function" && window.pywebview && window.pywebview.api && window.pywebview.api.save_export) {
      const ext = (/\/export\/([a-z0-9]+)(?:[/?]|$)/.exec(href) || [, "pdf"])[1];
      const names = { pdf: "nestbox-produccion.pdf", dxf: "nestbox.dxf", svg: "nestbox.svg", csv: "nestbox-reporte.csv" };
      nbDownloadUrl(href, names[ext] || ("nestbox." + ext));
      return;
    }
    const tmp = document.createElement("a"); tmp.dataset.nb = "1"; tmp.href = href; if (a.hasAttribute("download")) tmp.download = a.getAttribute("download"); if (a.target) tmp.target = a.target; document.body.appendChild(tmp); tmp.click(); tmp.remove();
  }, true);

  /* ---------- save / restore the session ---------- */
  const OPT = ["box_id", "label", "caliperMm", "glueSide", "carton_grain", "rot_mode", "quantity", "max_up", "use_bleed", "glue_flap", "role_overrides", "grooves", "groove_pitch", "groove_angle", "groove_margin"];
  function snap() {
    return (state.designs || []).map(d => {
      if (d.shape || !d.die) { try { return { shape: true, d: JSON.parse(JSON.stringify(d, (k, v) => (k === "fold" || k === "foldKey") ? undefined : v)) }; } catch (e) { return null; } }
      return { id: d.die.id, unit: d.die.unit, cleaned: !!d._cleaned, roles: rolesOf(d.die), opt: Object.fromEntries(OPT.map(k => [k, d[k]])) };
    }).filter(Boolean);
  }
  let ready = false, last = "";
  setInterval(() => {
    if (!ready || document.hidden) return;
    try {
      const j = JSON.stringify(snap()); if (j !== last) { last = j; localStorage.setItem(KEY, j); }
      const f = files(); let n = 0;
      Object.keys(f).forEach(id => { if (!f[id]._saved) { f[id]._saved = 1; IDB.put(id, f[id]); n++; } });
      if (n) IDB.prune();
      (state.designs || []).forEach(d => { const id = d.die && d.die.id; if (id && !d.shape && !snapped.has(id)) { snapped.add(id); saveSnap(id).then(() => IDB.prune()); } });
    } catch (e) { /* ignore */ }
  }, 1200);

  async function restore() {
    let s = []; try { s = JSON.parse(localStorage.getItem(KEY) || "[]") || []; } catch (e) { s = []; }
    if (!s.length || (state.designs && state.designs.length)) { ready = true; return; }
    const out = []; let lost = 0;
    for (const it of s) {
      if (it.shape) { out.push(Object.assign(it.d, { fold: null, foldKey: "" })); continue; }
      let die = null;
      try { die = await jget("/api/dielines/" + it.id); } catch (e) { /* maybe lost */ }
      if (!die) { die = await restoreSnap(it.id); }
      if (!die) { const f = await IDB.get(it.id); if (f) { try { die = await rebuildDie(f, it.unit, it.cleaned); } catch (e) { die = null; } } }
      if (!die) { lost++; continue; }
      keepRoles(die, it.roles); die.unit_guess = false;
      const d = Object.assign(mkDesign(die), it.opt || {}); d._cleaned = !!it.cleaned; out.push(d);
    }
    if (state.designs && state.designs.length) { ready = true; return; }   // the user already added something meanwhile
    if (out.length) {
      state.designs = out; state.layout = null; state.sel = -1; state.stale = false; snapCache.key = ""; state.dieIdx = 0;
      state.views.die.init = false; state.views.sheet.init = false;
      try { renderDesigns(); renderDSel(); renderResults(); renderInfo(); updateGoHint(); setTab(state.tab); setExports(); out.forEach((_, i) => ensureFold(i)); } catch (e) { /* ignore */ }
      say((es() ? "Sesión restaurada: " : "Session restored: ") + out.length + (es() ? " suaje(s)" : " dieline(s)") + (lost ? (es() ? ` (${lost} no se pudo recuperar)` : ` (${lost} could not be recovered)`) : ""), !!lost);
    } else if (lost) say(es() ? "No se pudo recuperar el suaje anterior; cárgalo de nuevo una sola vez." : "The previous dieline could not be recovered; upload it once more.", true);
    ready = true;
  }
  setTimeout(() => { restore().catch(() => { ready = true; }); }, 300);
})();
