"""UI test (v0.10.34): a dimension from a circle's centre to a LINE's interior (not one of the line's
own endpoints) stays live and correct -- the measured perpendicular distance keeps tracking reality as
either the line or the circle moves, and editing the dimension's typed value moves the circle
perpendicular to the (unmoved) line. Client's report: "se mueve la cota, no se modifica la distancia
entre la linea y el centro del circulo."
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
    box = pg.locator("#view").bounding_box()

    def to_client(wx_, wy_):
        return pg.evaluate(f"""(() => {{ const el = document.querySelector('#view'); const r = el.getBoundingClientRect(); const w = el.clientWidth||r.width; const k = (w? r.width/w:1)||1; return [sx({wx_})*k + r.left, sy({wy_})*k + r.top]; }})()""")

    # The box template itself (an L=200/H=250 dieline with flaps) actually spans roughly
    # x:[0,515] y:[-65,315] -- well beyond the simple 200x250 rectangle its own panel suggests.
    # Build the free line and circle clear of that whole x-range (x>515), and within the visible
    # viewport, directly via evaluate -- so a later drag can never accidentally weld or
    # auto-intersect them with the template's own geometry -- that's a pre-existing editor
    # behaviour (not a bug), but it would make this test's own assertions about "the line" fragile.
    pg.evaluate("""
      push();
      ST.box.paths.push({ g: 'cut', closed: false, pts: [[520, 350], [670, 350]] });
      ST.box.paths.push({ g: 'cut', closed: true, pts: circlePts(595, 400, 25) });
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    line_i = pg.evaluate("ST.box.paths.length - 2")
    circ_i = pg.evaluate("ST.box.paths.length - 1")
    A, Bp = pg.evaluate(f"ST.box.paths[{line_i}].pts.slice(0,2)")
    info0 = pg.evaluate(f"closedShapeInfo({circ_i})")
    print("line endpoints:", A, Bp, "circle centre/radius:", info0)

    # --- place a dimension from the circle's centre to a point well inside the line (not an endpoint) ---
    cs = to_client(info0["cx"], info0["cy"])
    mid_line_world = [(A[0] + Bp[0]) / 2, (A[1] + Bp[1]) / 2]
    ls = to_client(mid_line_world[0], mid_line_world[1])
    pg.click('[data-tool="dim"]')
    pg.mouse.click(cs[0], cs[1])
    anchor0 = pg.evaluate("E.pendAnchor")
    assert anchor0 and anchor0["kind"] == "circleCenter", "first click (circle centre) should tag circleCenter"
    pg.mouse.click(ls[0], ls[1])
    pg.wait_for_timeout(100)
    di = pg.evaluate("ST.box.dims.length - 1")
    dim0 = pg.evaluate(f"ST.box.dims[{di}]")
    print("centre->line dimension just placed:", dim0)
    assert dim0["aAnchor"]["kind"] == "circleCenter" and dim0["bAnchor"]["kind"] == "line", "a centre->line-interior Cota should be tagged circleCenter/line"
    L0 = math.hypot(dim0["b"][0] - dim0["a"][0], dim0["b"][1] - dim0["a"][1])
    expected0 = abs(info0["cy"] - A[1])   # the line is horizontal, so the perpendicular distance is just the y-gap
    print("measured vs expected perpendicular distance:", L0, expected0)
    assert abs(L0 - expected0) < 0.5

    # --- 1) move the LINE (drag just one of its nodes, tilting it) -- the dimension's line-side
    #     endpoint must re-project onto the line's new position, and the measured distance must
    #     update to the true (now non-axis-aligned) perpendicular distance, not stay frozen ---
    a_screen = to_client(A[0], A[1])
    pg.click('[data-tool="move"]'); pg.wait_for_timeout(80)
    pg.mouse.move(a_screen[0], a_screen[1]); pg.mouse.down(); pg.mouse.move(a_screen[0], a_screen[1] - 40, steps=6); pg.mouse.up()
    pg.wait_for_timeout(150)
    # re-resolve the line by its STABLE id (exactly how findLine()/the dim's own anchor does it) rather
    # than trusting the original array index, which a weld/autoIntersect pass can reshuffle
    A1, B1 = pg.evaluate(f"(() => {{ const f = findLine(ST.box.dims[{di}].bAnchor.ref); return [f.A, f.B]; }})()")
    dim1 = pg.evaluate(f"ST.box.dims[{di}]")
    L1 = math.hypot(dim1["b"][0] - dim1["a"][0], dim1["b"][1] - dim1["a"][1])
    # true perpendicular distance of the circle's centre from the line through A1-B1, now tilted
    dx, dy = B1[0] - A1[0], B1[1] - A1[1]
    expected1 = abs((info0["cx"] - A1[0]) * dy - (info0["cy"] - A1[1]) * dx) / math.hypot(dx, dy)
    print("line after moving one end up 40mm:", A1, B1, "dim:", dim1, "measured/expected:", L1, expected1)
    assert math.hypot(dim1["a"][0] - info0["cx"], dim1["a"][1] - info0["cy"]) < 0.05, "the circle-centre endpoint should stay at the (unmoved) centre"
    assert abs(L1 - expected1) < 0.5, "the centre-to-line distance must update to reflect the line's new (tilted) position, not stay frozen"

    # --- 2) edit the dimension's own typed value -- this should move the CIRCLE (perpendicular to the
    #     still-fixed line) to hit the new distance, not just redraw the dimension's arrow ---
    mid = [(dim1["a"][0] + dim1["b"][0]) / 2, (dim1["a"][1] + dim1["b"][1]) / 2]
    ms = to_client(mid[0], mid[1])
    pg.click('[data-tool="dim"]')
    pg.mouse.click(ms[0], ms[1])
    pg.wait_for_timeout(100)
    assert pg.evaluate("ST.ed.selDim") == di, "clicking the centre-to-line dimension should select it"
    new_val = round(L1 + 25, 1)
    pg.fill("#edmL", str(new_val)); pg.dispatch_event("#edmL", "change")
    pg.wait_for_timeout(150)
    info2 = pg.evaluate(f"closedShapeInfo({circ_i})")
    A2, B2 = pg.evaluate(f"(() => {{ const f = findLine(ST.box.dims[{di}].bAnchor.ref); return [f.A, f.B]; }})()")
    dim2 = pg.evaluate(f"ST.box.dims[{di}]")
    L2 = math.hypot(dim2["b"][0] - dim2["a"][0], dim2["b"][1] - dim2["a"][1])
    print("after typing a new distance -- circle centre:", [info2["cx"], info2["cy"]], "line (should be unchanged):", A2, B2, "measured:", L2)
    assert abs(L2 - new_val) < 0.5, "typing a new value should make the distance actually equal that value"
    assert math.hypot(A2[0] - A1[0], A2[1] - A1[1]) < 0.05 and math.hypot(B2[0] - B1[0], B2[1] - B1[1]) < 0.05, "the line itself must stay put -- the CIRCLE should have moved, not the line"
    assert math.hypot(info2["cx"] - info0["cx"], info2["cy"] - info0["cy"]) > 1, "the circle's centre should have actually moved to the new distance"

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
