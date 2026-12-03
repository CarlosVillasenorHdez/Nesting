"""3D + glue UI test. Run the server first: uvicorn app.main:app --port 8765"""
import sys, os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765")
S = os.path.join(os.path.dirname(__file__), "samples"); OUT = os.environ.get("OUT", "/tmp/ui"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 1500, "height": 900})
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.add_init_script("localStorage.setItem('nestbox2.seen','1');localStorage.setItem('nestbox2.skiphome','1')")
    pg.goto(BASE)
    pg.set_input_files("#file", [os.path.join(S, os.environ.get("DIE", "pacdora_like.pdf"))]); pg.wait_for_selector(".dcard")
    pg.wait_for_function("state.designs[0].fold && state.designs[0].fold.panels.length>0")
    print("panels:", pg.evaluate("state.designs[0].fold.panels.length"), "glue:", pg.evaluate("state.designs[0].fold.glue"))
    pg.click("#tabDie"); pg.wait_for_timeout(400); pg.screenshot(path=f"{OUT}/d1_die_panels.png")
    pg.click("[data-gg]"); pg.wait_for_function("state.designs[0].fold.grooves.length>0"); pg.wait_for_timeout(300)
    pg.screenshot(path=f"{OUT}/d2_die_grooves.png")
    pg.click("#tab3d"); pg.wait_for_function("document.getElementById('h3info').innerText.includes('panels')", timeout=15000)
    pg.wait_for_timeout(500); pg.screenshot(path=f"{OUT}/d3_3d_flat.png")
    for i, v in enumerate([300, 600, 1000]):
        pg.evaluate(f"Fold3D.setProgress({v}/1000)"); pg.wait_for_timeout(250); pg.screenshot(path=f"{OUT}/d4_3d_{v}.png")
    print("step:", pg.inner_text("#p3Step"), "| info:", pg.inner_text("#h3info").replace("\n", " ")[:200])
    pg.click("[data-v=back]"); pg.wait_for_timeout(200); pg.screenshot(path=f"{OUT}/d5_back.png")
    pg.click("#tabSheet"); pg.click("#go"); pg.wait_for_selector("#results .kpis", timeout=90000); pg.wait_for_timeout(600)
    pg.screenshot(path=f"{OUT}/d6_sheet_grooves.png")
    b.close()
print("errors:", errs); sys.exit(1 if errs else 0)
