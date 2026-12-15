"""UI regression test (investigating client report 2026-12): "la cota del rectangulo... cambio la
posicion de la orilla de la caja" -- editing a rectangle's own width Cota appeared, in the client's
screenshots, to shift an UNRELATED circle and the box's own outer edge by the same amount.
Scenario reproduced here: a circle (P1) and a rectangle (P2) both sit inside the box, each with its
own "distance to the box's left wall" Cota, plus a third Cota measuring the rectangle's own width
(its two bottom corners, same as ui_dim_self_size_test.py). Editing that width Cota must:
  - stretch ONLY the rectangle's own measured edge (keep it a clean 4-point rectangle), and
  - leave the box outline, the circle, and the OTHER (distance-to-wall) Cotas on both shapes untouched.
Result: this already works correctly (box/circle/other-Cota all unchanged, rectangle stays a clean
4-point shape at the new width). Earlier manual repro attempts seemed to show corruption, but that
was this test's OWN mistake: a self-size Cota is drawn offset from its real a/b points (see
dimOffsetLine), so clicking the raw a/b midpoint to open its edit panel instead lands on the
rectangle's own edge/node -- editing THAT opens a different code path (segment-stretch, not
setDimDist's aSameRect branch) and does corrupt the shape. Clicking the real offset dimension line
(as done below) is the only way to reach setDimDist, and that path is correct. Kept as a permanent
regression test for this cross-shape scenario, and as a reminder of the offset-click gotcha for any
future test that edits a self-size Cota.
Server: uvicorn app.main:app --port 8720"""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8720"); OUT = os.environ.get("OUT", "/tmp/uis"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1500, "height": 900})
    pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.add_init_script("localStorage.clear()")
    pg.goto(BASE + "/?modules=all"); pg.wait_for_selector("#home .htile")
    pg.click('.htile[data-k="design"]'); pg.wait_for_selector("#dsgn [data-p=L]")
    pg.wait_for_function("state.designs.length===1 && state.tab==='die'")
    pg.fill("[data-p=L]", "200"); pg.fill("[data-p=H]", "250"); pg.wait_for_timeout(900)
    pg.click("#edOn"); pg.wait_for_selector("#edRole")

    def to_client(wx_, wy_):
        return pg.evaluate(f"""(() => {{ const el = document.querySelector('#view'); const r = el.getBoundingClientRect(); const w = el.clientWidth||r.width; const k = (w? r.width/w:1)||1; return [sx({wx_})*k + r.left, sy({wy_})*k + r.top]; }})()""")

    box_before = pg.evaluate("ST.box.paths[0].pts")
    pg.evaluate("""
      push();
      ST.box.paths.push({ g: 'crease', closed: true, pts: circlePts(90, 150, 15, 64) });   // P1: circle
      ST.box.paths.push({ g: 'crease', closed: true, pts: [[60,100],[110,100],[110,115],[60,115]] });   // P2: rectangle, 50x15
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    circ_i = pg.evaluate("ST.box.paths.length - 2")
    rect_i = pg.evaluate("ST.box.paths.length - 1")
    circ_before = pg.evaluate(f"closedShapeInfo({circ_i})")

    pg.click('[data-tool="dim"]')
    # Cota A: circle centre -> box left wall
    pg.mouse.click(*to_client(90, 150)); pg.wait_for_timeout(80)
    pg.mouse.click(*to_client(0, 150)); pg.wait_for_timeout(100)
    dimA_i = pg.evaluate("ST.box.dims.length - 1")
    # Cota B: rectangle's left edge (interior point) -> box left wall
    pg.mouse.click(*to_client(60, 107)); pg.wait_for_timeout(80)
    pg.mouse.click(*to_client(0, 107)); pg.wait_for_timeout(100)
    dimB_i = pg.evaluate("ST.box.dims.length - 1")
    # Cota C: rectangle's own width (its two bottom corners)
    pg.mouse.click(*to_client(60, 100)); pg.wait_for_timeout(80)
    pg.mouse.click(*to_client(110, 100)); pg.wait_for_timeout(100)
    dimC_i = pg.evaluate("ST.box.dims.length - 1")

    dimA_before = pg.evaluate(f"ST.box.dims[{dimA_i}]")
    dimB_before = pg.evaluate(f"ST.box.dims[{dimB_i}]")

    pg.click('[data-tool="move"]')
    # Cota C is a self-size dimension, drawn with an automatic offset away from its real a/b points --
    # must click the real (offset) dimension line, not the raw a/b midpoint, or this hits the
    # rectangle's own edge/node instead and edits something else entirely (see docstring).
    mid = pg.evaluate(f"""(() => {{ const {{A,B}} = dimOffsetLine(ST.box.dims[{dimC_i}]); return [(A[0]+B[0])/2, (A[1]+B[1])/2]; }})()""")
    pg.mouse.click(*to_client(*mid)); pg.wait_for_timeout(150)
    inp = pg.locator("#edPanel input[type=number], #edPanel input").first
    assert inp.count(), "edPanel did not open on clicking Cota C's dimension line"
    inp.fill("70"); inp.press("Enter"); pg.wait_for_timeout(200)

    box_after = pg.evaluate("ST.box.paths[0].pts")
    circ_after = pg.evaluate(f"closedShapeInfo({circ_i})")
    rect_after = pg.evaluate(f"ST.box.paths[{rect_i}].pts")
    dimA_after = pg.evaluate(f"ST.box.dims[{dimA_i}]")
    dimB_after = pg.evaluate(f"ST.box.dims[{dimB_i}]")

    assert box_after == box_before, f"box outline moved: {box_before} -> {box_after}"
    assert circ_after == circ_before, f"circle moved: {circ_before} -> {circ_after}"
    assert len(rect_after) == 4, f"rectangle corrupted (expected 4 points): {rect_after}"
    assert rect_after == [[60, 100], [130, 100], [130, 115], [60, 115]], f"rectangle not stretched cleanly to 70mm width: {rect_after}"
    assert dimA_after == dimA_before, f"unrelated Cota A (circle->wall) moved: {dimA_before} -> {dimA_after}"
    assert dimB_after == dimB_before, f"unrelated Cota B (rect edge->wall) moved: {dimB_before} -> {dimB_after}"

    assert not errs, "console/page errors: " + "; ".join(errs[:5])
    print("UI DIM CROSS-SHAPE OK")
    b.close()
