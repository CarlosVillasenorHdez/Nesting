"""UI: two designs with quantities -> grouping comparison modal."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples"); OUT = os.environ.get("OUT", "/tmp/ui"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 1500, "height": 950})
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600)
    files = sorted(f for f in os.listdir(S) if f.endswith(".pdf"))[:2]
    for f in files:
        pg.set_input_files("#file", os.path.join(S, f)); pg.wait_for_function(f"document.querySelectorAll('.dcard').length>={files.index(f)+1}")
    n = pg.locator(".dcard").count(); assert n >= 2, n
    for i in range(n): pg.locator(".dcard").nth(i).locator("[data-qty]").fill("2000")
    pg.select_option("#effort", "fast"); pg.click("#go"); pg.wait_for_selector("#jpChip", timeout=90000)
    pg.wait_for_function("document.getElementById('busy').style.display==='none'")
    pg.click("#jpChip"); pg.wait_for_selector("#jpTable", timeout=90000)
    rows = pg.locator("#jpTable tr").count() - 1; print("grouping rows:", rows, "| best:", pg.locator(".jp-best").count())
    assert rows == (2 if n == 2 else rows) and pg.locator(".jp-best").count() == 1
    pg.click("#jpBody summary"); pg.fill("#jpDie", "8000"); pg.fill("#jpSheet", "12"); pg.click("#jpRun"); pg.wait_for_function("document.querySelectorAll('#jpTable th').length==7", timeout=90000)
    pg.screenshot(path=f"{OUT}/jp.png"); assert not errs, errs; print("UI JOBPLAN OK")
