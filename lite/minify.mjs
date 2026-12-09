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

const out = await minify(bundle, {
  mangle: { toplevel: true },
  compress: { drop_console: false },
  format: { comments: false },
});
if (out.error) throw out.error;
await writeFile(path.join(DIR, "bundle.js"), out.code);
for (const f of ORDER) if (f !== "lite.js") await import("fs/promises").then(fs => fs.unlink(path.join(DIR, f)).catch(() => {}));
await import("fs/promises").then(fs => fs.unlink(path.join(DIR, "lite.js")));
console.log("bundle.js:", bundle.length, "->", out.code.length, "bytes");
