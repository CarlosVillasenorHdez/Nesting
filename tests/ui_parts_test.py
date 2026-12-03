"""UI test for parts mode / plank catalogue / plan. Server: uvicorn app.main:app --port 8765"""
import os, json, sys
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); OUT = os.environ.get("OUT", "/tmp/uip"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 1500, "height": 900})
    pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.add_init_script("localStorage.setItem('nestbox2.seen','1');localStorage.setItem('nestbox2.skiphome','1')")
    pg.goto(BASE); pg.wait_for_timeout(500)
    pg.click('#modeSeg button[data-m="parts"]')
    assert pg.input_value("#sheet_w") == "1220"
    for k in ["rect", "rrect", "circle"]:
        pg.click(f'#shapeBar button[data-k="{k}"]')
    assert pg.locator(".dcard").count() == 3
    pg.locator(".dcard").nth(0).locator("[data-qty]").fill("20")
    pg.locator(".dcard").nth(1).locator("[data-qty]").fill("30")
    pg.locator(".dcard").nth(2).locator("[data-qty]").fill("40")
    # catalogue: new plank with zones
    pg.click("#btnStock"); pg.wait_for_selector("#mStock.on")
    pg.click("#stNew"); pg.wait_for_selector("#stSvg")
    pg.click('#stTools [data-tool="rect"]')
    bx = pg.locator("#stSvg").bounding_box()
    pg.mouse.move(bx["x"] + bx["width"] * .3, bx["y"] + bx["height"] * .3); pg.mouse.down()
    pg.mouse.move(bx["x"] + bx["width"] * .6, bx["y"] + bx["height"] * .4, steps=5); pg.mouse.up()
    pg.click('#stTools [data-tool="circle"]')
    pg.mouse.move(bx["x"] + bx["width"] * .7, bx["y"] + bx["height"] * .7); pg.mouse.down()
    pg.mouse.move(bx["x"] + bx["width"] * .8, bx["y"] + bx["height"] * .7, steps=5); pg.mouse.up()
    n = pg.evaluate("stk.ed.blocked.length"); print("zones:", n); assert n == 2
    pg.screenshot(path=f"{OUT}/1_stock.png")
    pg.click("#stSave"); pg.wait_for_timeout(400)
    pg.click("#stUse"); pg.wait_for_selector("#mStock.on", state="detached", timeout=100) if False else pg.wait_for_timeout(600)
    assert pg.evaluate("state.plank && state.plank.blocked.length") == 2
    pg.select_option("#effort", "fast"); pg.click("#go")
    pg.wait_for_selector("#results .kpis", timeout=120000)
    pg.wait_for_function("document.getElementById('busy').style.display==='none'")
    print("kpis:", pg.inner_text("#results .kpis").replace("\n", " "))
    assert pg.locator("#bg polygon[stroke-dasharray]").count() >= 2
    pg.screenshot(path=f"{OUT}/2_nest.png")
    # plan
    pg.click("#goPlan"); pg.wait_for_selector(".plantbl", timeout=180000)
    pg.wait_for_function("document.getElementById('busy').style.display==='none'")
    print("plan:", pg.inner_text(".plantbl").replace("\n", " ")[:250])
    pg.screenshot(path=f"{OUT}/3_plan.png")
    # labels mode
    pg.click('#modeSeg button[data-m="labels"]'); assert pg.input_value("#sheet_w") == "320"
    pg.click('#modeSeg button[data-m="carton"]')
    print("ERRORS:", errs); sys.exit(1 if errs else 0)
