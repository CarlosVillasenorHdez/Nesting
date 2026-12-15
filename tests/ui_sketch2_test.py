"""UI regression test for /sketch2's SolidWorks-style trim/cleanup tools (added 2026-12):
  1. Trim tool on a straight line: clicking the bracketed sub-segment between two crossings
     removes just that piece, keeping the rest as separate lines (intersections computed from
     the current geometry, not drawn/stored by the user).
  2. Trim tool on a circle: clicking an arc removes it, keeping the complementary arc (modeled as
     one kept angular range per circle -- enough for "quitar la parte del círculo que cae dentro
     del rectángulo", not full multi-arc splitting).
  3. Select tool + Delete: a stray, otherwise-unused point can be removed (marked removed+fixed,
     not spliced out of sys.points, since every other entity holds point indices directly); a
     point still in use by a line/circle/constraint/dim is left alone.
  4. Select tool: dragging a circle's RIM (not its center point) resizes it live; releasing near
     a line snaps on an exact tangentLC relation ("arrastra el radio hasta la arista para que ese
     sea su radio").
NOTE: sketch2's default viewBox only shows world y roughly in [-162, 12] -- geometry placed
above y~12 is off-screen for real pointer clicks (this bit a first draft of this test; keep new
geometry's y <= ~0 unless deliberately testing scrolling/panning).
Server: uvicorn app.main:app --port 8720"""
import os, math
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8720")
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1400, "height": 900})
    pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.goto(BASE + "/sketch2")
    pg.wait_for_selector("#view")

    def w2c(wx, wy):
        return pg.evaluate(f"(() => {{ const r = svg.getBoundingClientRect(); const s = w2s({wx},{wy}); return [ (s[0]-VB.x)/VB.w*r.width + r.left, (s[1]-VB.y)/VB.h*r.height + r.top ]; }})()")

    # ---- 1. trim a line between two crossings ----
    pg.evaluate("""
      sys = new SketchSystemCtor(); lines = []; dims = [];
      const a=sys.addPoint(0,0,true), b=sys.addPoint(100,0,true);
      const c=sys.addPoint(50,-20,true), d=sys.addPoint(50,0,true);
      addLineBetween(a,b); addLineBetween(c,d);
      resolve(); render();
    """)
    pg.click('[data-tool="trim"]')
    pg.mouse.click(*w2c(50, -10))  # the only segment of the vertical line -- no crossing brackets it (endpoint IS the crossing)
    assert pg.evaluate("lines.length") == 1, "trimming a line with no interior crossing should just delete it"

    pg.evaluate("""
      sys = new SketchSystemCtor(); lines = []; dims = [];
      const a=sys.addPoint(0,0,true), b=sys.addPoint(100,0,true);
      const c=sys.addPoint(50,-20,true), d=sys.addPoint(50,10,true);
      addLineBetween(a,b); addLineBetween(c,d);
      resolve(); render();
    """)
    pg.mouse.click(*w2c(50, -10))  # below the crossing at y=0 -- should keep only the segment above (50,0)-(50,10)
    rem = pg.evaluate("lines.map(l=>[P(l.p1),P(l.p2)])")
    assert len(rem) == 2 and [50, 0] in rem[1] or any(pt == [50, 0] for seg in rem for pt in seg), f"expected a remaining segment through (50,0): {rem}"
    assert not any(seg[0][1] < 0 or seg[1][1] < 0 for seg in rem if seg[0][0] == 50), f"the below-crossing segment should be gone: {rem}"

    # ---- 2. trim a circle's arc (keep the complementary arc) ----
    pg.evaluate("""
      sys = new SketchSystemCtor(); lines = []; dims = [];
      makeRect([0,-40],[60,0]);
      const center = sys.addPoint(45,-20,true);
      sys.addCircle(center, 18, true);
      resolve(); render();
    """)
    pg.click('[data-tool="trim"]')
    pg.mouse.click(*w2c(27, -20))  # arc point well inside the rectangle
    c = pg.evaluate("sys.circles[0]")
    assert c.get("a0") is not None, "circle should now be a trimmed arc"
    mid = pg.evaluate(f"(() => {{ const c=sys.circles[0]; return norm2pi(c.a0 + norm2pi(c.a1-c.a0)/2); }})()")
    kept_x = 45 + 18 * math.cos(mid)
    assert kept_x > 60, f"kept arc should be the OUTSIDE bulge (x>60), not the part inside the rectangle: kept_x={kept_x}"

    # ---- 3. delete an unused stray point; a point still in use is left alone ----
    pg.evaluate("""
      sys = new SketchSystemCtor(); lines = []; dims = [];
      sys.addPoint(10,-10,false);                         // stray, index 0
      const a=sys.addPoint(0,-30,true), b=sys.addPoint(20,-30,true);   // index 1,2 -- used by a line
      addLineBetween(a,b);
      resolve(); render();
    """)
    pg.click('[data-tool="select"]')
    pg.mouse.click(*w2c(10, -10)); pg.keyboard.press("Delete")
    assert pg.evaluate("sys.points[0].removed") is True, "stray unused point should have been deleted"
    pg.mouse.click(*w2c(0, -30)); pg.keyboard.press("Delete")
    assert not pg.evaluate("sys.points[1].removed"), "a point still used by a line must NOT be deletable"
    assert pg.evaluate("hitTest([10,-10], 3)") is None, "a deleted point must no longer be hit-testable/selectable"

    # ---- 4. drag a circle's rim to resize it, snapping to tangency near a line ----
    pg.evaluate("""
      sys = new SketchSystemCtor(); lines = []; dims = [];
      const w0=sys.addPoint(0,0,true), w1=sys.addPoint(100,0,true);
      addLineBetween(w0,w1);
      const center=sys.addPoint(50,-30,false);
      sys.addCircle(center, 10, false);
      resolve(); render();
    """)
    pg.click('[data-tool="select"]')
    pg.mouse.move(*w2c(50, -40)); pg.mouse.down()
    pg.mouse.move(*w2c(50, -0.5), steps=6); pg.mouse.up()
    tans = pg.evaluate("sys.constraints.filter(c=>c.type==='tangentLC')")
    assert len(tans) == 1, f"dragging the rim near the line should auto-add exactly one tangentLC relation: {tans}"
    assert pg.evaluate("lastSolve.converged") is True, "post-snap solve should converge exactly"
    center_y = pg.evaluate("sys.points[2].y")
    r = pg.evaluate("sys.circles[0].r")
    assert abs(abs(center_y) - r) < 1e-4, f"after snapping, distance from center to the line must equal the radius exactly: center_y={center_y} r={r}"

    real_errs = [e for e in errs if "404" not in e]  # the page has no favicon -- harmless, same as other suites in this repo
    assert not real_errs, "console/page errors: " + "; ".join(real_errs[:5])
    print("UI SKETCH2 TRIM/CLEANUP OK")
    b.close()
