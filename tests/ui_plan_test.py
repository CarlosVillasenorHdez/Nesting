"""UI: die-maker drawing asks for customer data and downloads a PDF."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); F = os.environ.get("DIE", os.path.join(os.path.dirname(__file__), "samples", "pacdora_like.pdf")); OUT = os.environ.get("OUT", "/tmp/ui"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 950}, accept_downloads=True)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    pg.set_input_files("#file", F); pg.wait_for_selector(".dcard"); pg.select_option("#effort", "fast")
    assert "dis" in (pg.get_attribute("#xPlan", "class") or "")
    pg.click("#go"); pg.wait_for_selector("#results .kpi", timeout=60000)
    assert "dis" not in (pg.get_attribute("#xPlan", "class") or "")
    pg.click("#xPdf"); pg.wait_for_selector("#mXp.on"); pg.click("#xpPlan"); pg.wait_for_selector("#pl_client")
    pg.click("#plGo"); assert pg.is_visible("#plMsg")                         # customer + product are required
    pg.fill("#pl_client", "Cliente Demo SA"); pg.fill("#pl_product", "Caja demo"); pg.fill("#pl_job", "OT-77")
    with pg.expect_download(timeout=60000) as dl:
        pg.click("#plGo")
    path = os.path.join(OUT, "plano_ui.pdf"); dl.value.save_as(path); data = open(path, "rb").read(); print("pdf bytes", len(data)); assert data[:4] == b"%PDF"
    assert "Cliente Demo SA" in pg.evaluate("localStorage.getItem('nestbox.planinfo')")
    assert not errs, errs; print("UI PLAN OK")
