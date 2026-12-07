/* Sheet preview before nesting: choose which design(s) to look at (A, B … or all together on the sheet). */
const PV = { sel: "all" };
Object.assign(I18N.es, { pv_all: "Todas", pv_lbl: "Ver en el pliego", pv_man: "✋ Acomodar a mano", pv_lbl_sep: "Pliego de la caja" });
Object.assign(I18N.en, { pv_all: "All", pv_lbl: "Show on sheet", pv_man: "✋ Arrange by hand", pv_lbl_sep: "Sheet of carton" });
function previewBox() {
  let b = null;
  previewItems().forEach(it => { const q = dieBBox(state.designs[it.i], ["cut", "bleed"]) || dieBBox(state.designs[it.i], null); if (!q) return;
    const r = [q[0] + it.x, q[1] + it.y, q[2] + it.x, q[3] + it.y]; b = b ? [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[2]), Math.max(b[3], r[3])] : r; });
  return b;
}
function previewItems(sel) {
  const s = SP(), n = state.designs.length, out = [];
  sel = sel === undefined ? PV.sel : sel;
  const sep = typeof SM !== "undefined" && SM.sep && n > 1;      // one sheet per carton: "all together" makes no sense
  const idx = sel === "all" && !sep ? state.designs.map((_, i) => i) : [Math.min(+(sel === "all" ? 0 : sel) || 0, n - 1)];
  let x = s.ux0, y = s.uy0, rowH = 0; const gap = 10;
  idx.forEach(i => {
    const d = state.designs[i]; if (!d || !d.die) return;
    const b = dieBBox(d, ["cut", "bleed"]) || dieBBox(d, null); if (!b) return;
    const w = b[2] - b[0], h = b[3] - b[1];
    if (x > s.ux0 && x + w > s.ux1) { x = s.ux0; y += rowH + gap; rowH = 0; }
    out.push({ i, x: x - (idx.length > 1 ? b[0] : 0), y: y - (idx.length > 1 ? b[1] : 0) });
    x += w + gap; rowH = Math.max(rowH, h);
  });
  return out;
}
(function () {
  const host = document.getElementById("hintbar").parentNode;
  host.insertAdjacentHTML("beforeend", `<div class="ov" id="pvBar" style="left:12px;top:44px;pointer-events:auto;display:none"></div>`);
  const bar = document.getElementById("pvBar");
  function paint() {
    const n = state.designs.length, show = n >= 1 && state.tab === "sheet" && !state.layout;
    bar.style.display = show ? "flex" : "none"; if (!show) return;
    if (PV.sel !== "all" && +PV.sel >= n) PV.sel = "all";
    const sep = SM.sep && n > 1; if (sep && PV.sel === "all") PV.sel = "0";
    const key = n + "|" + PV.sel + "|" + lang + "|" + sep; if (bar.dataset.k === key) return; bar.dataset.k = key;
    bar.style.cssText += ";gap:4px;align-items:center;background:#fffe;border:1px solid var(--line);border-radius:12px;padding:3px 6px;font-size:12px";
    bar.innerHTML = `<span style="color:#667085">${t(sep ? "pv_lbl_sep" : "pv_lbl")}</span>` +
      state.designs.map((d, i) => `<button class="btn sm ${String(PV.sel) === String(i) ? "pri" : ""}" data-pv="${i}"><span class="sw" style="background:${COLORS[i % 6]}"></span>${LET[i]}</button>`).join("") +
      (sep ? "" : `<button class="btn sm ${PV.sel === "all" ? "pri" : ""}" data-pv="all">${t("pv_all")}</button>`) + `<button class="btn sm" data-pvm="1" style="margin-left:6px">${t("pv_man")}</button>`;
    bar.querySelectorAll("[data-pv]").forEach(b => b.onclick = () => { PV.sel = b.dataset.pv; bar.dataset.k = ""; const bx = previewBox(); if (bx) { fitBox(bx, 150); V().fitted = false; } render(); });
    const m = bar.querySelector("[data-pvm]"); if (m) m.onclick = () => window.mnStart && window.mnStart();
  }
  /* switching "Combine on one sheet" / "One sheet per carton" re-fits the preview */
  let lastSep = false;
  window.pvRefresh = function () {
    const n = state.designs.length, sep = !!(SM.sep && n > 1), changed = sep !== lastSep; lastSep = sep;
    if (!changed) return;                       // paintSM also runs on every designs refresh: only react to a real mode switch
    PV.sel = sep ? (PV.sel === "all" ? "0" : PV.sel) : "all"; bar.dataset.k = "";
    if (!state.layout && state.tab === "sheet") { const bx = previewBox(); if (bx) { fitBox(bx, 150); V().fitted = false; } }
    render();
  };
  const _paintSM = paintSM; paintSM = function () { const r = _paintSM.apply(this, arguments); if (window.pvRefresh) pvRefresh(); return r; };
  const _setTab = setTab; setTab = function () { const r = _setTab.apply(this, arguments); paint(); return r; };   // the bar belongs to the Sheet tab only
  const _r = render; render = function () { const r = _r.apply(this, arguments); paint(); return r; };
  render();
})();
