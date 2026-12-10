"""Lite (minified, DOM-only) check of v0.10.31: anchored/"smart" dimensions, selecting & deleting a
dimension from Nodos, and Cancelar (discard the editing session).
Server: NESTBOX_LITE=1 uvicorn app.main:app --port 8767"""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8767"); OUT = os.environ.get("OUT", "/tmp/uis"); os.makedirs(OUT, exist_ok=True)
errs = []

def bbox_retry(locator, tries=10):
    for _ in range(tries):
        bb = locator.bounding_box()
        if bb: return bb
        locator.page.wait_for_timeout(50)
    return None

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
    n_paths_start = pg.evaluate("document.querySelectorAll('#view polygon, #view polyline').length")

    pg.click('[data-tool="circle"]')
    pg.mouse.click(box["x"] + 300, box["y"] + 300)
    pg.mouse.click(box["x"] + 360, box["y"] + 300)
    pg.wait_for_timeout(150)
    circ_idx = pg.locator("#view polygon").count() - 1
    circ_poly = pg.locator("#view polygon").nth(circ_idx)

    pg.click('[data-tool="dim"]')
    corner_poly = pg.locator("#view polyline, #view polygon").first
    cbb = bbox_retry(corner_poly)
    pg.mouse.click(cbb["x"], cbb["y"])
    pbb = bbox_retry(circ_poly)
    ccx, ccy = pbb["x"] + pbb["width"] / 2, pbb["y"] + pbb["height"] / 2
    pg.mouse.click(ccx, ccy)
    pg.wait_for_timeout(150)
    mdim_count_0 = pg.evaluate("document.querySelectorAll('.mdim').length")
    print("dims placed (.mdim count):", mdim_count_0)
    assert mdim_count_0 == 1
    dim_line = pg.locator(".mdim line").first
    dbb0 = bbox_retry(dim_line)

    # 1) drag the circle's centre handle (Nodos) and confirm the dimension moves with it
    pg.click('[data-tool="move"]')
    pg.wait_for_timeout(100)
    pbb2 = bbox_retry(circ_poly)
    cx0, cy0 = pbb2["x"] + pbb2["width"] / 2, pbb2["y"] + pbb2["height"] / 2
    pg.mouse.move(cx0, cy0); pg.mouse.down(); pg.mouse.move(cx0 + 50, cy0 + 30, steps=5); pg.mouse.up()
    pg.wait_for_timeout(200)
    dbb1 = bbox_retry(dim_line)
    print("dimension bbox before/after moving the anchored circle:", dbb0, dbb1)
    changed = (abs(dbb0["x"] - dbb1["x"]) > 10 or abs(dbb0["y"] - dbb1["y"]) > 10
               or abs(dbb0["width"] - dbb1["width"]) > 10 or abs(dbb0["height"] - dbb1["height"]) > 10)
    assert changed, "the dimension must visibly change when the circle it's anchored to moves"

    # 2) select & delete the dimension directly from Nodos
    mid_x, mid_y = dbb1["x"] + dbb1["width"] / 2, dbb1["y"] + dbb1["height"] / 2
    pg.mouse.click(mid_x, mid_y)
    pg.wait_for_timeout(120)
    panel_visible = pg.is_visible("#edPanel")
    print("edPanel visible after clicking the dim from Nodos:", panel_visible)
    assert panel_visible
    pg.keyboard.press("Delete"); pg.wait_for_timeout(150)
    mdim_count_1 = pg.evaluate("document.querySelectorAll('.mdim').length")
    print("dims after Delete from Nodos:", mdim_count_1)
    assert mdim_count_1 == 0

    # 3) Cancelar discards the whole session (circle included)
    pg.once("dialog", lambda d: d.accept())
    pg.click("#edCancel")
    pg.wait_for_timeout(300)
    editing_after_cancel = pg.evaluate("document.querySelector('#edOn') ? document.querySelector('#edOn').style.display !== 'none' : null")
    pg.click("#edOn"); pg.wait_for_selector("#edRole"); pg.wait_for_timeout(200)
    n_paths_after = pg.evaluate("document.querySelectorAll('#view polygon, #view polyline').length")
    mdim_count_2 = pg.evaluate("document.querySelectorAll('.mdim').length")
    print("shapes before edits / after Cancelar+reopen:", n_paths_start, n_paths_after, "dims:", mdim_count_2)
    assert n_paths_after == n_paths_start
    assert mdim_count_2 == 0

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
