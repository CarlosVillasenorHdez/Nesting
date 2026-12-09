// Concatena el JS de static_lite/ en un único bundle (en el orden de index.html) y lo minifica/ofusca.
// Es un conjunto de <script> clásicos con globals compartidos entre archivos; terser solo puede renombrar
// identificadores de forma segura si ve todo el ámbito a la vez, de ahí el bundle.
import { minify } from "terser";
import { readFile, writeFile } from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "static_lite");
const ORDER = ["config.js", "help.js", "app.js", "parts.js", "studio.js", "ux.js", "bleed.js", "sets.js",
  "grainsel.js", "layoutfit.js", "session.js", "project.js", "caliper.js", "exportpdf.js", "preview.js", "manual.js", "lite.js"];

let bundle = "function openPlan(){}\n";   // stub: el plano de troquelado no existe en Lite
for (const f of ORDER) bundle += `\n/* ---- ${f} ---- */\n` + (await readFile(path.join(DIR, f), "utf8"));

// Funciones globales de nivel superior que se consultan como PROPIEDAD de window (p. ej.
// `if (window.afterDesigns) afterDesigns();` en app.js) pero se llaman como identificador suelto.
// En un script clásico, `function afterDesigns(){...}` en el nivel superior crea también
// `window.afterDesigns` automáticamente. Terser con `mangle: {toplevel:true}` renombra la
// declaración Y todas las llamadas por identificador de forma consistente (eso no rompe nada),
// pero el acceso `window.afterDesigns` es un string literal de propiedad que terser NO toca —
// así que tras minificar, `window.afterDesigns` deja de existir (la propiedad global ahora se
// llama como el nombre ofuscado) y el guard `if (window.afterDesigns)` siempre da falso. Esto
// rompía TODO el encadenado de hooks (afterDesigns envuelto por studio/bleed/sets/caliper;
// afterResults envuelto por sets), y por tanto el sangrado y la edición de líneas dejaban de
// funcionar en el build Lite aunque el mismo código funcionara bien sin minificar. El mismo patrón
// rompía previewItems (app.js: `window.previewItems ? previewItems() : [{i:0,...}]`) — la vista
// previa del pliego (antes de calcular el nesting) caía siempre al fallback de un solo diseño,
// así que con 2+ cajas subidas solo se veía/acomodaba la primera ahí. Fix: reservar (no renombrar)
// estos nombres para que la propiedad global y el identificador sigan coincidiendo.
const RESERVED = ["afterDesigns", "afterNest", "afterResults", "photoSvg", "blockedSvg", "remnantsSvg",
  "previewItems", "extraBody",
  "state", "api", "I18N", "esc", "renderDesigns", "nbDownloadUrl", "nbDownloadBlob"];

const out = await minify(bundle, {
  mangle: { toplevel: true, reserved: RESERVED },
  compress: false,
  format: { comments: false },
});
if (out.error) throw out.error;
await writeFile(path.join(DIR, "bundle.js"), out.code);
for (const f of ORDER) if (f !== "lite.js") await import("fs/promises").then(fs => fs.unlink(path.join(DIR, f)).catch(() => {}));
await import("fs/promises").then(fs => fs.unlink(path.join(DIR, "lite.js")));
console.log("bundle.js:", bundle.length, "->", out.code.length, "bytes");
