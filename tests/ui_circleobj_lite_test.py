"""UI test: circle-as-first-class-object editing (v0.10.28) inside the minified NestBox Lite bundle.
DOM/SVG only, since top-level JS identifiers are renamed by terser in that build.
Server: NESTBOX_LITE=1 NESTBOX_DATA=/tmp/nbdata_lite uvicorn app.main:app --port 8767"""
import os, sys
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
    n_poly0 = pg.locator("#view polygon").count()

    pg.click('[data-tool="circle"]')
    pg.mouse.click(box["x"] + 300, box["y"] + 400); pg.mouse.click(box["x"] + 380, box["y"] + 400)
    pg.wait_for_timeout(100)
    n_poly1 = pg.locator("#view polygon").count()
    assert n_poly1 == n_poly0 + 1, "circle should add one closed shape"
    circ_poly = pg.locator("#view polygon").nth(n_poly1 - 1)
    pbb = circ_poly.bounding_box()
    ccx, ccy = pbb["x"] + pbb["width"] / 2, pbb["y"] + pbb["height"] / 2
    r_px = pbb["width"] / 2

    pg.click('[data-tool="move"]')
    pg.wait_for_timeout(200)
    # exactly one 8x8 "centre handle" marker should exist, landing at the circle's own centre.
    # Note: compare only via Playwright bounding_box() (CSS-pixel / on-screen space) for both
    # the polygon and the marker -- the SVG's raw point/x/y attributes live in a different,
    # internal viewBox coordinate space and must never be mixed with bounding_box() values.
    n8 = pg.locator('#view rect[width="8"]').count()
    print("8x8 centre-handle markers in the whole view:", n8)
    assert n8 == 1, f"expected exactly one centre handle for the circle, not a ring of nodes ({n8})"
    # bounding_box() can transiently return None right as a re-render swaps the SVG's innerHTML out
    # from under it -- retry briefly rather than treat one such race as a real failure.
    rbb = None
    for _ in range(10):
        rbb = pg.locator('#view rect[width="8"]').bounding_box()
        if rbb: break
        pg.wait_for_timeout(50)
    assert rbb, "the centre-handle marker should have a stable bounding box"
    rcx, rcy = rbb["x"] + rbb["width"] / 2, rbb["y"] + rbb["height"] / 2
    dist = ((rcx - ccx) ** 2 + (rcy - ccy) ** 2) ** 0.5
    print("centre-handle position vs circle bbox centre, distance:", dist)
    assert dist < 5, f"centre handle should sit at the circle's centre, not {dist}px away"

    # drag the ring (right edge of the circle) outward -> resizes
    pg.mouse.move(ccx + r_px, ccy); pg.wait_for_timeout(50)
    pg.mouse.down(); pg.mouse.move(ccx + r_px + 40, ccy, steps=5); pg.mouse.up(); pg.wait_for_timeout(150)
    pbb2 = circ_poly.bounding_box()
    print("circle bbox width before/after dragging the ring:", pbb["width"], pbb2["width"])
    assert pbb2["width"] > pbb["width"] + 20, "dragging the ring outward should grow the circle"

    # click the centre (no drag): selects the circle and opens the radius panel
    pbb3 = circ_poly.bounding_box()
    ccx3, ccy3 = pbb3["x"] + pbb3["width"] / 2, pbb3["y"] + pbb3["height"] / 2
    pg.mouse.click(ccx3, ccy3); pg.wait_for_timeout(120)
    has_radius_input = pg.locator("#ecR").count() > 0
    print("radius panel input present after clicking the centre:", has_radius_input)
    assert has_radius_input, "selecting a circle should show the editable radius panel"

    # editing it resizes -- read the current radius first and ask for something clearly bigger,
    # since the earlier ring-drag already grew it to some arbitrary mm value.
    cur_r = float(pg.input_value("#ecR"))
    target_r = cur_r + 30
    pg.fill("#ecR", str(target_r)); pg.locator("#ecR").dispatch_event("change"); pg.wait_for_timeout(150)
    pbb4 = circ_poly.bounding_box()
    print(f"circle bbox width after setting radius {cur_r} -> {target_r}mm:", pbb3["width"], "->", pbb4["width"])
    assert pbb4["width"] > pbb3["width"], "typing a bigger radius should grow the circle"

    # click empty space: deselects, panel closes
    pg.mouse.click(box["x"] + 20, box["y"] + 20); pg.wait_for_timeout(120)
    panel_after = pg.evaluate("document.getElementById('edPanel').style.display")
    print("panel display after clicking empty space:", panel_after)
    assert panel_after == "none"

    pg.screenshot(path=f"{OUT}/circle_obj_lite.png")
    # a 404 for /api/stock (a Lite-restricted endpoint that parts.js's loadStock() already
    # catches internally) fires on every Lite page load regardless of CAD-tool usage -- a
    # known, pre-existing, harmless console entry (confirmed in earlier Lite test runs this
    # session), not a regression from this feature. Chrome's console text for it carries no
    # URL, so match on the generic "Failed to load resource...404" message itself.
    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs)
    assert not real_errs, real_errs
    print("OK")
    b.close()
