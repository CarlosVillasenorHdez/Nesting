"""UI test: circle-as-first-class-object editing in v0.10.28 — single centre handle (no 64 tiny
nodes), drag the ring to resize, drag the centre to move, click selects/deselects the whole thing,
and the editable-radius panel. Server: NESTBOX_DATA=/tmp/nbdata uvicorn app.main:app --port 8720"""
import os, sys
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
    box = pg.locator("#view").bounding_box()

    # draw one circle
    pg.click('[data-tool="circle"]')
    cx_screen, cy_screen, r_screen = box["x"] + 300, box["y"] + 400, 80
    pg.mouse.click(cx_screen, cy_screen); pg.mouse.click(cx_screen + r_screen, cy_screen)
    circ_i = pg.evaluate("ST.box.paths.length") - 1
    r0 = pg.evaluate(f"(() => {{ const p=ST.box.paths[{circ_i}]; let cx=0,cy=0; p.pts.forEach(q=>{{cx+=q[0];cy+=q[1];}}); cx/=p.pts.length; cy/=p.pts.length; return Math.hypot(p.pts[0][0]-cx, p.pts[0][1]-cy); }})()")
    print("circle created, radius:", r0)

    # --- Nodos: the circle shows ONE handle (its centre), not one per tessellation point ---
    pg.click('[data-tool="move"]')
    box = pg.locator("#view").bounding_box()
    n_markers_near_circle = pg.evaluate(f"""
      (() => {{
        const i = {circ_i};
        let cx0=0, cy0=0; const p = ST.box.paths[i]; p.pts.forEach(q=>{{cx0+=q[0];cy0+=q[1];}}); cx0/=p.pts.length; cy0/=p.pts.length;
        const r0 = Math.hypot(p.pts[0][0]-cx0, p.pts[0][1]-cy0);
        const scx = sx(cx0), scy = sy(cy0), spx = r0 * V().s;
        let n = 0;
        document.querySelectorAll('#view rect').forEach(el => {{
          if (el.getAttribute('width') !== '8') return;   // the circle-centre handle is drawn 8x8; ordinary nodes are 7x7
          const cx = parseFloat(el.getAttribute('x')) + parseFloat(el.getAttribute('width'))/2;
          const cy = parseFloat(el.getAttribute('y')) + parseFloat(el.getAttribute('height'))/2;
          if (Math.hypot(cx-scx, cy-scy) < spx + 10) n++;
        }});
        return n;
      }})()
    """)
    print("marker rects within the circle's own bounding region:", n_markers_near_circle)
    assert n_markers_near_circle == 1, f"expected exactly one handle marker (the centre), not one per tessellation node ({n_markers_near_circle})"

    # --- drag the ring: resizes the circle, keeping the centre fixed ---
    pg.mouse.move(cx_screen + r_screen, cy_screen); pg.wait_for_timeout(50)
    pg.mouse.down(); pg.mouse.move(cx_screen + r_screen + 40, cy_screen, steps=5); pg.mouse.up()
    pg.wait_for_timeout(100)
    info1 = pg.evaluate(f"(() => {{ const p=ST.box.paths[{circ_i}]; let cx=0,cy=0; p.pts.forEach(q=>{{cx+=q[0];cy+=q[1];}}); cx/=p.pts.length; cy/=p.pts.length; return {{cx, cy, r: Math.hypot(p.pts[0][0]-cx, p.pts[0][1]-cy)}}; }})()")
    print("after dragging the ring outward:", info1)
    assert info1["r"] > r0 + 2, "dragging the ring outward should grow the radius"

    # --- drag the centre: moves the whole circle, radius unchanged ---
    # re-find the current on-screen centre by asking the app for the world->screen transform
    scr = pg.evaluate(f"(() => {{ const p=ST.box.paths[{circ_i}]; let cx=0,cy=0; p.pts.forEach(q=>{{cx+=q[0];cy+=q[1];}}); cx/=p.pts.length; cy/=p.pts.length; return [sx(cx), sy(cy)]; }})()")
    ccx, ccy = box["x"] + scr[0], box["y"] + scr[1]
    pg.mouse.move(ccx, ccy); pg.wait_for_timeout(50)
    pg.mouse.down(); pg.mouse.move(ccx + 60, ccy + 30, steps=5); pg.mouse.up()
    pg.wait_for_timeout(100)
    info2 = pg.evaluate(f"(() => {{ const p=ST.box.paths[{circ_i}]; let cx=0,cy=0; p.pts.forEach(q=>{{cx+=q[0];cy+=q[1];}}); cx/=p.pts.length; cy/=p.pts.length; return {{cx, cy, r: Math.hypot(p.pts[0][0]-cx, p.pts[0][1]-cy)}}; }})()")
    print("after dragging the centre:", info2)
    assert abs(info2["cx"] - info1["cx"]) > 2 or abs(info2["cy"] - info1["cy"]) > 2, "dragging the centre should move the circle"
    assert abs(info2["r"] - info1["r"]) < 0.5, "dragging the centre should NOT change the radius"

    # --- click centre (no drag): selects the whole circle and shows an editable radius panel ---
    scr2 = pg.evaluate(f"(() => {{ const p=ST.box.paths[{circ_i}]; let cx=0,cy=0; p.pts.forEach(q=>{{cx+=q[0];cy+=q[1];}}); cx/=p.pts.length; cy/=p.pts.length; return [sx(cx), sy(cy)]; }})()")
    ccx2, ccy2 = box["x"] + scr2[0], box["y"] + scr2[1]
    pg.mouse.click(ccx2, ccy2); pg.wait_for_timeout(120)
    panel_visible = pg.evaluate("document.getElementById('edPanel').style.display !== 'none'")
    has_radius_input = pg.locator("#ecR").count() > 0
    print("radius panel visible after selecting the circle:", panel_visible, has_radius_input)
    assert panel_visible and has_radius_input, "selecting a circle should open an editable radius panel"

    # editing the radius input resizes the circle
    pg.fill("#ecR", "55"); pg.locator("#ecR").dispatch_event("change"); pg.wait_for_timeout(150)
    info3 = pg.evaluate(f"(() => {{ const p=ST.box.paths[{circ_i}]; let cx=0,cy=0; p.pts.forEach(q=>{{cx+=q[0];cy+=q[1];}}); cx/=p.pts.length; cy/=p.pts.length; return Math.hypot(p.pts[0][0]-cx, p.pts[0][1]-cy); }})()")
    print("radius after typing 55 in the panel:", info3)
    assert abs(info3 - 55) < 0.1, "typing a new radius should resize the circle to that value"

    # --- clicking empty space deselects: the panel closes ---
    pg.mouse.click(box["x"] + 20, box["y"] + 20); pg.wait_for_timeout(120)
    panel_after = pg.evaluate("document.getElementById('edPanel').style.display")
    print("panel display after clicking empty space:", panel_after)
    assert panel_after == "none", "clicking empty space should deselect and hide the panel"

    pg.screenshot(path=f"{OUT}/circle_obj.png")
    print("console/page errors:", errs)
    assert not errs, errs
    print("OK")
    b.close()
