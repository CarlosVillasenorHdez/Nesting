"""UI: the designer offers a glue-flap selector; changing it re-folds."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples"); errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 1500, "height": 950})
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600)
    pg.set_input_files("#file", os.path.join(S, "Test_Nesting.pdf")); pg.wait_for_selector(".dcard"); pg.wait_for_timeout(800)
    pg.locator("[data-view]").first.click(); pg.click("#tbEditDie"); pg.wait_for_selector("#dGlueSel", timeout=10000)
    pg.wait_for_function("document.querySelector('#dGlueSel').innerText.includes('P5')", timeout=8000)
    g0 = pg.evaluate("sdesign().fold.glue"); pg.select_option("#dGlueSel", "none"); pg.wait_for_function("sdesign().fold.glue===null||sdesign().fold.glue===undefined", timeout=8000)
    print("glue auto:", g0, "-> none OK"); pg.select_option("#dGlueSel", "7"); pg.wait_for_function("sdesign().fold.glue===7", timeout=8000)
    assert not errs, errs; print("UI GLUE OK")
