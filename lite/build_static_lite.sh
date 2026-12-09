#!/usr/bin/env bash
# Regenera static_lite/ a partir de static/ (CNC, ficha del suaje, verificación de defectos, sobrantes de papel
# y planeación de trabajos fuera), concatena y minifica el JS, y deja listo lo que empaqueta NestBoxLite.spec.
set -euo pipefail
cd "$(dirname "$0")/.."

rm -rf static_lite
cp -r static static_lite
rm -f static_lite/cnc.js static_lite/cnc3d.js static_lite/fold3d.js static_lite/planmodal.js static_lite/planpreview.js static_lite/verify.js static_lite/jobplan.js

python3 - <<'PY'
p = "static_lite/index.html"
s = open(p).read()
for f in ["cnc.js", "fold3d.js", "planmodal.js", "planpreview.js", "verify.js", "jobplan.js"]:
    s = s.replace(f'<script src="/static/{f}"></script>\n', "")
s = s.replace('<link rel="stylesheet" href="/static/ui.css">',
              '<link rel="stylesheet" href="/static/ui.css">\n<link rel="stylesheet" href="/static/lite.css">', 1)
s = s.replace('<script src="/static/manual.js"></script>',
              '<script src="/static/manual.js"></script>\n<script src="/static/lite.js"></script>', 1)
open(p, "w").write(s)
PY

cat > static_lite/lite.css <<'CSS'
/* NestBox Lite: hide everything outside upload > design edit > bleed/dims > nesting > PDF/DXF export */
#cardStock, #goPlan, #tab3d, #vChip, #jpChip { display:none !important; }
CSS

cat > static_lite/lite.js <<'JS'
/* NestBox Lite (Ingeniería): solo carga, edición de diseño, sangrado, cotas, acomodo de 2+ cajas y exportar PDF/DXF.
   "Exportar PDF…" ya no pregunta qué documento: siempre baja el archivo de producción limpio
   (geometría del pliego: cortes, hendidos, sangrado y marcas — sin ficha del suaje ni CNC). */

/* El .exe de escritorio corre dentro de pywebview (backend edgechromium), que a diferencia de un
   navegador normal NO presenta un diálogo nativo de "Guardar como" para <a href download> ni para
   un Blob — el clic simplemente no hace nada visible. Cuando pywebview expone su API (desktop.py
   registra save_export/save_bytes), la usamos; si no (navegador normal / futura versión web), cae
   de vuelta al descargar-por-anchor de siempre, que ahí sí funciona. */
function nbDownloadUrl(url, filename) {
  const api = window.pywebview && window.pywebview.api;
  if (api && api.save_export) {
    api.save_export(url, filename).then(r => { if (r && !r.ok && !r.cancelled) toast((typeof lang !== "undefined" && lang === "es" ? "No se pudo guardar: " : "Could not save: ") + (r.error || "?"), true); });
    return;
  }
  const a = document.createElement("a"); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
}
function nbDownloadBlob(blob, filename) {
  const api = window.pywebview && window.pywebview.api;
  if (api && api.save_bytes) {
    const reader = new FileReader();
    reader.onload = () => { const b64 = String(reader.result).split(",")[1] || ""; api.save_bytes(b64, filename).then(r => { if (r && !r.ok && !r.cancelled) toast((typeof lang !== "undefined" && lang === "es" ? "No se pudo guardar: " : "Could not save: ") + (r.error || "?"), true); }); };
    reader.readAsDataURL(blob);
    return;
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(a.href);
}
function openXp() {
  if (!state.layout) return;
  nbDownloadUrl(`/api/layouts/${state.layout.layout_id}/export/pdf`, "nestbox-produccion.pdf");
}
/* DXF/SVG/CSV: el clic en esos <a href="/api/layouts/.../export/..."> lo intercepta primero
   session.js (revisa que el layout siga vivo en el servidor antes de bajar el archivo) y desde
   ahí, si detecta el puente de pywebview, llama nbDownloadUrl directamente — no hace falta otro
   listener aquí (uno aparte nunca se ejecutaba: session.js ya corta la propagación del evento). */
document.title = "NestBox Lite";
new MutationObserver(() => { if (document.title !== "NestBox Lite") document.title = "NestBox Lite"; })
  .observe(document.querySelector("title"), { childList: true });

/* Lite esconde la consola/devtools a propósito (protección), así que un error de JS ahí sería
   invisible. Lo mandamos al servidor para que quede en <datos>/client_errors.log — ese archivo
   sí lo puede mandar quien reporte un bug, aunque no vea la consola del navegador. */
function _nbReportErr(message, stack) {
  try {
    fetch("/api/_debug/jslog", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: String(message || ""), stack: String(stack || ""), url: location.href, ua: navigator.userAgent }),
    });
  } catch (e) { /* ignore */ }
}
window.addEventListener("error", e => _nbReportErr(e.message, e.error && e.error.stack || (e.filename + ":" + e.lineno + ":" + e.colno)));
window.addEventListener("unhandledrejection", e => _nbReportErr("unhandledrejection: " + (e.reason && e.reason.message || e.reason), e.reason && e.reason.stack || ""));
JS

node lite/minify.mjs

echo "static_lite/ listo ($(du -sh static_lite | cut -f1))"

python3 - <<'PY'
p = "static_lite/index.html"
files = ["config.js","help.js","app.js","parts.js","studio.js","ux.js","bleed.js","sets.js",
         "grainsel.js","layoutfit.js","session.js","project.js","caliper.js","exportpdf.js","preview.js","manual.js","lite.js"]
lines, out, inserted = open(p).read().split("\n"), [], False
for ln in lines:
    if any(f'/static/{f}"' in ln for f in files) or "function openPlan(){}" in ln:
        if not inserted:
            out.append('<script src="/static/bundle.js"></script>'); inserted = True
        continue
    out.append(ln)
open(p, "w").write("\n".join(out))
PY
echo "index.html apunta a static_lite/bundle.js"
