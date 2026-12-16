"""UI regression test for /sketch2's DOF (degrees-of-freedom) coloring and autoconstrain
(added 2026-12, ported from CADaddy's constraints::dof / constraints::auto as a design reference,
never copied code -- CADaddy is FSL-1.1 licensed, not something to lift code from):

  1. A fully-dimensioned rectangle (demoRect): the status bar must read "Totalmente definido"
     (no leftover "redundante"/"conflicto" wording), and every free corner must render with the
     "locked" (green) point class -- not "free" (blue) -- since the true rank-of-Jacobian DOF
     analysis finds zero remaining freedom, unlike the old naive "params minus equation count"
     this replaced.
  2. An under-constrained point (one fixed point, one free point tied to it by a single distance)
     must render "free" (blue): it can still swing around the pivot, so dof() must say so.
  3. Autoconstrain on finishing a line: drawing a line 0.3 degrees off horizontal (well inside the
     1-degree tolerance) must silently become an exact "horizontal" constraint and the line must
     end up EXACTLY horizontal after the solve.
  4. Autoconstrain on finishing a second connected line: two lines sharing an endpoint, the second
     drawn ~0.4 degrees off perpendicular to the first, must gain an exact "perpendicular"
     constraint between them (not two independent horizontal/vertical ones) and solve to an exact
     right angle.
  5. Autoconstrain for tangency: placing a circle whose rim ends up ~0.02mm from a line (well
     inside the 0.05mm tolerance) must add a tangentLC constraint and solve to an EXACT tangency
     (center-to-line distance == radius).
NOTE: sketch2's default viewBox only shows world y roughly in [-162, 12] -- keep new geometry's
y <= ~0 unless deliberately testing scrolling/panning (bit a first draft of ui_sketch2_test.py).
Server: uvicorn app.main:app --port 8720"""
import os, math
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8720")
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1400, "height": 900})
    pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    # ignore the site-wide missing-favicon 404 (pre-existing, unrelated to sketch2) and only fail
    # on a genuine script error
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "favicon" not in (m.location or {}).get("url", "") else None)
    pg.goto(BASE + "/sketch2")
    pg.wait_for_selector("#view")

    def w2c(wx, wy):
        return pg.evaluate(f"(() => {{ const r = svg.getBoundingClientRect(); const s = w2s({wx},{wy}); return [ (s[0]-VB.x)/VB.w*r.width + r.left, (s[1]-VB.y)/VB.h*r.height + r.top ]; }})()")

    def click_tool(name):
        pg.click(f'button[data-tool="{name}"]')

    def click_world(wx, wy):
        cx, cy = w2c(wx, wy)
        pg.mouse.click(cx, cy)

    # ---- 1. demoRect: fully constrained -> status says so, free corners render "locked" ----
    pg.click("#demoRect")
    status_txt = pg.inner_text("#status")
    assert "Totalmente definido" in status_txt and "redundante" not in status_txt, status_txt
    pt_classes = pg.eval_on_selector_all(".pt", "els => els.map(e => e.getAttribute('class'))")
    assert any("locked" in c for c in pt_classes), f"expected at least one DOF-locked (green) point, got {pt_classes}"
    assert not any("free" in c for c in pt_classes), f"a fully-dimensioned rectangle must have no 'free' (blue) points, got {pt_classes}"
    print("1. demoRect fully-constrained -> status + green corners OK:", status_txt[:60])

    # ---- 2. under-constrained point (pivot) -> renders "free" (blue) ----
    pg.evaluate("""
      sys = new SketchSystemCtor(); lines = []; dims = [];
      const p0 = sys.addPoint(0, -100, true);
      const p1 = sys.addPoint(10, -100, false);
      sys.constrain({ type: "distance", p1: p0, p2: p1, value: 10 });
      resolve(); render();
    """)
    pt_classes2 = pg.eval_on_selector_all(".pt", "els => els.map(e => e.getAttribute('class'))")
    assert any("free" in c for c in pt_classes2), f"the point free to swing around the pivot must render 'free' (blue), got {pt_classes2}"
    print("2. under-constrained pivot point -> blue OK")

    # ---- 3. autoconstrain: a line drawn ~0.3deg off horizontal becomes exactly horizontal ----
    pg.evaluate("sys = new SketchSystemCtor(); lines = []; dims = []; render();")
    click_tool("line")
    pa = (0.0, -50.0)
    L = 80.0
    ang = math.radians(0.3)  # well inside the 1-degree autoconstrain tolerance
    pb = (pa[0] + L * math.cos(ang), pa[1] + L * math.sin(ang))
    click_world(*pa)
    click_world(*pb)
    cons = pg.evaluate("sys.constraints.map(c => c.type)")
    assert "horizontal" in cons, f"expected an auto-added 'horizontal' constraint, got {cons}"
    p0, p1 = pg.evaluate("[sys.points[lines[0].p1], sys.points[lines[0].p2]]")
    assert abs(p0["y"] - p1["y"]) < 1e-6, f"line should have solved to EXACTLY horizontal, got y0={p0['y']} y1={p1['y']}"
    print("3. autoconstrain horizontal (0.3deg off) -> exact OK")

    # ---- 4. autoconstrain: second connected line ~0.4deg off perpendicular -> exact perpendicular ----
    # (continuing the same sketch: line 0 is exactly horizontal now, running from pa to pb)
    click_tool("line")
    click_world(*pb)  # continue the chain from the shared endpoint pb
    ang2 = math.radians(90.4)  # 0.4 degrees off a true right angle to line 0
    pc = (pb[0] + 40 * math.cos(ang2), pb[1] + 40 * math.sin(ang2))
    click_world(*pc)
    cons2 = pg.evaluate("sys.constraints.map(k => k.type)")
    assert "perpendicular" in cons2, f"expected an auto-added 'perpendicular' constraint between the two connected lines, got {cons2}"
    l0, l1 = pg.evaluate("[lines[0], lines[1]]")
    pts = pg.evaluate("sys.points")
    d1 = (pts[l0["p2"]]["x"] - pts[l0["p1"]]["x"], pts[l0["p2"]]["y"] - pts[l0["p1"]]["y"])
    d2 = (pts[l1["p2"]]["x"] - pts[l1["p1"]]["x"], pts[l1["p2"]]["y"] - pts[l1["p1"]]["y"])
    dotp = d1[0] * d2[0] + d1[1] * d2[1]
    assert abs(dotp) < 1e-6, f"the two lines should have solved to EXACTLY perpendicular (dot=0), got dot={dotp}"
    print("4. autoconstrain perpendicular (0.4deg off, connected lines) -> exact OK")

    # ---- 5. autoconstrain: a circle whose rim ends up ~0.02mm from a line -> exact tangentLC ----
    pg.evaluate("""
      sys = new SketchSystemCtor(); lines = []; dims = [];
      const a = sys.addPoint(-50, -100, true), b = sys.addPoint(50, -100, true);
      addLineBetween(a, b);
      resolve(); render();
    """)
    click_tool("circle")
    center = (0.0, -80.0)
    r = 20.0 - 0.02  # the rim ends up 0.02mm short of touching the wall at y=-100 (well inside 0.05mm tol)
    edge = (center[0], center[1] - r)
    click_world(*center)
    click_world(*edge)
    cons3 = pg.evaluate("sys.constraints.map(c => c.type)")
    assert "tangentLC" in cons3, f"expected an auto-added 'tangentLC' constraint, got {cons3}"
    ctr, rad = pg.evaluate("[sys.points[sys.circles[0].c], sys.circles[0].r]")
    dist_to_wall = abs(ctr["y"] - (-100.0))
    assert abs(dist_to_wall - rad) < 1e-6, f"circle should have solved to EXACT tangency, dist={dist_to_wall} r={rad}"
    print("5. autoconstrain tangentLC (0.02mm off) -> exact OK")

    b.close()

assert not errs, "console/page errors: " + "\n".join(errs)
print("SKETCH2 DOF/AUTOCONSTRAIN OK")
