/* v0.8.10 — adapt the UI to the screen (auto scale + manual A−/A+) and a resizable results panel */
(function () {
  const KEY = "nb_uiscale", RK = "nb_resh", root = document.documentElement;
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const L = () => (typeof state !== "undefined" && state.lang) || document.documentElement.lang || "es";
  /* ---------- UI scale ---------- */
  function autoScale() { const w = window.screen && window.screen.width ? Math.max(window.innerWidth, 0) : window.innerWidth; return clamp(Math.round(w / 1920 * 20) / 20, 1, 2); }
  function mode() { const v = ls.get(KEY); return v === null || v === "auto" ? "auto" : parseFloat(v) || "auto"; }
  function apply() { const m = mode(); let s = m === "auto" ? autoScale() : m; root.style.zoom = s === 1 ? "" : String(s); root.dataset.uiscale = s; const b = document.getElementById("uiAuto"); if (b) b.textContent = m === "auto" ? "Auto " + Math.round(s * 100) + "%" : Math.round(s * 100) + "%"; if (b) b.classList.toggle("on", m === "auto"); window.dispatchEvent(new Event("resize")); }
  function cur() { const m = mode(); return m === "auto" ? autoScale() : m; }
  function step(d) { ls.set(KEY, String(clamp(Math.round((cur() + d) * 20) / 20, 0.6, 2.5))); apply(); }
  const hdr = document.querySelector("header"), lang = hdr && hdr.querySelector(".lang");
  if (hdr && lang) {
    const box = document.createElement("div"); box.className = "uisz"; box.title = L() === "en" ? "Interface size" : "Tamaño de la interfaz";
    box.innerHTML = `<button id="uiMinus" aria-label="smaller">A−</button><button id="uiAuto" aria-label="auto">Auto</button><button id="uiPlus" aria-label="larger">A+</button>`;
    hdr.insertBefore(box, lang);
    document.getElementById("uiMinus").onclick = () => step(-0.1); document.getElementById("uiPlus").onclick = () => step(0.1);
    document.getElementById("uiAuto").onclick = () => { ls.set(KEY, "auto"); apply(); };
  }
  let rt; window.addEventListener("resize", () => { if (mode() !== "auto") return; clearTimeout(rt); rt = setTimeout(() => { const s = autoScale(); if (String(s) !== root.dataset.uiscale) apply(); }, 150); });
  apply();
  /* ---------- resizable results panel ---------- */
  const res = document.getElementById("results"); if (!res) return;
  const grip = document.createElement("div"); grip.id = "resGrip"; grip.title = L() === "en" ? "Drag to resize · double-click to reset" : "Arrastra para cambiar el tamaño · doble clic para restablecer";
  grip.innerHTML = "<i></i>"; res.parentNode.insertBefore(grip, res);
  const stage = res.parentNode;
  function setH(h) { if (h == null) { res.style.height = ""; res.style.maxHeight = ""; ls.set(RK, ""); } else { const mx = stage.getBoundingClientRect().height * 0.8 / (parseFloat(root.style.zoom) || 1) ; h = clamp(h, 60, mx); res.style.height = h + "px"; res.style.maxHeight = h + "px"; ls.set(RK, String(Math.round(h))); } }
  const saved = parseFloat(ls.get(RK)); if (saved) setH(saved);
  function sync() { grip.style.display = res.style.display === "none" || document.body.dataset.mode === "design" ? "none" : ""; }
  new MutationObserver(sync).observe(res, { attributes: true, attributeFilter: ["style"] }); new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["data-mode"] }); sync();
  let drag = null;
  grip.addEventListener("pointerdown", e => { drag = { y: e.clientY, h: res.getBoundingClientRect().height }; grip.setPointerCapture(e.pointerId); document.body.classList.add("resizing"); e.preventDefault(); });
  grip.addEventListener("pointermove", e => { if (!drag) return; const z = parseFloat(root.style.zoom) || 1; setH((drag.h + (drag.y - e.clientY)) / z); window.dispatchEvent(new Event("resize")); });
  const end = () => { drag = null; document.body.classList.remove("resizing"); };
  grip.addEventListener("pointerup", end); grip.addEventListener("pointercancel", end);
  grip.addEventListener("dblclick", () => { setH(null); window.dispatchEvent(new Event("resize")); });
})();
