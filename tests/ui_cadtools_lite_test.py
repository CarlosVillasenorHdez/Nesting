"""UI test: box designer CAD tools (circle, auto-weld, trim) inside the minified NestBox Lite bundle,
where top-level JS identifiers (ST, etc.) get renamed by terser, so this checks the DOM/SVG only.
Server: NESTBOX_LITE=1 NESTBOX_DATA=/tmp/nbdata_lite uvicorn app.main:app --port 8766"""
import os, sys
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8766"); OUT = os.environ.get("OUT", "/tmp/uis"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1500, "height": 900})
    pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.add_init_script("localStorage.clear()")
    pg.goto(BASE + "/?modules=all"); pg.wait_for_selector("#home .htile")
    pg.click('.htile[data-k="design"]'); pg.wait_for_selector("#dsgn [data-p=L]")
    pg.fill("[data-p=L]", "100"); pg.fill("[data-p=H]", "150"); pg.wait_for_timeout(900)
    pg.click("#edOn"); pg.wait_for_selector("#edRole")
    box = pg.locator("#view").bounding_box()

    n0 = pg.locator("#view polyline, #view polygon").count()
    pg.click('[data-tool="line"]')
    pg.mouse.click(box["x"] + 200, box["y"] + 200); pg.mouse.click(box["x"] + 350, box["y"] + 200)
    pg.mouse.click(box["x"] + 350, box["y"] + 200); pg.mouse.click(box["x"] + 500, box["y"] + 200)
    pg.wait_for_timeout(150)
    n1 = pg.locator("#view polyline, #view polygon").count()
    print("shapes before/after two collinear lines:", n0, n1)
    assert n1 == n0 + 1, "two collinear end-to-end lines should weld into one shape, not two"

    pg.click('[data-tool="circle"]')
    pg.mouse.click(box["x"] + 150, box["y"] + 500); pg.mouse.click(box["x"] + 190, box["y"] + 500)
    pg.wait_for_timeout(150)
    n2 = pg.locator("#view polyline, #view polygon").count()
    print("shapes after circle:", n2)
    assert n2 == n1 + 1, "circle tool should add one new shape"
    assert pg.locator("#view polygon").count() >= 1, "circle should render as a closed polygon"

    pg.click('[data-tool="line"]')
    pg.mouse.click(box["x"] + 700, box["y"] + 150); pg.mouse.click(box["x"] + 900, box["y"] + 150)
    pg.mouse.click(box["x"] + 800, box["y"] + 100); pg.mouse.click(box["x"] + 800, box["y"] + 200)
    pg.wait_for_timeout(150)
    n3 = pg.locator("#view polyline, #view polygon").count()
    pg.click('[data-tool="trim"]')
    pg.mouse.click(box["x"] + 870, box["y"] + 150)
    pg.wait_for_timeout(200)
    n4 = pg.locator("#view polyline, #view polygon").count()
    print("shapes before/after trim:", n3, n4)
    assert n4 == n3, "trim should shorten a path in place, not change the shape count"

    pg.click('[data-tool="rect"]')
    box = pg.locator("#view").bounding_box()
    n5 = pg.locator("#view polyline, #view polygon").count()
    pg.mouse.click(box["x"] + 150, box["y"] + 350); pg.mouse.click(box["x"] + 260, box["y"] + 420)
    pg.wait_for_timeout(150)
    n6 = pg.locator("#view polyline, #view polygon").count()
    print("shapes before/after rectangle:", n5, n6)
    assert n6 == n5 + 1, "rectangle tool should add one new shape"
    active_tool_after_rect = pg.locator('[data-tool].on').get_attribute("data-tool")
    assert active_tool_after_rect == "move", "rectangle should drop back into Nodes once placed"

    pg.click('[data-tool="dim"]')
    box = pg.locator("#view").bounding_box()
    nd0 = pg.locator("#view .mdim").count()
    pg.mouse.click(box["x"] + 100, box["y"] + 200); pg.mouse.click(box["x"] + 300, box["y"] + 200)
    pg.wait_for_timeout(150)
    nd1 = pg.locator("#view .mdim").count()
    print("manual dimensions before/after placing one:", nd0, nd1)
    assert nd1 == nd0 + 1, "the dim tool should render one new persisted dimension annotation"
    active_tool_after_dim = pg.locator('[data-tool].on').get_attribute("data-tool")
    assert active_tool_after_dim == "dim", "the dimension tool should stay active after placing one"
    pg.screenshot(path=f"{OUT}/cad_lite.png")

    pg.click("#edOff")
    print("ERRORS:", errs); sys.exit(1 if errs else 0)
