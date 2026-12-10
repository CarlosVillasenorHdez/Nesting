"""UI test: fixes reported after shipping Rectángulo/Cota (v0.10.27):
  1) Space+drag pans the view no matter which edit tool is active.
  2) "Cambiar tipo" (role) recolors a WHOLE closed shape (circle/rectangle) in one click, not just
     the one tessellation segment clicked.
  3) Clicking an existing manual dimension opens a panel to type a new value; on a circle's own
     dimension this resizes the whole circle; elsewhere it moves the attached node.
Server: NESTBOX_DATA=/tmp/nbdata uvicorn app.main:app --port 8765"""
import os, sys
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); OUT = os.environ.get("OUT", "/tmp/uis"); os.makedirs(OUT, exist_ok=True)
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

    # --- 1) Space+drag pans while a drawing tool (not Nodos) is active, and must not start drawing ---
    pg.click('[data-tool="line"]')
    box = pg.locator("#view").bounding_box()
    cx, cy = box["x"] + box["width"] / 2, box["y"] + box["height"] / 2
    pg.keyboard.down("Space")
    pg.mouse.move(cx, cy); pg.mouse.down(); pg.mouse.move(cx + 120, cy + 60, steps=5); pg.mouse.up()
    pg.keyboard.up("Space")
    pg.wait_for_timeout(150)
    active_tool = pg.locator('[data-tool].on').get_attribute("data-tool")
    print("tool after space-pan:", active_tool, "pend:", pg.evaluate("JSON.stringify(ST.ed.pend)"))
    assert active_tool == "line", "space+drag should not switch or consume the active tool"
    assert pg.evaluate("ST.ed.pend") is None, "space+drag should not start placing a line"

    # --- 2) "Cambiar tipo" recolors a WHOLE closed shape in one click ---
    pg.click('[data-tool="circle"]')
    box = pg.locator("#view").bounding_box()
    pg.mouse.click(box["x"] + 150, box["y"] + 500); pg.mouse.click(box["x"] + 190, box["y"] + 500)
    circ_i = pg.evaluate("ST.box.paths.length - 1")
    before_g = pg.evaluate(f"ST.box.paths[{circ_i}].g")
    print("circle role before:", before_g)
    pg.click('[data-tool="role"]')
    box = pg.locator("#view").bounding_box()
    pg.evaluate("$('edRole').value = 'cut'; $('edRole').dispatchEvent(new Event('change'))")
    # click on just one point of the circle's rim (top of the circle at the click-radius point)
    pg.mouse.click(box["x"] + 190, box["y"] + 500)
    pg.wait_for_timeout(100)
    after = pg.evaluate(f"ST.box.paths[{circ_i}]")
    print("circle after role-click: g=", after["g"], "pts:", len(after["pts"]))
    assert after["g"] == "cut", "the WHOLE circle should take the new role from one click"
    assert len(after["pts"]) >= 60, "the circle must stay a single shape, not get split into per-segment pieces"
    total_cut_paths = pg.evaluate("ST.box.paths.filter(p => p.g === 'cut' && p.closed).length")
    print("closed cut paths (should be exactly the circle, no stray slivers):", total_cut_paths)

    # --- 3) dimension click-to-edit: resize a circle via its own diameter dimension ---
    pg.click('[data-tool="circle"]')
    box = pg.locator("#view").bounding_box()
    pg.mouse.click(box["x"] + 600, box["y"] + 300); pg.mouse.click(box["x"] + 660, box["y"] + 300)
    circ2_i = pg.evaluate("ST.box.paths.length - 1")
    r0 = pg.evaluate(f"""(() => {{ const p = ST.box.paths[{circ2_i}].pts; let cx=0,cy=0; p.forEach(q=>{{cx+=q[0];cy+=q[1];}}); cx/=p.length; cy/=p.length; return Math.hypot(p[0][0]-cx,p[0][1]-cy); }})()""")
    print("circle2 radius before:", r0)

    pg.click('[data-tool="dim"]')
    box = pg.locator("#view").bounding_box()
    # click on the circle's own topmost and bottommost rendered nodes to snap the dimension onto it
    top_pt, bot_pt = pg.evaluate(f"""(() => {{
      const p = ST.box.paths[{circ2_i}].pts;
      let top = p[0], bot = p[0];
      p.forEach(q => {{ if (q[1] > top[1]) top = q; if (q[1] < bot[1]) bot = q; }});
      return [top, bot];
    }})()""")
    def to_client(wx_, wy_):
        return pg.evaluate(f"""(() => {{ const el = document.querySelector('#view'); const r = el.getBoundingClientRect(); const w = el.clientWidth||r.width; const k = (w? r.width/w:1)||1; return [sx({wx_})*k + r.left, sy({wy_})*k + r.top]; }})()""")
    sx1, sy1 = to_client(top_pt[0], top_pt[1]); sx2, sy2 = to_client(bot_pt[0], bot_pt[1])
    pg.mouse.click(sx1, sy1); pg.mouse.click(sx2, sy2)
    pg.wait_for_timeout(100)
    ndims = pg.evaluate("ST.box.dims.length")
    print("dims placed on circle2:", ndims)
    di = ndims - 1
    L0 = pg.evaluate(f"(() => {{ const m = ST.box.dims[{di}]; return Math.hypot(m.b[0]-m.a[0], m.b[1]-m.a[1]); }})()")
    print("dimension length placed:", L0, "expected ~2*r0:", 2 * r0)

    # click the dimension itself to open the edit panel (not shift, and pend must be null)
    mid_x, mid_y = (sx1 + sx2) / 2, (sy1 + sy2) / 2
    pg.mouse.click(mid_x, mid_y)
    pg.wait_for_timeout(100)
    sel_dim = pg.evaluate("ST.ed.selDim")
    print("selected dim after clicking it:", sel_dim)
    assert sel_dim == di, "clicking an existing dimension should select it for editing"
    panel_visible = pg.evaluate("$('edPanel').style.display")
    assert panel_visible != "none", "the edit panel should be visible"
    pg.screenshot(path=f"{OUT}/cad_dimpanel.png")

    new_len = round(L0 * 1.5, 1)
    pg.fill("#edmL", str(new_len))
    pg.dispatch_event("#edmL", "change")
    pg.wait_for_timeout(150)
    r1 = pg.evaluate(f"""(() => {{ const p = ST.box.paths[{circ2_i}].pts; let cx=0,cy=0; p.forEach(q=>{{cx+=q[0];cy+=q[1];}}); cx/=p.length; cy/=p.length; return Math.hypot(p[0][0]-cx,p[0][1]-cy); }})()""")
    print("circle2 radius after editing its dimension to", new_len, "->", r1, "expected ~", r0 * 1.5)
    assert abs(r1 - r0 * 1.5) < 0.5, (r0, r1, "editing the circle's own dimension should resize the whole circle")

    print("console/page errors:", errs)
    assert not errs, errs
    print("OK")
    b.close()
