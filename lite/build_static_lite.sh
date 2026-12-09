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
function openXp() {
  if (!state.layout) return;
  const a = document.createElement("a");
  a.href = `/api/layouts/${state.layout.layout_id}/export/pdf`; a.download = "";
  document.body.appendChild(a); a.click(); a.remove();
}
document.title = "NestBox Lite";
new MutationObserver(() => { if (document.title !== "NestBox Lite") document.title = "NestBox Lite"; })
  .observe(document.querySelector("title"), { childList: true });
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
