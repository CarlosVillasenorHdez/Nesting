"""Lite (minified, DOM-only) check of v0.10.30: circle-centre reference cross visible outside
Nodos/Borrar, and Escape returns to Nodos from any drawing tool.
Server: NESTBOX_LITE=1 uvicorn app.main:app --port 8767"""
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

    pg.click('[data-tool="circle"]')
    pg.mouse.click(box["x"] + 300, box["y"] + 300)
    pg.mouse.click(box["x"] + 360, box["y"] + 300)
    pg.wait_for_timeout(150)
    print("Nodos active right after finishing circle:", pg.evaluate("document.querySelector('[data-tool=\"move\"]').classList.contains('on')"))
    assert pg.evaluate("document.querySelector('[data-tool=\"move\"]').classList.contains('on')")

    pg.click('[data-tool="dim"]')
    pg.wait_for_timeout(150)
    cross_count = pg.evaluate("document.querySelectorAll('#view circle[r=\"2.6\"]').length")
    print("centre reference crosses visible while in Cota:", cross_count)
    assert cross_count >= 1

    pg.click('[data-tool="line"]')
    pg.mouse.click(box["x"] + 100, box["y"] + 100)
    pg.wait_for_timeout(100)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
    print("Nodos active after Escape from Línea (mid-draw):", pg.evaluate("document.querySelector('[data-tool=\"move\"]').classList.contains('on')"))
    assert pg.evaluate("document.querySelector('[data-tool=\"move\"]').classList.contains('on')")

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
