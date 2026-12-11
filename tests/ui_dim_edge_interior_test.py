"""UI test (v0.10.37, assertions updated for v0.10.39): a Cota placed between the INTERIOR of two
different lines/edges -- neither end landing exactly on a literal corner vertex -- must move real
geometry when edited, not just redraw its own arrow. Client's report (with screenshots): a Cota from a
closed rectangle's (a flap/crease outline's) edge down to a separate cut line; after typing a new
value, "lo que se movió fue la cota, no el rectángulo" -- nothing on the drawing actually moved.
Root cause: when BOTH ends of a Cota land on an edge's interior (a perpendicular-foot projection, not
one of the path's own vertices), setDimDist()'s dimNodesAt() lookup finds no literal node at either
end, so none of its branches had anything real to move.
v0.10.39 update: a later client report showed that moving only the touched edge (stretching the
rectangle) silently changed the rectangle's OWN size -- see rigidShapeHits() in studio.js and
ui_dim_rigid_shape_test.py. A plain 4-point rectangle (or a genuine circle) now moves as a WHOLE when
one of its edges is dragged this way, so this test's own assertions were updated to expect the far
edge to move too (by the same amount), keeping the rectangle's height constant.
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

    # A standalone cut LINE (the "wall") and a separate closed RECTANGLE (the "flap"/crease outline),
    # both clear of the box template (x>515) and comfortably within the FITTED viewport's visible
    # world range (checked beforehand via wx()/wy() -- the template's own fit only covers its own
    # bbox, so geometry added afterwards via evaluate() can map right off-screen, or even just 1-2px
    # past the SVG's own edge, which silently swallows a mouse click entirely).
    pg.evaluate("""
      push();
      ST.box.paths.push({ g: 'cut', closed: false, pts: [[520, 300], [650, 300]] });
      ST.box.paths.push({ g: 'crease', closed: true, pts: [[520, 400], [620, 400], [620, 440], [520, 440]] });
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    line_i = pg.evaluate("ST.box.paths.length - 2")
    rect_i = pg.evaluate("ST.box.paths.length - 1")

    # --- place a Cota: first click well inside the cut line's interior, second click well inside the
    #     rectangle's NEAR edge's interior (y=400) -- neither point is a literal corner of either shape ---
    p1 = to_client(585, 300)   # well inside the cut line (520-650)
    p2 = to_client(570, 400)   # well inside the rectangle's near edge (520-620)
    pg.click('[data-tool="dim"]')
    pg.mouse.click(p1[0], p1[1])
    anchor0 = pg.evaluate("E.pendAnchor")
    assert anchor0 and anchor0["kind"] == "line", f"first click (cut line interior) should tag a line anchor, got {anchor0}"
    pg.mouse.click(p2[0], p2[1])
    pg.wait_for_timeout(100)
    di = pg.evaluate("ST.box.dims.length - 1")
    dim0 = pg.evaluate(f"ST.box.dims[{di}]")
    print("dimension just placed:", dim0)
    assert dim0["aAnchor"]["kind"] == "line" and dim0["bAnchor"]["kind"] == "line", "both ends should be tagged as line-interior anchors"
    L0 = math.hypot(dim0["b"][0] - dim0["a"][0], dim0["b"][1] - dim0["a"][1])
    assert abs(L0 - 100) < 0.5, f"should measure the 100mm gap between the cut line (y=300) and the rectangle's near edge (y=400), got {L0}"

    rect0 = pg.evaluate(f"ST.box.paths[{rect_i}].pts")
    line0 = pg.evaluate(f"ST.box.paths[{line_i}].pts")

    # --- edit the dimension's typed value -- the RECTANGLE (the "b" side, the flap) must actually
    #     move; the cut line (the "a" side, the fixed reference) must stay put ---
    mid = [(dim0["a"][0] + dim0["b"][0]) / 2, (dim0["a"][1] + dim0["b"][1]) / 2]
    ms = to_client(mid[0], mid[1])
    pg.click('[data-tool="dim"]')
    pg.mouse.click(ms[0], ms[1])
    pg.wait_for_timeout(100)
    assert pg.evaluate("ST.ed.selDim") == di, "clicking the dimension should select it"
    new_val = 130.0   # was 100 -> +30
    pg.fill("#edmL", str(new_val)); pg.dispatch_event("#edmL", "change")
    pg.wait_for_timeout(150)

    rect1 = pg.evaluate(f"(() => {{ const f = findLine(ST.box.dims[{di}].bAnchor.ref); return ST.box.paths[f.pi].pts; }})()")
    line1 = pg.evaluate(f"ST.box.paths[{line_i}].pts")
    dim1 = pg.evaluate(f"ST.box.dims[{di}]")
    print("after edit -- rectangle:", rect1, "cut line:", line1, "dim:", dim1)

    # the cut line (the fixed reference) must not have moved at all
    for o, n in zip(line0, line1):
        assert math.hypot(o[0] - n[0], o[1] - n[1]) < 0.05, "the cut line (the fixed 'a' side) must stay put"

    # the rectangle's NEAR edge (originally y=400) must have moved to y=430 (300+130), and -- since a
    # plain 4-point rectangle now moves as a rigid whole (rigidShapeHits) -- its FAR edge (originally
    # y=440) must have shifted by the exact same +30mm, to y=470, keeping the rectangle's own 40mm
    # height intact rather than stretching it.
    near_after = [p for p in rect1 if abs(p[1] - 430) < 0.5]
    far_after = [p for p in rect1 if abs(p[1] - 470) < 0.5]
    assert len(near_after) == 2, f"expected both near-edge corners to shift to y=430 (300+130), got {rect1}"
    assert len(far_after) == 2, f"expected the far edge to shift by the SAME +30mm too (to y=470), keeping the rectangle's height intact, got {rect1}"
    new_dist = abs(300 - 430)
    assert abs(new_dist - new_val) < 0.5, f"the gap should now equal the typed value (130mm), got {new_dist}"

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
