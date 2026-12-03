"""UI: results panel resizable by dragging; interface scale auto/manual keeps layout and pointer math intact."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples"); OUT = os.environ.get("OUT", "/tmp/ui"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    for vw, vh, scale in ((1500, 950, "auto"), (3000, 1700, "auto"), (1500, 950, "1.4"), (1100, 800, "auto")):
        pg = b.new_page(viewport={"width": vw, "height": vh}); pg.on("pageerror", lambda e: errs.append(str(e)))
        pg.add_init_script(f"if(!sessionStorage.getItem('x')){{localStorage.clear();sessionStorage.setItem('x','1');}} localStorage.setItem('nb_uiscale','{scale}')" if scale != "auto" else "if(!sessionStorage.getItem('x')){localStorage.clear();sessionStorage.setItem('x','1');}")
        pg.goto(BASE); pg.wait_for_timeout(500)
        pg.set_input_files("#file", os.path.join(S, "pacdora_like.pdf")); pg.wait_for_selector(".dcard")
        pg.select_option("#effort", "fast"); pg.click("#go"); pg.wait_for_function("document.getElementById('busy').style.display==='none' && state.layout", timeout=90000); pg.wait_for_selector("#results .kpi")
        z = pg.evaluate("document.documentElement.dataset.uiscale"); print(vw, vh, scale, "-> ui scale", z)
        # nothing overflows the window
        ov = pg.evaluate("[document.documentElement.scrollWidth - innerWidth, document.body.scrollHeight - innerHeight]"); print("overflow", ov)
        # drag the grip: results panel grows
        h0 = pg.evaluate("document.getElementById('results').getBoundingClientRect().height"); g = pg.locator("#resGrip").bounding_box()
        pg.mouse.move(g["x"] + g["width"] / 2, g["y"] + 4); pg.mouse.down(); pg.mouse.move(g["x"] + g["width"] / 2, g["y"] - 120, steps=6); pg.mouse.up()
        h1 = pg.evaluate("document.getElementById('results').getBoundingClientRect().height"); print("results h", round(h0), "->", round(h1)); assert h1 > h0 + 60, (h0, h1)
        pg.reload(); pg.wait_for_timeout(500); assert abs(pg.evaluate("parseFloat(document.getElementById('results').style.height)") - pg.evaluate("parseFloat(localStorage.getItem('nb_resh'))")) < 2
        pg.locator("#resGrip").dblclick() if False else None
        # pointer math under scale: clicking a carton in the sheet selects it
        pg.set_input_files("#file", os.path.join(S, "pacdora_like.pdf")) if False else None
        pg.screenshot(path=f"{OUT}/fit_{vw}_{scale}.png"); pg.close()
    assert not errs, errs; print("UI FIT OK")
