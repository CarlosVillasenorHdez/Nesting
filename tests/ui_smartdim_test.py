"""UI test (v0.10.31): "smart"/anchored dimensions that follow the geometry they were snapped onto,
selecting & deleting a placed dimension directly from Nodos (no need to enter the Cota tool), and
Cancelar (discard the whole editing session and restore the box untouched).
Server: uvicorn app.main:app --port 8720"""
import os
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

    # draw a circle
    pg.click('[data-tool="circle"]')
    pg.mouse.click(box["x"] + 300, box["y"] + 300)
    pg.mouse.click(box["x"] + 360, box["y"] + 300)
    pg.wait_for_timeout(150)
    circ_i = pg.evaluate("ST.box.paths.length - 1")

    # Cota: from a plain existing node (box corner) to the circle's centre
    pg.click('[data-tool="dim"]')
    corner = pg.evaluate("[sx(ST.box.paths[0].pts[0][0]), sy(ST.box.paths[0].pts[0][1])]")
    pg.mouse.click(box["x"] + corner[0], box["y"] + corner[1])
    centre_scr = pg.evaluate(f"(() => {{ const info = closedShapeInfo({circ_i}); return [sx(info.cx), sy(info.cy)]; }})()")
    pg.mouse.click(box["x"] + centre_scr[0], box["y"] + centre_scr[1])
    pg.wait_for_timeout(150)
    n_dims_0 = pg.evaluate("ST.box.dims.length")
    print("dims placed:", n_dims_0)
    assert n_dims_0 == 1
    dim_b_before = pg.evaluate("ST.box.dims[0].b.slice()")

    # 1) move the circle (drag its centre handle) -> the dimension's endpoint must follow it
    pg.click('[data-tool="move"]')
    pg.wait_for_timeout(100)
    centre_scr2 = pg.evaluate(f"(() => {{ const info = closedShapeInfo({circ_i}); return [sx(info.cx), sy(info.cy)]; }})()")
    cx0, cy0 = box["x"] + centre_scr2[0], box["y"] + centre_scr2[1]
    pg.mouse.move(cx0, cy0); pg.mouse.down(); pg.mouse.move(cx0 + 50, cy0 + 30, steps=5); pg.mouse.up()
    pg.wait_for_timeout(150)
    dim_b_after = pg.evaluate("ST.box.dims[0].b.slice()")
    new_centre = pg.evaluate(f"(() => {{ const info = closedShapeInfo({circ_i}); return [info.cx, info.cy]; }})()")
    print("dim.b before/after moving the circle:", dim_b_before, dim_b_after, "new circle centre:", new_centre)
    assert dim_b_before != dim_b_after, "the dimension's endpoint must move when the circle it's anchored to moves"
    assert abs(dim_b_after[0] - new_centre[0]) < 0.06 and abs(dim_b_after[1] - new_centre[1]) < 0.06

    # 2) select & delete that dimension directly from Nodos (no need to switch to Cota)
    dim_mid_scr = pg.evaluate("(() => { const m = ST.box.dims[0]; return [ (sx(m.a[0])+sx(m.b[0]))/2, (sy(m.a[1])+sy(m.b[1]))/2 ]; })()")
    pg.mouse.click(box["x"] + dim_mid_scr[0], box["y"] + dim_mid_scr[1])
    pg.wait_for_timeout(120)
    sel_dim = pg.evaluate("E.selDim")
    print("E.selDim after clicking the dimension from Nodos:", sel_dim)
    assert sel_dim == 0
    panel_text = pg.inner_text("#edPanel")
    print("panel shown from Nodos on a dim click:", panel_text[:40])
    pg.keyboard.press("Delete"); pg.wait_for_timeout(150)
    n_dims_1 = pg.evaluate("(ST.box.dims||[]).length")
    print("dims after Delete from Nodos:", n_dims_1)
    assert n_dims_1 == 0

    # 3) Cancelar: make a further, unwanted change, then discard the whole editing session
    n_paths_before_edit_session = None
    pg.click('[data-tool="rect"]')
    pg.mouse.click(box["x"] + 50, box["y"] + 500)
    pg.mouse.click(box["x"] + 120, box["y"] + 540)
    pg.wait_for_timeout(150)
    n_paths_with_junk = pg.evaluate("ST.box.paths.length")
    print("paths after adding a junk rectangle:", n_paths_with_junk)
    pg.once("dialog", lambda d: d.accept())
    pg.click("#edCancel")
    pg.wait_for_timeout(300)
    editing_after_cancel = pg.evaluate("E.on")
    print("E.on after Cancelar:", editing_after_cancel)
    assert editing_after_cancel is False
    # re-enter editing to inspect the restored state
    pg.click("#edOn"); pg.wait_for_selector("#edRole"); pg.wait_for_timeout(200)
    n_paths_restored = pg.evaluate("ST.box.paths.length")
    n_dims_restored = pg.evaluate("(ST.box.dims||[]).length")
    print("paths/dims restored after Cancelar + re-entering edit:", n_paths_restored, n_dims_restored)
    assert n_paths_restored == 13  # back to the plain template, no circle, no rect
    assert n_dims_restored == 0

    print("console/page errors:", errs); assert not errs
    print("OK")
    b.close()
