"""UI test (v0.10.41): dragging a single corner of a plain rectangle must resize/reshape it while
KEEPING it a rectangle (right angles preserved) -- not warp it into an arbitrary quadrilateral.
Client's report (with a screenshot showing a rectangle dragged into a triangle-like shape):
"me permitio mover los nodos hasta hacer algo totalmente distinto a un rectangulo ... si asi lo
escogi, porque puedo modificarlo hasta hacer algo que no es un rectangulo?"
Root cause: dragging a single node in the Nodos tool only moved that ONE point (via plain weld-linked
`linked()`), unlike every OTHER way of touching a rectangle (a size Cota, a distance Cota, a
Paralelo/Perpendicular relation), which already treat it as one rigid, always-a-rectangle part via
rigidShapeHits.
Fix: a new rectCornerResize() + a dedicated "rectCorner" drag mode -- dragging a corner now moves the
two ADJACENT corners along their own edge directions and leaves the OPPOSITE corner fixed, so the
shape is always a true rectangle after the drag. Holding Alt still allows the old free single-node
drag, for someone who deliberately wants to turn it into a general quadrilateral.
Server: uvicorn app.main:app --port 8720"""
import os, math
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

    pg.evaluate("""
      push();
      ST.box.paths.push({ g: 'crease', closed: true, pts: [[520, 400], [620, 400], [620, 440], [520, 440]] });
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    rect_i = pg.evaluate("ST.box.paths.length - 1")

    # drag the (620,400) corner (index 1) to a new spot NOT axis-aligned with its neighbours
    pg.click('[data-tool="move"]')
    c0 = to_client(620, 400); c1 = to_client(660, 380)
    pg.mouse.move(c0[0], c0[1]); pg.mouse.down()
    pg.mouse.move(c1[0], c1[1], steps=5)
    pg.mouse.up(); pg.wait_for_timeout(150)

    pts = pg.evaluate(f"ST.box.paths[{rect_i}].pts")
    print("rectangle after dragging one corner:", pts)

    def ang(a, b, c):
        v1 = (a[0] - b[0], a[1] - b[1]); v2 = (c[0] - b[0], c[1] - b[1])
        dot = v1[0] * v2[0] + v1[1] * v2[1]
        n1 = math.hypot(*v1); n2 = math.hypot(*v2)
        return math.degrees(math.acos(max(-1, min(1, dot / (n1 * n2)))))

    n = len(pts)
    assert n == 4, f"expected 4 points, got {n}"
    for i in range(4):
        a = ang(pts[(i - 1) % 4], pts[i], pts[(i + 1) % 4])
        assert abs(a - 90) < 0.5, f"corner {i} is {a} degrees, not a right angle -- not a rectangle: {pts}"
    # diagonally opposite corner (index 3, i.e. (520,440)) must not have moved at all
    assert pts[3] == [520, 440], f"the opposite corner must stay fixed, got {pts[3]}"
    # the dragged corner (index 1) should have actually moved from its original spot
    assert pts[1] != [620, 400], "the dragged corner should have moved"

    # --- Alt+drag still allows a free, non-rectangular warp (explicit opt-out) ---
    push_before = pg.evaluate("ST.box.paths.length")
    pg.evaluate(f"push(); ST.box.paths[{rect_i}].pts = [[520,400],[620,400],[620,440],[520,440]]; render();")
    c0b = to_client(620, 400); c1b = to_client(700, 360)
    pg.keyboard.down("Alt")
    pg.mouse.move(c0b[0], c0b[1]); pg.mouse.down()
    pg.mouse.move(c1b[0], c1b[1], steps=5)
    pg.mouse.up(); pg.keyboard.up("Alt"); pg.wait_for_timeout(150)
    pts2 = pg.evaluate(f"ST.box.paths[{rect_i}].pts")
    print("after Alt+drag (free warp allowed):", pts2)
    assert pts2[0] == [520, 400] and pts2[2] == [620, 440] and pts2[3] == [520, 440], f"the other 3 corners must stay put on an Alt+drag: {pts2}"
    assert pts2[1][0] != 620 or pts2[1][1] != 400, "the dragged corner should have moved"

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
