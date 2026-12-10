"""UI test (v0.10.35): after v0.10.34 shipped the radius/centre-to-line "anchors", the client still hit
three concrete problems when actually using them:
  1) a radius dimension's edge click often overshoots well past the circle's own boundary (like a real
     CAD witness/leader line routinely does) -- the previous ring-detection tolerance (~10px) was too
     tight for that, so the click fell through to a plain, unanchored point and the dimension neither
     referenced the centre nor resized the circle on edit.
  2) clicking two arbitrary points on a circle's rim and calling it a "diameter" is wrong unless the two
     points are genuinely on opposite sides -- otherwise it's a CHORD, and scaling the whole circle to
     match a chord's length (the old behaviour) silently gives the wrong size.
  3) in a real, dense dieline, clicking "centre, then a wall" kept snapping onto whatever corner node
     happened to be nearby instead of the wall's own open span, because a node within its own loose
     tolerance always won regardless of a clearly-closer line.
This test exercises all three directly against the fixed dimClickPoint()/setDimDist().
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
    pg.fill("[data-p=L]", "100"); pg.fill("[data-p=H]", "150"); pg.wait_for_timeout(900)
    pg.click("#edOn"); pg.wait_for_selector("#edRole")

    def to_client(wx_, wy_):
        return pg.evaluate(f"""(() => {{ const el = document.querySelector('#view'); const r = el.getBoundingClientRect(); const w = el.clientWidth||r.width; const k = (w? r.width/w:1)||1; return [sx({wx_})*k + r.left, sy({wy_})*k + r.top]; }})()""")

    # a clear, isolated free circle (so the overshoot/diameter cases aren't confused by nearby geometry)
    pg.evaluate("""
      push();
      ST.box.paths.push({ g: 'cut', closed: true, pts: circlePts(380, 270, 40) });
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    circ_i = pg.evaluate("ST.box.paths.length - 1")
    info0 = pg.evaluate(f"closedShapeInfo({circ_i})")
    print("circle:", info0)

    # --- 1) radius dimension via an OVERSHOOTING edge click (well past the boundary, like a witness
    #     line) -- must still resolve to a true circleEdge anchor exactly on the ring ---
    theta = math.radians(40)
    overshoot_pt = [info0["cx"] + info0["r"] * 1.7 * math.cos(theta), info0["cy"] + info0["r"] * 1.7 * math.sin(theta)]  # 70% past the rim
    cs = to_client(info0["cx"], info0["cy"]); os_ = to_client(overshoot_pt[0], overshoot_pt[1])
    pg.click('[data-tool="dim"]')
    pg.mouse.click(cs[0], cs[1])
    pg.mouse.click(os_[0], os_[1])
    pg.wait_for_timeout(100)
    di = pg.evaluate("ST.box.dims.length - 1")
    dim0 = pg.evaluate(f"ST.box.dims[{di}]")
    print("radius dim from an overshooting click:", dim0)
    assert dim0.get("bAnchor") and dim0["bAnchor"]["kind"] == "circleEdge", "an overshooting click near a circle should still resolve to a circleEdge anchor"
    bdist = math.hypot(dim0["b"][0] - info0["cx"], dim0["b"][1] - info0["cy"])
    print("stored point's distance from centre (must equal the true radius, not the overshoot click):", bdist, "vs r:", info0["r"])
    assert abs(bdist - info0["r"]) < 0.1, "the stored point must snap exactly onto the ring, not stay at the overshooting click"
    L0 = math.hypot(dim0["b"][0] - dim0["a"][0], dim0["b"][1] - dim0["a"][1])
    assert abs(L0 - info0["r"]) < 0.1
    mid0 = [(dim0["a"][0] + dim0["b"][0]) / 2, (dim0["a"][1] + dim0["b"][1]) / 2]
    ms0 = to_client(mid0[0], mid0[1])
    pg.mouse.click(ms0[0], ms0[1]); pg.wait_for_timeout(100)
    assert pg.evaluate("ST.ed.selDim") == di, "clicking the just-placed radius dimension should select it"
    pg.fill("#edmL", "55"); pg.dispatch_event("#edmL", "change")
    pg.wait_for_timeout(150)
    info1 = pg.evaluate(f"closedShapeInfo({circ_i})")
    print("radius after typing 55 via the overshoot-placed dimension:", info1["r"])
    assert abs(info1["r"] - 55) < 0.2, "editing a radius dimension placed via an overshooting click must still resize the circle"

    # --- 2) two arbitrary (non-opposite) rim points = a CHORD, not a diameter: editing it must NOT
    #     silently resize the circle to the wrong size ---
    pg.evaluate("ST.box.dims.pop()")  # clean up the previous dim so it doesn't interfere
    info1b = pg.evaluate(f"closedShapeInfo({circ_i})")
    # both angles deliberately offset to the exact MIDPOINT between two of the circle's 64
    # tessellation vertices (spaced 5.625 deg apart), so a click there can't coincidentally land on a
    # literal node instead of exercising the circleEdge/ring detection -- same reasoning as the earlier
    # ui_dim_radius_test. ~62 degrees apart: clearly not opposite (not a diameter).
    a1 = math.radians(2.8125); b1 = math.radians(2.8125 + 11 * 5.625)
    p1 = [info1b["cx"] + info1b["r"] * math.cos(a1), info1b["cy"] + info1b["r"] * math.sin(a1)]
    p2 = [info1b["cx"] + info1b["r"] * math.cos(b1), info1b["cy"] + info1b["r"] * math.sin(b1)]
    s1 = to_client(p1[0], p1[1]); s2 = to_client(p2[0], p2[1])
    pg.mouse.click(s1[0], s1[1]); pg.mouse.click(s2[0], s2[1])
    pg.wait_for_timeout(100)
    di2 = pg.evaluate("ST.box.dims.length - 1")
    dim1 = pg.evaluate(f"ST.box.dims[{di2}]")
    print("chord dimension (60 deg apart):", dim1)
    assert dim1["aAnchor"]["kind"] == "circleEdge" and dim1["bAnchor"]["kind"] == "circleEdge", "both ends should be tagged circleEdge"
    chordLen = math.hypot(dim1["b"][0] - dim1["a"][0], dim1["b"][1] - dim1["a"][1])
    mid = [(dim1["a"][0] + dim1["b"][0]) / 2, (dim1["a"][1] + dim1["b"][1]) / 2]
    ms = to_client(mid[0], mid[1])
    pg.click('[data-tool="dim"]'); pg.mouse.click(ms[0], ms[1]); pg.wait_for_timeout(100)
    assert pg.evaluate("ST.ed.selDim") == di2
    new_chord = round(chordLen * 1.4, 1)
    pg.fill("#edmL", str(new_chord)); pg.dispatch_event("#edmL", "change")
    pg.wait_for_timeout(150)
    info2 = pg.evaluate(f"closedShapeInfo({circ_i})")
    print("circle radius before/after editing a non-opposite chord's length:", info1b["r"], info2["r"])
    assert abs(info2["r"] - info1b["r"]) < 0.3, "editing a CHORD (not a true diameter) must not resize the circle"

    # --- 3) in a real, dense dieline, "centre then a wall" must snap onto the wall (perpendicular),
    #     not onto whatever corner happens to be nearby ---
    pg.evaluate("ST.box.dims = []")
    pg.wait_for_timeout(100)
    # the template itself has plenty of nodes; find a long cut segment and aim well inside its span,
    # away from both its endpoints, so there is no ambiguity about what "the wall" means
    wall = pg.evaluate("""
      (() => {
        let best = null, bestLen = 0;
        ST.box.paths.forEach((p, pi) => segsOf(p).forEach(([i, j]) => {
          const A = p.pts[i], B = p.pts[j], len = Math.hypot(B[0]-A[0], B[1]-A[1]);
          if (p.g === 'cut' && len > bestLen) { bestLen = len; best = { pi, i, j, A, B }; }
        }));
        return best;
      })()
    """)
    print("longest cut wall found:", wall)
    mid_wall = [(wall["A"][0] + wall["B"][0]) / 2, (wall["A"][1] + wall["B"][1]) / 2]
    # put a circle well off to the side of this wall, so its centre is unambiguous
    dx, dy = wall["B"][0] - wall["A"][0], wall["B"][1] - wall["A"][1]
    L = math.hypot(dx, dy); nx, ny = -dy / L, dx / L
    circ2_c = [mid_wall[0] + nx * 60, mid_wall[1] + ny * 60]
    pg.evaluate(f"""
      push();
      ST.box.paths.push({{ g: 'cut', closed: true, pts: circlePts({circ2_c[0]}, {circ2_c[1]}, 15) }});
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    circ2_i = pg.evaluate("ST.box.paths.length - 1")
    info3 = pg.evaluate(f"closedShapeInfo({circ2_i})")
    cs2 = to_client(info3["cx"], info3["cy"]); ws2 = to_client(mid_wall[0], mid_wall[1])
    pg.click('[data-tool="dim"]')
    pg.mouse.click(cs2[0], cs2[1])
    anchor0 = pg.evaluate("E.pendAnchor")
    assert anchor0 and anchor0["kind"] == "circleCenter", "first click on the new circle's centre should tag circleCenter"
    pg.mouse.click(ws2[0], ws2[1])
    pg.wait_for_timeout(100)
    di3 = pg.evaluate("ST.box.dims.length - 1")
    dim2 = pg.evaluate(f"ST.box.dims[{di3}]")
    print("centre-to-wall dimension in a dense dieline:", dim2)
    assert dim2["bAnchor"]["kind"] == "line", "clicking well inside a long wall's span should snap to the LINE, not a nearby corner node"
    # the dimension must actually be perpendicular to the wall (not merely pointed near it)
    wdx, wdy = dim2["b"][0] - wall["A"][0], dim2["b"][1] - wall["A"][1]
    dot = (dim2["b"][0] - dim2["a"][0]) * dx + (dim2["b"][1] - dim2["a"][1]) * dy
    print("dot product of the dimension direction with the wall's own direction (should be ~0, i.e. perpendicular):", dot)
    assert abs(dot) < 1.0, "a centre-to-line Cota must be drawn perpendicular to the line"

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
