"""UI: units change keeps fold panels aligned; combine vs one-sheet-per-box; edit lines from the Dieline view (+ Shift+click deletes a stroke)."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples"); OUT = os.environ.get("OUT", "/tmp/ui"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 1500, "height": 950})
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600)
    pg.set_input_files("#file", os.path.join(S, "pacdora_like.pdf")); pg.wait_for_selector(".dcard")
    # units pt -> mm: panels must be recomputed (bbox of panels matches the new size)
    pg.locator("[data-view]").first.click(); pg.wait_for_timeout(600)
    pg.select_option("[data-unit]", "mm"); pg.wait_for_timeout(300); pg.select_option("[data-unit]", "pt"); pg.wait_for_timeout(1200)
    r = pg.evaluate("(async()=>{const f=await ensureFold(0,false);const d=state.designs[0];return [f.bbox, d.die.size_mm, d.foldKey!==''];})()")
    print("fold bbox", r[0], "die", r[1]); assert abs(r[0][2] - r[1][0]) < 8, r
    # second design -> choose separate sheets
    pg.set_input_files("#file", os.path.join(S, "rte.pdf")); pg.wait_for_function("document.querySelectorAll('.dcard').length>=2")
    assert pg.is_visible("#smBox"); pg.click("#smSeg button[data-s='1']")
    for i in range(2): pg.locator(".dcard").nth(i).locator("[data-qty]").fill("2000")
    pg.select_option("#effort", "fast"); pg.click("#go"); pg.wait_for_selector(".sepbar", timeout=120000)
    pg.wait_for_function("document.getElementById('busy').style.display==='none'")
    n = pg.locator("[data-sep]").count(); assert n == 2, n
    a = pg.evaluate("state.layout.names[0]"); pg.locator("[data-sep]").nth(1).click(); pg.wait_for_timeout(500)
    assert pg.evaluate("state.layout.names[0]") != a and pg.locator(".sepbar .pri").count() == 1
    print("separate sheets:", pg.locator(".sepbar").inner_text().replace("\n", " | ")); pg.screenshot(path=f"{OUT}/sets1.png")
    pg.click("#smSeg button[data-s='0']"); pg.click("#go"); pg.wait_for_function("document.getElementById('busy').style.display==='none' && state.layout && state.layout.stats.designs.length===2", timeout=120000)
    assert pg.locator(".sepbar").count() == 0; print("combined ok")
    # edit from Dieline view
    pg.locator("[data-view]").first.click(); pg.wait_for_selector("#tbEditDie", state="visible"); pg.click("#tbEditDie"); pg.wait_for_selector("#edOff", timeout=10000)
    n0 = pg.evaluate("ST.box.paths.length"); pg.click("[data-tool='del']")
    box = pg.evaluate("(()=>{const p=ST.box.paths[0].pts[0];return [sx(p[0]),sy(p[1])]})()"); r = pg.evaluate("document.querySelector('#cw svg').getBoundingClientRect().toJSON()")
    pg.keyboard.down("Shift"); pg.mouse.click(r["x"] + box[0] + 0.0, r["y"] + box[1]); pg.keyboard.up("Shift"); pg.wait_for_timeout(500)
    n1 = pg.evaluate("ST.box.paths.length"); print("paths", n0, "->", n1); assert n1 == n0 - 1, (n0, n1)
    pg.screenshot(path=f"{OUT}/sets2.png"); assert not errs, errs; print("UI SETS OK")
