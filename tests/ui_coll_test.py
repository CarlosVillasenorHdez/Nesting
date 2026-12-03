"""UI: the collision alarm has an explanation and suggested fixes."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples"); errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 1500, "height": 950}); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.add_init_script("localStorage.setItem('nestbox2.seen','1')"); pg.goto(BASE)
    pg.set_input_files("#file", os.path.join(S, "Test_Nesting.pdf")); pg.wait_for_selector(".dcard"); pg.locator("[data-view]").first.click()
    pg.click("#tab3d"); pg.wait_for_selector(".collhelp", timeout=30000); pg.click(".collhelp summary"); pg.wait_for_timeout(300)
    txt = pg.inner_text(".collhelp"); i = txt.index("Suggested"); print(txt[i:i+900]); assert "narrow" in txt, "no fix lines"
    pg.screenshot(path="/tmp/ui/coll.png"); assert not errs, errs; print("UI COLL OK")
