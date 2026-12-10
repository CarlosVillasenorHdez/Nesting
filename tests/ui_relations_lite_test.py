"""Lite (minified, DOM-only) check of v0.10.32: geometric sketch relations (Relaciones geométricas) --
applying Paralelo between two lines, applying Concéntrico between two circles and confirming it stays
"live" after dragging one circle's centre, and selecting/deleting a relation glyph from Nodos. Top-level
JS identifiers are renamed by terser in this bundle, so everything here is checked through the DOM/SVG
only (the ".mrel" glyph class, circle bounding boxes and polyline "points"), mirroring
ui_cadtools_lite_test.py / ui_smartdim_lite_test.py.
Server: NESTBOX_LITE=1 uvicorn app.main:app --port 8767"""
import os, math
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8767"); OUT = os.environ.get("OUT", "/tmp/uis"); os.makedirs(OUT, exist_ok=True)
errs = []

def pts_of(locator):
    raw = locator.get_attribute("points")
    out = []
    for pair in raw.strip().split(" "):
        x, y = pair.split(",")
        out.append((float(x), float(y)))
    return out

def ang(pts):
    (x0, y0), (x1, y1) = pts[0], pts[-1]
    return math.degrees(math.atan2(y1 - y0, x1 - x0)) % 180

def center_of(bbox):
    return (bbox["x"] + bbox["width"] / 2, bbox["y"] + bbox["height"] / 2)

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

    # ---- 1) PARALLEL: two independent diagonal lines, in the free margin left of the box template
    #         (the template itself occupies roughly box-relative x >= ~210, so staying under x=190
    #         keeps these well clear of it and avoids any accidental autoIntersect crossing) ----
    n0 = pg.locator("#view polyline, #view polygon").count()
    pg.click('[data-tool="line"]')
    pg.mouse.click(box["x"] + 30, box["y"] + 40); pg.mouse.click(box["x"] + 90, box["y"] + 100)
    pg.wait_for_timeout(120)
    pg.click('[data-tool="line"]')
    pg.mouse.click(box["x"] + 150, box["y"] + 70); pg.mouse.click(box["x"] + 180, box["y"] + 20)
    pg.wait_for_timeout(120)
    n1 = pg.locator("#view polyline, #view polygon").count()
    print("shapes after drawing two lines:", n0, "->", n1)
    assert n1 == n0 + 2
    lineA = pg.locator("#view polyline, #view polygon").nth(n1 - 2)
    lineB = pg.locator("#view polyline, #view polygon").nth(n1 - 1)
    da0, db0 = ang(pts_of(lineA)), ang(pts_of(lineB))
    print("angles before applying Paralelo:", da0, db0)

    pg.click('[data-tool="rel"]'); pg.wait_for_timeout(80)
    pg.select_option("#edRelType", "parallel"); pg.wait_for_timeout(80)
    abb, bbb = lineA.bounding_box(), lineB.bounding_box()
    pg.mouse.click(*center_of(abb)); pg.wait_for_timeout(100)
    pg.mouse.click(*center_of(bbb)); pg.wait_for_timeout(100)
    n_rel = pg.evaluate("document.querySelectorAll('.mrel').length")
    print("relation glyphs after applying Paralelo:", n_rel)
    assert n_rel == 1
    da1, db1 = ang(pts_of(lineA)), ang(pts_of(lineB))
    print("angles right after applying Paralelo:", da1, db1)
    assert abs(da1 - db1) < 0.5

    # ---- 2) CONCENTRIC: two circles, same free margin, drag one and the other's centre must follow live ----
    pg.click('[data-tool="circle"]')
    pg.mouse.click(box["x"] + 50, box["y"] + 300); pg.mouse.click(box["x"] + 70, box["y"] + 300)
    pg.wait_for_timeout(120)
    pg.click('[data-tool="circle"]')
    pg.mouse.click(box["x"] + 140, box["y"] + 420); pg.mouse.click(box["x"] + 155, box["y"] + 420)
    pg.wait_for_timeout(120)
    polys = pg.locator("#view polygon")
    npoly = polys.count()
    circA = polys.nth(npoly - 2); circB = polys.nth(npoly - 1)

    pg.click('[data-tool="rel"]'); pg.wait_for_timeout(80)
    pg.select_option("#edRelType", "concentric"); pg.wait_for_timeout(80)
    cAbb, cBbb = circA.bounding_box(), circB.bounding_box()
    pg.mouse.click(*center_of(cAbb)); pg.wait_for_timeout(100)
    pg.mouse.click(*center_of(cBbb)); pg.wait_for_timeout(100)
    n_rel2 = pg.evaluate("document.querySelectorAll('.mrel').length")
    print("relation glyphs after applying Concéntrico:", n_rel2)
    assert n_rel2 == 2
    cA1, cB1 = circA.bounding_box(), circB.bounding_box()
    cxA1, cyA1 = center_of(cA1); cxB1, cyB1 = center_of(cB1)
    print("centres right after Concéntrico:", (cxA1, cyA1), "vs", (cxB1, cyB1))
    assert abs(cxA1 - cxB1) < 2 and abs(cyA1 - cyB1) < 2

    pg.click('[data-tool="move"]'); pg.wait_for_timeout(80)
    pg.mouse.move(cxA1, cyA1); pg.mouse.down(); pg.mouse.move(cxA1 + 20, cyA1 + 60, steps=6); pg.mouse.up()
    pg.wait_for_timeout(200)
    cA2, cB2 = circA.bounding_box(), circB.bounding_box()
    cxA2, cyA2 = center_of(cA2); cxB2, cyB2 = center_of(cB2)
    print("centres after dragging circA:", (cxA2, cyA2), "vs", (cxB2, cyB2))
    assert abs(cxA2 - cxB2) < 2 and abs(cyA2 - cyB2) < 2
    assert abs(cxA2 - cxA1) > 10, "circA must actually have moved for this to be a real test"

    # ---- 3) select & delete the Paralelo relation glyph from Nodos ----
    glyph = pg.locator(".mrel").first
    gbb = glyph.bounding_box()
    pg.mouse.click(*center_of(gbb))
    pg.wait_for_timeout(120)
    panel_visible = pg.is_visible("#edPanel")
    print("edPanel visible after clicking a relation glyph from Nodos:", panel_visible)
    assert panel_visible
    pg.keyboard.press("Delete"); pg.wait_for_timeout(150)
    n_rel_after = pg.evaluate("document.querySelectorAll('.mrel').length")
    print("relation glyphs after Delete from Nodos:", n_rel_after)
    assert n_rel_after == 1

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
