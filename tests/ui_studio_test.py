"""UI test: home, designer, editor, catalogue, hand-off to nesting. Server: NESTBOX_DATA=/tmp/nbdata uvicorn app.main:app --port 8765"""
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
    pg.screenshot(path=f"{OUT}/0_home.png")
    assert pg.locator(".htile").count() == 6
    pg.click('#home .lang [data-lang="es"]'); assert "Qué quieres trabajar hoy" in pg.inner_text("#home h1")
    pg.screenshot(path=f"{OUT}/0_home_es.png")
    pg.click('.htile[data-k="boxes"]'); pg.wait_for_selector(".ccard", timeout=30000); pg.wait_for_timeout(500)
    n0 = pg.locator(".ccard").count(); print("auto-seeded", n0); assert n0 >= 12
    pg.click("#cClose"); pg.click('#thBack'); pg.wait_for_selector("#home .htile", state="visible")
    pg.click('.htile[data-k="design"]'); pg.wait_for_selector("#dsgn [data-p=L]")
    pg.wait_for_function("state.designs.length===1 && state.tab==='die'")
    pg.fill("[data-p=L]", "100"); pg.fill("[data-p=H]", "150"); pg.wait_for_timeout(900)
    w = pg.evaluate("state.designs[0].die.size_mm"); print("size", w); assert w[0] > 300
    pg.screenshot(path=f"{OUT}/1_design.png")
    # template switch
    pg.select_option("#dTpl", "tray"); pg.wait_for_timeout(900)
    pg.select_option("#dTpl", "tuck_end"); pg.wait_for_timeout(900)
    # 3D
    pg.click("#tab3d"); pg.wait_for_timeout(2500); pg.screenshot(path=f"{OUT}/2_3d.png")
    pg.click("#tabDie"); pg.wait_for_timeout(300)
    # editor: delete a segment, add a line, undo
    pg.click("#edOn"); pg.wait_for_selector("#edRole")
    n0 = pg.evaluate("ST.box.paths.length")
    pg.click('[data-tool="line"]')
    box = pg.locator("#view").bounding_box()
    pg.mouse.click(box["x"] + 300, box["y"] + 300); pg.mouse.click(box["x"] + 500, box["y"] + 320)
    n1 = pg.evaluate("ST.box.paths.length"); assert n1 == n0 + 1, (n0, n1)
    pg.keyboard.press("Control+z"); assert pg.evaluate("ST.box.paths.length") == n0
    pg.click('[data-tool="move"]')
    # drag a node
    nd = pg.evaluate("(()=>{const q=ST.box.paths[0].pts[0];return [sx(q[0]),sy(q[1])]})()")
    pg.mouse.move(box["x"] + nd[0], box["y"] + nd[1]); pg.mouse.down(); pg.mouse.move(box["x"] + nd[0] + 40, box["y"] + nd[1] - 25, steps=6); pg.mouse.up()
    moved = pg.evaluate("ST.box.paths[0].pts[0]"); print("moved node", moved)
    pg.wait_for_timeout(900); pg.screenshot(path=f"{OUT}/3_edit.png")
    assert pg.evaluate("ST.box.edited") is True
    pg.click("#edOff")
    # save to catalogue
    pg.fill("#dName", "Caja de prueba"); pg.click("#dSave"); pg.wait_for_timeout(600)
    pg.click("#dCat"); pg.wait_for_selector("#mBoxes.on"); pg.wait_for_selector(".ccard")
    pg.click("#cSeed"); pg.wait_for_timeout(9000)
    n = pg.locator(".ccard").count(); print("catalogue", n); assert n >= 13
    pg.screenshot(path=f"{OUT}/4_catalog.png")
    # use in nesting
    pg.locator(".ccard").nth(1).locator('[data-a="use"]').click(); pg.wait_for_timeout(800)
    assert pg.evaluate("state.mode") == "carton"
    pg.locator(".dcard").last.locator("[data-qty]").fill("2000"); pg.select_option("#effort", "fast"); pg.click("#go")
    pg.wait_for_selector("#results .kpis", timeout=90000)
    print("kpis", pg.inner_text("#results .kpis").replace("\n", " ")); pg.screenshot(path=f"{OUT}/5_nest.png")
    pg.click("#thBack"); pg.wait_for_selector("#home .htile", state="visible"); assert not pg.locator("#modeSeg").is_visible()
    pg.click('.htile[data-k="parts"]'); pg.wait_for_timeout(500); assert ("PIEZAS" in pg.inner_text("#side").upper() or "PARTS" in pg.inner_text("#side").upper()); assert not pg.locator("#tab3d").is_visible()
    pg.screenshot(path=f"{OUT}/6_parts.png")
    print("ERRORS:", errs); sys.exit(1 if errs else 0)
