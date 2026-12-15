"""UI test (v0.10.44): client's report (screenshots) -- dragging a circle as a whole (its centre
handle) that happened to CROSS a nearby rectangle also silently shifted a Cota measuring the
rectangle's own face, even though the rectangle itself never moved.
Root cause: autoIntersect() deliberately inserts the SAME crossing coordinate into BOTH paths at an
intersection (one point on the circle's own ring, one on the rectangle's edge) -- entirely correct
for drawing the crossing, but syncDimsTo() (which keeps a Cota "anchored" to whatever node it sits
on) matched dim endpoints purely by coordinate, with no notion of which path actually moved. So a
Cota endpoint sitting on the RECTANGLE's copy of that coordinate got dragged along just because the
CIRCLE's copy of the same coordinate was one of the points legitimately being moved.
Fix: syncDimsTo() now only trusts an (old,new) pair if nothing else in the sketch is still sitting
at the old coordinate afterward -- if some untouched path still occupies that exact spot, whatever a
Cota is anchored to there belongs to the thing that didn't move, not the thing that did.
This file also guards a second thing from the same report: that dragging a circle across other
geometry a few times doesn't make it fall out of closedShapeInfo()'s circle recognition (which
would expose its 64+ individual tessellation points as freely-draggable, letting it be warped into
an arbitrary polygon) -- see static/studio.js's widened spread tolerance.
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

    # rectangle (flap/crease, 50x30) with its own "width" Cota; circle crosses the rectangle's right edge
    pg.evaluate("""
      push();
      ST.box.paths.push({ g: 'crease', closed: true, pts: [[60,100],[110,100],[110,130],[60,130]] });
      ST.box.paths.push({ g: 'crease', closed: true, pts: circlePts(105,115,12,64) });
      weldCollinear(); autoIntersect(); solveConstraints();
      syncSoon(); render();
    """)
    rect_i = pg.evaluate("ST.box.paths.length - 2")
    circ_i = pg.evaluate("ST.box.paths.length - 1")
    rect_before = pg.evaluate(f"ST.box.paths[{rect_i}].pts")
    # autoIntersect() split the rectangle's right edge where the circle crosses it -- a dimension
    # anchored at that EXACT crossing coordinate is the one at risk, since the circle's own ring
    # has the identical coordinate as one of its own (legitimately moving) points.
    crossing = next(pt for pt in rect_before if pt[0] == 110 and pt[1] not in (100, 130))
    pg.evaluate(f"""
      ST.box.dims = ST.box.dims || [];
      ST.box.dims.push({{ a: [60,130], b: {crossing}, offset: -10 }});   // corner -> the crossing point on the rectangle's own edge
      render();
    """)
    dim_before = pg.evaluate("ST.box.dims[0]")

    # real UI drag of the circle's centre handle (the one true "move the whole circle" affordance)
    pg.click('[data-tool="move"]')
    center_screen = to_client(105, 115)
    pg.mouse.move(*center_screen); pg.wait_for_timeout(50)
    pg.mouse.down()
    pg.mouse.move(*to_client(130, 90), steps=8)
    pg.mouse.up(); pg.wait_for_timeout(150)

    rect_after = pg.evaluate(f"ST.box.paths[{rect_i}].pts")
    dim_after = pg.evaluate("ST.box.dims[0]")
    circ_info = pg.evaluate(f"closedShapeInfo({circ_i})")

    assert rect_after == rect_before, f"rectangle moved when only the circle was dragged: {rect_before} -> {rect_after}"
    assert dim_after == dim_before, f"rectangle's own Cota moved when only the circle was dragged: {dim_before} -> {dim_after}"
    assert circ_info is not None, "the dragged shape should still be recognized as a circle after crossing the rectangle"

    real_errs = [e for e in errs if "404" not in e]
    assert not real_errs, "console/page errors: " + "; ".join(real_errs[:5])
    print("UI CIRCLE-CROSSES-RECTANGLE DIM OK")
    b.close()
