# NestBox – die nesting for folding cartons

Upload a dieline (SVG / PDF / DXF from Pacdora or any CAD), pick the paper sheet and the press
limits, and get the layout with the most cartons per sheet – ready as a PDF proof and a DXF for the die maker.

## Run
```
./run.sh            # creates .venv, installs requirements, serves http://localhost:8000
```
Python 3.10+ required. No database, no external services.

## Workflow
1. **Dieline** – drop the file. Lines are grouped by layer/colour/dash style and a role is guessed
   (*cut*, *crease*, *perf*, *ignore*); correct it in the table if needed. Check the detected size
   (change *File units* if wrong).
2. **Sheet** – standard size or custom W × H. The **gripper edge is the bottom** of the preview
   (y = 0). Optional grain rule: sheet grain direction + carton grain direction on the dieline.
3. **Press borders** – gripper, tail, left, right, plus a reserved colour-bar strip at the gripper
   or tail edge. Nothing is placed in these zones.
4. **Nesting** – spacing between cartons, method, effort, optional board price (gives cost / 1000).
5. **Calculate**, then export **PDF** (proof with dimensions & summary), **DXF** (layers CUT, CREASE,
   PERF, plus SHEET / PRESS_AREA / COLORBAR / INFO that can be switched off), **SVG**, **CSV**.

Press profiles (sheet + borders + spacing) can be saved in the browser.

## How the nesting works
* **Rectangular** – bounding-box grids and two-block guillotine layouts with 90° rotations.
* **True shape** – the cut outline is rasterised (0.5 mm, conservative). The engine searches
  periodic lattices with one or two orientations (e.g. alternate rows turned 180° so tuck flaps
  interlock) using no-fit maps computed by FFT, refines the best ones, then fills leftover space
  with a bottom-left greedy pass; several pure-greedy runs compete as well.
* **Automatic** runs both and keeps the layout with more cartons (rectangular wins ties – simpler die).
* Every result is re-checked with exact geometry (inside usable area, spacing ≥ gap) before it is shown;
  the measured minimum spacing is reported. Raster conservatism can add up to ~0.5 mm over the gap.
* Allowed rotations: 0/90/180/270°. With a grain rule only the rotations that keep the grain are used.
  Mirroring is never used (it would flip the artwork).

## Limits (v0.1)
* One carton design per sheet (no multi-design / gang-run yet).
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
app/exporters.py   stats, PDF, DXF, SVG, CSV
app/main.py        FastAPI (POST /api/upload, /api/nest; GET /api/layouts/{id}/export/{pdf|dxf|svg|csv})
static/index.html  single-page UI (EN/ES)
tests/             sample dielines + stress/UI tests
```
