"""End-to-end UI test (Playwright + system Chrome). Run the server first: uvicorn app.main:app --port 8765"""
import sys, os, json
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765")
S = os.path.join(os.path.dirname(__file__), "samples")
OUT = os.environ.get("OUT", "/tmp/ui"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 1500, "height": 900})
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.add_init_script("localStorage.setItem('nestbox2.seen','1');localStorage.setItem('nestbox2.skiphome','1')")
    pg.goto(BASE)
    pg.set_input_files("#file", [os.path.join(S, "pacdora_like.pdf"), os.path.join(S, "mid_rte.svg")])
    pg.wait_for_selector(".dcard:nth-child(2)")
    pg.screenshot(path=f"{OUT}/1_loaded.png")
    pg.locator(".dcard").nth(0).locator("[data-qty]").fill("3000")
    pg.locator(".dcard").nth(1).locator("[data-qty]").fill("5000")
    pg.select_option("#effort", "fast")
    pg.click("#go")
    pg.wait_for_selector("#results .kpis", timeout=90000)
    pg.wait_for_function("document.getElementById('busy').style.display==='none'")
    pg.screenshot(path=f"{OUT}/2_result.png")
    print("kpis:", pg.inner_text("#results .kpis").replace("\n", " "))
    # zoom with wheel
    box = pg.locator("#view").bounding_box()
    pg.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
    s0 = pg.evaluate("state.views.sheet.s")
    for _ in range(5): pg.mouse.wheel(0, -300)
    pg.wait_for_timeout(200)
    s1 = pg.evaluate("state.views.sheet.s"); assert s1 > s0 * 1.5, (s0, s1)
    # click a carton
    pg.evaluate("document.getElementById('zfit').click()")
    pg.click("#tgGaps")
    el = pg.locator("#world g[data-i]").first; el.click(force=True)
    pg.wait_for_selector("#info", state="visible")
    print("info:", pg.inner_text("#info").replace("\n", " | ")[:300])
    pg.screenshot(path=f"{OUT}/3_selected.png")
    # measure
    pg.click("#toolMeas"); pg.mouse.click(box["x"] + 300, box["y"] + 300); pg.mouse.click(box["x"] + 500, box["y"] + 380)
    assert pg.evaluate("state.meas.length") == 1
    pg.screenshot(path=f"{OUT}/4_measure.png")
    # die tab + hover layer
    pg.click("#toolSel"); pg.click("#tabDie"); pg.hover(".dcard tr[data-k]")
    pg.screenshot(path=f"{OUT}/5_die.png")
    # glossary and help popover
    pg.click(".q[data-g='grain_sheet']"); pg.screenshot(path=f"{OUT}/6_pop.png")
    pg.click("#btnGloss"); pg.screenshot(path=f"{OUT}/7_gloss.png")
    pg.keyboard.press("Escape")
    pg.click("[data-lang='en']"); assert "Calculate" in pg.inner_text("#go")
    b.close()
print("errors:", errs)
sys.exit(1 if errs else 0)
