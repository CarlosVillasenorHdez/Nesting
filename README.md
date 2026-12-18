# NestBox – die nesting for folding cartons

Upload a dieline (SVG / PDF / DXF from Pacdora or any CAD), pick the paper sheet and the press
limits, and get the layout with the most cartons per sheet – ready as a PDF proof and a DXF for the die maker.

## Run
```
./run.sh            # creates .venv, installs requirements, serves http://localhost:8000
```
Python 3.10+ required. No database, no external services.

## Workflow
1. **Cartons** – drop one or several dielines (up to 6). Lines are grouped by layer/colour/dash style;
   each group gets a role: *cut*, *crease*, *perforation*, *bleed* or *ignore*. The role is guessed
   from layer names, colour/dash style and, above all, geometry (outer contour → cut, a line around it →
   bleed, open lines inside → crease). Suggestion chips (💡) show what the tool thinks; correct if needed.
   Per design: requested quantity, max per sheet, carton grain.
2. **Sheet** – standard or custom size. The **gripper edge is the bottom** (y = 0). Sheet grain is chosen
   visually (long / short / not important).
3. **Press borders** – gripper, tail, left, right and a colour-bar strip. Nothing is placed there.
4. **Nesting** – spacing, allowed rotations (90° or free steps 45/15/5° for tilted layouts), method, effort,
   board price. With several designs the quantities are balanced to minimise the sheets needed.
5. **Calculate**, then inspect: wheel zoom / drag pan / pinch, **dimensions** (sheet, margins, free space,
   carton size, distances to the usable edge and to neighbours), **Measure** tool with snapping to corners
   (Shift = orthogonal), click a carton for its details, grain arrows, hover a layer row to highlight its lines.
   Export **PDF**, **DXF**, **SVG**, **CSV**.

6. **3D tab** – folding simulation of the selected carton: panels are detected from the cut contour and the
   creases; the body folds into a tube, then the glue flap, dust flaps, closing panels and tuck flaps close
   (slider / play, orbit, iso-front-back-top views, colour by function, closed size, PNG snapshot). Simplified
   model: every crease folds 90°, no collisions or board stiffness (crash-lock bottoms are not simulated).
   Click a panel (Dieline or 3D view) to make it the glue flap.
7. **Glue grooves (zurcos)** – per design: keep those found in the file (role “Glue groove”) and/or generate them on the
   glue flap with pitch / angle / margin. They are drawn on the sheet and exported to the `GLUE_GROOVE` DXF layer
   (also in PDF/SVG).

Built-in help: “?” buttons, a glossary and a quick guide (EN/ES) explain grain, gripper/tail, usable area,
cut vs crease vs bleed, spacing, rotations. Keys: `F` fit, `M` measure, `Esc` cancel, `+`/`-` zoom.
Press profiles are saved in the browser.

## v0.4 — more than cartons

Pick the work mode at the top of the left panel:

- **Cartons** – the original press workflow (gripper, tail, colour bar, grain).
- **Labels** – print-and-cut sheets/rolls: small margins, label presets, a matrix readout (columns × rows) when one label size is repeated.
- **Parts (MDF · acrylic · wood)** – add simple parts (rectangle, rounded, circle, slot, ellipse) or import DXF/SVG/PDF outlines, set a kerf/spacing, uniform board margin and quantities.

**Plank catalogue** (`📚 Open plank catalogue`): boards with size, price, stock, grain, a top-down photo and *unusable zones* (knots, cracks, damaged edges). Draw zones by hand (polygon / rectangle / circle) or press *Detect*: a basic contrast heuristic proposes zones that you review and add. Nesting never places a part on a zone (clearance configurable). Data is stored in `data/stock.json` + `data/photos/`.

**Production plan** (`Production plan (several sheets)`): enter quantities and tick the planks it may use; it picks the best plank for each sheet until the order is covered, reports cost, unplaced parts and lets you browse sheet by sheet and download everything as a ZIP (PDF/DXF/SVG/CSV).

**Remnants**: free rectangles left on a sheet are shown in green and can be saved to the catalogue as new planks.

Limits: defect detection is a classic image-processing heuristic (assumes the photo shows the whole board, cropped to its edges, with even lighting) — always review it. No G-code/CNC output yet; DXF is the exchange format.

## v0.5 — design the box, too

- **Home screen** ("What do you want to work on today?"): design a box, box catalogue, carton nesting, labels, part cutting, plank catalogue. Tick "Don't show at start" to skip it; the NestBox logo brings it back.
- **Box designer** (mode *Design box*): templates with L × W × H, board thickness, glue flap, tongue depth — *tuck end* (straight / reverse), *auto-lock bottom (1-2-3, simplified)*, *sleeve*, *tray with corner tabs*, *telescoping lid*. Live 2D dieline with dimensions and the 3D folding simulation; DXF / SVG download of the die.
- **Vector editor** (✎ Edit lines, also for uploaded files via "Edit in the designer"): move nodes (shared corners move together, snapping to nodes and alignments, exact coordinates by typing), add lines, delete lines/nodes, split a line, change a line's type (cut / crease / perf / groove), undo/redo (Ctrl+Z / Ctrl+Y). Keys: V L X R S.
- **Box catalogue**: save parametric or edited boxes, open them again, duplicate, delete, or send them to the nesting job; "Add starter boxes" seeds common sizes. Stored in `data/boxes.json`.
- Whole flow: select/design → catalogue → nesting → PDF/DXF/SVG/CSV.

Limits: the auto-lock bottom and tray tabs are simplified; check any new structure with your die maker before cutting steel. Board thickness only adds lid depth and fit clearances (no per-panel creep compensation yet). Artwork/printing on the box is not included.

## v0.5.1 — collisions and board caliper

- 3D: on the closed pose every pair of panels is tested (oriented-slab SAT). Overlapping flap groups are automatically stacked in layers; any remaining overlap is highlighted in red and listed under the 3D info ("✓ No collisions" otherwise).
- Designer: board selector with presets (SBS/FBB/kraft/corrugated) and caliper in points (1 pt = 0.001 in = 0.0254 mm), synced with mm. It drives lid depth, clearances and 3D thickness.
- Limits: closed-pose check only (not during motion), convex-slab approximation, greedy layering; auto-lock bottom is simplified.

## v0.6 — UX layer

- **Autosave + resume:** the designer saves every change to the browser; the home screen offers "Continue: <name>" and the designer reopens the last draft.
- **Dimensioned 2D view:** per-panel widths, glue flap and height on the dieline, with an inside/outside toggle (outside = +2×board).
- **Shop PDF** (`POST /api/box/pdf`): 1:1 dieline by line type, overall dimensions, legend and title block (name, size, board, date).
- **Creep option:** +board thickness on each wrapping panel (simple compensation; validate with your die maker).
- **Sheet & cost comparison** (`POST /api/box/compare`): fast nesting of the box on several sheets → boxes/sheet, utilisation, sheets for the run, cost per box; "Use this sheet" sends it to nesting.
- **Checks:** manufacturability hints (narrow glue flap, tongue too long, auto-lock proportions, thick board…) shown under the size.
- **Catalogue:** sorting plus a closed-box mini preview on each card.
- **Editor:** arrow-key nudging, alignment guides, `Ctrl+S`, `F` (fit), `?` shortcut sheet.
- **First-run guide** per tool (dismissible, reopen with "Guide"), keyboard focus rings, ARIA labels, touch targets and phone layout.
- Default board is now SBS 18 pt (0.457 mm).

## v0.7 — nesting module for engineering

- **One module on:** `static/config.js` lists the active modules (default `["carton"]`); the app opens straight into the nesting. Bring the others back with `/?modules=all` or by editing that file.
- **Printability verification** (`app/verify.py`, panel in the results): independent exact-geometry re-check of the stored layout — count integrity, inside the printable area, overlaps, spacing (incl. die-maker minimum), bleed vs margins and neighbours, grain, non-square rotations, press limits. Verdict PRINTABLE / REVIEW / NOT PRINTABLE.
- **Data for quoting:** ups, sheet and usable area, die extent, utilisation and area upper bound, cut / crease / perforation metres per sheet, good sheets, sheets to buy (spoilage % + make-ready), board m² and cost.
- **Reports:** PDF (2 pages, EN/ES, with sign-off lines), CSV, JSON. "Look for a better layout" re-nests with other search settings and shows spacing sensitivity.
- **3D closing order:** the tuck tongue now bends while the lid is closing and slides in behind the front wall, instead of folding after everything is closed. Collisions are also swept along the motion; overlaps up to one board thickness are shown as "tight fit" (amber), larger ones red.
- Catalogue 500 fixed (tolerant `boxes.json`, resilient save on Windows, server-side seeding, errors show the real cause, `/api/health`).
- Tests: `tests/verify_test.py` (tampers with layouts to prove failures are caught), `tests/ui_verify_test.py`.

## How the nesting works
* **Rectangular** – bounding-box grids and two-block guillotine layouts with 90° rotations.
* **True shape** – the cut outline is rasterised (0.5 mm, conservative). The engine searches
  periodic lattices with one or two orientations (e.g. alternate rows turned 180° so tuck flaps
  interlock) using no-fit maps computed by FFT, refines the best ones, then fills leftover space
  with a bottom-left greedy pass; several pure-greedy runs compete as well.
* **Automatic** runs both and keeps the layout with more cartons (rectangular wins ties – simpler die).
* Every result is re-checked with exact geometry (inside usable area, spacing ≥ gap) before it is shown;
  the measured minimum spacing is reported. Raster conservatism can add up to ~0.5 mm over the gap.
* Allowed rotations: 0/90/180/270° by default, or any step that divides 90° (45/30/15/5). With a grain rule only the rotations that keep the grain are used. When two layouts tie, the square one wins.
  Mirroring is never used (it would flip the artwork).

## Limits (v0.2)
* Up to 6 designs per sheet (gang run), balanced by requested quantity; the first layout is not guaranteed optimal.
* Curves are exported to DXF/PDF as fine polylines (0.03 mm chord) – tell the die maker or add arc
  preservation if they need true arcs.
* Bridges/nicks, die-cutter stripping & blanking rules, and bleed offset are not modelled.
* Only the outer cut contour is used for packing (windows are filled); parts of one die made of
  separate pieces are treated as one group.
* Uploaded files and layouts live in server memory (last 40 / 100) – restart clears them.

## Layout
```
app/geometry.py    model, role guessing, silhouette extraction
app/importers.py   SVG / PDF / DXF readers
app/nesting.py     rect + true-shape engine, verification
app/fold.py        panel/hinge detection, fold sequence, glue flap, glue grooves
app/exporters.py   stats, PDF, DXF, SVG, CSV
app/main.py        FastAPI (POST /api/upload, /api/nest; GET /api/layouts/{id}/export/{pdf|dxf|svg|csv})
static/             single-page UI: index.html, app.css, app.js, help.js (glossary + illustrations, EN/ES), fold3d.js (three.js, vendored in static/vendor)
tests/             sample dielines, engine_test.py, fold_test.py, ui_test.py, ui3d_test.py (Playwright)
```

## v0.8 — Juegos de piezas (base + tapa + manga)

- Varios diseños distintos pueden acomodarse juntos en el mismo pliego (hasta 6) con cantidades por diseño.
- Nuevo botón **⚖ Comparar agrupaciones** (aparece con 2–4 diseños con cantidad): evalúa todas las formas de repartir los diseños
  en pliegos (todos juntos, por grupos, uno por uno), cada grupo con su propio troquel, y compara pliegos, pliegos a comprar
  (con merma y arranque por troquel), piezas extra, aprovechamiento y, opcionalmente, costo (troquel + pliego).
- Backend: `POST /api/jobplan` (`app/jobplan.py`). Pruebas: `tests/jobplan_test.py`, `tests/ui_jobplan_test.py`.
- Ejemplo (1000 base + 1000 tapa + 1000 manga, 720×1020): todo junto 334 pliegos con 674 piezas extra; separados 301 pliegos con 17 extra.

## v0.8.1 — Diseñador activo + generador de sangrado

- Módulos por defecto: `["carton", "design"]` (nesting + diseñador). La app abre directo en el nesting; el logo lleva al inicio.
- Un archivo sin sangrado muestra en su tarjeta **+ Generar sangrado (mm)**: amplía el contorno de corte con esquinas a inglete y reemplaza el diseño conservando cantidad y fibra.
- En el editor vectorial del diseñador, botón **＋ Sangrado** con el mismo cálculo (deshacible).
- Backend: `POST /api/box/bleed` (`boxes.add_bleed`). Pruebas: `tests/bleed_test.py`, `tests/ui_bleed_test.py`.

## v0.8.2 — Varias cajas, edición desde el suaje, unidades

- **Varias cajas:** con 2+ diseños aparece *Combinar en un pliego* / *Un pliego por caja*. En modo separado se calcula un pliego por caja (cada uno con su cantidad), con selector A/B y total de pliegos. *Comparar agrupaciones* ayuda a decidir.
- **Editar líneas** directo en la vista *Suaje* (abre el editor vectorial). En la herramienta Borrar, **Shift+clic** borra el trazo completo (marcas, reglas, líneas sobrantes).
- **Unidades:** al cambiar pt/mm/cm… se recalculan los paneles (antes quedaban con la escala vieja y se veían desfasados).
- Pruebas: `tests/ui_sets_test.py`.

## v0.8.3 — Trazos sueltos y diagnóstico del cerrado 3D

- Detecta trazos que no son de la caja (reglas, barras de color, líneas de cota y marcas dibujadas en color de corte): líneas de corte abiertas con un extremo libre e islas lejos del suaje. Se marcan en naranja punteado en la vista Suaje, la tarjeta muestra el aviso con **Quitar trazos sueltos** (`POST /api/dielines/{id}/clean`).
- El plegado 3D ya ignora esos trazos, de modo que no contaminan los paneles.
- El panel 3D muestra avisos: paneles de cuerpo no rectangulares (posible hendido faltante) y paneles sin conexión.
- Pruebas: `tests/strays_test.py`.

## v0.8.4 — Cerrado 3D en cajas bajas y solapa de pegado en el diseñador

- **Corrección:** en cajas con poca altura (H pequeña) el plegado confundía la fila de cuerpo con la columna de tapas y marcaba la tapa/lengüeta como "solapa de pegado" (todo el 3D salía mal). Ahora la fila de cuerpo se elige por número de solapas articuladas a ella (cierres y aletas) además del área. Prueba: `tests/fold_shallow_test.py`.
- El diseñador tiene selector **Solapa de pegado** (auto / ninguna / Pn) que re-pliega al instante y se conserva al enviar al nesting. Prueba: `tests/ui_glue_test.py`.

## v0.8.5 — Tolerancias según la escala del suaje

- Un suaje dibujado a mayor escala (p. ej. un PDF en puntos al que se le pone «mm» en Unidades del archivo, 154×198 mm → 436×562 mm) perdía solapas de cierre y paneles porque las tolerancias del plegado eran absolutas. Ahora escalan con el tamaño del suaje (plegado y detección de trazos sueltos). Pruebas: `tests/fold_shallow_test.py` (escala) y `tests/strays_test.py`.
- Nota: los PDF vienen en puntos; la unidad correcta es `pt`.

## v0.8.6 — Ayuda para las alarmas de colisión 3D

- El panel 3D incluye «¿Qué significa y cómo se soluciona?»: explica verde / ámbar (ajuste justo, ≤ 1 espesor) / rojo (interferencia), lista todas las colisiones y sugiere el ajuste por panel (p. ej. estrechar la lengüeta X mm por lado). Prueba: `tests/ui_coll_test.py`.

## v0.8.7 — Panel 3D más usable

- El panel de información del 3D tiene scroll (la rueda sobre él ya no hace zoom), se puede redimensionar y se oculta con el botón **ⓘ Info** (en ventanas pequeñas arranca oculto). La ayuda de colisiones es más corta.
- Reproducción 4× más lenta por defecto (32 s) con selector de velocidad, y botones **◀ Paso / Paso ▶** para avanzar el cierre paso por paso (cuerpo, pegado, polvo, tapa, lengüeta). Prueba: `tests/ui_3dui_test.py`.

## v0.8.8 — Fibra sobre el dibujo y política de rotación por diseño

Ingeniería y preprensa pidieron controlar la fibra: un acomodo eficiente no siempre es el mejor para el comportamiento de la caja.

- **Dirección de la fibra sobre el dibujo** (por diseño: cualquiera / vertical / horizontal) contra la fibra del pliego.
- **Rotación en el pliego** (por diseño), campo `rot_mode`:
  - *Obedecer fibra* (por defecto): solo los giros que respetan la fibra.
  - *Solo 0° / 180°*: posición dibujada o volteada, nunca de lado.
  - *Fija (como está)*: sin rotación alguna.
  - *Libre*: ignora la fibra y usa cualquier giro del paso elegido (suele caber más; la fibra puede quedar contra el doblez).
- Cada tarjeta muestra los ángulos permitidos y avisa si la política contradice la fibra.
- **Verificación**: error si una rotación fija contradice la fibra; aviso si la rotación libre va contra la fibra o si la fibra no está definida (nombra el diseño).
- **PDF de prueba y CSV** incluyen fibra en el dibujo, política y ángulos permitidos por diseño.
- Pruebas: `tests/rotmode_test.py`, `tests/ui_rotmode_test.py`.

## v0.8.9 — Fibra más clara y plano con fibra para el fabricante de suajes

- Tarjeta de cada caja rediseñada en dos pasos: **1)** hacia dónde corren las fibras en la caja, elegido sobre una miniatura del suaje con la flecha dibujada; **2)** cómo puede girar en el pliego. Un mensaje en vivo dice si la fibra de la caja coincidirá con la del pliego y qué giros se usaron realmente en el nesting (p. ej. `0° ×5, 180° ×4`).
- Cada diseño tiene su propia regla de giro; con «Obedecer fibra» cada copia puede ir a 0° o 180° de forma independiente.
- **PDF y SVG del pliego** ahora llevan una flecha de fibra por caja (ya girada según su posición) y la flecha de **fibra del pliego**, para enviarlos al fabricante de suajes. Estadísticas por diseño incluyen `rotations_used`.
- Pruebas: `tests/rotmode_test.py`, `tests/ui_rotmode_test.py`.

## v0.8.10 — Se adapta a la pantalla y el panel de resultados se redimensiona

- **Panel de resultados** (indicadores, tabla, notas): barra de arrastre sobre él para hacerlo más alto o más bajo; doble clic lo restablece; el tamaño se recuerda.
- **Tamaño de la interfaz**: automático según el ancho de la pantalla (pantallas grandes/4K se amplían hasta 200 %) y botones **A− / Auto / A+** en el encabezado para ajuste manual por pantalla.
- Prueba: `tests/ui_fit_test.py`.

## v0.8.11 — Márgenes inválidos

- Si el navegador restaura valores equivocados (p. ej. margen izquierdo = alto del pliego) y el área útil queda imposible, se restablecen a 10 mm al abrir y se avisa; si se escriben a mano, aparece un aviso con botón **Restablecer márgenes**.
- Los campos del formulario llevan `autocomplete="off"` para que el navegador no los rellene por su cuenta.

## v0.8.12 — Cotas automáticas en el PDF del diseñador
- El PDF de la caja ahora incluye cotas de cada panel y solapa (cadena superior) y de las alturas de pliegues y perforados rectos (cadena izquierda), además de las medidas totales.

## v0.8.13 — Los suajes cargados sobreviven a un reinicio del servidor
- Cada suaje cargado o generado se guarda también en `data/cache/dielines` (últimos 300) y se recupera solo si el servidor se reinició con la página abierta; ya no sale «Dieline not found» en ese caso. Los resultados de nesting ya calculados sí se pierden al reiniciar: basta con pulsar *Calcular nesting* otra vez.

## v0.8.14 — ¿Qué fibra de pliego conviene comprar?
- Botón **Comparar fibra del pliego** (bajo «Fibra del pliego»): con la fibra que debe tener cada caja, calcula el mismo trabajo con pliego de **fibra larga**, **fibra corta** y, como referencia, **sin regla de fibra**. Muestra cajas por pliego, aprovechamiento, pliegos y cartón por 1000, recomienda el sentido a comprar y permite «Usar este pliego» (recalcula).
- Endpoint `POST /api/grain_compare`. Prueba: `tests/ui_grainsel_test.py`.

## v0.8.15 — Comparar fibra: explica cómo decide y pide la fibra de la caja
- Si aún no se indicó la fibra de la caja, la ventana ya no muestra una tabla con tres columnas iguales: pide elegir **Vertical ↕ / Horizontal ↔** y recalcula. Añade la explicación de cómo se decide el mejor sentido.

## v0.8.16 — Autorreparación de «Dieline not found»
- La página conserva el archivo original de cada suaje cargado; si el servidor lo olvidó (reinicio, otro proceso), lo vuelve a subir sola y repite la operación una vez, sin mostrar el error. Prueba: `tests/ui_heal_test.py`.

## v0.9.0 — Plano para el fabricante de suajes
- Botón **Plano p/ suajero** (barra de exportación, tras calcular): pide los datos del cliente (cliente y producto obligatorios; OT, no. de suaje, fabricante, material y calibre, medidas del producto, tolerancia, dibujó/revisó/aprobó, revisión, notas) y genera un **PDF A3** con cuadro de información formal:
  1. Disposición en el pliego (cotas del pliego, márgenes, fibra del pliego y de cada caja, simbología, notas y datos).
  2. Tabla de posiciones de cada caja (X, Y, tamaño y giro).
  3. Una hoja de detalle por caja a escala estándar (1:1, 1:2…) con **cotas reales**: ancho de cada panel y de la pestaña de pegado, alturas de solapas, lengüetas y línea de rasgado, y medidas totales.
- Los datos se recuerdan para el siguiente plano. Idioma español o inglés.
- La vista **Suaje** de la pantalla ahora también muestra esas cotas reales (paneles, pestaña de pegado, solapas).
- Endpoint `POST /api/layouts/{id}/plan`. Pruebas: `tests/ui_plan_test.py`.

## v0.9.1 — el suaje ya no se pierde ni se dibuja encimado

- **Causa del empalme (suaje B sobre A / piezas fuera de la hoja):** al auto‑recuperar un suaje perdido, la página volvía a subir el archivo pero conservaba el dibujo viejo (otras unidades / limpieza), así que lo dibujado no coincidía con lo que el servidor había calculado. Ahora la recuperación **repite la unidad y la limpieza** y además, tras cada cálculo, la página **compara lo dibujado contra la geometría del servidor** y recarga el suaje si no coincide.
- **Sesión persistente (`static/session.js`):** los suajes, roles, unidades, sentido de fibra, cantidades y modos de giro se guardan en el navegador y se restauran al recargar la página; los archivos originales se guardan en IndexedDB.
- **Recuperación automática en todos los casos:** cualquier `fetch` que reciba «Dieline not found» (cambio de hoja, unidades, exportar, 3D, reinicio del servidor, caché borrada) re‑crea el suaje desde el archivo guardado y repite la petición. El ingeniero no tiene que borrar ni volver a cargar nada.
- **Servidor:** `GET /api/dielines/{id}`; los *layouts* también se guardan en disco (`data/cache/layouts`), así que PDF/DXF/plano siguen funcionando tras reiniciar el servidor; `clean` ahora guarda la copia ya limpia.
- Prueba nueva: `tests/ui_session_test.py` (recarga, reinicio, caché borrada, pérdida con la página abierta, export tras reinicio).

## v0.9.2 — un pliego por suaje dibuja cada pliego con su propio suaje
- En el modo «Un pliego por suaje» cada cálculo se hacía con un solo suaje, así que el servidor lo numeraba como diseño 0 y la pantalla dibujaba en el pliego de B la geometría de A (rojo) y la silueta real de B salía como sombra azul. Ahora cada resultado se expresa con el índice global del suaje (placements, siluetas, ranuras, estadísticas). Prueba: `tests/ui_sep_test.py`.

## v0.9.3 — vista previa de varios suajes en el pliego (sin calcular)
- Con 2 o más suajes cargados, la pestaña Pliego muestra la barra «Ver en el pliego» con A, B… y «Todas» para alternar entre ellos o verlos juntos en el mismo pliego antes de calcular el nesting. Prueba: `tests/ui_preview_test.py`.

## v0.9.4 — acomodo manual del nesting
- Botón **✋ Acomodar a mano** (pestaña Pliego, con un nesting calculado): arrastra una caja para moverla (con imán a los bordes del área útil y a las cajas vecinas, desactivable; Alt = libre), flechas 1 mm (Shift 10, Alt 0,1), campos X/Y numéricos, **R** gira 90°, **D** copia, **Supr** quita, **Ctrl+Z** deshace.
- **Detección exacta de colisiones** (geometría real en el servidor, `POST /api/layouts/{id}/edit`): piezas encimadas, fuera del área útil, con separación menor a la mínima y en zonas bloqueadas se pintan en rojo/naranja, con un contador en la barra.
- Cada cambio se guarda como un layout nuevo (método «manual»): PDF, DXF, plano para el suajero, verificación y CSV usan el acomodo manual. Si quedan colisiones, el veredicto de verificación lo marca y se añade una nota.
- No disponible en el plan de varios pliegos (sí en «Un pliego por caja»). Prueba: `tests/ui_manual_test.py`.

## v0.9.5 — acomodo manual desde cero y vista ajustada a la selección
- En la vista previa del pliego (antes de calcular) la barra «Ver en el pliego» ahora tiene **✋ Acomodar a mano**: crea el pliego tal como lo ves, **sin correr el nesting automático** (`POST /api/nest_manual`), y activa el modo manual (mover, girar, copiar, quitar, deshacer y colisiones exactas).
- En modo manual la barra tiene **Añadir caja: A B …** para poner otra caja de cualquier suaje en el primer hueco libre.
- Al elegir A, B o Todas la vista se ajusta (zoom) a lo seleccionado. La barra también aparece con un solo suaje.

## v0.9.6 — sobrantes recalculados y vista previa según el modo de pliego
- Tras cada cambio manual (mover, girar, copiar, quitar, deshacer, añadir) los **sobrantes** se recalculan con el acomodo nuevo; mientras arrastras se ocultan para no mostrar datos viejos.
- «Un pliego por caja»: la vista previa ya no ofrece «Todas»; muestra el pliego de la caja elegida (A, B…) y se reajusta al cambiar de modo. «Acomodar a mano» crea un pliego manual por cada caja, y los botones A/B de los resultados cambian de pliego. «Combinar en un pliego» conserva A / B / Todas.

## v0.9.7 — editor vectorial: la vista se mantiene y se mueven líneas completas
- **Corregido:** al ajustar un nodo (o cualquier cambio que refrescara los suajes) la vista se reajustaba sola. Venía del reajuste de la vista previa al cambiar entre «Combinar / Un pliego por caja»; ahora solo reacciona a un cambio real de modo, y el editor además conserva siempre su zoom y posición.
- **Mover una línea completa:** en la herramienta Mover, arrastra una línea (los nodos de las esquinas que comparte se mueven con ella; en líneas horizontales/verticales solo en su perpendicular, Shift = libre; imán a nodos vecinos).
- **Cota de la línea:** clic en una línea muestra su largo (p. ej. 16.7 mm) y permite escribir otro (10 mm) fijando el extremo A, el B o el centro; también «Mover ± mm» perpendicular. Prueba: `tests/ui_edseg_test.py`.

## v0.9.8 — cotas tipo CAD en el editor vectorial
- Al arrastrar una línea o un nodo se ve la **posición original** (punteada) y el **desplazamiento en vivo** (Δx / Δy en mm); al soltar, el panel conserva «Δ último movimiento».
- Al seleccionar una línea se dibujan **cotas con flechas** hasta las líneas paralelas más cercanas (como una cota de AutoCAD), con su valor en mm.
- Esas distancias son **cotas conductoras**: escribe otro valor en «dist. abajo/arriba/izq./der.» y la línea se mueve hasta cumplirlo. Junto a «Largo» y «Mover ± mm» ya se puede dimensionar todo sin arrastrar. Prueba: `tests/ui_edseg_test.py`.

## v0.9.9 — las barras de vista previa y acomodo manual ya no se montan sobre la vista 3D
- «Ver en el pliego / Acomodar a mano» y la barra del modo manual pertenecen solo a la pestaña Pliego; al cambiar a Suaje o 3D se ocultan (antes quedaban encima del panel de información 3D). Prueba: `tests/ui_tabbars_test.py`.

## v0.9.10 — salir del acomodo manual
- Con el modo manual activo, el botón de la barra de herramientas cambia a **✔ Terminar acomodo** (púlsalo otra vez para salir), la barra manual tiene un botón principal **✔ Terminar acomodo**, y **Esc** deselecciona la caja y, sin caja seleccionada, sale del modo. Al salir se conserva el acomodo (método «manual»).

## v0.9.11 — instalaciones de solo lectura (hosting)
- Error visto: `OSError: [Errno 30] Read-only file system: '/var/task/data'` al guardar en el catálogo cuando la app corre en un hosting serverless. Ahora, si la carpeta `data/` no se puede escribir, la app usa una carpeta temporal (sembrada con `boxes.json`) y `/api/health` indica `"ephemeral": true` con una advertencia: **ahí el catálogo y las cachés pueden desaparecer al reiniciarse**. Para que sean permanentes: ejecutar en local (`./run.sh`) o en un servidor con disco persistente y `NESTBOX_DATA` apuntando a él. Prueba: `tests/readonly_test.py`.

## v0.9.12 — más cotas CAD: ángulos y centrado
- Al seleccionar una línea del editor vectorial se dibujan también los **ángulos interiores** en ambos extremos (arco + valor, ∠A / ∠B en el panel) y las **cotas de cada extremo** hasta el siguiente nodo de la cadena (p. ej. 8.00 | 8.00) con la etiqueta **✓ centrado** o **Δ x mm** si no está centrada.

## v0.9.13 — «Layout not found» se recupera solo + exportar PDF con selector
- Si el servidor pierde un nesting (reinicio, hosting efímero), la pantalla lo **reconstruye** desde las piezas dibujadas (`/api/nest_manual`) y reintenta, en lugar de mostrar «Layout not found».
- «Exportar PDF…» abre un selector: **Plano de troquelado** (con datos) o **Archivo de producción (sin datos)**, además de DXF para troquelado y Reporte de nesting (CSV). Nombres profesionales en lugar de «Prueba» y «Plano p/suajero».

## v0.9.14 — calibre del cartón por diseño + cerrado 3D con grosor
- Cada diseño tiene su sección **Calibre del cartón** (material de la lista o mm/pt personalizado; por defecto SBS 18 pt = 0.457 mm). Se guarda con la sesión.
- Ese calibre alimenta la **vista 3D** (el campo «Cartón (mm)» y la tarjeta se mantienen sincronizados por diseño) y se propone en «Material y calibre» del plano de troquelado.
- El cerrado 3D ahora dobla sobre el **plano medio del cartón** (antes giraba sobre la cara): con cartón grueso el tamaño cerrado crece y los traslapes se ven realistas, sin huecos ni interpenetraciones en los hendidos. El panel de información muestra el calibre usado.

## v0.9.15 — separación automática según el sangrado + recuperación definitiva del suaje
- **Separación mínima automática:** si el diseño trae líneas de sangrado y la separación es menor a lo necesario (p. ej. 0 mm), el nesting la sube solo (ancho del sangrado si el espaciado se mide desde el corte; un mínimo de 0.5 mm si se mide desde el sangrado), recalcula y, si la verificación aún detecta que el sangrado invade a una caja vecina, sigue subiéndola. Se avisa con un mensaje, el campo «Separación entre cajas» se actualiza y queda en las notas. Así no llega un resultado atractivo que luego se rechaza.
- **Recuperación definitiva del suaje:** el navegador guarda una copia completa de la geometría de cada suaje en pantalla (IndexedDB). Si el servidor lo pierde (reinicio, hosting efímero, caché borrada), se le devuelve con el **mismo id** (`POST /api/dielines/restore`), sin pedir el archivo y también para suajes del catálogo, del diseñador o editados, que no tienen archivo original. `GET /api/dielines/{id}/snapshot` entrega la copia. Pruebas: `ui_restore_test`, `ui_gapbleed_test`.

## v0.9.16 — solapa de pegado interna o externa (3D)
- En la barra de la vista 3D hay un selector **Solapa de pegado: Interna / Externa** (por diseño, por defecto interna). El 3D coloca la solapa del lado pedido de la pared a la que se pega, sin colisiones, y se guarda con la sesión.
- Los choques y el tamaño cerrado ahora se calculan con la misma flexión sobre el plano medio que se ve en pantalla.

## v0.9.17 — plano para suajero: datos del archivo y vista previa en vivo
- Al abrir el plano se llenan solos **Producto** (nombre del archivo), **Medidas del producto** (L × A × H del suaje cerrado, estimadas del trazado) y **Material y calibre** (del calibre del diseño). Si ya los editaste a mano no se pisan; si siguen como se llenaron, se actualizan con el diseño actual.
- **Vista previa del PDF** junto al formulario: se regenera sola unos instantes después de cada cambio, antes de generar el archivo.

## v0.9.18 — plano: formato de papel, tabla de posiciones en la misma hoja y zoom
- **Formato de papel del plano:** Carta, Doble carta (11×17 in), Oficio, A4, A3 y A2 (apaisado). El dibujo se escala para caber y la **escala del cuadro de datos es la real impresa**; el pie de página indica papel y % de impresión. Con Carta/A4 se avisa que el plano se reduce a ~66–71 % (cotas pequeñas).
- **Tabla de posiciones** (esquina inferior izquierda de cada caja medida desde la esquina inferior izquierda del pliego: es lo que usa el suajero/operador para ubicar cada caja): ahora va **en la misma hoja del pliego** (hasta 34 cajas) o, a elección, en hoja aparte.
- **Vista previa con zoom** (Ajustar, 100, 150, 200, 300 % y visor del navegador) y botón **Ampliar** que oculta el formulario.

## v0.9.19 — menos memoria y carga más ligera (sin quitar funciones)
- **Servidor:** arranca en ~0.3 s en lugar de ~1.8 s y ocupa **~70 MB en reposo (antes ~137 MB)**; tras un nesting ~142 MB (antes ~198 MB). Se quitó `scipy.signal` (la convolución FFT usa `scipy.fft`, mismo resultado), `scipy.ndimage` solo se carga al analizar una foto, se devuelve memoria al sistema tras cada nesting y los almacenes en memoria son más chicos (60 nestings / 30 suajes; el resto se recupera de disco o del navegador).
- **Navegador:** compresión gzip (app.js 75 KB → 23 KB, three.js 690 KB → 173 KB), **el 3D (three.js) se carga solo al abrir esa vista**: la carga inicial baja de ~1.2 MB a ~0.1 MB y la memoria JS de 4.5 a 2.2 MB. Librerías externas con caché de un día; los guardados automáticos no corren con la pestaña oculta.
- Mismo nesting (mismas posiciones y número de cajas) y todas las pruebas pasan.

## v0.9.20 — plano con la caja cerrada en 3D (fabricante y cliente)
- En el formulario del plano, sección **Vista 3D de la caja cerrada**: vista (isométrica, frente, atrás, lateral, superior) con **giro horizontal y elevación** ajustables y miniatura.
- **Plano de detalle (fabricante):** muestra la caja cerrada junto al desarrollado con sus cotas (opción marcada por defecto).
- **Hoja de presentación para el cliente:** una hoja por diseño con la vista isométrica grande + frente, lateral y superior, medidas cerradas, material, espacio de aprobación con nombre/firma/fecha. Se usa el mismo cuadro de datos (revisión, fecha, hoja n de N).
- Las imágenes se generan en el navegador con la vista 3D (respeta calibre y solapa de pegado interna/externa), se recortan y viajan en el pedido del PDF; el 3D se carga solo si se piden. Imagen ilustrativa de la estructura, sin arte ni acabados.

## v0.10.0 — Corte CNC (G-code + simulador)
- Botón **CNC** en la cabecera y opción "G-code para CNC" en *Exportar PDF…*.
- `POST /api/layouts/{id}/cam` (`app/cam.py`): genera G-code GRBL para **fresadora** (pasadas, puentes de sujeción, compensación de radio, hendidos a poca profundidad) o **láser** (M4/S, kerf, asistencia de aire, marcado vs. corte). Orden: hendidos/perforados → cortes interiores → contorno exterior.
- Verificaciones: mesa, separación vs. diámetro de herramienta, huecos, esquinas, puentes, pasadas, contornos abiertos, parámetros de láser.
- Simulador animado en el navegador (play/pausa, velocidad, línea de tiempo, herramienta con su ancho, tiempo estimado).
- **Modo fabricante**: "Cargar un G-code para revisarlo…" abre cualquier .nc/.gcode ajeno y lo lint-ea contra la mesa y perfil de la máquina (husillo apagado, avance sin definir, rápidos dentro del material, profundidad, S máx.).
- Aviso: sin probar en máquina real. Hacer siempre corrida en vacío y pruebas en desecho.
- Tests: `tests/cam_test.py`, `tests/ui_cam_test.py`.

## v0.10.1 — Paquete para el fabricante (.nestbox)
- En *CNC*: sección "Paquete para el fabricante" (nombre del trabajo, de/contacto, material y notas) → **Guardar paquete (.nestbox)**.
- El paquete es un trabajo **neutro y autocontenido** (geometría ya en coordenadas de hoja + perfil sugerido + huella SHA-256). No necesita el suaje ni el nesting.
- El fabricante abre el `.nestbox` en su NestBox (botón CNC → "Abrir paquete o G-code…"), ve las notas, el recorrido se procesa con **su propio perfil de máquina** (`POST /api/cam/job`) y puede aplicar el perfil sugerido. La huella permite confirmar que ambos ven la misma geometría.
- Tests: `tests/ui_pack_test.py`.

## v0.10.2 — Capa de interfaz unificada + corrección del aviso "Dieline not found"
- `static/ui.css` (se carga al final): un solo sistema de diseño — tokens de color/espaciado/radios, controles (botones, campos, selectores, segmentados, toggles), tarjetas, tablas, modales, barra de herramientas, KPIs, estados (ok/aviso/fallo). Sobrio y de baja saturación; sin emojis decorativos (íconos de línea en el inicio).
- Ventana **CNC** rediseñada como estación de trabajo: panel de parámetros por secciones, simulador al centro, KPIs (tiempo, corte, marcado, líneas, estado) y lista de verificaciones ordenada por gravedad. Mensajes de verificación en español e inglés según el idioma activo.
- Panel de información 3D ya no se encima con la barra superior cuando ésta se parte en varias filas.
- Aviso "Dieline not found": si varias solicitudes se cruzaban durante la recuperación (o el host respondía desde otra instancia sin el suaje), la segunda mostraba el error aunque el suaje ya se había restaurado. Ahora se reintenta hasta 3 veces restaurando de nuevo (`tests/ui_heal_parallel_test.py`).

## v0.10.3 — CNC: zoom, vista 3D, selección de fresa; eliminar grupos de líneas
- Ventana CNC: **zoom y desplazamiento** en 2D (rueda, arrastrar, +/−/Ajustar, doble clic) y **vista 3D** del recorrido (`static/cnc3d.js`, carga diferida): placa de material, cortes a su profundidad real (pasadas, puentes), rápidos, cinta de corte y herramienta animada; órbita con el ratón.
- **Selector de fresa** (1, 1.5, 2, 3, 1/8″, 4, 6, 1/4″, 8 mm u otro diámetro). El aviso de separación compara el nesting con el diámetro de la fresa y el botón **"Ajustar el nesting a la fresa"** recalcula con separación = Ø + 0.2 mm y regresa a la ventana. (La profundidad "espesor + sobrecorte" es el eje Z; no interviene en la separación.)
- **Eliminar líneas del suaje**: ✕ por grupo en "Líneas del suaje" (sangrado, perforado, etc.). Se oculta del dibujo, del nesting, de las exportaciones y del 3D; "Restaurar" lo trae de vuelta; persiste en la sesión.
- El selector "Exportar PDF…" ya no encima el texto de las opciones.
- Tests: `tests/ui_cnc_view_test.py`, `tests/ui_delline_test.py`.

## v0.10.4 — CNC: dos objetivos (Suaje / Piezas)
- La ventana CNC ahora pregunta **¿Qué vas a fabricar?**
  - **Suaje (tabla)**: genera la tabla del suaje. Una ranura del ancho de la regla de acero (corte, hendido y perforado por separado: 0.71 mm = 2 pt, 1.05 mm = 3 pt…) sobre cada línea del suaje, con **puentes** (cada ≈60 mm, 2 mm, nunca en esquinas) para que la tabla no se desarme; opción de **espejo en X**. Si la regla es más gruesa que el kerf se hacen 2 pasadas paralelas; si el haz es más ancho que la regla, falla. Solo láser (una fresa normal no hace ranuras de 0.7 mm). Verificaciones: ancho de ranura, tabla entre ranuras (<2.5 mm), puentes, mesa, parámetros del láser.
  - **Piezas**: el modo anterior (contorno de cada pieza en MDF/acrílico/adornos; los hendidos solo se marcan).
- Por defecto: nesting de cartón → Suaje; piezas/otros → Piezas. El modo viaja en el paquete `.nestbox`.
- Pendiente para el suaje real: contramatriz (zurco), contorno y barrenos de la tabla, muescas de regla, y revisar contra las fotos de suajes reales.
- Tests: `tests/cam_test.py` (modo suaje), `tests/ui_cam_test.py`.

## v0.10.5 — Vista 3D del CNC: espesor y herramienta
- Nuevo campo **Espesor del material** (láser / suaje; 15 mm por defecto en modo suaje, 3 mm en piezas) que se dibuja en la placa 3D con cota y etiqueta ("Espesor 15 mm", "Material 700 × 1000 mm"). En fresadora se sigue usando espesor + sobrecorte.
- La herramienta se ve completa: fresa con su diámetro real, portaherramientas y husillo; o cabezal láser con boquilla y haz que aparece al cortar. Un anillo sobre la superficie marca la posición aunque la fresa mida pocos mm.
- Casilla **Seguir la herramienta** (cámara cercana que acompaña el corte; "Ajustar" la desactiva).
- Corrección: la placa del material no se dibujaba en 3D (se leía mal el tamaño de la hoja).

## v0.10.6 — Vista 3D del CNC: ejes, vistas y pantalla grande
- Triedro XYZ (X rojo, Y verde, Z azul) en la esquina; al hacer clic en un eje la cámara mira a lo largo de él. Ejes también en el cero de trabajo de la máquina.
- Barra de vistas: Iso, Superior, Frontal, Trasera, Izquierda, Derecha (encuadran la placa completa).
- Ventana más grande (hasta 1800 px) y botón **Ampliar** que oculta el panel lateral y los resultados para dejar solo la vista; "Reducir" regresa.
- El encuadre inicial considera la placa completa aunque sea mayor que la mesa.

## v0.10.7 — Plano del suaje: caja abierta / plana / plegado parcial
- Nuevo selector **Estado de la caja** en el diálogo del plano: Cerrada, Abierta (cuerpo armado y solapas abiertas), Plana (desplegada) o Plegado parcial (con deslizador 0–100 %).
- Se combina con la vista elegida (isométrica, frente, atrás, lateral, superior o giro/elevación libres). La imagen sale en el recuadro del plano de detalle y como imagen principal de la hoja del cliente; el título del recuadro cambia según el estado ("CAJA ABIERTA", etc.). Las vistas secundarias de la hoja del cliente siguen con la caja cerrada.

## v0.10.8 — Ajuste a la resolución de pantalla
- **Escala automática** que ahora mira ancho *y* alto de la ventana: pantallas grandes se amplían (sin pasar lo que permite el alto), y las chicas o bajitas (p. ej. 1366×650) se reducen hasta 80 % para que nada se amontone. Sigue habiendo A−/A+ y "Auto".
- **Más lienzo:** con ventana ancha (≥1700 px) los botones de exportar pasan al encabezado y la barra de herramientas queda en una sola fila; en pantallas bajas los controles y el panel de resultados son más compactos. Un clic en la barra de arrastre del panel de resultados lo oculta/muestra.
- **Corrección:** con escala distinta de 100 % el "Ajustar" recortaba la hoja y el arrastre/medición quedaban desfasados (coordenadas del navegador sin compensar el zoom). Ya se compensa en hoja, editor vectorial y acomodo manual.

## v0.10.9 — "+ Generar sangrado" ya no borra tus ajustes
- Al generar el sangrado desde la tarjeta del diseño se recreaba el diseño y se perdían los zurcos de pegado y otros ajustes. Ahora se conservan todos (zurcos y su paso/ángulo/margen, solapa de pegado, modo de giro, calibre, cantidades, fibra…) y también los roles de líneas que ya habías cambiado. Prueba de regresión en `ui_bleed_test.py`.

## v0.10.10 — Auditoría de "ajustes que se pierden"
Revisé todos los lugares donde un diseño se reconstruye (generar sangrado, cambio de unidades, limpiar trazos sueltos, "Editar en el diseñador", restaurar sesión al recargar) y corregí lo que perdía datos:
- **Editar en el diseñador** y volver al nesting: ahora conserva cantidad, fibra, zurcos de pegado, solapa, giro, calibre, etc. (antes volvía a valores por defecto).
- **Cambiar unidades / limpiar trazos sueltos:** las líneas que habías eliminado reaparecían; ahora siguen eliminadas (helper común `NBRoles`).
- **Recargar la página:** se conservan también la caja del catálogo de origen (`box_id`) y la etiqueta del diseño.
- Las notas del acomodo que escribe el servidor ("Compared methods…", "spacing is measured…", etc.) ahora se muestran en español cuando la interfaz está en español.
- Nueva prueba `tests/ui_keepsettings_test.py`.

## v0.10.11 — Plano del suaje: vista 3D en vivo
- Nueva **vista previa 3D en vivo** en el diálogo del plano (pegada arriba mientras mueves los controles): giro, elevación, vista, estado de la caja y plegado la redibujan al instante (~0.25 s), sin esperar al PDF.
- **Arrastra sobre la imagen para girar** la caja; los deslizadores se actualizan solos.
- El PDF ya no se regenera mientras arrastras: se marca como "cambios pendientes…" (atenuado) y se actualiza al soltar. Los demás datos del formulario se siguen actualizando solos tras una pausa.
- Prueba `tests/ui_planlive_test.py`.

## v0.10.12 — Ficha técnica del suaje
- El plano PDF incluye una hoja «Ficha técnica del suaje» con los campos de la etiqueta del suajero (corte, doblez, medio corte, glue flap, perforado A/B/C, precorte, calibre, madera, pinza, sacabocados) y los metros de regla por tipo y diseño.
- Se edita en el diálogo del plano (se puede omitir); corte, doblez y madera se recuerdan entre trabajos.
- Los metros son longitud de trazo del dibujo (no incluyen muescas ni puentes).

## v0.10.13 — Valores por defecto de la prensa Eticom
- Pliego 750 × 530 mm (preset «750 × 530 (Eticom)»), pinza 10, cola 10, izquierda 5, derecha 5. Quien ya tenga valores guardados en su navegador conserva los suyos.

## v0.10.15 — Guardar / abrir proyecto
- Nuevos botones «💾 Guardar proyecto» y «📂 Abrir proyecto» junto a las exportaciones.
- Guarda un archivo .json con la geometría completa de cada diseño (no solo una referencia), sus roles
  de línea, sangrado, grano y cantidades — se puede reabrir después en esta misma computadora, en otra,
  o más adelante en una versión con más funciones, sin depender de que el servidor conserve el trabajo.
- Disponible tanto en la versión completa como en NestBox Lite.

## v0.10.16 — Fix: NestBox Lite — añadir sangrado y editar líneas no funcionaban
- Causa real: varias funciones globales (`afterDesigns`, `afterNest`, `afterResults`, etc.) se consultan
  como propiedad `window.nombre` antes de llamarse por su nombre suelto. En un script clásico, una función
  declarada en el nivel superior crea también esa propiedad en `window` automáticamente — pero al minificar
  el bundle de Lite, Terser renombraba la declaración (y todas sus llamadas) de forma consistente, salvo el
  acceso `window.nombre`, que es un literal de propiedad y no se toca. Tras minificar, `window.afterDesigns`
  dejaba de existir y el `if (window.afterDesigns)` siempre era falso, así que toda la cadena de "hooks"
  que usan sangrado, calibre, grupos y editor de líneas nunca se ejecutaba en el build Lite.
- Fix: esos nombres ahora se reservan explícitamente en la configuración de Terser (`lite/minify.mjs`) para
  que no se renombren, sin perder la ofuscación del resto del código.
- Verificado con pruebas automatizadas contra el bundle real de Lite: el botón de sangrado aparece, el POST
  a `/api/box/bleed` se dispara y el rol cambia correctamente; los selects de rol del editor de líneas
  también responden sin errores.

## v0.10.17 — NestBox Lite: reportar errores de JS al archivo de registro
- Lite oculta la consola/devtools a propósito (protección del código), así que cuando algo truena ahí del
  lado del navegador, antes era invisible — ni el usuario ni nosotros lo veíamos.
- Ahora cualquier error de JavaScript (`window.onerror`) o promesa rechazada sin atrapar se manda solo,
  en segundo plano, a `POST /api/_debug/jslog`, que lo agrega a `<carpeta de datos>/client_errors.log`
  (en el .exe: `%LOCALAPPDATA%\NestBoxLite\data\client_errors.log`).
- No cambia nada visible para quien usa la app; es puramente diagnóstico para cuando alguien reporte
  "algo no funcionó" y no tengamos forma de ver qué pasó en su navegador.

## v0.10.18 — Fix: NestBox Lite — con 2+ diseños, la vista previa (antes de nestear) solo mostraba el primero
- Mismo patrón del fix de sangrado (v0.10.16), en otra función: `previewItems` (la vista «Ver en el
  pliego» antes de calcular el nesting) se consulta como `window.previewItems` pero se llama como
  `previewItems()`. Terser la reservaba... salvo que a esta no la habíamos agregado todavía. Con 2+
  diseños subidos, esa vista previa caía siempre al resultado de "un solo diseño en el origen",
  dando la impresión de que solo se había acomodado el primero (aunque el cálculo del nesting en sí
  — una vez corrías «Calcular nesting» — sí tomaba ambos diseños correctamente).
- De paso se encontró y arregló el mismo patrón en `extraBody` (bajo riesgo: solo afecta opciones de
  sobrantes/plancha que Lite no expone, pero se dejó consistente).
- Verificado con los archivos reales reportados por Eticom: la vista previa ahora muestra ambos
  diseños, igual que en la versión completa.

## v0.10.19 — Fix: NestBox Lite — los botones de exportar/guardar/abrir no hacían nada en el .exe
- Causa real: el .exe de escritorio corre dentro de pywebview (backend edgechromium), que no muestra
  el diálogo nativo de "Guardar como" para una descarga normal de navegador — el clic no hacía nada
  visible. Para esto se había agregado un puente JS↔Python (`desktop.py` expone `save_export`/
  `save_bytes`, usados por `nbDownloadUrl`/`nbDownloadBlob` en `lite.js`).
- Pero el puente no se activaba para "DXF para troquelado", "SVG" ni "Reporte de nesting (CSV)":
  `session.js` ya intercepta en fase de captura, antes que cualquier otro listener, todo clic sobre
  un enlace `/api/layouts/.../export/...` (para revisar que el nesting siga vivo en el servidor antes
  de descargar) y corta la propagación del evento (`stopImmediatePropagation`) — así que el listener
  nuevo en `lite.js` nunca llegaba a ejecutarse para esos tres botones. "Exportar PDF" sí funcionaba
  porque su enlace se quita antes del clic (abre un menú/descarga directa en otra función).
- Fix: en vez de competir con ese interceptor, `session.js` ahora llama directamente a
  `nbDownloadUrl` cuando detecta el puente de pywebview, justo después de confirmar que el layout
  sigue existiendo en el servidor (y de sanarlo si hace falta). Se quitó el listener redundante que
  nunca se ejecutaba.
- Verificado con los archivos reales de Eticom: los 5 botones (PDF, DXF, SVG, CSV, Guardar proyecto)
  llaman correctamente al puente nativo cuando está presente, y siguen descargando por el navegador
  normal cuando no lo está (navegador de escritorio / futura versión web) — sin regresión.

## v0.10.20 — Fix: el PDF exportado cambiaba de medidas al volver a subirlo
- `export_pdf` (el "archivo de producción limpio" que exporta tanto Lite como la app completa) dibujaba
  el pliego reducido/ampliado para caber en una hoja A3/A4 fija, y anotaba la escala ("scale 1:X") en
  vez de dibujar a tamaño real. El importador de PDF no tiene forma de saber esa escala — lee las
  coordenadas del PDF asumiendo tamaño real — así que si volvías a subir ese PDF como un suaje nuevo,
  las medidas salían multiplicadas por esa escala.
- Fix: la página del PDF ahora es exactamente del tamaño del pliego (más los márgenes fijos del título
  y el resumen), así que todo se dibuja a escala 1:1 real — ya no hay escala que perder al reimportar.
  El encabezado ahora dice "true size (1:1)" en vez de la escala. Esto aplica tanto a Lite como a la
  app completa (es el mismo exportador); una hoja de pliego grande ya no cabe en un papel A3/A4 normal,
  pero a cambio el archivo sirve como maestro del dibujo a tamaño real, no solo como prueba visual.
- Nota: este PDF sigue siendo el pliego completo nesteado (todas las copias acomodadas, con márgenes
  de prensa). Para recuperar un diseño exacto tal cual estaba antes de nestear (sobre todo si el pliego
  tiene 2+ diseños distintos mezclados), la forma correcta sigue siendo "Guardar proyecto" / "Abrir
  proyecto", no resubir este PDF.
- Verificado con los archivos reales de Eticom: el tamaño reportado al resubir el PDF ahora coincide
  exactamente con el tamaño real del pliego (antes salía escalado). También probado con un pliego de
  3x2 m (63 cajas) para confirmar que una página de ese tamaño no da problemas.

## v0.10.21 — Ahora se puede subir un .ai (Illustrator)
- Illustrator guarda los .ai como PDF por dentro cuando la opción "Crear archivo compatible con
  PDF" está activada al guardar (es la opción por defecto en las versiones actuales), así que el
  mismo lector de PDF que ya usábamos (pymupdf) puede abrirlo directo — solo hacía falta reconocer
  la extensión `.ai` y mandarla por el mismo camino que un PDF.
- Si ese archivo viene sin esa opción activada (formato nativo/legado de Illustrator, que no es
  PDF), se avisa con un mensaje claro pidiendo activarla y volver a exportar, o guardar/exportar
  como PDF, SVG o DXF en su lugar.
- Aplica igual en la app completa y en Lite (es el mismo importador); también se agregó a la zona
  de carga de etiquetas. Los textos de "Suelta aquí…" ahora dicen "SVG, PDF, AI o DXF".
- Verificado con un .ai real (una charola): se leyeron 49 líneas agrupadas por color correctamente,
  igual que con un PDF. Como con cualquier archivo nuevo, hay que revisar/corregir los roles
  (corte/hendido/sangrado) que la herramienta adivina por color — eso no cambia con este fix.

## v0.10.22 — Diseñador de cajas: círculos, líneas que se auto-fusionan, y recortar
Tres mejoras al editor manual del "Diseñador de cajas" (`static/studio.js`), para que se comporte
más como un CAD (AutoCAD/SolidWorks) y no solo como un editor de nodos:
- **Círculos**: nueva herramienta (⊙ / tecla `C`). Clic en el centro, clic otra vez para fijar el
  radio (se ve en vivo, con la medida en mm); Esc cancela. Como el motor de geometría solo maneja
  polilíneas (igual que los círculos que ya se importan de un DXF/PDF/SVG), un círculo se guarda
  como un polígono cerrado de 64 lados — visualmente indistinguible de un círculo real a cualquier
  zoom razonable.
- **Auto-fusión de líneas alineadas**: al dibujar una línea nueva que toca el extremo de otra línea
  del mismo tipo (corte/hendido/etc.) y queda perfectamente alineada con ella, las dos dejan de ser
  dos líneas y pasan a ser una sola automáticamente — ya no hay que unirlas a mano. Lo mismo pasa si
  arrastras un nodo (o cambias su x/y, o la longitud/desplazamiento de un segmento en el panel) hasta
  que quede alineado con su vecino: el nodo redundante se elimina solo. Esto NO toca las formas
  cerradas con muchos puntos (círculos, contornos importados) — ahí cada punto se respeta tal cual,
  para no deformar una curva.
- **Recortar (Trim)**: nueva herramienta (✂ / tecla `T`). Clic sobre el pedazo de una línea que
  sobra, hasta donde cruza otra línea — ese pedazo desaparece y la línea queda cortada justo en el
  cruce (si no hay ningún cruce en esa línea, se avisa "No se encontró un cruce..."). Funciona sobre
  líneas abiertas y sobre formas cerradas (en una forma cerrada, recortar un tramo la convierte en
  una línea abierta con el hueco donde se recortó).
- Las tres herramientas aplican igual en la app completa y en NestBox Lite (es el mismo
  `studio.js`); el diseñador de cajas no está en la lista de módulos que excluye Lite.
- Verificado con Playwright contra el servidor real: dos líneas dibujadas de punta a punta y
  alineadas se fusionan en una sola (y una esquina en ángulo NO se fusiona); el círculo crea un
  polígono cerrado de 64 puntos; una línea recortada en un cruce queda exactamente del largo
  esperado, terminando en el punto del cruce. También se revisaron manualmente los casos de deshacer
  (Ctrl+Z) / rehacer sobre cada herramienta nueva.

## v0.10.23 — Barra de herramientas del Diseñador de cajas, reordenada
La barra de edición del "Diseñador de cajas" se veía amontonada: todas las herramientas (Nodos,
Línea, Círculo, Recortar, Borrar, Cambiar tipo, Dividir, el selector de tipo de línea, deshacer/
rehacer y el botón de sangrado) se apilaban en la misma fila que el zoom y los interruptores de
Cotas/Márgenes/Números/Fibra, sin ningún orden — "un montón de botones amontonados".
- Ahora el botón "✎ Editar líneas" se queda junto a Seleccionar/Medir, igual que antes, pero el
  set completo de herramientas de edición solo aparece — en su **propia barra**, con fondo gris
  para distinguirla — una vez que entras a editar. Ya no compite por espacio con el zoom ni con
  los interruptores de arriba.
- Dentro de esa barra, las herramientas quedan agrupadas y con etiqueta: "✓ Terminar edición"
  (botón azul, bien visible) · grupo "HERRAMIENTA" (Nodos/Línea/Círculo/Recortar/Dividir/Cambiar
  tipo/Borrar, como botones conectados tipo CAD) · "TIPO DE LÍNEA" con el menú de Corte/Hendido/
  Perforado/Zurco · deshacer/rehacer · y, a la derecha, el campo de sangrado. Cada herramienta
  ahora tiene su explicación como tooltip al pasar el mouse, además del texto de ayuda de abajo.
- Es solo una reorganización visual (HTML/CSS) — ningún atajo de teclado, comportamiento ni dato
  cambia; las pruebas de círculo/fusión/recortar siguen pasando igual, en la app completa y en
  NestBox Lite (revisado con capturas de pantalla de ambas).

## v0.10.24 — Diseñador de cajas: borrar un círculo completo, y un cursor tipo CAD
Dos ajustes pedidos tras probar la barra reordenada de v0.10.23:
- **Círculo atorado**: antes, al terminar de dibujar un círculo (clic en el centro + clic para el
  radio), la herramienta se quedaba en modo "Círculo" — el siguiente clic dibujaba OTRO círculo en
  vez de dejarte seleccionar o borrar el que acabas de hacer. Ahora, en cuanto se termina el
  círculo, el editor regresa solo a la herramienta "Nodos", igual que pasaría en cualquier programa
  de CAD al completar una figura puntual.
- **No se podía borrar el círculo completo**: la herramienta "Borrar" solo quitaba un tramo diminuto
  del contorno (porque, por dentro, un círculo son 64 segmentitos rectos) y dejaba el resto del
  círculo roto ahí. Ahora, un clic sencillo sobre cualquier figura CERRADA (un círculo, un contorno
  importado) la borra COMPLETA de una vez — se resalta en rojo antes de hacer clic, para que quede
  claro qué vas a borrar. En una línea abierta (un tramo normal dibujado a mano) el comportamiento
  no cambia: un clic borra solo ese tramo, y Shift+clic sigue borrando el trazo completo si hace
  falta.
- **Cursor tipo "lápiz"**: al dibujar una línea o un círculo, el punto donde vas a hacer el próximo
  clic ahora se marca con una pequeña cruz (no solo un círculo de puntos), como en SolidWorks o
  AutoCAD; y mientras arrastras el radio del círculo, el centro queda marcado con un punto sólido.
- De paso se corrigió un error de JavaScript latente (`Cannot read properties of undefined`) que
  podía aparecer al borrar una figura que el mouse seguía "sobrevolando" justo después — ya no pasa.
- Verificado con Playwright: al terminar un círculo la herramienta activa es "Nodos"; un clic sobre
  el círculo (sin Shift) lo borra completo en un solo paso, sin errores de consola; capturas de
  pantalla del cursor tipo cruz y del resaltado rojo de "se va a borrar completo" revisadas a mano.

## v0.10.25 — Iconos en la barra del Diseñador de cajas, y cursor de lápiz
A partir de la referencia de la barra de croquis de SolidWorks que mandó el cliente:
- Cada botón de herramienta (Nodos, Línea, Círculo, Recortar, Dividir, Cambiar tipo, Borrar) ahora
  tiene su propio icono (cruz, línea diagonal, círculo con centro, tijeras, línea con nodo, línea
  sólida/discontinua, bote de basura), además del texto — se ve y se reconoce más rápido, al
  estilo de un programa de CAD de verdad.
- **Cursor de lápiz**: al activar cualquier herramienta que coloca o afecta geometría (Línea,
  Círculo, Recortar, Dividir, Cambiar tipo, Borrar), el cursor del mouse cambia a una cruz de
  dibujo (como en SolidWorks/AutoCAD), en vez de quedarse como la manita de siempre. Con "Nodos"
  (seleccionar/mover) el cursor vuelve a ser el normal.
- Verificado con Playwright: el cursor es cruz en las 6 herramientas de colocar/afectar geometría y
  vuelve a la normal en Nodos y al salir de edición; sin errores de consola; capturas de los iconos
  revisadas a mano en la app completa y en NestBox Lite.
- Queda pendiente, a decidir con el cliente: más herramientas de boceto tipo SolidWorks (rectángulo,
  polígono, arco de verdad en vez de solo círculo completo, acotar/cotear manualmente una medida,
  espejo, desfase/offset, redondear esquina). Se preguntó por separado cuáles priorizar antes de
  construirlas, para no adivinar el alcance.

## v0.10.26 — Diseñador de cajas: herramienta de Rectángulo y Acotar manualmente
De las herramientas tipo SolidWorks pendientes, el cliente eligió estas dos para construir primero:
- **Rectángulo**: clic en una esquina y clic otra vez en la esquina opuesta — se ve en vivo el
  rectángulo y sus medidas (ancho/alto) mientras se arrastra. Igual que el Círculo, al terminar pasa
  directo a Nodos para poder seleccionarlo o borrarlo de una vez. Las líneas nuevas se auto-fusionan
  con las que ya tocan y están alineadas, igual que con la herramienta Línea.
- **Acotar manualmente** ("Cota"): clic en dos puntos (con el mismo imán a nodos existentes que las
  demás herramientas) para colocar una cota permanente entre ellos — línea con flechas en ambos
  extremos y la medida en mm sobre una placa blanca, igual que una "Cota inteligente" de un programa
  CAD. A diferencia de Círculo/Rectángulo, esta herramienta se queda activa para poder ir colocando
  varias cotas seguidas sin tener que volver a seleccionarla. Shift+clic sobre una cota ya puesta la
  borra. Las cotas se guardan aparte de las líneas de corte/hendido/perforado/zurco — son solo una
  anotación visual para comunicar medidas, nunca afectan la geometría de corte — y viajan con la caja:
  se guardan y se recuperan al abrir la caja de nuevo desde el catálogo.
- Verificado con Playwright (app completa y NestBox Lite): el rectángulo agrega una sola figura
  cerrada de 4 puntos y vuelve a Nodos; la cota se queda activa tras colocar una, permite colocar
  varias seguidas, Shift+clic borra la correcta, y las cotas sobreviven guardar y volver a abrir la
  caja desde el catálogo; sin errores de consola.

## v0.10.27 — Tres correcciones reportadas al probar Rectángulo y Cota
- **No había forma de solo moverse**: con cualquier herramienta de dibujo activa (Línea, Rectángulo,
  Círculo, Recortar, Dividir, Cambiar tipo, Cota, Borrar) ya no se podía arrastrar la vista — solo con
  "Nodos" se podía. Ahora, mantener presionada la barra espaciadora (o arrastrar con el botón central
  del mouse, que ya funcionaba) mueve la vista sin importar qué herramienta esté activa ni perder el
  lugar donde se estaba dibujando. El cursor cambia a manita mientras tanto. Se agregó un recordatorio
  de esto en el texto de ayuda de cada herramienta.
- **"Cambiar tipo" tomaba cada línea suelta, no la figura completa**: en una figura cerrada (un
  círculo, un rectángulo), un clic con "Cambiar tipo" solo convertía el pequeño tramo de la
  tessellation donde se dio clic, dejando el resto del círculo con su tipo anterior — se veía como un
  pedacito de otro color pegado a la figura. Ahora, igual que con "Borrar", un clic en una figura
  cerrada cambia el tipo de la figura completa de una vez (se resalta con el color del tipo elegido
  antes de hacer clic). Una línea abierta dibujada a mano sigue permitiendo mezclar tipos tramo por
  tramo, que es útil ahí.
- **Las cotas no se podían ajustar**: no había manera de escribir un valor distinto para una cota ya
  puesta, ni de usarla para cambiar el tamaño del círculo que mide. Ahora, clic en una cota ya puesta
  (sin Shift) abre un panel con la medida actual para escribir un número nuevo:
  - Si la cota mide entre dos puntos del mismo círculo (por ejemplo su diámetro), cambiar el número
    redimensiona el círculo completo de forma pareja alrededor de su propio centro — tal cual una cota
    "manejadora" de un programa CAD.
  - Si mide cualquier otra cosa (una línea, una distancia libre), el extremo donde se originó la cota
    queda fijo y el otro extremo (junto con cualquier nodo real pegado a él) se mueve para que la
    distancia coincida con el número escrito.
  - Shift+clic sigue borrando la cota, como antes.
- Verificado con Playwright: arrastrar con espacio mantiene la herramienta y no empieza a dibujar;
  "Cambiar tipo" en un círculo cambia las 64 líneas que lo forman de una sola vez; editar la cota de
  un círculo cambia su radio en la proporción exacta escrita, y editar la cota de una línea mueve el
  extremo correcto sin tocar el otro; sin errores de consola.

## v0.10.28 — El círculo se edita como un solo objeto (al estilo SolidWorks)

El cliente pidió emular el entorno de dibujo de SolidWorks: que la selección no deje "basura"
seleccionada, que un círculo se tome como una sola pieza en vez de sus 64 nodos, y que el centro
sirva para medir/ajustar el radio directamente, como en un sketch de SolidWorks.

- **Un círculo ya no muestra sus 64 nodos** en la herramienta "Nodos": ahora solo se ve una manija en
  su centro (una cruz dentro de un cuadrito), igual que el punto de centro de un círculo de sketch en
  SolidWorks. Esto aplica únicamente a figuras cerradas que de verdad son circulares (todos sus puntos
  equidistantes de su propio centro); un rectángulo o una figura irregular se sigue editando nodo por
  nodo como antes.
- **Arrastrar el centro mueve el círculo completo** a cualquier parte del dibujo, sin deformarlo.
- **Arrastrar el anillo (el borde) cambia el radio** de forma pareja alrededor del centro, con una
  etiqueta flotante mostrando el radio en vivo mientras se arrastra.
- **Un clic en el centro (sin arrastrar) selecciona el círculo completo** y abre un panel para escribir
  el radio exacto en milímetros — cambia el tamaño al instante al valor escrito. El mismo panel tiene
  un botón para borrar el círculo entero.
- **Un clic en espacio vacío ahora sí quita la selección por completo** (del círculo, de una cota, de
  cualquier cosa) — ya no se quedaba nada marcado de antes.
- Suprimir (Delete/Backspace) con un círculo seleccionado borra la figura completa, no un solo punto.
- Esto es puramente del editor: por dentro un círculo sigue siendo el mismo polígono de 64 puntos de
  siempre (igual que las versiones anteriores), así que los archivos de caja, el troquel exportado y
  el resto del sistema no cambian en nada — solo cambia cómo se ve y se manipula dentro de "Nodos".
- Verificado con Playwright (app completa y NestBox Lite): al entrar a "Nodos" un círculo muestra
  exactamente una manija de centro y ningún nodo de tessellation; arrastrar el anillo agranda el radio
  sin mover el centro; arrastrar el centro mueve el círculo sin cambiar el radio; un clic en el centro
  abre el panel de radio editable y escribir un número nuevo redimensiona exacto; un clic en vacío
  cierra el panel y quita la selección; sin errores de consola ni regresiones en ninguna de las
  pruebas anteriores (soldado de líneas, recorte, círculo, rectángulo, cotas, cursor del editor,
  edición de segmentos).

## v0.10.57 — Lengüetas y solapas de polvo "atravesando" la tapa en la vista 3D

Reportado con una caja real (tuck-end angosta, 85×25×85mm con ventana circular): al llegar a
"Cerrada", la solapa de polvo y la lengüeta de cierre se veían asomando por encima de la tapa, con
una separación visible, en vez de quedar ocultas debajo. Confirmado con el archivo `.nestbox` real
del cliente que esto SÍ era la pose final (no un paso intermedio de la animación, como se sospechó
al principio).

Causa: el algoritmo que decide qué tanto se "hunde" cada panel para evitar que las láminas de cartón
se encimen (`solveLayers` en `fold3d.js`) solo corrige el orden entre dos paneles cuando sus láminas
literalmente se atraviesan. Al resolver un encimamiento real entre la lengüeta y la solapa de polvo,
el algoritmo empujaba la solapa de polvo varios pasos hacia afuera — lo suficiente para que ya no
chocara con nada — pero sin nada que evitara que terminara del lado equivocado de la tapa (sin llegar
a atravesarla, así que nunca se detectaba como un problema nuevo).

Arreglo: se agregó un paso adicional, después de resolver los encimamientos, que revisa cada par de
paneles cuya "huella" (en planta) se superpone de verdad y que quedan a una altura parecida, y
corrige su orden relativo si no coincide con el orden que ya implican sus valores por defecto (la
lengüeta más adentro, luego la solapa de polvo, con la tapa siempre más afuera/visible) — sin
importar si ese par llegó a chocar directamente o no.

Verificado con el archivo real del cliente (reproducido en un arnés de prueba aislado que carga
`fold3d.js` directamente): la solapa de polvo y la lengüeta ahora quedan correctamente ocultas detrás
de la tapa en la pose "Cerrada", desde cualquier ángulo de cámara. Sin regresiones: se corrió toda la
batería de pruebas (`fold_test`, `fold_shallow_test`, `fold_window_test`, `strays_test`,
`ui_panelroles_test`, `ui_glueside_test`, `ui3d_test`, `ui_3dui_test`) y se revisó visualmente una
caja normal (`pacdora_like`, de ajuste apretado) para confirmar que se sigue viendo igual de limpia
que antes. Este bug era puramente de la vista previa 3D — el troquel 2D y el PDF para el cortador
nunca se vieron afectados.

## v0.10.56 — Aviso falso "panel no es rectangular" en paneles con ventana

Reportado junto con el caso de la solapa de pegado: una caja con una ventana circular en el panel
base mostraba la advertencia "El/los panel(es) de cuerpo P5 no son rectangulares: puede faltar un
hendido...". Causa: esa verificación compara el área del panel contra su rectángulo envolvente para
detectar paneles con forma irregular (probable hendido faltante) — pero desde que las ventanas restan
su área real del panel (v0.10.53), cualquier panel con ventana baja esa proporción por debajo del
umbral aunque su CONTORNO siga siendo perfectamente rectangular. Corregido para comparar contra el
área del contorno exterior únicamente (ignorando huecos), que es lo que esta verificación realmente
pretende medir.

## v0.10.55 — "Solapa de pegado: Interna" no funcionaba en cajas reales (3D)

El cliente reportó que, aunque toda la caja se ve bien doblada en 3D, la solapa de pegado
siempre queda por fuera de la caja en vez de por dentro, aun cuando ya existe un control
"Solapa de pegado: Interna/Externa" en la barra del 3D.

Diagnóstico: ese control SÍ existía y su mecánica (`solveLayers()` en `static/fold3d.js`) decide
el lado comparando la normal 3D de la solapa de pegado contra la normal de cada pared real, para
encontrar con cuál pared queda traslapada. El problema estaba en cómo se calculaba esa normal
(`slab()`): tomaba solo DOS aristas arbitrarias del polígono (`edges[0]` y una tercera parte del
camino) y hacía su producto cruzado. Para un panel de 4 esquinas limpias esto funciona, pero un
panel real casi nunca tiene exactamente 4 puntos (quedan vértices extra de los cálculos de
intersección de hendidos) — y si esas dos aristas elegidas resultan paralelas, el resultado es
una normal inválida (`[0,0,0]` o una dirección sin sentido). Con eso, el solver nunca encontraba
qué pared correspondía a la solapa, y el control "Interna/Externa" no tenía ningún efecto real: la
solapa se quedaba en el desfase con el que nació, que podía ser el lado equivocado.

**Corregido**: la normal ahora se calcula con el método de Newell (suma sobre TODAS las aristas
del polígono), que es correcto sin importar cuántos vértices tenga el panel ni si hay puntos
colineales. Agregada `tests/ui_glueside_test.py` (prueba real de navegador, con la plantilla
Tuck-end) que confirma que "Interna" y "Externa" ahora sí producen resultados distintos y que
cada pared doblada termina con una normal 3D válida.

Recordatorio: el control vive en la pestaña 3D, junto al calibre del cartón — "Solapa de pegado:
Interna (por dentro) / Externa (por fuera)".

## v0.10.54 — El hueco seguía perdiéndose en cajas reales (varias figuras cerradas, no un solo contorno)

El cliente reportó que, tras v0.10.53, su círculo seguía apareciendo en 3D (y las pestañas de arriba
y abajo se veían "escalonadas"). Diagnóstico: `build_cut_regions()` (nueva en v0.10.53) solo
conservaba el hueco correctamente cuando TODO el contorno de corte era una sola figura cerrada que
ya abarcaba toda la geometría — el atajo rápido. La mayoría de cajas reales (como la del cliente,
con varios paneles/pestañas, cada uno su propia figura cerrada) no cumplen esa condición y caían al
camino de respaldo (`polygonize`), que seguía con el bug original: un simple `unary_union` de las
caras solo puede SUMAR área, nunca "perforar" un hueco — así que el círculo se volvía a rellenar ahí
también.

**Corregido**: el camino de respaldo ahora identifica qué caras quedan encerradas dentro de otra
(usando el anillo EXTERIOR de cada cara para la prueba de contención — usar la cara tal cual fallaba
cuando `polygonize` ya le había puesto su propio hueco, porque un polígono-con-hueco no "contiene" lo
que cae exactamente en su hueco) y las resta en vez de unirlas. Agregado un cuarto escenario a
`tests/fold_window_test.py` que reproduce exactamente este caso (el contorno como DOS rectángulos
separados + el círculo, en vez de un solo contorno) — fallaba con el bug descrito, pasa ahora.

(La nota del cliente sobre las pestañas escalonadas tenía la misma causa raíz: con el círculo todavía
como Hendido en vez de Corte, el sistema lo trataba como una solapa circular real, con su propio
gozne, y esa solapa extra desordenaba el cálculo del "renglón" principal de paneles — afectando
pestañas sin relación geométrica con el círculo. Verificado que cambiar el círculo a Corte también
corrige eso. Explicado directamente al cliente, sin necesitar cambios adicionales de código.)

## v0.10.53 — Ventanas/huecos reales en el plegado 3D + rol manual de cualquier solapa (no solo pegado)

El cliente reportó dos cosas sobre la vista "Suaje"/3D, con el círculo que convirtió en "ventana"
en el editor: (1) en 3D se veía como un disco naranja flotando en medio de la caja en vez de un
hueco real, y en la vista 2D de paneles aparecía como su propio panel "P8" independiente; (2) solo
puede decir cuál solapa es la de pegado (el selector "Solapa de pegado"), pero no tiene forma de
corregir qué es cualquier OTRA solapa (polvo, cierre, lengüeta, base/cuerpo) cuando la detección
automática se equivoca.

**Causa raíz de (1)**: `build_silhouette()` (usada para TODO — nesting, plegado, etc.) rellena a
propósito cualquier hueco de la geometría de corte, porque para anidar en la hoja solo importa la
silueta exterior de la pieza. Eso es correcto para nesting, pero significa que el modelo de plegado
(`app/fold.py`) nunca llegaba a ver el hueco del círculo: para cuando `analyse()` recibía la
silueta, el hueco ya estaba "rellenado" — por eso el círculo terminaba como un panel suelto en vez
de un hueco real.

**Arreglado**: nueva función `build_cut_regions()` (`app/geometry.py`), hermana de
`build_silhouette()` pero que SÍ conserva como hueco real cualquier contorno cerrado de Corte que
quede estrictamente dentro de otro (resta la geometría en vez de rellenarla); `_fold_model()` ahora
usa esta versión solo para el plegado (nesting sigue usando la silueta rellena, sin cambios). Con el
hueco ya presente en la geometría que recibe `analyse()`, se agregó `_split_windows()` en
`app/fold.py`: cualquier cara aislada (sin ningún doblez tocándola) que esté encerrada dentro de
otra se saca de la lista de paneles y se registra como un hueco real de la que la contiene — ya no
es un panel/solapa, es una abertura (fold3d.js ya sabía dibujar huecos reales de un panel, solo
nunca recibía la información). La vista 2D de paneles también se corrigió para dibujar cada panel
como una forma con "evenodd" (antes un `<polygon>` simple, que no podía representar un hueco).

**Para (2)**: generalizado el mecanismo de "Solapa de pegado" — ahora, con "Paneles" activado, hacer
clic en CUALQUIER panel abre un menú para decir qué es (Base, Cuerpo, Pegado, Polvo, Cierre,
Lengüeta, Ninguno, o Automático para quitar la corrección), no solo para marcarlo como pegado. Se
guarda por diseño en `d.role_overrides` (nuevo campo persistente, igual que `glue_flap`) y se manda
al backend como `forced_roles`; `app/fold.py`'s `analyse()` lo aplica después de la clasificación
automática (nunca acepta rol "pegado" ahí — para eso sigue estando el selector dedicado, que el
nuevo menú también ofrece como atajo).

Probado: `tests/fold_window_test.py` (nuevo, a nivel geometría: un círculo encerrado se vuelve hueco
de su panel contenedor, no un tercer panel; el override manual se aplica; "pegado" se rechaza ahí),
`tests/ui_panelroles_test.py` (nuevo, navegador real: círculo dibujado en el editor → no aparece
como panel extra, sí como hueco; clic en un panel real abre el menú, aplicar "Polvo" y luego
"Automático" funcionan) y una captura de la vista 3D confirmando el hueco real (fondo visible a
través del panel, ya no un disco flotante). Regresión completa del editor + `fold_test.py` +
`fold_shallow_test.py` + `strays_test.py` — sin fallos. (`static_lite/` no se reconstruyó esta vez —
fold3d.js y la vista 3D no están en NestBox Lite; si el panel-role-menu de `app.js` se necesita ahí,
reconstruir con `lite/build_static_lite.sh` antes del próximo empaquetado del .exe.)

## v0.10.52 — Corrige "Desfase" en círculos: un vértice casi-duplicado bloqueaba la operación completa

El cliente reportó que al usar "Desfase" sobre el círculo que convirtió en "ventana", el panel
siempre mostraba "Esa figura no se puede desfasar esa distancia — un segmento colapsaría a
longitud cero", sin importar qué distancia escribiera. Un círculo se guarda internamente como un
polígono de 64 vértices (`circlePts`); tras pasar por varias ediciones (cada una corre
`autoIntersect`/`weldCollinear`), puede quedar con dos vértices consecutivos a una fracción de mm
de distancia — un remanente de esas operaciones, no algo que el usuario hizo mal. `offsetChainPts`
veía ese segmento de longitud ~0 y rechazaba TODA la figura, sin importar el valor de distancia
(el problema estaba antes de siquiera aplicar la distancia).

**Corrección**: `offsetChainPts` ahora descarta cualquier vértice que esté a menos de 0.001mm del
anterior (y, en una figura cerrada, revisa también el cierre entre el último punto y el primero)
antes de calcular los segmentos — el contorno real de la figura no cambia, solo se ignora el
vértice sobrante. Agregado el escenario 4 a `tests/ui_offset_test.py` (un círculo con un vértice
casi-duplicado inyectado deliberadamente, reproduciendo el caso reportado): antes de esta
corrección fallaba con el mismo mensaje que vio el cliente; ahora el desfase se aplica
normalmente. Regresión completa del editor repetida — sin fallos.

## v0.10.51 — Nueva herramienta "Desfase": una línea paralela a un corte con esquinas, en un clic

El cliente reportó, con captura, lo difícil que fue dibujar una línea de Hendido paralela a un Corte
que da vuelta en una esquina (varios segmentos en zigzag): tuvo que colocar cada nodo a mano y
acotar CADA tramo recto por separado a la misma distancia (se ven cuatro cotas de "2.1 mm" repetidas
en su captura) — tedioso, y solo tan preciso como cada Cota individual. Pidió "un flujo de trabajo
más sencillo para este tipo de ajustes".

**Nueva herramienta "Desfase"** (grupo Modificar, junto a "Lado curvo"): clic en cualquier línea y la
herramienta seguida TODO el tramo conectado que pasa por ahí (mismo tipo de línea, se detiene en una
ramificación o en un extremo suelto — así nunca adivina de más en un cruce ambiguo), muestra ese
tramo resaltado en morado, y con una distancia + un checkbox "Hacia adentro" + un tipo de línea nuevo
agrega una línea paralela exacta a TODO el tramo de una sola vez, con las esquinas correctamente
"inglete" (la intersección real de cada par de segmentos desfasados vecinos, no dos tramos paralelos
sueltos). Si la línea clicada es una figura CERRADA (un rectángulo, un contorno importado), desfasa
el contorno completo de una vez — misma convención que "Cambiar tipo"/Borrar ya usan para cerrado vs.
abierto. La línea original no se toca; el resultado se agrega como una línea nueva.

Implementación (`static/studio.js`): `chainFromPath(pi0)` arma la cadena caminando por nodos
compartidos entre paths del mismo rol (`g`), deteniéndose en cuanto un nodo tiene más de un vecino
sin usar (rama) o ninguno (extremo); `offsetChainPts()` desfasa cada segmento con la MISMA rotación
de normal para toda la cadena (no recalculada por segmento, para no voltearse en una esquina cóncava)
y calcula cada vértice interior como la intersección real de las dos rectas infinitas vecinas (con
respaldo al punto bruto si son casi paralelas); `applyOffset()` agrega el resultado como un path
nuevo y corre weldCollinear/autoIntersect/solveConstraints como cualquier otra herramienta.

Probado en navegador real (`tests/ui_offset_test.py`, 3 escenarios): (1) una cadena de 3 segmentos en
escalera se desfasa como un solo trazo, cada vértice a exactamente 5mm de su segmento original (medido
contra la recta infinita, no el segmento recortado); (2) una 4ta línea del mismo tipo compartiendo un
nodo con la cadena (una ramificación real) detiene correctamente el recorrido ahí, sin arrastrarla;
(3) un rectángulo cerrado se desfasa completo, "Hacia adentro" lo encoge como se espera. Nota para
quien repita pruebas similares: los dos primeros intentos de este mismo test fallaron por motivos NO
relacionados con la herramienta — una `ST.box.paths = []` directa (saltándose el flujo normal de la
app) deja el render en un estado vacío que ya tenía un bug preexistente (ancho/alto negativo de un
`<rect>` por un bbox mal calculado sobre un arreglo vacío), y coordenadas de prueba que sin querer
caían encima de la plantilla de caja ya presente provocaban cruces reales con ESA geometría, no con
la del test. Ninguno de los dos es un bug de esta función. Regresión completa del editor
(`ui_fillet_test`, `ui_bulge_test`, `ui_dim_visual_line_test`, `ui_anchor_test`, `ui_relations_test`,
`ui_smartdim_test`, `ui_dim_cross_shape_test`, `ui_dim_self_size_test`, `ui_dim_rigid_shape_test`,
`ui_circleobj_test`, `ui_trim_isolated_test`, `ui_circle_crossshape_dim_test`, `ui_rect_corner_test`,
`ui_dim_pin_test`, `ui_relation_survives_weld_test`, `ui_weld_relid_test`, `ui_angle_field_test`,
`ui_centerviz_test`) — sin regresiones.

## v0.10.50 — Botón "?" junto a "Tipo de línea" en el editor: explica Corte/Hendido/Perforado/Zurco donde se eligen

El cliente pidió una guía para diferenciar Corte, Hendido, Perforación y Zurco al editar un suaje a
mano — sabe que "Corte" es la orilla real de la caja, pero no cuál usar para un doblez, para la
solapa de pegado, para el sangrado, etc. Resulta que esa guía YA EXISTE: el "Glosario" del encabezado
(arriba a la derecha, visible en cualquier pantalla, incluida el editor) ya trae a Corte, Hendido,
Perforado, Sangrado y Zurcos de pegado explicados con dibujo — el cliente simplemente no lo había
visto, porque no hay ningún indicio en el editor de que ese glosario responda justo la pregunta que
se hace ahí (cuál tipo usar al convertir una línea).

En vez de escribir una guía nueva, se conectó la ya existente al lugar exacto donde se necesita:
junto al selector "Tipo de línea" / "Convertir a" (el mismo que se resaltó en v0.10.49 para "Cambiar
tipo") ahora hay un botón "?" que abre la misma ficha ilustrada del Glosario — Corte, Hendido,
Perforado o Zurco, la que esté elegida en ese momento en el selector — sin salir del editor. Cambiar
la selección y volver a pulsar "?" muestra la ficha del nuevo tipo. El mecanismo (`qb()`/`showPop()`,
en `static/app.js`) ya existía y se usa en toda la pantalla de nesting; solo hacía falta un botón ahí
que no estaba. El color del ejemplo en la ficha del Glosario puede no coincidir pixel a pixel con el
color que se ve en el editor (son ilustraciones genéricas compartidas, no capturas reales) — vale la
pena saberlo si alguna vez se reporta como inconsistencia, pero no afecta el texto explicativo.

Sin cambios en la lógica de dibujo ni en los tipos de línea en sí — solo un punto de entrada nuevo a
contenido que ya existía. Verificado en navegador real: el botón abre la ficha correcta para cada uno
de los 4 tipos, y vuelve a mostrar la correcta tras cambiar la selección; sin errores de consola.
Regresión completa del editor (`ui_fillet_test`, `ui_bulge_test`, `ui_dim_visual_line_test`,
`ui_anchor_test`, `ui_relations_test`, `ui_smartdim_test`, `ui_dim_cross_shape_test`,
`ui_dim_self_size_test`, `ui_dim_rigid_shape_test`, `ui_circleobj_test`, `ui_trim_isolated_test`,
`ui_circle_crossshape_dim_test`, `ui_rect_corner_test`, `ui_dim_pin_test`,
`ui_relation_survives_weld_test`, `ui_weld_relid_test`, `ui_angle_field_test`, `ui_centerviz_test`) —
sin regresiones.

## v0.10.49 — Barra de herramientas del editor agrupada por función; "Cambiar tipo" ahora señala dónde elegir el tipo nuevo

El cliente reportó, sobre la v0.10.48, dos cosas distintas: que la barra de herramientas del editor
(Nodos, Línea, Rectángulo, Círculo, Recortar, Dividir, Redondear esquina, Lado curvo, Cambiar tipo,
Cota, Relación, Borrar) ya es difícil de "leer" de un vistazo — eran 12 íconos seguidos, todos del
mismo tamaño, sin ninguna separación salvo la etiqueta genérica "HERRAMIENTA" al principio — y que al
usar "Cambiar tipo" se perdía primero *encontrando* el selector "Tipo de línea" (al final de esa
misma fila larga, sin ninguna relación visual con el botón "Cambiar tipo") y luego entendiendo *cómo*
usarlo (el hint no decía dónde elegir el tipo nuevo).

**Barra reordenada por grupos**, cada uno su propia etiqueta y su propio bloque de botones separado
por una línea vertical, en el orden natural de uso: *Seleccionar* (Nodos) → *Dibujar* (Línea,
Rectángulo, Círculo) → *Modificar* (Recortar, Dividir, Redondear esquina, Lado curvo, Cambiar tipo) →
*Anotar* (Cota, Relación) → Borrar aparte, al final. (Un primer intento agrupaba con `<span>`s sueltos
y el flexbox a veces separaba la etiqueta de un grupo de sus propios botones al hacer wrap a la
siguiente línea — se corrigió envolviendo etiqueta+botones de cada grupo en un solo contenedor
`.tgrp` que no se puede partir.)

**"Cambiar tipo" ahora se explica solo**: mientras esa herramienta está activa, el selector "Tipo de
línea" se renombra a "Convertir a" y se resalta (fondo e marco color ámbar) — ya no hace falta
adivinar cuál de los controles de la barra es el relevante. El texto de ayuda también lo dice ahora
explícitamente ("Primero elige el tipo nuevo en 'Convertir a', a la derecha... Luego clic en...").

Reempaquetar 12 botones en 5 grupos en vez de 1 cambia cuántas líneas ocupa la barra (sigue
ajustándose sola, sin scroll), lo que mueve el canvas (`#view`) unos pocos píxeles — `tests/
ui_relations_test.py` dependía, sin saberlo, de ese desplazamiento exacto: al mover el click al
centro EXACTO de dos círculos ya concéntricos (mismo punto para ambos), cuál de los dos "gana" el
hit-test es un desempate de sub-píxel, y antes resultaba ganar circA por casualidad de layout. Se
corrigió la prueba para que confirme con `E.hov` cuál círculo tiene realmente enfocado antes de
arrastrar, en vez de asumirlo por posición — más robusta a futuro, independiente de este tipo de
cambios de layout no relacionados. De paso quedó documentado un comportamiento real del solver de
restricciones: en "Concéntrico", el círculo de índice más bajo (el dibujado primero) es el que manda
— arrastrar el otro lo regresa a esa posición en vez de mover a ambos. No es parte de este cambio y
no se tocó, pero vale la pena saberlo si se reporta como "rara vez no puedo mover uno de dos círculos
concéntricos".

Sin regresiones: suite completa del editor viejo (`ui_fillet_test`, `ui_bulge_test`,
`ui_dim_visual_line_test`, `ui_anchor_test`, `ui_relations_test`, `ui_smartdim_test`,
`ui_dim_cross_shape_test`, `ui_dim_self_size_test`, `ui_dim_rigid_shape_test`, `ui_circleobj_test`,
`ui_trim_isolated_test`, `ui_circle_crossshape_dim_test`, `ui_rect_corner_test`, `ui_dim_pin_test`,
`ui_relation_survives_weld_test`, `ui_weld_relid_test`, `ui_dim_edge_interior_test`,
`ui_dim_line_rigid_test`, `ui_dim_line_test`, `ui_dim_offset_test`, `ui_dim_overshoot_test`,
`ui_dim_radius_test`, `ui_angle_field_test`, `ui_centerviz_test`) — todas en navegador real, todas OK.

## v0.10.48 — Nueva herramienta "Lado curvo": un lado recto se vuelve curva sin dibujar un círculo ni recortar nada

El cliente reportó que lo de v0.10.47 (grados de libertad por color, autorrelaciones) no se veía
en absoluto en su editor — con razón: todo eso vive en `/sketch2`, el prototipo nuevo y separado
del solver de restricciones, no en el editor de producción (`static/studio.js`, donde el cliente
de verdad trabaja sus cajas). `/sketch2` sigue sin plantillas de caja, catálogo, exportar DXF/SVG,
etc., así que todavía no reemplaza al editor viejo para el trabajo real — eso quedó aclarado.

El problema de fondo que el cliente reportó SÍ es en el editor viejo: quiere que un lado completo
de un rectángulo se vuelva curvo (un lado "abultado", como un extremo semicircular), y el camino
manual — dibujar un círculo tangente a mano a las dos aristas perpendiculares y luego Recortar lo
sobrante — crea un nodo donde no debería (el círculo es un polígono de 64 lados, así que una
tangencia real casi nunca cae limpia) y "es casi imposible" de recortar bien. Es exactamente el
mismo problema de raíz que ya motivó la herramienta "Redondear esquina" (v0.10.42, ver el comentario
de `filletCornerPts` en el código) para ESQUINAS — aquí es lo mismo pero para un LADO completo.

Mismo remedio: una herramienta nueva, "Lado curvo", que calcula la curva exacta en un paso. Clic en
un lado recto, escribe un radio (el mínimo — la mitad del largo del lado — da un semicírculo
exacto, que es el caso normal) y presiona Enter: ese lado se reemplaza en su lugar por el arco
exacto entre sus mismos dos extremos, sin dibujar ningún círculo ni recortar nada. Caja "Cóncavo"
para que la curva vaya hacia adentro en vez de hacia afuera (una muesca en vez de un bulto) —
"afuera" se decide solo, comparando contra el centro del contorno, igual de razonamiento que ya usa
`closedShapeInfo` en otras partes de este archivo para distinguir círculos.

Pruebas nuevas (`tests/ui_bulge_test.py`, en navegador real): radio por defecto = exactamente la
mitad del lado (semicírculo), arco hacia afuera a la distancia correcta del centro del lado;
casilla "Cóncavo" lo manda hacia adentro; un radio menor al mínimo se rechaza con aviso y no toca
la figura. Sin regresiones en el resto del suite del editor viejo (`ui_fillet_test`,
`ui_dim_visual_line_test`, `ui_anchor_test`, `ui_relations_test`, `ui_smartdim_test`,
`ui_dim_cross_shape_test`, `ui_dim_self_size_test`, `ui_dim_rigid_shape_test`, `ui_circleobj_test`,
`ui_trim_isolated_test`, `ui_circle_crossshape_dim_test`).

## v0.10.47 — sketch2: grados de libertad por color (como SolidWorks) y autorrelaciones (horizontal/vertical/perpendicular/tangente solas)

Investigando el repo `AICodeForgedev/cadaddy` (un CAD 2D estilo AutoCAD, en Rust, que el cliente
pidió revisar) encontré que su módulo `constraints` (el solver de restricciones geométricas, igual
de propósito que nuestro `sketch2/solver.js`) tiene dos piezas que a `sketch2` todavía le faltaban.
Licencia FSL-1.1 (no copiable tal cual para un competidor directo, como ya se documentó para
`lamina`), así que esto es una reimplementación propia a partir de la IDEA, no código portado.

**1) Grados de libertad por color.** `sketch2` ya mostraba un número de "grados de libertad" en la
barra de estado, pero calculado de forma ingenua: parámetros libres menos NÚMERO de ecuaciones de
relación. Eso sobre-cuenta en cuanto dos relaciones son redundantes/ya implícitas (por ejemplo, una
perpendicular que ya queda forzada por otras tres), y nunca decía QUÉ punto en particular seguía
libre. Se reemplazó por un análisis real vía el RANGO del Jacobiano de restricciones en la
configuración actual (`SketchSystem.dof()` en `solver.js`), igual de fondo que `constraints::dof`
de CADaddy: con un solver de eigenvalores de Jacobi sobre JᵀJ (nuevo, `jacobiEigenSymmetric`,
ya que no hay numpy en el navegador) se saca el rango real y el espacio nulo; cuánto de ese espacio
nulo cae en el x/y de un punto (o el radio de un círculo) dice si ESE punto en particular sigue
libre o ya quedó totalmente definido por las relaciones, aunque el resto del boceto no. Puntos
sigue mostrando azul si aún tiene libertad, blanco si el usuario lo fijó a mano, y ahora verde
(mismo verde que ya usaba la barra de estado para "Totalmente definido") si quedó fijo solo por las
relaciones — el equivalente, adaptado al lienzo oscuro, del azul/negro de SolidWorks. Líneas y
círculos se pintan igual según si AMBOS extremos ya quedaron fijos.

**2) Autorrelaciones por tolerancia.** Al terminar de dibujar/arrastrar algo, si una línea quedó a
menos de 1° de horizontal o vertical, o dos líneas conectadas en un mismo punto quedaron a menos de
1° de ser paralelas o perpendiculares, o un círculo quedó a menos de 0.05mm de tocar una línea/otro
círculo, ahora se agrega sola la relación EXACTA correspondiente (sin pedir nada, sin duplicar una
que ya exista) — mismo criterio de tolerancia que `constraints::auto` de CADaddy. Esto es
justo lo que el cliente había pedido para `/sketch2`: "que no genere nodos no deseados al mover" y
que funcione más como SolidWorks en general.

Pruebas nuevas: `sketch2/test/solver_test.js` (sanity del eigensolver de Jacobi contra una matriz de
valores propios conocidos; 4 escenarios de `dof()`: sub-definido, totalmente definido, sobre-
definido-pero-consistente, y en conflicto — confirmando que `dof()` por sí solo NO distingue
redundante de conflictivo, por diseño, y que es `solve().converged` quien sí lo hace) y
`tests/ui_sketch2_dof_test.py` (en navegador real: colores correctos en un rectángulo totalmente
acotado vs. un punto libre de girar; una línea a 0.3° de horizontal, dos líneas conectadas a 0.4° de
perpendicular, y un círculo a 0.02mm de tangente, las tres quedando EXACTAS tras la autorrelación).
Sin regresiones en el resto del suite de `/sketch2` y del motor CAD viejo (`ui_sketch2_test`,
`ui_trim_isolated_test`, `ui_circle_crossshape_dim_test`, `ui_cadtools_test`, `ui_fillet_test`,
`ui_dim_visual_line_test`, `ui_anchor_test`, `ui_relations_test`, `ui_smartdim_test`,
`ui_dim_cross_shape_test`, `ui_dim_self_size_test`, `ui_dim_rigid_shape_test`, `ui_circleobj_test`).

## v0.10.46 — El nesting ya usa los 2 núcleos de la máquina: mismo tiempo de espera, más densidad y más rápido en varios diseños

Petición del cliente: "Avanza con la mejora del nesting". Antes de tocar nada investigué a fondo
`app/nesting.py` (el motor real, en Python, no el de `lamina` que se había revisado antes como
referencia): ya hace nesting de forma real con máscaras rasterizadas + convolución FFT para
encontrar huecos libres, búsqueda de patrones periódicos (para que las pestañas de piezas vecinas
se entrelacen), relleno voraz del sobrante, nesting multi-diseño con cuotas por cantidad, y una
verificación/reparación con geometría exacta al final — ya es más sofisticado que el algoritmo NFP
básico de `lamina` en varios sentidos, así que portar ese algoritmo hubiera sido un paso atrás. Le
pregunté al cliente qué quería mejorar concretamente: "que aproveche mejor el material" y "que sea
más rápido".

Encontré que la máquina solo tiene 2 núcleos de CPU, y el motor de nesting los usaba como si
tuviera uno solo: `shape_nest()` prueba 2 orientaciones del pliego (normal y rotado 90°) una
DESPUÉS de la otra, partiendo el tiempo disponible a la mitad para cada una; y `_nest_multi()`
(varios diseños en un mismo pliego) prueba hasta 120 layouts al azar uno tras otro en un solo hilo,
mientras el segundo núcleo estaba completamente ocioso todo ese rato.

Cambio: ambas búsquedas ahora corren en 2 hilos a la vez (no procesos — el trabajo pesado real es
convolución FFT y rasterizado con PIL, que sueltan el GIL de Python, así que 2 hilos sí usan el
segundo núcleo de verdad, sin el riesgo de un pool de procesos dentro de un servidor web ya
multi-hilo). En `shape_nest()`, las 2 orientaciones del pliego ahora corren en paralelo y cada una
recibe el tiempo COMPLETO disponible (ya no la mitad) — mismo tiempo de espera de antes, pero el
doble de profundidad de búsqueda por orientación. En `_nest_multi()`, la búsqueda de 120 layouts al
azar se parte en 2 búsquedas independientes de 60 cada una, cada una con su propio `Ctx` (caché de
máscaras/mapas libres) para que no compartan estado mutable entre hilos — nada de candados, cada
hilo solo lee sus propios datos — y al final se queda con el mejor resultado de los dos.

Medido con `tests/engine_test.py` (effort="fast", sin cambiar ninguna expectativa de la prueba):
los casos con 2-3 diseños pasaron de ~4.5-8s a ~1.1-4.4s (hasta ~2x más rápido) completando SIEMPRE
los 120 layouts de antes (antes el límite de tiempo cortaba la búsqueda en 72-112). Los casos de un
solo diseño tardan un poco más (bordean el mismo tiempo máximo configurado por el nivel de esfuerzo,
nunca lo pasan) a cambio de buscar con el doble de profundidad por orientación de pliego. En ningún
caso bajó la cantidad de cajas que caben ni se rompió la verificación geométrica exacta.

Sin regresiones: `tests/engine_test.py`, `tests/verify_test.py`, `tests/rotmode_test.py`,
`tests/bleed_test.py`, `tests/jobplan_test.py`, `tests/strays_test.py`,
`tests/fold_shallow_test.py` — todas pasan igual que antes.

## v0.10.45 — Recortar ya no se niega en una pieza ya aislada (la cuerda dentro de un círculo, o medio círculo de un clic)

El cliente reportó (con captura) que al usar "Recortar" en el tramo de una línea que pasa por
dentro de un círculo (una especie de diámetro), aparecía "No se encontró un cruce en esa línea
para recortar" — aunque ese pedazo es justo el que se quiere quitar. Causa: `trimAt()` solo
calculaba cruces del TRAMO exacto donde se dio clic contra los demás trazos. Como `autoIntersect()`
ya había partido la línea justo donde cruza al círculo, el tramo de en medio es un segmento corto
cuyos dos extremos YA SON los cruces — no tiene ningún cruce propio dentro de sí mismo, así que el
código se negaba. Lo mismo pasa si se le da clic directo a la propia orilla del círculo lejos de
donde la línea lo cruza (ese pedacito del polígono de 64 lados tampoco cruza nada por sí solo,
aunque el círculo completo sí cruza más adelante).

Arreglado: cuando el tramo clicado no tiene cruce propio, ahora se recorre la cadena de puntos de
esa misma figura en ambas direcciones hasta encontrar un vértice que coincida con un punto de OTRA
figura (es decir, un cruce real que `autoIntersect()` ya dejó ahí), y se quita todo lo que esté
entre esos dos vértices — igual que SolidWorks con "Recortar entidades" sobre un círculo aproximado
por un polígono. Si no hay nada que lo limite en ninguna dirección (una figura totalmente aislada),
se borra completa, también igual que SolidWorks. Esto deja recortar correctamente tanto la cuerda
interna de una línea que atraviesa un círculo, como medio círculo de un solo clic en su propia
orilla (el arco complementario queda como figura abierta).

Prueba nueva: `tests/ui_trim_isolated_test.py` (confirmado que falla sin el arreglo, con el mensaje
exacto de "sin cruce", y pasa con él). Sin regresiones en el resto de pruebas de Recortar/CAD
(`ui_cadtools_test`, `ui_fillet_test`, `ui_dim_visual_line_test`, `ui_anchor_test`,
`ui_edcursor_test`, `ui_sets_test`, `ui_cadfix_test`).

## v0.10.44 — Mover un círculo que cruza un rectángulo ya no mueve la cota del rectángulo; el reconocimiento de círculo aguanta más ediciones

El cliente reportó (con capturas) que al mover un círculo completo (arrastrando su centro) que
cruzaba un rectángulo cercano, una Cota que medía una cara del rectángulo se movía sola, sin que
el rectángulo en sí se hubiera movido. Causa raíz: `autoIntersect()` inserta a propósito la MISMA
coordenada del cruce en las DOS figuras por separado (un punto en el anillo del círculo, otro en
la arista del rectángulo) — correcto para dibujar el cruce, pero `syncDimsTo()` (la función que
mantiene una Cota "pegada" al nodo donde está puesta) solo comparaba por coordenada, sin saber a
qué figura pertenecía cada una. Si el extremo de una Cota del rectángulo coincidía con esa
coordenada compartida, se movía junto con el círculo solo porque la copia del círculo en ESE mismo
punto sí era parte de lo que legítimamente se estaba moviendo. Arreglado: `syncDimsTo()` ahora solo
confía en un par (posición vieja, posición nueva) si, después del movimiento, nada más en el
boceto sigue ocupando la posición vieja — si alguna otra figura que NO se movió sigue exactamente
ahí, lo que una Cota tenga anclado en ese punto es de esa otra figura, no de la que se arrastró.

De paso, se investigó el otro síntoma de la misma captura: que el círculo "se le hicieron nodos" y
se pudo deformar en una figura rara arrastrando cada uno. El código ya protege esto (un círculo
detectado por `closedShapeInfo()` solo expone UN mango -- su centro -- nunca sus 64 puntos de
la aproximación poligonal); en las pruebas no se logró romper esa protección con el cruce normal
circulo-rectángulo, pero si varias ediciones seguidas (mover + cruzar + redimensionar, repetido)
acumulan suficiente margen de redondeo, el criterio de "qué tan redondo es" podía perder el margen
y dejar de reconocerlo como círculo. Se amplió esa tolerancia (de 0.05&nbsp;mm/1.5% a 0.08&nbsp;mm/3%
de spread) para darle más colchón a ediciones repetidas sin arriesgar que una figura realmente NO
circular (un polígono de 8+ lados) se confunda con un círculo. Si vuelve a pasar, lo ideal es
mandar el archivo/export exacto de ese momento para encontrar el disparador preciso.

Pruebas nuevas: `tests/ui_circle_crossshape_dim_test.py` (reproduce el bug exacto con un clic real
de arrastre sobre el centro del círculo, confirmado que falla sin el fix y pasa con él) y
`tests/ui_dim_cross_shape_test.py`. Sin regresiones en el resto del suite (cotas, círculo, radio,
anclas, relaciones, Suaje).

## v0.10.43 — Botón "Editar líneas" duplicado en la pestaña Suaje (y el que se veía bien era el que fallaba)

El cliente reportó que al entrar a la pestaña Suaje (viendo el resultado de un nesting, modo
"carton") aparecían DOS botones "✎ Editar líneas" uno al lado del otro, y que solo uno de los
dos funcionaba. Diagnóstico equivocado al primer intento: asumí que el botón propio de
`studio.js` (`#edOn`) era el bueno y el de `sets.js` (`#tbEditDie`, pensado para entrar al editor
desde la vista de resultados) era el que sobraba — resultó ser justo al revés. `#edOn` solo hace
algo cuando `state.mode === "design"` (`edAvailable()` lo exige); en modo "carton" (viendo el
Suaje de un diseño ya nesteado) `startEdit()` se sale sin hacer nada, en silencio. `#tbEditDie`
SÍ funciona ahí porque antes de llamar a `startEdit()` cambia a modo "design" para ese diseño.
El bug real: `studio.js` mostraba `#edOn` sin importar el modo (nunca se ocultaba al entrar a
"carton"), así que los dos botones coincidían y el que se veía "más oficial" (el de adentro del
lienzo) era justo el que no hacía nada. Arreglado en la raíz: `#edOn` ahora se oculta cada vez
que `edAvailable()` es falso, revisado en cada `render()` (no solo cuando se abre/cierra el modo
edición) para que el cambio de modo/pestaña lo actualice siempre. Prueba existente
(`ui_sets_test.py`) actualizada para afirmar explícitamente que `#edOn` se queda oculto en modo
carton.

## v0.10.42 — Nueva herramienta "Redondear esquina" (fillet); el botón "📏 Cota" ya mide la línea completa, no solo el tramo clicado

El cliente probó el botón "📏 Cota" de v0.10.41 y reportó que "no [funcionó] correctamente lo de
seleccionar una línea y que automáticamente aparezca la cota de esa línea completa, solo aparece una
línea de cota a un punto en el aire". Causa: lo que se ve como UNA línea recta en pantalla a veces son
varias líneas pequeñas por debajo — un cruce con otra línea (`autoIntersect()`) parte una línea recta en
el punto de cruce para poder recortarla ahí después, sin que se note ningún quiebre visual, y ese corte
NO se vuelve a fusionar automáticamente (a diferencia de un punto duplicado por accidente, que sí se
fusiona con `weldCollinear()`). El botón media solo el tramo físico bajo el clic, deteniéndose en ese
punto de cruce invisible — exactamente "una cota a un punto en el aire". Arreglo: nueva función
`visualLineExtent()` — el botón ahora camina desde el tramo clicado por sus vecinos colineales en ambas
direcciones hasta encontrar el verdadero final visual de la línea, antes de colocar la cota.

También probó hacer redondeos de esquina a mano (dibujar un círculo cerca de la esquina, intentar
dejarlo tangente a ojo, y usar Recortar para cortar la esquina) y le salió "No se encontró un cruce en
esa línea para recortar" — y por separado reportó que "hacer que el círculo sea tangente a las líneas
fue muy difícil, ya que no hay relación que las pueda enlazar". Ambos apuntan al mismo problema: ese
workflow manual es frágil (si el círculo se queda aunque sea una fracción de milímetro corto de tocar
la línea, Recortar no encuentra cruce — eso no era un bug, era el workaround fallando por imprecisión).
En vez de arreglar el workaround, se agregó una herramienta dedicada **"Redondear esquina"**: clic en
una esquina (donde se juntan dos bordes rectos), escribe el radio, Enter — y calcula e inserta el arco
tangente exacto ella sola (la construcción CAD estándar: punto de tangencia a `R / tan(ángulo/2)` de la
esquina sobre cada borde, centro del arco sobre la bisectriz a `R / sin(ángulo/2)`), sin círculo manual,
sin tangencia a ojo, sin recorte aparte. Si el radio no cabe en esa esquina (los bordes son más cortos
que lo que el radio necesita), avisa y no cambia nada.

(Nota: la relación Tangente círculo-línea SÍ existe ya — pero mueve la LÍNEA hacia el círculo, no el
círculo hacia la línea, lo cual probablemente era parte de la dificultad si el cliente no quería mover
sus paredes. Para redondear esquinas ya no hace falta de todos modos, gracias a la herramienta nueva.)

Pruebas nuevas: `ui_dim_visual_line_test.py` (línea de 150mm cruzada por otras dos, partida en 3 tramos
por `autoIntersect`; clic en el tramo de en medio + botón "Cota" debe medir los 150mm completos, no los
~40mm del tramo clicado) y `ui_fillet_test.py` (redondea una esquina de 90° a 10mm, confirma los puntos
de tangencia, que la esquina original desaparece, que los puntos del arco quedan a exactamente 10mm del
centro, y que un radio demasiado grande para la esquina se rechaza sin tocar la figura). Se re-corrió
toda la suite existente, incluida la Lite, sin fallos.

## v0.10.41 — El rectángulo ya no se puede deformar arrastrando un nodo; cota de una línea en un clic; cotas desplazables (como SolidWorks)

El cliente probó tres cosas más, con un ejemplo donde un rectángulo terminó deformado hasta parecer un
triángulo:

1. "me permitió mover los nodos hasta hacer algo totalmente distinto a un rectángulo ... si así lo
   escogí, ¿por qué puedo modificarlo hasta hacer algo que no es un rectángulo?" — tenía razón: una
   cota de tamaño, una cota de distancia o una relación Paralelo/Perpendicular ya trataban un
   rectángulo de 4 puntos como una sola pieza rígida (v0.10.39/40), pero arrastrar un nodo suyo a mano
   en la herramienta Nodos seguía moviendo solo ESE punto, libre de deformarlo en cualquier
   cuadrilátero. Arreglo: nueva función `rectCornerResize()` — arrastrar una esquina de un rectángulo
   ahora mueve también las dos esquinas vecinas (deslizándolas sobre sus propios bordes actuales, así
   que un rectángulo ya girado por una relación se redimensiona sobre SUS propios ejes, no los del
   mundo) y deja fija la esquina diagonalmente opuesta — el rectángulo nunca deja de ser un rectángulo.
   Mantener Alt mientras se arrastra sigue permitiendo deformarlo a mano, para quien de verdad quiera
   eso.
2. "cuando pongo una cota en la línea, debo seleccionar cada nodo de la línea para poder ponerla, lo
   cual es tardado, si selecciono la línea automáticamente me debería poder dejar poner la cota de esa
   línea" — nuevo botón **"📏 Cota"** en el panel de la Línea (el mismo donde ya está "Largo", "Ángulo",
   "📌 Fijar"): con la línea ya seleccionada en Nodos, un clic coloca su cota de largo, sin tener que
   cambiar a la herramienta Cota ni clicar cada extremo.
3. "me está poniendo la línea de cota sobre la misma línea, debería poder ser como en SolidWorks de que
   pueda ponerla arriba o abajo, o a los lados" — las cotas ahora se pueden ARRASTRAR a un lado (un
   "offset" perpendicular), con líneas de referencia punteadas que las conectan de vuelta a los puntos
   reales que miden — igual que en SolidWorks. Una cota nueva que mide el largo de una línea consigo
   misma (ambos clics sobre nodos literales y adyacentes de la misma línea) ahora además arranca con un
   offset por defecto hacia afuera de la figura, para no nacer encimada en la línea; cualquier otra cota
   (de distancia, de radio, etc.) sigue naciendo igual que siempre.

Pruebas nuevas: `ui_rect_corner_test.py` (arrastra una esquina de un rectángulo, confirma que los 4
ángulos siguen siendo de 90° y que la esquina opuesta no se movió; confirma que Alt+arrastre sigue
permitiendo deformarlo) y `ui_dim_offset_test.py` (botón "📏 Cota" del panel de línea, offset por
defecto no-cero en una cota de largo propio, arrastre de una cota ya colocada, y una cota de distancia
normal que sigue naciendo con offset 0). Se actualizó `ui_dim_self_size_test.py` para seleccionar la
cota de alto por su posición dibujada (ya desplazada), no por el punto medio crudo. Se re-corrió toda
la suite existente (incluida la Lite) sin fallos.

## v0.10.40 — Editar la cota de TAMAÑO propio de una figura ya la redimensiona de verdad (antes no hacía nada)

El cliente probó el caso contrario al de v0.10.39: un rectángulo con su propia cota de alto (35 mm,
entre dos de sus propias esquinas) y una cota de distancia a la pared (15 mm). Al editar la cota de
ALTO (35 → 30 mm), "hace cosas raras" — y, según su respuesta a la pregunta de seguimiento, la cota de
15 mm (la de distancia a la pared) se vio afectada sin tocarla.

Causa: el mismo `rigidShapeHits()` de v0.10.39 que corrigió el caso anterior (una cota de DISTANCIA
movía solo un borde y desarmaba el ALTO) ahora se aplicaba también cuando los DOS extremos de la cota
son esquinas del mismo rectángulo — es decir, cuando la cota mide el tamaño de la figura consigo misma,
no su distancia a otra cosa. En ese caso, expandir el lado "b" a las 4 esquinas incluye también la
esquina "a" (el ancla de la medición): las dos se mueven juntas, la distancia medida entre ellas nunca
cambia (la cota de alto no hacía nada real) y aun así el rectángulo completo se desplazaba, afectando
de rebote cualquier otra cota anclada a él — justo lo que el cliente vio con la cota de 15 mm.

Arreglo: en el respaldo genérico de `setDimDist` (nodo literal a nodo literal) y en la rama
línea-a-línea, se detecta ahora cuándo "a" y "b" son dos esquinas del MISMO rectángulo de 4 puntos. En
ese caso ya no se usa `rigidShapeHits`/traslado rígido completo: se estira la figura de la forma
correcta — se mueve solo la esquina "b" más su otra esquina vecina (la que NO comparte con "a"), dejando
fija la esquina/arista "a" (el ancla). Así la cota de tamaño sí cambia el tamaño real, y cualquier otra
cota que dependía de la esquina/arista que quedó fija (como la distancia a la pared, si el clic al crear
la cota de alto puso esa esquina como "a") permanece intacta; si el lado que se mueve es precisamente el
que comparte esquina con otra cota, esa otra cota cambiará, pero como una consecuencia física real y
esperada de haber estirado la figura por ese lado — no como el error (la cota sin efecto real) que esto
corrige. Se añadió el mismo "modo plano" (`moveLineByTracked`/`linkedMovableHits` con un nuevo parámetro
`plain`) a la rama línea-a-línea, por si el cliente mide el ancho de un rectángulo clicando el interior
de su borde izquierdo y derecho en vez de sus esquinas — el mismo caso, con anclas de tipo "línea" en vez
de nodo literal.

Prueba nueva `ui_dim_self_size_test.py`: un rectángulo (crease) con su propia cota de alto (40 mm, entre
la esquina del lado de la pared y la esquina opuesta) y una cota de distancia a una pared/corte (100 mm);
al editar SOLO la cota de alto a 30 mm, confirma que el alto ahora sí cambia (30 mm), que el borde
cercano a la pared no se movió, y que la cota de distancia se mantiene en 100 mm. Se re-corrió toda la
suite existente (`ui_dim_rigid_shape_test`, `ui_dim_pin_test`, `ui_dim_edge_interior_test`, etc.) sin
fallos, confirmando que el arreglo de v0.10.39 (cota de DISTANCIA ya no desarma el TAMAÑO) sigue intacto.

## v0.10.39 — Una cota de TAMAÑO de una figura ya no se desarma al editar su cota de DISTANCIA

El cliente probó un caso más: un rectángulo (hendido) con dos cotas — una de su propio alto (30 mm,
entre dos nodos del mismo rectángulo) y otra de distancia a la pared de corte (10 mm). Al editar la
cota de distancia a 15 mm, la cota de alto del rectángulo también cambió sola, a 25 mm. Su observación:
"si pongo una cota de tamaño para una figura, debe mantenerse aunque cambie la cota de distancia".

Causa: el arreglo de v0.10.37 mueve el borde tocado por la cota de distancia (y cualquier nodo soldado
a él), pero el rectángulo es una figura de 4 nodos cerrada — mover solo 2 de esos 4 nodos (el borde
cercano) y dejar los otros 2 quietos no traslada el rectángulo, lo **estira** (cambia su alto). La cota
de tamaño nunca actuaba como una restricción real; solo mostraba la medida en el momento de crearla.

Arreglo: nueva función `rigidShapeHits()` — cuando el nodo/borde que una Cota o relación va a mover
pertenece a un **rectángulo simple de 4 puntos o a un círculo de verdad** (detectado igual que antes,
por redondez), ahora se mueven TODOS sus nodos por igual: la figura se traslada completa en vez de
estirarse, así que cualquier cota que mida su propio tamaño (alto, ancho, radio) se mantiene intacta.
Esto es deliberadamente angosto: el contorno PRINCIPAL de la caja también es una figura cerrada (todo
suaje es un contorno continuo), pero casi nunca es un rectángulo de 4 puntos ni redondo — así que sigue
comportándose exactamente igual que antes (mover solo la esquina tocada), evitando que una sola cota
accidentalmente arrastre todo el suaje completo.

Esta misma regla ahora la usan, de forma consistente, la rama línea-a-línea de `setDimDist`, el
respaldo genérico de nodo literal, la cota libre-a-línea, **y** las relaciones Paralelo/Perpendicular
(`rotateLineAround`) — así que girar un borde de un rectángulo pequeño por una relación también gira la
figura completa, no solo esa arista.

Prueba nueva `ui_dim_rigid_shape_test.py`: un rectángulo con su propia cota de alto (40 mm) y una cota
de distancia a una pared; tras editar solo la cota de distancia, confirma que el alto del rectángulo
sigue siendo 40 mm y que el rectángulo se desplazó completo (ambos bordes por el mismo delta). Se
actualizaron las aserciones de `ui_dim_edge_interior_test.py` para reflejar el nuevo comportamiento
(antes esperaba que solo el borde cercano se moviera; ahora, correctamente, se mueve la figura
completa). Se re-corrió toda la suite existente sin fallos.

## v0.10.38 — "Fijar línea" (ancla) para Cotas y relaciones, y Perpendicular/Tangente/etc. ya existían

El cliente probó v0.10.37 con un caso real: una cota entre una pared de corte (con quiebres/dobleces a
los lados) y un rectángulo (hendido). Al editar la cota, esta vez se movió la PARED de corte en vez del
rectángulo — "ahora empujo la línea en vez de mover el rectángulo" — y preguntó si hacía falta una regla
de qué línea mover, o una herramienta para "anclar" líneas, notando además que solo veía la relación
Paralelo, no Perpendicular ni nada parecido a un ancla.

Dos cosas distintas aquí:

1. **Cuál lado se mueve ya es, técnicamente, decisión del usuario — por orden de clic**, igual que en
   v0.10.36/v0.10.37: el primer punto que marcas ("a") se queda fijo, el segundo ("b") es el que se
   mueve al editar el valor. Si el cliente hizo clic primero en el rectángulo y después en la pared, la
   pared es la que se mueve — no es un bug, pero sí una convención fácil de no notar, y en una pared de
   corte con quiebres a los lados, moverla puede verse "raro" porque esos quiebres se re-acomodan.

2. **Perpendicular, Tangente, Concéntrico, Igual y Simétrico ya existen** — hay un menú desplegable
   junto a "Relación" (visible solo cuando esa herramienta está activa) para elegir el tipo; por defecto
   se queda en "Paralelo" la próxima vez. Si no se ve, probablemente la barra de herramientas esté
   recortada por el ancho de la ventana (en las capturas del cliente se ve "Hen…" cortado a la derecha) —
   conviene maximizar la ventana o hacerla más angosta de zoom del navegador para que quepa completa.

Lo que SÍ era un hueco real: la función de **"fijar" (📌) un nodo**, que ya existía para impedir que se
arrastre con el mouse, **no se respetaba** en ninguna de las rutas automáticas — ni al editar una Cota,
ni al aplicar una relación Paralelo/Perpendicular/Tangente. Es decir, fijar un nodo solo protegía contra
arrastrarlo a mano; cualquier otra edición indirecta igual podía moverlo o rotarlo — justo la causa de
fondo detrás de "cosas raras" como el desastre que salió al aplicar Paralelo sobre el segmento
equivocado de la pared (capturas del cliente): esa relación rotó un tramo del contorno sin que nada se
lo impidiera.

Arreglo:
- **Cotas y relaciones ahora respetan los nodos fijados.** `moveLineByTracked()` (usada por Cotas de
  línea-a-línea y por la relación Tangente) y `rotateLineAround()` (usada por Paralelo/Perpendicular)
  excluyen cualquier nodo marcado como fijado — igual que ya pasa al intentar arrastrarlo a mano. Si al
  editar una Cota el lado "b" resulta estar completamente fijado, el código ahora prueba mover el lado
  "a" en su lugar (en vez de solo actualizar el número de la cota sin mover nada real); si ambos lados
  están fijados, no cambia nada y se avisa con el mismo mensaje que ya usa fijar un nodo.
- **Botón nuevo "Fijar línea" / "Desfijar línea"** en el panel de edición de una línea (el que aparece
  al seleccionar un tramo con la herramienta Nodos): fija o desfija los DOS extremos de ese tramo de un
  solo clic, en vez de tener que ir a fijar cada nodo por separado. Esto es justo la "herramienta para
  anclar líneas" que pedía el cliente — ahora se puede fijar la pared de corte (o cualquier línea de
  referencia) para que ninguna Cota ni relación geométrica la pueda mover después.

Prueba nueva `ui_dim_pin_test.py`: fija la pared de corte con "Fijar línea", confirma que una Cota
línea-a-línea edita el RECTÁNGULO en su lugar (sin tocar la pared), y confirma que un intento de relación
Paralelo tampoco mueve ni rota la pared fijada. Se re-corrió toda la suite existente sin fallos.

## v0.10.37 — Cota entre el interior de dos líneas (p. ej. una pared y una figura cerrada): ahora sí mueve la figura real

Después de v0.10.36, el cliente probó el mismo tipo de arreglo con un **rectángulo** (el contorno de un
hendido/solapa) en vez de una línea suelta: colocó una cota desde una pared de corte hasta el borde del
rectángulo y, al escribir un valor nuevo, reportó: "lo que se movió fue la cota, no el rectángulo" — es
decir, nada en el dibujo se movió, solo la flecha de la cota cambió de tamaño.

Causa: v0.10.36 arregló el caso donde la cota toca el NODO de una línea suelta de 2 puntos. Pero aquí el
clic cayó en el **interior** de cada borde (ni sobre un nodo literal del rectángulo ni de la pared),
así que la cota quedó marcada con una referencia de tipo "línea" en AMBOS extremos (`aAnchor`/`bAnchor`
de tipo `line`). El código ya tenía una rama para "un extremo con referencia de línea + el otro extremo
libre" (de v0.10.34), pero explícitamente **no entraba en ningún lado** cuando los DOS extremos eran de
tipo línea — y la rama genérica de respaldo busca nodos literales en esos puntos, que no existen (son
proyecciones, no vértices), así que no había nada real que mover.

Arreglo: nueva rama "LÍNEA A LÍNEA" en `setDimDist` — cuando los dos extremos de la cota son referencias
de línea, el lado "a" (el primer clic) se queda fijo como referencia, y el lado "b" (el segundo clic) se
mueve **completo** mediante una nueva función `moveLineByTracked()` (una versión de la función interna
`moveLineBy()` — ya usada para la relación de tangencia — que además reporta qué nodos movió, para que
cualquier otra cota pegada a esos mismos nodos se actualice). `moveLineBy`/`moveLineByTracked` no solo
mueve los dos extremos de ese borde: también arrastra cualquier nodo soldado a ellos (por ejemplo, los
lados contiguos del mismo rectángulo), así que el rectángulo se estira de forma correcta — el borde
cercano se mueve a la nueva distancia y el borde opuesto se queda donde estaba, sin deformarse.

Prueba nueva `ui_dim_edge_interior_test.py`: una pared de corte y un rectángulo (hendido) separados por
una cota colocada en el interior de ambos bordes; al editar el valor, confirma que la pared (lado "a")
no se mueve, que el borde cercano del rectángulo (lado "b") se desplaza exactamente a la nueva distancia,
y que el borde opuesto del rectángulo se queda intacto. Se re-corrió toda la suite existente sin fallos.

## v0.10.36 — Al editar una cota entre líneas, se mueve la línea completa, no solo el nodo tocado

El cliente reportó (con capturas) que una cota de distancia entre dos líneas paralelas, al editarla,
solo movía el nodo que la cota tocaba directamente — el otro extremo de esa misma línea se quedaba
atrás, torciendo lo que debía seguir siendo una línea recta. Preguntó además si existe (o debería
existir) una jerarquía general: la cota manda sobre la posición de la geometría que referencia, salvo
que una relación explícita (paralelo, perpendicular, concéntrico, etc.) diga otra cosa.

Causa: `setDimDist` (en las dos ramas que mueven geometría al editar una cota) solo movía los nodos que
coinciden exactamente con el extremo de la cota (`dimNodesAt`), sin enterarse de que ese nodo es uno de
los DOS puntos de una línea independiente de 2 puntos (la que dibuja la herramienta "Línea"). Una línea
de 2 puntos no tiene más forma que su posición y ángulo, así que mover solo uno de sus extremos la
dobla — nunca es lo que se quiere.

Arreglo: nueva función `expandRigidLineHits()` — cuando el nodo que la cota va a mover pertenece a una
línea independiente de 2 puntos, se incluye también su OTRO extremo, para que la línea completa se
traslade de forma rígida (ambos extremos por el mismo delta), en vez de solo el nodo tocado. Esto
**no** aplica a la esquina de una figura más grande (un rectángulo, una polilínea): ahí mover solo esa
esquina para reformar el tramo adyacente sigue siendo el comportamiento ya existente y deseado — la
diferencia es si la línea es, por sí sola, una entidad de 2 puntos o solo una esquina de algo más
grande.

Sobre la jerarquía que preguntó el cliente: en un CAD paramétrico "de verdad" (SolidWorks, Fusion 360,
OnShape) no hay en realidad una prioridad fija "cota primero, relación después" — todo (cotas +
relaciones geométricas) se resuelve a la vez como un sistema de ecuaciones; si algo queda
sobre-definido o en conflicto, el programa lo avisa. NestBox Lite no trae un solver de ese tamaño, pero
sigue en la práctica la misma idea que describió el cliente: al editar una cota, la geometría que
referencia se mueve PRIMERO según esa cota, y justo después se vuelven a aplicar las relaciones ya
creadas (`solveConstraints()`, paralelo/perpendicular/concéntrico/igual/simétrico) para que sigan
cumpliéndose — en ese sentido, la cota sí "manda" y las relaciones existentes se reacomodan alrededor
de ella, no al revés.

Prueba nueva `ui_dim_line_rigid_test.py`: dos líneas verticales independientes, una cota entre sus
nodos superiores; al editar su valor, confirma que la segunda línea se desplaza completa y recta (los
dos extremos se mueven exactamente el mismo delta en x, el extremo inferior no cambia de y). Se
re-corrió toda la suite existente (radio, centro-a-línea, sobrepaso, relaciones, soldado de nodos,
etc.) sin fallos.

## v0.10.35 — Arreglo real del "selector" de la Cota: radio, diámetro vs. cuerda, y centro-a-pared

Apenas entregada v0.10.34, el cliente probó las dos cotas nuevas y reportó tres problemas concretos
(con capturas de pantalla): (1) una cota de radio con la flecha claramente pasándose de la orilla del
círculo no referenciaba el centro ni modificaba el círculo al editarla; (2) no estaba seguro de que una
cota "de diámetro" (orilla a orilla) realmente pasara por el centro, sospechando que podía ser sólo una
cuerda; (3) en un plano real y denso, no lograba marcar "primero el centro, después la pared" — pidiendo
además que al seleccionar una línea la cota siempre sea perpendicular, y que al seleccionar una esquina
específica sí se referencie a esa esquina.

Causa encontrada: el "selector" de clic de la Cota (`dimClickPoint`) comprobaba nodo → centro → orilla
de círculo → línea **en ese orden fijo**, cada uno con su propia tolerancia aislada, en vez de comparar
cuál está realmente más cerca del clic. Esto producía exactamente los tres síntomas:
- La tolerancia para "orilla del círculo" (~10px) era demasiado estricta para un clic que, como haría
  cualquier cota de radio real, se pasa un poco de la orilla a propósito (la "línea de referencia").
- Un círculo típico de 64 puntos tiene sus vértices tan juntos entre sí que CUALQUIER clic cerca de su
  orilla cae dentro de la tolerancia de "nodo exacto" de algún vértice — por lo que casi nunca se llegaba
  a reconocer como "orilla del círculo" de verdad, y la cota "diámetro" sólo medía la distancia entre dos
  vértices arbitrarios (una cuerda), sin verificar que estuvieran realmente opuestos.
- En un plano denso con muchos nodos, un clic pensado para "la pared" casi siempre cae dentro de la
  tolerancia de "nodo exacto" de alguna esquina cercana, ganándole a la pared aunque esté más lejos.

Arreglado con un selector unificado: ahora se calculan las CUATRO posibilidades (nodo, centro, orilla de
círculo, interior de línea) y se usa la que esté genuinamente más cerca del clic en píxeles reales —ya no
hay un orden de prioridad fijo que haga ganar a lo que se revisó primero—, con dos ajustes adicionales:
- Los 64 vértices de un círculo real ya NO cuentan como "esquinas" para este selector (nunca tiene
  sentido anclarse a "el vértice número 37" en vez de "la orilla del círculo en este ángulo") — así que
  un clic cerca de la orilla reconoce de verdad el círculo, no un vértice cualquiera.
- La detección de "orilla del círculo" ahora acepta un clic en todo un rango generoso alrededor del
  círculo (no sólo pegado al borde), igual que una línea de referencia real de un plano de CAD, pero el
  punto medido queda siempre exactamente sobre la orilla actual — nunca sobre el clic crudo.
- Una cota "diámetro" (orilla a orilla) ahora sólo se trata como diámetro si los dos puntos están
  realmente opuestos (±15°); si no, es una cuerda y editar su valor ya no deforma el círculo al tamaño
  equivocado.

Verificado con una prueba automatizada nueva que cubre los tres casos exactos reportados (clic con
sobrepaso claro sobre la orilla, cuerda de 60° que NO debe tratarse como diámetro, y centro→pared en un
plano denso con muchos nodos, confirmando que la cota queda perpendicular a la pared). Sin regresiones
ni errores de consola en toda la batería de pruebas anteriores (relaciones geométricas, cotas ancladas,
ángulo editable, soldado/cruce automático, círculo, etc.).

## v0.10.34 — Cota de radio y cota centro-a-línea realmente "vivas"

El cliente reportó, justo después de recibir v0.10.33: "Mismo problema con la cota a una línea, se
mueve la cota, no se modifica la distancia entre la línea y el centro del círculo. Y quise hacer cota
de radio, pero de nuevo, se movió la cota y no modificó el tamaño del círculo".

Causa encontrada: el sistema de Cotas sólo reconocía como "ancladas" las que caían exactamente sobre un
punto literal de la pieza (uno de los nodos de la malla) — nunca el centro de un círculo (que no es
ninguno de sus 64 puntos de malla, es un punto calculado) ni un punto cualquiera sobre el interior de
una línea. Por eso una cota "de radio" (centro → orilla) o una cota de distancia (centro de un círculo
→ una línea) se dibujaban una sola vez con las coordenadas crudas del clic y se quedaban congeladas ahí
para siempre: mover la línea o el círculo movía la cota visualmente (porque el renderizado sigue
dibujando lo que hay guardado) pero la DISTANCIA medida y la capacidad de editar el valor para cambiar
la geometría nunca funcionaron, porque no había ningún concepto de "esta cota mide hasta la orilla de
este círculo" o "esta cota mide hasta esta línea".

Arreglado con un sistema de "anclas" para las cotas, igual en espíritu a como ya funcionan las
relaciones geométricas:
- Al colocar una Cota, si un clic cae sobre el centro de un círculo, sobre su orilla (sin necesidad de
  caer exactamente en uno de sus 64 puntos de malla — ahora se reconoce toda la circunferencia), o
  sobre el interior de una línea (no sólo sus puntas), la cota queda "anclada" a ese elemento en vez de
  sólo a una coordenada congelada.
- Cada vez que algo pudo haberse movido, la cota recalcula en vivo el punto exacto: el centro anclado
  sigue al centro actual del círculo; la orilla anclada sigue el punto exacto de la circunferencia
  actual al mismo ángulo donde se ancló (sin importar si el círculo se movió, o se agrandó por
  arrastre, por el panel de radio, o por otra cota); el punto anclado a una línea se recalcula como el
  pie de la perpendicular sobre la línea en su posición actual.
- Una cota de **radio** (centro + orilla del mismo círculo) ahora, al escribir un nuevo valor, cambia el
  radio real del círculo — exactamente el mismo comportamiento que ya existía para una cota de diámetro
  (orilla a orilla), extendido al caso centro-a-orilla que antes no se reconocía en absoluto.
- Una cota **centro-de-círculo a línea** ahora, al escribir un nuevo valor, mueve el círculo
  perpendicularmente a esa línea (la línea se queda fija) hasta lograr exactamente la distancia
  escrita.
- Las cotas sin ancla (la gran mayoría ya existentes — punto a punto, punto a nodo) siguen
  funcionando exactamente igual que antes; esto es puramente aditivo.

Verificado con dos pruebas automatizadas nuevas: una cota de radio que sigue midiendo el radio real
después de mover el círculo, de cambiar su radio desde el panel, y de escribir un nuevo valor en la
propia cota; y una cota centro-a-línea que sigue midiendo la distancia perpendicular real después de
inclinar la línea, y que al escribir un nuevo valor mueve el círculo (no la línea) a la distancia
pedida. Sin regresiones ni errores de consola en toda la batería de pruebas anteriores (relaciones
geométricas, cotas ancladas clásicas, ángulo editable, soldado/cruce automático, círculo, etc.).

## v0.10.33 — Las relaciones ya sobreviven al "soldado" automático de líneas, y ángulo editable

Después de probar v0.10.32, el cliente reportó que una relación dejaba de sostenerse después de seguir
editando ("se mantuvo la cota en el centro del círculo, pero no se mantuvo la relación con respecto a
la línea"), que no lograba hacer una línea paralela a las de la orilla de la caja, y pidió poder
escribir el ángulo directamente para ajustar una línea — pensando otra vez en el flujo de Sketch de
SolidWorks.

Causa encontrada y arreglada:
- **El "soldado" automático de líneas perdía el id de la relación.** Cada vez que una edición hace que
  dos líneas colineales que se tocan terminen siendo, en los hechos, una sola línea, el editor las
  fusiona en un solo trazo (`weldCollinear`, ya existía desde antes) — pero al crear el trazo fusionado
  se le olvidaba conservar el id estable del que depende una relación para encontrar su línea. En
  cuanto esa fusión ocurría — por ejemplo, al mover o re-angular cualquier línea involucrada en una
  relación hasta dejarla exactamente alineada con otra, como pasa naturalmente al intentar dejarla
  paralela a la orilla de la caja — la relación quedaba huérfana para siempre, sin aviso. Ahora el
  trazo fusionado conserva el id original, así que la relación lo sigue encontrando sin importar
  cuántas fusiones más ocurran después.
- **Ángulo editable en el panel de Línea**: junto a "Largo", ahora hay un campo "Ángulo" donde puedes
  escribir el ángulo exacto que quieres que tenga la línea — gira alrededor del extremo que tengas
  marcado como "Fijo" (extremo A, centro o extremo B), igual que ya funcionaba "Largo". Esto hace
  mucho más fácil alinear una línea nueva exactamente con cualquier otra sin tener que arrastrarla a
  ojo, y combinado con la relación Paralelo/Perpendicular ya corregida, ahora sí se puede dejar una
  línea alineada con la orilla de la caja de forma confiable.

Verificado con pruebas automatizadas nuevas: una relación Paralelo construida contra una línea que
vive dentro de un trazo de la plantilla de la caja (no una línea suelta) sigue resolviendo
correctamente después de que esa fusión automática ocurra y después de ediciones posteriores no
relacionadas; el campo Ángulo gira la línea al valor exacto tecleado sin mover el extremo fijo ni
cambiar el largo. Sin regresiones ni errores de consola en toda la batería de pruebas anteriores
(relaciones geométricas, cotas ancladas, Cancelar edición, soldado/cruce automático, círculo, etc.).

## v0.10.32 — Relaciones geométricas (Paralelo, Perpendicular, Tangente, Concéntrico, Igual, Simétrico)

El cliente insistió en que el editor necesita "todas las funcionalidades del Sketching", pensándolo
como un programa CAD de verdad tipo SolidWorks. Dado lo grande del pedido, se preguntó primero qué
priorizar: eligió relaciones geométricas, y específicamente el comportamiento más exigente — una
relación "viva" permanente que se mantiene sola después de aplicada, sin importar qué más se mueva
después (no una acción de una sola vez) — con Paralelo/Perpendicular, Tangente, Simétrico/Igual y
Concéntrico como el primer conjunto de relaciones a implementar.

Agregado:
- **Nueva herramienta "Relación"** en la barra del editor, con un selector de tipo: Paralelo,
  Perpendicular, Tangente, Concéntrico, Igual, Simétrico. Se eligen las entidades con un par de clics
  (dos líneas para Paralelo/Perpendicular/Igual-entre-líneas; dos círculos para
  Concéntrico/Igual-entre-círculos/Tangente; una línea y un círculo para Tangente; dos puntos y una
  línea de referencia para Simétrico) y la relación se aplica de inmediato, ajustando la geometría la
  primera vez.
- **Relación "viva"**: después de aplicada, cada vez que se mueve cualquiera de las dos entidades
  (arrastrando en Nodos, tecleando un valor en el panel de Nodo/Segmento/Círculo, etc.) la relación se
  vuelve a aplicar sola, sin que el usuario tenga que hacer nada — igual que Paralelo/Perpendicular
  mantienen el ángulo, Concéntrico mantiene los centros encimados, Tangente mantiene la distancia
  exacta, Igual mantiene las longitudes/radios iguales, y Simétrico mantiene el espejo.
- Cada relación se ve en el lienzo como una pequeña insignia con su símbolo (∥, ⟂, ⊙, ⊚, =, ↔) a la
  mitad entre las dos entidades. Desde Nodos, un clic sobre la insignia la selecciona (abre su panel)
  y Delete/Backspace la borra — igual que ya funciona con las cotas.

Una aclaración honesta sobre el alcance: esto **no** es un solver simultáneo de grados de libertad como
el verdadero motor de SolidWorks — construir uno confiable desde cero habría sido demasiado riesgoso
para esta aplicación. Es un conjunto de correcciones directas, idempotentes, que se vuelven a aplicar
después de cada edición (en el mismo espíritu que el soldado de líneas colineales y el cruce automático
que el editor ya hacía). Para el uso real de un suaje — un puñado de relaciones entre partes del
dieline, no un ensamble mecánico elaborado — este enfoque se comporta de forma predecible; una cadena
larga de relaciones que se contradicen entre sí puede seguir jalando una contra otra en vez de resolver
a una única respuesta exacta, igual que pasaría con cualquier editor sin un verdadero motor de
solución de restricciones.

Nota técnica interna: cada relación identifica sus dos entidades por un id estable de la línea/figura a
la que pertenecen (no solo por su última coordenada conocida), precisamente para que Concéntrico no se
confunda cuando dos círculos llegan a compartir el mismo centro — con solo coordenadas, mover uno de los
dos después vuelve ambigua la identidad del otro, que es exactamente el error que se encontró y
corrigió durante las pruebas de esta función antes de publicarla.

Verificado con pruebas automatizadas nuevas (app completa y Lite): aplicar Paralelo entre dos líneas
igualando sus ángulos; que la relación se mantenga "viva" — arrastrar un extremo de una línea y
confirmar que la otra la sigue conservando el paralelismo; aplicar Concéntrico entre dos círculos y
confirmar que sus centros coinciden; arrastrar el centro de uno y confirmar que el otro lo sigue
exactamente; seleccionar y borrar una relación desde Nodos; y que deshacer/rehacer (Ctrl+Z/Ctrl+Y)
restaure una relación borrada. Sin regresiones ni errores de consola en toda la batería de pruebas
anteriores (soldado de líneas, recorte, círculo, cotas ancladas, Cancelar edición, cursor del editor).

## v0.10.31 — Cotas "ancladas" (vivas), seleccionar/borrar una cota desde Nodos, y Cancelar edición

El cliente probó a fijar con Cota la distancia de un nodo al centro de un círculo, movió el círculo
después, y la cota se quedó congelada en su lugar — no estaba realmente "anclada" a nada, solo
guardaba dos coordenadas fijas desde que se dibujó. También reportó que la "manita" (Nodos) no le
dejaba seleccionar una cota para borrarla — tenía que entrar al modo Cota específicamente — y que no
había ninguna forma de cancelar toda la sesión de edición y regresar a como estaba el diseño antes,
sin guardar nada. Pidió pensar esta ventana como un programa CAD de verdad.

Arreglado:
- **Cotas ancladas de verdad**: cuando una cota se coloca tocando exactamente un nodo existente o el
  centro de un círculo (el snap ya lo detecta), ese extremo queda "vivo": si luego mueves el nodo o el
  círculo — arrastrándolo en Nodos, moviendo/redimensionando el círculo, o usando el panel de
  Segmento/Nodo/Círculo para teclear un valor — la cota se mueve junto con él, igual que una cota
  inteligente de SolidWorks. Una cota entre dos puntos libres (que nunca tocó geometría real) se
  sigue comportando como antes, como anotación fija.
- **Seleccionar y borrar una cota desde Nodos**: ya no hace falta entrar al modo Cota solo para
  quitar una — un clic sobre la cota estando en Nodos la selecciona (resaltada igual que un nodo o
  línea), abre su panel, y Delete/Backspace la borra directamente.
- **Botón "Cancelar"**: junto a "Terminar edición" ahora hay un botón "✕ Cancelar" que descarta por
  completo todo lo hecho en esa sesión de edición (líneas, círculos, cotas, nodos fijados — todo) y
  regresa el diseño exactamente a como estaba antes de entrar a editar, sin guardar nada. Pide
  confirmación si de verdad hubo cambios que perder.

Verificado con pruebas automatizadas nuevas (app completa y Lite): mover un círculo anclado a una
cota desplaza la cota con él; seleccionar y borrar una cota desde Nodos funciona sin pasar por Cota;
Cancelar restaura exactamente el número de formas y cotas que había al empezar a editar. Sin
regresiones ni errores de consola en toda la batería de pruebas anteriores.

## v0.10.30 — El centro del círculo ahora se ve siempre, y Escape regresa a Nodos

El cliente reportó dos cosas tras probar v0.10.29: (1) el centro del círculo nunca le aparecía
visualmente al intentar fijar con Cota la distancia del centro a una línea — el snap ya funcionaba
por dentro, pero no había ninguna marca visible del centro mientras se usaban Línea, Rectángulo,
Círculo o Cota (el handle grande morado solo se dibuja en Nodos/Borrar), así que no había nada que
el ojo pudiera encontrar para hacer clic ahí; y (2) pidió una forma de salir de cualquier herramienta
de dibujo (con Escape o un botón de "manita") para poder seleccionar de inmediato lo que acababa de
dibujar, al estilo SolidWorks, donde terminar un sketch regresa siempre al puntero/selección.

Arreglado:
- **Marca de centro siempre visible**: mientras el editor está en cualquier herramienta que no sea
  Nodos/Borrar (Línea, Rectángulo, Círculo, Cota, Recortar, Dividir, Tipo), cada círculo ya dibujado
  muestra una pequeña cruz de referencia permanente en su centro — distinta del handle grande e
  interactivo de Nodos, solo visual (no intercepta clics), para que el usuario siempre vea dónde
  hacer snap con Cota (o con el punto inicial/final de Línea, Rectángulo o un nuevo Círculo).
- **Escape regresa a Nodos**: al presionar Escape estando en cualquier otra herramienta — con o sin
  un clic pendiente — el editor cancela lo que estuviera a medias y cambia directamente a Nodos
  (el "puntero" para seleccionar, mover o borrar), igual que al terminar de dibujar un círculo. El
  botón "Nodos" de la barra de herramientas ya cumple el papel de la "manita" que pidió — no fue
  necesario un botón nuevo.

Verificado con pruebas automatizadas nuevas (app completa y Lite): el círculo recién dibujado pasa a
Nodos solo; cambiar a Cota muestra la cruz de referencia en su centro; Escape desde Línea (con o sin
punto pendiente) y desde Rectángulo regresa a Nodos; sin errores de consola ni regresiones en las
pruebas de anclaje, círculo, cotas y herramientas CAD existentes.

## v0.10.29 — Nodos de anclaje reales en los cruces, centro del círculo como referencia, y fijar nodos

El cliente reportó que "Recortar" no encontraba un cruce al tratar de quitar una línea recta donde un
círculo ya la tocaba visualmente en las esquinas — el círculo solo *se veía* pegado ahí, pero no
compartía un punto real con la línea, así que no había nada que recortar. Pidió resolverlo de raíz,
al estilo SolidWorks: que al cruzar una figura con otra se genere un nodo de anclaje real ahí mismo,
que el centro de un círculo sea un punto de referencia utilizable (para medir distancias desde él,
como en un sketch de SolidWorks), y poder fijar/desfijar nodos para que no se muevan por accidente.

- **Nodos de anclaje automáticos**: cada vez que se termina de dibujar o de mover algo (Línea,
  Rectángulo, Círculo, arrastrar un nodo, mover/redimensionar un círculo, editar una cota, mover un
  tramo con los campos de distancia), el programa revisa si alguna de las líneas afectadas cruza
  de verdad por dentro de otra — no nada más "se ve pegada" — y si es así, inserta el mismo punto
  exacto en las dos figuras, partiéndolas ahí. A partir de ese momento es un punto real y compartido:
  "Borrar" quita justo el tramo entre dos de esos puntos de un clic, sin rodeos. (Si dos líneas solo
  se tocan en una esquina, sin cruzarse por dentro — como pasaba en el caso reportado — no se inventa
  un cruce donde no lo hay; ahí "Borrar" sobre el tramo exacto es la herramienta correcta, no
  "Recortar", que es para cuando una línea todavía cruza algo a medio camino.)
- **El centro de un círculo ahora se puede "enganchar"**: Línea, Rectángulo, Círculo y Cota se pueden
  anclar directo al centro de cualquier círculo ya dibujado (no solo a sus nodos), igual que un punto
  de centro en un sketch de SolidWorks — útil para medir o alinear algo respecto al centro sin tener
  que adivinar sus coordenadas.
- **Fijar / desfijar nodos**: al seleccionar un nodo suelto o el centro de un círculo aparece un botón
  "📌 Fijar". Un nodo fijado no se puede arrastrar por accidente (se avisa con un mensaje si se
  intenta) — útil sobre todo para el centro de un círculo que se está usando como referencia de
  medida. Fijar no impide borrar la figura completa con "Borrar", solo bloquea el arrastre; un nodo
  fijado se marca con un pequeño pin en el dibujo, y "📌 Desfijar" lo libera de nuevo.
- De paso, la forma de detectar "esto es un círculo" (`closedShapeInfo`) se volvió más resistente:
  antes usaba el promedio de todos sus puntos como centro, lo que un par de puntos nuevos (de un
  cruce real) podía desviar; ahora usa el centro de su caja envolvente, que no cambia aunque se
  agreguen puntos de más alrededor del anillo.
- Verificado con Playwright (app completa y NestBox Lite): una línea que cruza de verdad otra
  geometría recibe un nodo de anclaje real en ambas figuras y "Borrar" lo usa sin rodeos; el centro
  de un círculo recién dibujado se puede enganchar con Cota; fijar el centro de un círculo bloquea
  arrastrarlo (y desfijarlo lo libera); sin errores de consola ni regresiones en ninguna prueba
  anterior del editor.
