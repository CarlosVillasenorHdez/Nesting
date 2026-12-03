"""UI: single module, verification chip + panel, press limit turns it red, report downloads."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples"); OUT = os.environ.get("OUT", "/tmp/ui"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 1500, "height": 950})
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600)
    assert not pg.is_visible("#home"), "home should be skipped with a single module"
    assert pg.evaluate("document.body.dataset.mode") == "carton", pg.evaluate("document.body.dataset.mode")
    assert not pg.is_visible("#modeSeg") or pg.locator("#modeSeg button").count() <= 1
    pg.set_input_files("#file", os.path.join(S, "pacdora_like.pdf")); pg.wait_for_selector(".dcard")
    pg.locator(".dcard").nth(0).locator("[data-qty]").fill("5000"); pg.select_option("#effort", "fast")
    pg.click("#go"); pg.wait_for_selector("#vChip", timeout=90000); pg.wait_for_function("document.getElementById('busy').style.display==='none'")
    pg.wait_for_function("document.getElementById('vChip').className.includes('st-ok')||document.getElementById('vChip').className.includes('st-warn')", timeout=20000)
    print("chip:", pg.inner_text("#vChip").replace("\n", " "))
    pg.screenshot(path=f"{OUT}/v1_result.png")
    pg.click("#vChip"); pg.wait_for_selector("#vChecks .vchk"); pg.wait_for_timeout(300)
    print("checks:", pg.locator("#vChecks .vchk").count(), "| quote rows:", pg.locator("#vQuote tr").count()); pg.screenshot(path=f"{OUT}/v2_panel.png")
    pg.fill("[data-k=min_gripper]", "40"); pg.wait_for_function("document.querySelector('#vTop .vhead').className.includes('st-fail')", timeout=10000)
    print("after gripper limit:", pg.inner_text("#vTop b")); pg.fill("[data-k=min_gripper]", "")
    pg.wait_for_function("!document.querySelector('#vTop .vhead').className.includes('st-fail')", timeout=10000)
    with pg.expect_download() as d: pg.click("[data-x=pdf]")
    print("pdf:", d.value.suggested_filename); pg.click("#vProbe"); pg.wait_for_selector(".vprobe", timeout=90000); pg.screenshot(path=f"{OUT}/v3_probe.png")
    pg.click("#vClose"); pg.click("#tabDie"); pg.wait_for_timeout(300)
    assert not errs, errs
    print("UI VERIFY OK")
