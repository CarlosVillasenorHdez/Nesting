/* Sheet preview before nesting: choose which design(s) to look at (A, B … or all together on the sheet). */
const PV = { sel: "all" };
Object.assign(I18N.es, { pv_all: "Todas", pv_lbl: "Ver en el pliego" });
Object.assign(I18N.en, { pv_all: "All", pv_lbl: "Show on sheet" });
function previewItems() {
  const s = SP(), n = state.designs.length, out = [];
  const idx = PV.sel === "all" ? state.designs.map((_, i) => i) : [Math.min(+PV.sel || 0, n - 1)];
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
    const n = state.designs.length, show = n > 1 && state.tab === "sheet" && !state.layout;
    bar.style.display = show ? "flex" : "none"; if (!show) return;
    if (PV.sel !== "all" && +PV.sel >= n) PV.sel = "all";
    const key = n + "|" + PV.sel + "|" + lang; if (bar.dataset.k === key) return; bar.dataset.k = key;
    bar.style.cssText += ";gap:4px;align-items:center;background:#fffe;border:1px solid var(--line);border-radius:12px;padding:3px 6px;font-size:12px";
    bar.innerHTML = `<span style="color:#667085">${t("pv_lbl")}</span>` +
      state.designs.map((d, i) => `<button class="btn sm ${String(PV.sel) === String(i) ? "pri" : ""}" data-pv="${i}"><span class="sw" style="background:${COLORS[i % 6]}"></span>${LET[i]}</button>`).join("") +
      `<button class="btn sm ${PV.sel === "all" ? "pri" : ""}" data-pv="all">${t("pv_all")}</button>`;
    bar.querySelectorAll("[data-pv]").forEach(b => b.onclick = () => { PV.sel = b.dataset.pv; bar.dataset.k = ""; state.views.sheet.init = false; render(); });
  }
  const _r = render; render = function () { const r = _r.apply(this, arguments); paint(); return r; };
  render();
})();
