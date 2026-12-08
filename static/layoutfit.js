/* v0.8.10 — adapt the UI to the screen (auto scale + manual A−/A+) and a resizable results panel */
(function () {
  const KEY = "nb_uiscale", RK = "nb_resh", root = document.documentElement;
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const L = () => (typeof state !== "undefined" && state.lang) || document.documentElement.lang || "es";
  /* ---------- UI scale ---------- */
  /* Auto scale from the real window: large screens scale up (never beyond what the height allows), small or short ones scale down a little so nothing overlaps. */
  function autoScale() {
    const w = window.innerWidth, h = window.innerHeight, r5 = v => Math.round(v * 20) / 20;
    if (w >= 1920 && h >= 900) return clamp(r5(Math.min(w / 1920, h / 900)), 1, 2.5);
    if (w < 1500 || h < 720) return clamp(r5(Math.min(w / 1500, h / 720)), 0.8, 1);
    return 1;
  }
  function mode() { const v = ls.get(KEY); return v === null || v === "auto" ? "auto" : parseFloat(v) || "auto"; }
  function apply() { const m = mode(); let s = m === "auto" ? autoScale() : m; root.style.zoom = s === 1 ? "" : String(s); root.dataset.uiscale = s; const b = document.getElementById("uiAuto"); if (b) b.textContent = m === "auto" ? "Auto " + Math.round(s * 100) + "%" : Math.round(s * 100) + "%"; if (b) b.classList.toggle("on", m === "auto"); relocate(); window.dispatchEvent(new Event("resize")); }
  function cur() { const m = mode(); return m === "auto" ? autoScale() : m; }
  function step(d) { ls.set(KEY, String(clamp(Math.round((cur() + d) * 20) / 20, 0.6, 2.5))); apply(); }
  /* With a wide window the export buttons live in the header, which gives the drawing a whole toolbar row back. */
  function relocate() {
    const ex = document.getElementById("exports"), h = document.querySelector("header"), tb = document.querySelector(".tb"), sp = h && h.querySelector(".sp"); if (!ex || !h || !tb || !sp) return;
    const z = parseFloat(root.style.zoom) || 1, wide = window.innerWidth / z >= 1700, inHdr = ex.parentNode === h;
    if (wide && !inHdr) h.insertBefore(ex, sp.nextSibling); else if (!wide && inHdr) tb.appendChild(ex);
  }
  const hdr = document.querySelector("header"), lang = hdr && hdr.querySelector(".lang");
  if (hdr && lang) {
    const box = document.createElement("div"); box.className = "uisz"; box.title = L() === "en" ? "Interface size" : "Tamaño de la interfaz";
    box.innerHTML = `<button id="uiMinus" aria-label="smaller">A−</button><button id="uiAuto" aria-label="auto">Auto</button><button id="uiPlus" aria-label="larger">A+</button>`;
    hdr.insertBefore(box, lang);
    document.getElementById("uiMinus").onclick = () => step(-0.1); document.getElementById("uiPlus").onclick = () => step(0.1);
    document.getElementById("uiAuto").onclick = () => { ls.set(KEY, "auto"); apply(); };
  }
  let rt; window.addEventListener("resize", () => { if (mode() !== "auto") return; clearTimeout(rt); rt = setTimeout(() => { const s = autoScale(); if (String(s) !== root.dataset.uiscale) apply(); else relocate(); }, 150); });
  apply();
  /* ---------- resizable results panel ---------- */
  const res = document.getElementById("results"); if (!res) return;
  const grip = document.createElement("div"); grip.id = "resGrip"; grip.title = L() === "en" ? "Drag to resize · click to collapse · double-click to reset" : "Arrastra para cambiar el tamaño · clic para ocultar · doble clic para restablecer";
  grip.innerHTML = "<i></i>"; res.parentNode.insertBefore(grip, res);
  const stage = res.parentNode;
  function setH(h) { if (h == null) { res.style.height = ""; res.style.maxHeight = ""; ls.set(RK, ""); } else { const mx = stage.getBoundingClientRect().height * 0.8 / (parseFloat(root.style.zoom) || 1) ; h = clamp(h, 60, mx); res.style.height = h + "px"; res.style.maxHeight = h + "px"; ls.set(RK, String(Math.round(h))); } }
  const saved = parseFloat(ls.get(RK)); if (saved) setH(saved);
  function sync() { grip.style.display = res.style.display === "none" || document.body.dataset.mode === "design" ? "none" : ""; }
  new MutationObserver(sync).observe(res, { attributes: true, attributeFilter: ["style"] }); new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ["data-mode"] }); sync();
  let drag = null;
  grip.addEventListener("pointerdown", e => { drag = { y: e.clientY, h: res.getBoundingClientRect().height, y0: e.clientY }; grip.setPointerCapture(e.pointerId); document.body.classList.add("resizing"); e.preventDefault(); });
  grip.addEventListener("pointermove", e => { if (!drag) return; const z = parseFloat(root.style.zoom) || 1; setH((drag.h + (drag.y - e.clientY)) / z); window.dispatchEvent(new Event("resize")); });
  const end = e => { const click = drag && e && e.type === "pointerup" && Math.abs(e.clientY - drag.y0) < 4; drag = null; document.body.classList.remove("resizing"); if (click) { res.classList.toggle("collapsed"); grip.classList.toggle("shut", res.classList.contains("collapsed")); window.dispatchEvent(new Event("resize")); } };
  grip.addEventListener("pointerup", end); grip.addEventListener("pointercancel", end);
  grip.addEventListener("dblclick", () => { setH(null); window.dispatchEvent(new Event("resize")); });
})();

/* ---------- margin sanity: an impossible usable area (e.g. margins left at sheet size) is reported and can be reset in one click ---------- */
(function () {
  const $ = id => document.getElementById(id), n = id => parseFloat($(id).value) || 0, es = () => ((typeof state !== "undefined" && state.lang) || "es") !== "en";
  const hint = $("press_hint_chk") || (() => { const h = document.querySelector("#side .hint[data-t='press_hint']"); if (!h) return null; const d = document.createElement("div"); d.id = "marginWarn"; d.className = "warn"; d.style.display = "none"; h.parentNode.insertBefore(d, h); return d; })();
  const box = $("marginWarn"); if (!box) return;
  function bad() { const W = n("sheet_w"), H = n("sheet_h"), uw = W - n("left") - n("right"), uh = H - n("gripper") - n("tail"); return (uw < W * 0.3 || uh < H * 0.3) ? [uw, uh] : null; }
  function reset() { ["gripper", "tail", "left", "right"].forEach(k => $(k).value = 10); $(k0).dispatchEvent(new Event("input", { bubbles: true })); if (typeof inputChanged === "function") inputChanged(); if (typeof sheetChanged === "function") sheetChanged(); check(); }
  const k0 = "gripper";
  function check() {
    const b = bad(); if (!b) { box.style.display = "none"; return; }
    const lang = ((typeof state !== "undefined" && state.lang) || document.documentElement.lang || "es");
    box.innerHTML = (lang === "en" ? `Margins leave an impossible usable area (${Math.round(b[0])} × ${Math.round(b[1])} mm). ` : `Los márgenes dejan un área útil imposible (${Math.round(b[0])} × ${Math.round(b[1])} mm). `) + `<button class="btn sm" id="marginFix">${lang === "en" ? "Reset margins to 10 mm" : "Restablecer márgenes a 10 mm"}</button>`;
    box.style.display = ""; $("marginFix").onclick = reset;
  }
  ["sheet_w", "sheet_h", "gripper", "tail", "left", "right"].forEach(k => $(k).addEventListener("input", check));
  document.addEventListener("click", () => setTimeout(check, 0)); check();
  const b0 = bad(); if (b0) { ["gripper", "tail", "left", "right"].forEach(k => $(k).value = 10); try { if (typeof toast === "function") toast(es() ? "Los márgenes guardados eran inválidos; se restablecieron a 10 mm." : "Saved margins were invalid; reset to 10 mm."); } catch (e) { } if (typeof inputChanged === "function") inputChanged(); check(); }
})();
