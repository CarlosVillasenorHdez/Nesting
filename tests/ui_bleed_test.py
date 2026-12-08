"""UI: design without bleed -> '+ Generar sangrado' on the card -> bleed present; designer module reachable with the editor bleed button."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples"); OUT = os.environ.get("OUT", "/tmp/ui"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 1500, "height": 950})
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600)
    found = None
    for f in ("rte.svg", "ste.svg", "small.svg", "rte.pdf", "ste.pdf"):
        pg.set_input_files("#file", os.path.join(S, f)); pg.wait_for_selector(".dcard"); pg.wait_for_timeout(500)
        if pg.locator("[data-addbleed]").count(): found = f; break
        pg.evaluate("state.designs.length=0; renderDesigns()")
    assert found, "no sample without bleed"; print("sample without bleed:", found)
    pg.locator(".dcard").first.locator("[data-qty]").fill("3000")
    # settings chosen BEFORE adding bleed must survive it (glue grooves, pitch, glue flap, rotation mode, calibre)
    pg.locator(".dcard").first.locator("[data-gg]").check(); pg.wait_for_timeout(300)
    pg.evaluate("Object.assign(state.designs[0], {groove_pitch: 4.5, glue_flap: 'none', rot_mode: 'fixed', cal_mm: 0.55})")
    before = pg.evaluate("(({grooves,groove_pitch,glue_flap,rot_mode,cal_mm})=>({grooves,groove_pitch,glue_flap,rot_mode,cal_mm}))(state.designs[0])")
    pg.locator("[data-addbleed]").first.click(); pg.wait_for_selector("[data-bleed]", timeout=10000)
    assert pg.locator("[data-addbleed]").count() == 0
    after = pg.evaluate("(({grooves,groove_pitch,glue_flap,rot_mode,cal_mm})=>({grooves,groove_pitch,glue_flap,rot_mode,cal_mm}))(state.designs[0])")
    assert after == before and after["grooves"] is True, (before, after); assert pg.locator(".dcard").first.locator("[data-gg]").is_checked(); print("settings kept after adding bleed")
    assert pg.evaluate("state.designs[0].die.groups.some(g=>g.role==='bleed')") and pg.evaluate("state.designs[0].quantity") == 3000
    pg.screenshot(path=f"{OUT}/bleed1.png")
    pg.select_option("#effort", "fast"); pg.click("#go"); pg.wait_for_selector("#vChip", timeout=90000); print("nest with bleed OK")
    # designer reachable + editor bleed button
    pg.locator("[data-edit]").first.click(); pg.wait_for_timeout(1500)
    assert pg.evaluate("state.mode") == "design", pg.evaluate("state.mode")
    pg.evaluate("setTab('die')"); pg.wait_for_selector("#edOn", timeout=8000); pg.click("#edOn"); pg.wait_for_selector("#edBleed")
    pg.click("#edBleed"); pg.wait_for_timeout(1200); pg.screenshot(path=f"{OUT}/bleed2.png")
    assert pg.evaluate("ST.box.paths.some(p=>p.g==='bleed')")
    assert not errs, errs; print("UI BLEED OK")
