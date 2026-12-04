"""UI: compare sheet grain (long / short / none) and use the recommended one."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); F = os.environ.get("DIE", os.path.join(os.path.dirname(__file__), "samples", "pacdora_like.pdf")); OUT = os.environ.get("OUT", "/tmp/ui"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 950})
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    pg.set_input_files("#file", F); pg.wait_for_selector(".dcard")
    pg.fill("#sheet_w", "750"); pg.fill("#sheet_h", "530"); pg.fill("#left", "5"); pg.fill("#right", "5")
    pg.select_option("#effort", "fast")
    pg.click("#gsBtn")
    pg.wait_for_selector("#gsBody [data-gspick]", timeout=90000); assert pg.locator("#gsTable").count() == 0
    pg.click("#gsBody [data-gspick='y']"); pg.wait_for_selector("#gsTable tr:nth-child(2) td", timeout=90000); assert pg.evaluate("state.designs[0].carton_grain") == "y"
    print(pg.locator("#gsBody").inner_text()[:600]); pg.screenshot(path=f"{OUT}/gs.png")
    if pg.locator("[data-gsuse].pri").count():
        pg.click("[data-gsuse].pri"); pg.wait_for_selector("#results .kpi", timeout=90000); print("applied sgrain", pg.evaluate("state.sgrain"), "up", pg.evaluate("state.layout.stats.cartons_per_sheet"))
    else:
        pg.click("[data-gsuse]"); pg.wait_for_selector("#results .kpi", timeout=90000)
    assert not errs, errs; print("UI GRAINSEL OK")
