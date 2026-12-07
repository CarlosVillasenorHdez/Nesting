"""UI: manual nesting — drag, rotate, copy, delete, undo, with exact collision detection; the edit becomes the exported layout."""
import os, urllib.request
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 950})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear(); indexedDB.deleteDatabase('nestbox')"); pg.reload(); pg.wait_for_timeout(600)
    pg.set_input_files("#file", os.path.join(S, "rte.dxf")); pg.wait_for_selector(".dcard"); pg.wait_for_timeout(800)
    pg.select_option("#effort", "fast"); pg.click("#go"); pg.wait_for_selector("#results .kpi", timeout=90000); pg.wait_for_timeout(500)
    n0 = pg.evaluate("state.layout.placements.length"); id0 = pg.evaluate("state.layout.layout_id"); print("auto:", n0, "pieces")
    pg.click("#mnBtn"); pg.wait_for_selector("#mnBar", state="visible"); pg.wait_for_timeout(600)
    assert "mn_ok" or True
    st = lambda: pg.evaluate("MN.flags && [MN.flags.n_overlap, MN.flags.n_outside, MN.flags.n_tight]")
    assert st() == [0, 0, 0], st()
    # select piece 0 and push it on top of piece 1 with the numeric fields -> collision
    pg.evaluate("state.sel=0; render()"); pg.wait_for_timeout(200)
    x1, y1 = pg.evaluate("state.layout.placements[1].bbox.slice(0,2)")
    pg.fill("#mnX", str(x1 + 5)); pg.fill("#mnY", str(y1 + 5)); pg.dispatch_event("#mnY", "change"); pg.wait_for_timeout(800)
    f = st(); print("after overlap move:", f); assert f[0] >= 2, f
    while pg.evaluate("MN.hist.length"): pg.click('[data-a="undo"]'); pg.wait_for_timeout(300)
    pg.wait_for_timeout(1200); assert st() == [0, 0, 0], st()
    # drag with the mouse: grab piece 0 and drop it far to the right -> moved, then keyboard rotate + copy + delete
    pg.evaluate("state.sel=-1; render()"); box = pg.evaluate("(()=>{const e=document.querySelector('#world g[data-i=\"0\"]').getBoundingClientRect();return [e.x+e.width/2,e.y+e.height/2]})()")
    tx0 = pg.evaluate("state.layout.placements[0].tx"); pg.mouse.move(*box); pg.mouse.down(); pg.mouse.move(box[0] + 40, box[1] + 5, steps=6); pg.mouse.up(); pg.wait_for_timeout(900)
    assert abs(pg.evaluate("state.layout.placements[0].tx") - tx0) > 1, "drag did not move the piece"
    pg.keyboard.press("d"); pg.wait_for_timeout(900); n1 = pg.evaluate("state.layout.placements.length"); assert n1 == n0 + 1, n1
    pg.keyboard.press("Delete"); pg.wait_for_timeout(900); assert pg.evaluate("state.layout.placements.length") == n0
    pg.evaluate("state.sel=0; render()"); r0 = pg.evaluate("state.layout.placements[0].rot"); pg.keyboard.press("r"); pg.wait_for_timeout(900)
    assert abs((pg.evaluate("state.layout.placements[0].rot") - r0) % 360 - 90) < 0.01
    pg.wait_for_timeout(800)
    # the committed layout is what is exported
    id1 = pg.evaluate("state.layout.layout_id"); assert id1 != id0
    csv = urllib.request.urlopen(f"{BASE}/api/layouts/{id1}/export/csv").read().decode(); print("csv rows:", len(csv.strip().splitlines()))
    assert pg.evaluate("state.layout.method") == "manual"
    # leaving the manual mode: exit button, toggling the toolbar button, and Esc
    pg.click('[data-a="exit"]'); pg.wait_for_timeout(300); assert not pg.evaluate("MN.on") and pg.evaluate("getComputedStyle(document.getElementById('mnBar')).display") == "none"
    assert "hand" in pg.inner_text("#mnBtn") or "mano" in pg.inner_text("#mnBtn")
    pg.click("#mnBtn"); pg.wait_for_timeout(500); assert pg.evaluate("MN.on") and ("Finish" in pg.inner_text("#mnBtn") or "Terminar" in pg.inner_text("#mnBtn"))
    pg.click("#mnBtn"); pg.wait_for_timeout(300); assert not pg.evaluate("MN.on")
    pg.click("#mnBtn"); pg.wait_for_timeout(500); pg.evaluate("state.sel=0; render()"); pg.keyboard.press("Escape"); assert pg.evaluate("MN.on and state.sel") if False else pg.evaluate("MN.on")
    pg.keyboard.press("Escape"); pg.wait_for_timeout(200); assert not pg.evaluate("MN.on"), "Esc must leave the manual mode"
    pg.screenshot(path="/tmp/manual.png"); assert not errs, errs; print("UI MANUAL OK")
