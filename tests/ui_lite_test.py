"""UI (Lite build): upload, 2+ box designs, nest, export PDF and DXF — CNC/plan/verify/stock stay out."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8766"); F = os.environ.get("DIE", os.path.join(os.path.dirname(__file__), "samples", "pacdora_like.pdf")); OUT = os.environ.get("OUT", "/tmp/ui"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 950}, accept_downloads=True)
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    assert pg.title() == "NestBox Lite", pg.title()
    assert not pg.is_visible("#cardStock") and not pg.is_visible("#goPlan") and not pg.is_visible("#tab3d")
    r = pg.request.get(BASE + "/api/stock"); assert r.status == 404
    pg.set_input_files("#file", F); pg.wait_for_selector(".dcard"); pg.set_input_files("#file", F); pg.wait_for_timeout(300)   # 2 designs
    pg.select_option("#effort", "fast"); pg.click("#go"); pg.wait_for_selector("#results .kpi", timeout=60000)
    with pg.expect_download(timeout=60000) as dl: pg.click("#xPdf")
    pdf = os.path.join(OUT, "lite.pdf"); dl.value.save_as(pdf); assert open(pdf, "rb").read(4) == b"%PDF"
    with pg.expect_download(timeout=60000) as dl2: pg.click("#xDxf")
    dxf = os.path.join(OUT, "lite.dxf"); dl2.value.save_as(dxf); assert os.path.getsize(dxf) > 1000
    assert not errs, errs; print("UI LITE OK")
