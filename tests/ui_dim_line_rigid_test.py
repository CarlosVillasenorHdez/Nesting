"""UI test (v0.10.36): editing a Cota placed between a node of one standalone 2-point LINE and a node
of another must move the WHOLE second line rigidly (both its endpoints), not just the one node the
dimension happened to touch. Client's report (with screenshots): a Cota between two parallel vertical
lines, when edited, only moved the touched node, bending the second line into a kink instead of
sliding it over as a straight line -- "Habria que ajustar la distancia de toda la linea, incluyendo el
nodo." The client's broader point: once a line is referenced by a Cota, the Cota should govern its
position (as a rigid whole), unless an explicit relation (parallel/perpendicular/concentric/etc.) says
otherwise -- those are re-applied by solveConstraints() right after the move, same as every other Cota
edit.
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

    # Two standalone, parallel, vertical 2-point lines, clear of the box template (x>515) and within
    # the visible viewport -- built directly via evaluate() so neither welds/auto-intersects with
    # anything, exactly like ui_dim_line_test.py's own methodology.
    pg.evaluate("""
      push();
      ST.box.paths.push({ g: 'cut', closed: false, pts: [[560, 330], [560, 430]] });
      ST.box.paths.push({ g: 'cut', closed: false, pts: [[620, 330], [620, 430]] });
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    l1 = pg.evaluate("ST.box.paths.length - 2")
    l2 = pg.evaluate("ST.box.paths.length - 1")
    A1top, A1bot = pg.evaluate(f"ST.box.paths[{l1}].pts.slice(0,2)")
    B1top, B1bot = pg.evaluate(f"ST.box.paths[{l2}].pts.slice(0,2)")
    print("line1:", A1top, A1bot, "line2:", B1top, B1bot)

    # --- place a dimension between the two lines' TOP nodes (a plain literal node-to-node Cota) ---
    p1 = to_client(A1top[0], A1top[1]); p2 = to_client(B1top[0], B1top[1])
    pg.click('[data-tool="dim"]')
    pg.mouse.click(p1[0], p1[1])
    pg.wait_for_timeout(60)
    pg.mouse.click(p2[0], p2[1])
    pg.wait_for_timeout(100)
    di = pg.evaluate("ST.box.dims.length - 1")
    dim0 = pg.evaluate(f"ST.box.dims[{di}]")
    print("dimension just placed:", dim0)
    L0 = math.hypot(dim0["b"][0] - dim0["a"][0], dim0["b"][1] - dim0["a"][1])
    assert abs(L0 - 60) < 0.5, "should measure the 60mm gap between the two lines"

    # --- edit the dimension's typed value: the WHOLE second line must slide over rigidly, both ends
    #     moving by the same amount, keeping it straight/vertical -- not just the touched top node ---
    mid = [(dim0["a"][0] + dim0["b"][0]) / 2, (dim0["a"][1] + dim0["b"][1]) / 2]
    ms = to_client(mid[0], mid[1])
    pg.click('[data-tool="dim"]')
    pg.mouse.click(ms[0], ms[1])
    pg.wait_for_timeout(100)
    assert pg.evaluate("ST.ed.selDim") == di, "clicking the dimension should select it"
    new_val = 95.0
    pg.fill("#edmL", str(new_val)); pg.dispatch_event("#edmL", "change")
    pg.wait_for_timeout(150)

    A2top, A2bot = pg.evaluate(f"ST.box.paths[{l1}].pts.slice(0,2)")
    B2top, B2bot = pg.evaluate(f"ST.box.paths[{l2}].pts.slice(0,2)")
    print("after edit -- line1:", A2top, A2bot, "line2:", B2top, B2bot)
    # line 1 (the anchor side) must not have moved at all
    assert math.hypot(A2top[0] - A1top[0], A2top[1] - A1top[1]) < 0.05
    assert math.hypot(A2bot[0] - A1bot[0], A2bot[1] - A1bot[1]) < 0.05
    # line 2's TOP node moved to the new distance
    assert abs(math.hypot(B2top[0] - A2top[0], B2top[1] - A2top[1]) - new_val) < 0.5
    # line 2's BOTTOM node must have moved by the SAME delta -- i.e. the line stayed straight/vertical,
    # not kinked: its x must have shifted exactly as much as the top's did, and its y untouched
    dx_top = B2top[0] - B1top[0]
    dx_bot = B2bot[0] - B1bot[0]
    print("line2 top dx:", dx_top, "bottom dx:", dx_bot)
    assert abs(dx_bot - dx_top) < 0.1, "the whole line must move rigidly -- both ends by the same amount, not just the one node the Cota touched"
    assert abs(B2bot[1] - B1bot[1]) < 0.05, "the line must stay vertical -- its bottom node's y must not have changed"

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
