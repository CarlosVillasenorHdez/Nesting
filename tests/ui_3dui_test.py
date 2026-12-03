"""UI: 3D info panel scrolls/collapses; speed control and step buttons exist; default playback is slower."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples"); errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 900, "height": 640}); pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.add_init_script("localStorage.setItem('nestbox2.seen','1')"); pg.goto(BASE)
    pg.set_input_files("#file", os.path.join(S, "Test_Nesting.pdf")); pg.wait_for_selector(".dcard"); pg.locator("[data-view]").first.click(); pg.click("#tab3d"); pg.wait_for_selector(".collhelp", state="attached", timeout=30000)
    assert not pg.is_visible("#h3info"), "narrow window should start with the info panel collapsed"; pg.click("#h3Tog"); pg.wait_for_selector(".collhelp"); pg.click(".collhelp summary"); pg.wait_for_timeout(300)
    ov = pg.evaluate("(()=>{const e=document.getElementById('h3info');return [e.scrollHeight>e.clientHeight, getComputedStyle(e).overflowY, e.getBoundingClientRect().bottom<=innerHeight]})()")
    print("info scrolls:", ov); assert ov[1] in ("auto", "scroll") and ov[0]
    pg.mouse.move(150, 500); pg.evaluate("document.getElementById('h3info').scrollTop=0"); pg.mouse.wheel(0, 200); pg.wait_for_timeout(300)
    print("scrollTop after wheel:", pg.evaluate("document.getElementById('h3info').scrollTop"))
    pg.click("#h3Tog"); assert not pg.is_visible("#h3info"); pg.click("#h3Tog"); assert pg.is_visible("#h3info")
    assert pg.evaluate("document.getElementById('p3Speed').value") == "0.25"
    pg.evaluate("Fold3D.setProgress(0)"); pg.click("#p3Next"); pg.wait_for_timeout(3500); p1 = pg.evaluate("Fold3D.getProgress()"); print("after 1 step:", p1); assert abs(p1 - 0.2) < 0.03
    pg.click("#p3Next"); pg.wait_for_timeout(3500); assert abs(pg.evaluate("Fold3D.getProgress()") - 0.4) < 0.03
    pg.click("#p3Prev"); pg.wait_for_timeout(3500); assert abs(pg.evaluate("Fold3D.getProgress()") - 0.2) < 0.03
    pg.evaluate("Fold3D.setProgress(0)"); pg.click("#p3Play"); pg.wait_for_timeout(4000); q = pg.evaluate("Fold3D.getProgress()"); print("progress after 4 s:", q); assert q < 0.25, q
    pg.screenshot(path="/tmp/ui/3dui.png"); assert not errs, errs; print("UI 3DUI OK")
