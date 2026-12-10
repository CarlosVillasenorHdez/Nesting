"""UI test (v0.10.34): a true "radius" dimension -- one end snapped onto a circle's centre, the other
onto its edge (not necessarily one of its 64 tessellation vertices) -- stays glued to the circle's
actual current edge as the circle moves or is resized (by drag, by the radius panel, or by typing a
new value into the dimension itself), instead of being a frozen, disconnected visual artifact.
Client's report: "quice hacer cota de radio, pero de nuevo, se movio la cota y no modifico el tamaño
del circulo."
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

    # --- draw a free circle, away from the box template ---
    # a large radius, so the 64 tessellation vertices are spaced far enough apart on screen (in px)
    # that a click aimed halfway between two of them can't accidentally land within snapEd's own
    # generic ~10px node-snap tolerance and get treated as an exact vertex instead of a ring point
    pg.click('[data-tool="circle"]')
    pg.mouse.click(box["x"] + 300, box["y"] + 550); pg.mouse.click(box["x"] + 700, box["y"] + 550)
    pg.wait_for_timeout(150)
    circ_i = pg.evaluate("ST.box.paths.length - 1")
    info0 = pg.evaluate(f"closedShapeInfo({circ_i})")
    print("circle centre/radius right after drawing:", info0)

    # --- place a radius dimension: click the centre, then a point ON the ring at an angle that is
    #     NOT one of the 64 tessellation vertices (vertex spacing is 360/64 = 5.625 deg) ---
    theta = math.radians(2.8125)   # exactly HALFWAY between two of the circle's 64 tessellation vertices (spaced 5.625 deg apart, starting at 0 deg), the point on the ring farthest from any literal node
    edge_pt = [info0["cx"] + info0["r"] * math.cos(theta), info0["cy"] + info0["r"] * math.sin(theta)]
    cs = to_client(info0["cx"], info0["cy"]); es = to_client(edge_pt[0], edge_pt[1])
    pg.click('[data-tool="dim"]')
    pg.mouse.click(cs[0], cs[1])
    anchor0 = pg.evaluate("E.pendAnchor")
    print("Cota's first-point anchor after clicking the centre:", anchor0)
    assert anchor0 and anchor0["kind"] == "circleCenter", "clicking a circle's centre with Cota should tag a circleCenter anchor"
    pg.mouse.click(es[0], es[1])
    pg.wait_for_timeout(100)
    di = pg.evaluate("ST.box.dims.length - 1")
    dim0 = pg.evaluate(f"ST.box.dims[{di}]")
    print("radius dimension just placed:", dim0)
    assert dim0["aAnchor"]["kind"] == "circleCenter" and dim0["bAnchor"]["kind"] == "circleEdge", "a centre->ring Cota should be tagged circleCenter/circleEdge"
    L0 = math.hypot(dim0["b"][0] - dim0["a"][0], dim0["b"][1] - dim0["a"][1])
    print("measured length vs the circle's actual radius:", L0, info0["r"])
    assert abs(L0 - info0["r"]) < 0.1, "the placed dimension should measure the true radius, even though the click wasn't on a tessellation vertex"

    # --- 1) move the circle (drag its centre) -- the dimension must follow: both ends move, and the
    #     measured distance stays equal to the radius (not a frozen, stale vector) ---
    pg.click('[data-tool="move"]'); pg.wait_for_timeout(80)
    pg.mouse.move(cs[0], cs[1]); pg.mouse.down(); pg.mouse.move(cs[0] + 80, cs[1] - 50, steps=6); pg.mouse.up()
    pg.wait_for_timeout(150)
    info1 = pg.evaluate(f"closedShapeInfo({circ_i})")
    dim1 = pg.evaluate(f"ST.box.dims[{di}]")
    L1 = math.hypot(dim1["b"][0] - dim1["a"][0], dim1["b"][1] - dim1["a"][1])
    print("circle centre after drag:", [info1["cx"], info1["cy"]], "dim after drag:", dim1, "measured:", L1)
    assert math.hypot(dim1["a"][0] - info1["cx"], dim1["a"][1] - info1["cy"]) < 0.05, "the centre-anchored endpoint should track the circle's new centre"
    assert abs(L1 - info1["r"]) < 0.1, "the radius dimension must still read the true radius after the circle moved"

    # --- 2) resize via the ecR radius panel -- the edge-anchored endpoint must jump to the new edge ---
    pg.mouse.click(cs[0] + 80, cs[1] - 50)  # re-select the (moved) circle
    pg.wait_for_timeout(100)
    assert pg.locator("#ecR").count() == 1, "selecting the circle should show its radius panel"
    pg.fill("#ecR", "45"); pg.dispatch_event("#ecR", "change")
    pg.wait_for_timeout(150)
    info2 = pg.evaluate(f"closedShapeInfo({circ_i})")
    dim2 = pg.evaluate(f"ST.box.dims[{di}]")
    L2 = math.hypot(dim2["b"][0] - dim2["a"][0], dim2["b"][1] - dim2["a"][1])
    print("after resizing via radius panel to 45:", info2["r"], "measured dim:", L2)
    assert abs(info2["r"] - 45) < 0.1
    assert abs(L2 - 45) < 0.1, "the radius dimension must follow the circle's edge after a panel resize, not stay frozen at the old radius"

    # --- 3) edit the dimension's OWN typed value -- this should resize the circle itself ---
    mid = [(dim2["a"][0] + dim2["b"][0]) / 2, (dim2["a"][1] + dim2["b"][1]) / 2]
    ms = to_client(mid[0], mid[1])
    pg.click('[data-tool="dim"]')
    pg.mouse.click(ms[0], ms[1])
    pg.wait_for_timeout(100)
    assert pg.evaluate("ST.ed.selDim") == di, "clicking the radius dimension should select it"
    pg.fill("#edmL", "60"); pg.dispatch_event("#edmL", "change")
    pg.wait_for_timeout(150)
    info3 = pg.evaluate(f"closedShapeInfo({circ_i})")
    dim3 = pg.evaluate(f"ST.box.dims[{di}]")
    L3 = math.hypot(dim3["b"][0] - dim3["a"][0], dim3["b"][1] - dim3["a"][1])
    print("after typing 60 into the dimension itself -- circle radius:", info3["r"], "measured dim:", L3)
    assert abs(info3["r"] - 60) < 0.2, "typing a new value into a radius dimension should resize the circle to that radius"
    assert abs(L3 - 60) < 0.2

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
