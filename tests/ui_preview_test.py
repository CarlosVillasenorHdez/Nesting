"""UI: with two dielines loaded (no nesting yet) the sheet preview can show A, B or both."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 950})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear(); indexedDB.deleteDatabase('nestbox')"); pg.reload(); pg.wait_for_timeout(600)
    pg.set_input_files("#file", os.path.join(S, "rte.dxf")); pg.wait_for_selector(".dcard"); pg.wait_for_timeout(800)
    assert pg.evaluate("getComputedStyle(document.getElementById('pvBar')).display") == "none"
    pg.set_input_files("#file", os.path.join(S, "pacdora_like.pdf")); pg.wait_for_function("state.designs.length==2"); pg.wait_for_timeout(1000)
    n = lambda: pg.evaluate("[...document.querySelectorAll('#world > g > use')].map(u=>u.getAttribute('href'))")
    assert pg.evaluate("getComputedStyle(document.getElementById('pvBar')).display") == "flex"
    assert n() == ["#d0", "#d1"], n(); pg.screenshot(path="/tmp/pv_all.png")
    pg.click('[data-pv="1"]'); assert n() == ["#d1"], n()
    pg.click('[data-pv="0"]'); assert n() == ["#d0"], n()
    pg.click('[data-pv="all"]'); assert n() == ["#d0", "#d1"], n()
    assert not errs, errs; print("UI PREVIEW OK")
