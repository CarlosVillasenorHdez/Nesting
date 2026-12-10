"""UI test: autoIntersect() real anchor nodes, circle-centre snapping, and pin/unpin (v0.10.29)
inside the minified NestBox Lite bundle, DOM/SVG only (ST etc. are renamed by terser).
Server: NESTBOX_LITE=1 NESTBOX_DATA=/tmp/nbdata_lite uvicorn app.main:app --port 8767"""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8767"); OUT = os.environ.get("OUT", "/tmp/uis"); os.makedirs(OUT, exist_ok=True)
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

    def bbox_retry(locator, tries=10):
        """bounding_box() can transiently return None right as a re-render swaps the SVG's innerHTML
        out from under it -- retry briefly rather than treat one such race as a real failure."""
        for _ in range(tries):
            bb = locator.bounding_box()
            if bb: return bb
            pg.wait_for_timeout(50)
        return None

    # --- 1) a line crossing existing geometry gets a real anchor node (autoIntersect) -- check this
    #     indirectly via total point count: the crossing line (2 pts) plus whatever it crosses should
    #     gain points once real nodes are inserted, so total points go up by more than just the 2 new
    #     endpoints of the line itself would explain on their own.
    def total_pts():
        return pg.eval_on_selector_all("#view polygon, #view polyline", """
          els => els.reduce((s, el) => s + (el.getAttribute('points') || '').trim().split(/\\s+/).filter(Boolean).length, 0)
        """)
    n0 = total_pts()
    pg.click('[data-tool="line"]')
    pg.mouse.click(box["x"] + 150, box["y"] + 300); pg.mouse.click(box["x"] + 650, box["y"] + 300)
    pg.wait_for_timeout(150)
    n1 = total_pts()
    print("total rendered points before/after a crossing line:", n0, n1)
    assert n1 > n0 + 2, "a crossing line should add more than its own 2 endpoints -- autoIntersect() should split the crossed line too"

    # --- 2) Borrar removes the newly-atomic segment cleanly ---
    pg.click('[data-tool="del"]')
    dbox = pg.locator("#view").bounding_box()
    pg.mouse.click(dbox["x"] + 200, dbox["y"] + 300)
    pg.wait_for_timeout(150)
    n2 = total_pts()
    print("total points after Borrar on the new atomic segment:", n2)
    assert n2 < n1

    # --- 3) circle centre is snappable by the Cota tool ---
    pg.click('[data-tool="circle"]')
    cbox = pg.locator("#view").bounding_box()
    pg.mouse.click(cbox["x"] + 900, cbox["y"] + 500); pg.mouse.click(cbox["x"] + 960, cbox["y"] + 500)
    pg.wait_for_timeout(150)
    # fix the circle's own polygon by its index now, right after it's drawn -- Cota's dimension
    # arrowheads also render as small <polygon> triangles, so ".last" would start pointing at one of
    # those instead of the circle as soon as a dimension gets placed.
    circ_idx = pg.locator("#view polygon").count() - 1
    circ_poly = pg.locator("#view polygon").nth(circ_idx)
    pbb = bbox_retry(circ_poly)
    cs = [pbb["x"] + pbb["width"] / 2, pbb["y"] + pbb["height"] / 2]
    pg.click('[data-tool="dim"]')
    nd0 = pg.locator("#view .mdim").count()
    pg.mouse.click(cs[0], cs[1])
    pg.mouse.click(cs[0] + 150, cs[1])
    pg.wait_for_timeout(150)
    nd1 = pg.locator("#view .mdim").count()
    print("manual dimensions before/after snapping the first point onto the circle centre:", nd0, nd1)
    assert nd1 == nd0 + 1
    # the dimension's placed end should sit right on the circle's centre, not off to one side
    dim_line = pg.locator("#view .mdim line").last
    dbb = bbox_retry(dim_line)
    print("dimension bbox vs circle centre:", dbb, cs)
    near_centre = abs(dbb["y"] - cs[1]) < 3 or abs(dbb["y"] + dbb["height"] - cs[1]) < 3
    assert near_centre, "the Cota line should start right at the circle's centre height, confirming the snap"

    # --- 4) pin the circle centre: dragging it should not move the circle ---
    pg.click('[data-tool="move"]')
    pg.wait_for_timeout(150)
    pg.mouse.click(cs[0], cs[1]); pg.wait_for_timeout(100)
    assert pg.locator("#ecPin").count() == 1, "selecting a circle should show a pin/unpin button"
    pg.click("#ecPin"); pg.wait_for_timeout(100)
    pbb_before = bbox_retry(circ_poly)
    pg.mouse.move(cs[0], cs[1]); pg.mouse.down(); pg.mouse.move(cs[0] + 60, cs[1] + 40, steps=5); pg.mouse.up(); pg.wait_for_timeout(150)
    pbb_after = bbox_retry(circ_poly)
    print("circle bbox before/after dragging a PINNED centre:", pbb_before, pbb_after)
    assert abs(pbb_before["x"] - pbb_after["x"]) < 2 and abs(pbb_before["y"] - pbb_after["y"]) < 2, "a pinned centre should not move when dragged"
    pin_marks = pg.locator("#view .pinmark").count()
    print("pin markers rendered:", pin_marks)
    assert pin_marks >= 1

    # unpin and the same drag should work
    pg.click("#ecPin"); pg.wait_for_timeout(100)
    pg.mouse.move(cs[0], cs[1]); pg.mouse.down(); pg.mouse.move(cs[0] + 60, cs[1] + 40, steps=5); pg.mouse.up(); pg.wait_for_timeout(150)
    pbb_after2 = bbox_retry(circ_poly)
    print("circle bbox after unpinning and dragging again:", pbb_after2)
    assert abs(pbb_after2["x"] - pbb_before["x"]) > 10 or abs(pbb_after2["y"] - pbb_before["y"]) > 10, "after unpinning, the same drag should move the circle"

    pg.screenshot(path=f"{OUT}/anchor_lite.png")
    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs)
    assert not real_errs, real_errs
    print("OK")
    b.close()
