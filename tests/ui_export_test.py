"""UI: Export PDF chooser (plan with data vs clean file) and automatic recovery of a layout the server lost."""
import os, shutil, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); ND = os.environ.get("NESTBOX_DATA", "/tmp/nbdata"); S = os.path.join(os.path.dirname(__file__), "samples")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def restart(wipe):
    subprocess.run(["pkill", "-f", "uvicorn app.main"]); time.sleep(1)
    if wipe:
        for d in ("dielines", "layouts"): shutil.rmtree(os.path.join(ND, "cache", d), ignore_errors=True)
    subprocess.Popen(["python", "-m", "uvicorn", "app.main:app", "--port", BASE.rsplit(":", 1)[1]], cwd=ROOT, env=dict(os.environ, NESTBOX_DATA=ND, PYTHONPATH=ROOT), stdout=open("/tmp/srv2.log", "w"), stderr=subprocess.STDOUT)
    for _ in range(40):
        try: urllib.request.urlopen(BASE + "/api/health"); return
        except Exception: time.sleep(0.5)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 950}, accept_downloads=True)
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear(); indexedDB.deleteDatabase('nestbox')"); pg.reload(); pg.wait_for_timeout(500)
    pg.set_input_files("#file", os.path.join(S, "rte.dxf")); pg.wait_for_selector(".dcard"); pg.select_option("#effort", "fast"); pg.click("#go"); pg.wait_for_selector("#results .kpi", timeout=90000); pg.wait_for_timeout(600)
    txt = pg.inner_text("#xPdf"); assert "PDF" in txt and "prueba" not in txt.lower() and "proof" not in txt.lower(), txt
    pg.click("#xPdf"); pg.wait_for_selector("#mXp.on"); assert pg.is_visible("#xpPlan") and pg.is_visible("#xpClean")
    pg.click("#xpPlan"); pg.wait_for_selector("#mPlan.on"); pg.evaluate("document.getElementById('mPlan').classList.remove('on')")
    pg.click("#xPdf"); pg.wait_for_selector("#mXp.on")
    with pg.expect_download() as d: pg.click("#xpClean")
    print("clean pdf:", d.value.suggested_filename); assert d.value.suggested_filename.lower().endswith(".pdf")
    # the server forgets everything (restart + wiped caches): the CSV link still downloads (layout and dieline rebuilt)
    restart(True)
    with pg.expect_download(timeout=60000) as d2: pg.click("#xCsv")
    print("csv after loss:", d2.value.suggested_filename); assert d2.value.suggested_filename.lower().endswith(".csv")
    pg.wait_for_timeout(500); assert pg.evaluate("!!state.layout.layout_id")
    assert not errs, errs; print("UI EXPORT OK")
