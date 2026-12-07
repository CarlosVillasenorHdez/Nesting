"""UI: the sheet-preview / manual bars only exist on the Sheet tab (not over the 3D view)."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 950})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear(); indexedDB.deleteDatabase('nestbox')"); pg.reload(); pg.wait_for_timeout(500)
    pg.set_input_files("#file", os.path.join(S, "rte.dxf")); pg.wait_for_selector(".dcard"); pg.set_input_files("#file", os.path.join(S, "pacdora_like.pdf")); pg.wait_for_function("state.designs.length==2"); pg.wait_for_timeout(800)
    vis = lambda i: pg.evaluate(f"getComputedStyle(document.getElementById('{i}')).display!=='none'")
    assert vis("pvBar"); 
    for tab in ("3D", "Suaje"):
        pg.click(f'#tabs [data-tab], .seg button:has-text("{tab}")') if False else pg.evaluate(f"setTab('{'3d' if tab=='3D' else 'die'}')"); pg.wait_for_timeout(300)
        assert not vis("pvBar") and not vis("mnBar"), f"bars must be hidden on {tab}"
    pg.evaluate("setTab('sheet')"); pg.wait_for_timeout(300); assert vis("pvBar")
    pg.click("[data-pvm]"); pg.wait_for_function("state.layout"); pg.wait_for_timeout(800); assert vis("mnBar")
    pg.evaluate("setTab('3d')"); pg.wait_for_timeout(300); assert not vis("mnBar") and not vis("mnBtn"), "manual bar over the 3D view"
    assert not errs, errs; print("UI TABBARS OK")
