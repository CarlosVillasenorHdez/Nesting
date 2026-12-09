"use strict";
/* Add bleed to a design that came without it: from the carton design card, or from the vector editor. Backend: /api/box/bleed. */

Object.assign(I18N.en, { bl_add: "+ Add bleed", bl_mm: "Bleed (mm)", bl_done: "Bleed added", bl_tip: "This file has no bleed outline. Generate one by growing the cut contour.", bl_ed: "＋ Bleed" });
Object.assign(I18N.es, { bl_add: "+ Generar sangrado", bl_mm: "Sangrado (mm)", bl_done: "Sangrado agregado", bl_tip: "Este archivo no trae contorno de sangrado. Genéralo ampliando el contorno de corte.", bl_ed: "＋ Sangrado" });

const BL = { mm: +localStorage.getItem("nestbox.bleedmm") || 3 };
const _afterDesignsBL = afterDesigns;
afterDesigns = function () {
  _afterDesignsBL();
  document.querySelectorAll(".dcard[data-i]:not([data-shape])").forEach(card => {
    const i = +card.dataset.i, d = state.designs[i]; if (!d || !d.die || card.querySelector("[data-addbleed]") || d.die.groups.some(g => g.role === "bleed")) return;
    const v = card.querySelector("[data-view]"); if (!v) return;
    v.insertAdjacentHTML("afterend", ` <span class="blbox" title="${esc(t("bl_tip"))}"><input type="number" class="blmm" min="0.5" max="20" step="0.5" value="${BL.mm}" aria-label="${esc(t("bl_mm"))}"> mm <button class="btn sm" data-addbleed>${esc(t("bl_add"))}</button></span>`);
    card.querySelector("[data-addbleed]").onclick = async () => {
      const mm = +card.querySelector(".blmm").value || 3; BL.mm = mm; localStorage.setItem("nestbox.bleedmm", mm);
      try {
        const paths = await api(`/api/dielines/${d.die.id}/paths`);
        const r = await api("/api/box/bleed", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: d.die.name, paths, mm }) });
        const nd = mkDesign(r.dieline);
        /* keep EVERY setting the user already chose (glue grooves, glue flap, rotation, calibre, quantities…); only the dieline, its fold model and the new bleed lines are new */
        Object.keys(d).forEach(k => { if (k !== "die" && k !== "fold" && k !== "foldKey") nd[k] = d[k]; });
        const old = new Map(d.die.groups.map(g => [g.key, g])); nd.die.groups.forEach(g => { const o = old.get(g.key); if (o && g.role !== "bleed") { g.role = o.role; if (o.removed) g.removed = true; } });
        state.designs[i] = nd; state.layout = null; renderDesigns(); renderDSel(); setTab("sheet"); inputChanged(); updateGoHint(); toast(t("bl_done") + " · " + mm + " mm");
      } catch (e) { toast(e.message, true); }
    };
  });
};

const _renderEdToolsBL = renderEdTools;
renderEdTools = function () {
  _renderEdToolsBL();
  if (!E.on || !EL || EL.querySelector("#edBleed")) return;
  const slot = EL.querySelector("#edExtra") || EL;
  slot.insertAdjacentHTML("beforeend", `<input type="number" id="edBleedMm" min="0.5" max="20" step="0.5" value="${BL.mm}" style="width:54px" aria-label="${esc(t("bl_mm"))}"><button class="ib" id="edBleed" title="${esc(t("bl_tip"))}">${esc(t("bl_ed"))}</button>`);
  $("edBleed").onclick = async () => {
    const mm = +$("edBleedMm").value || 3; BL.mm = mm; localStorage.setItem("nestbox.bleedmm", mm);
    try {
      const r = await api("/api/box/bleed", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: ST.box.name, paths: ST.box.paths, mm }) });
      push(); ST.box.paths = r.paths; E.sel = null; syncSoon(); render(); toast(t("bl_done") + " · " + mm + " mm");
    } catch (e) { toast(e.message, true); }
  };
};
