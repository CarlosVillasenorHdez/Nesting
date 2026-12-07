"""UI: spacing 0 with bleed lines -> the nesting raises the spacing itself (notice + field updated) and verification does not fail on bleed."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples")
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 950})
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600)
    pg.set_input_files("#file", os.path.join(S, "rte.svg")); pg.wait_for_selector(".dcard")
    pg.locator("[data-addbleed]").first.click(); pg.wait_for_selector("[data-bleed]", timeout=10000)
    for use in (True, False):
        pg.evaluate(f"state.designs[0].use_bleed={str(use).lower()}")
        pg.evaluate("state.layout=null"); pg.fill("#gap", "0"); pg.select_option("#effort", "fast"); pg.click("#go"); pg.wait_for_function("state.layout && state.layout.gap_used!=null", timeout=120000)
        g = pg.evaluate("[state.layout.gap_used, state.layout.gap_requested, state.layout.notes[0]]"); print("use_bleed", use, "gap used", g, "field", pg.input_value("#gap"))
        assert g[0] > 0 and float(pg.input_value("#gap")) == g[0]
        lid = pg.evaluate("state.layout.layout_id"); rep = pg.evaluate("fetch('/api/layouts/%s/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:'{}'}).then(r=>r.json())" % lid)
        bl = [c for c in rep["checks"] if c["id"] == "bleed"][0]; print("bleed check:", bl["status"], bl["detail"][:90]); assert bl["status"] != "fail" or "reaches into" not in bl["detail"]
    print("errors", errs); assert not errs
print("UI GAPBLEED OK")
