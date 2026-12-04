"""UI: if the server forgets a dieline, the page re-uploads the original file and retries."""
import os, shutil
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); F = os.path.join(os.path.dirname(__file__), "samples", "pacdora_like.pdf")
ND = os.environ.get("NESTBOX_DATA", "/tmp/nbdata")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 950})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    pg.set_input_files("#file", F); pg.wait_for_selector(".dcard"); pg.select_option("#effort", "fast")
    old = pg.evaluate("state.designs[0].die.id")
    # make the server forget it for real: route /api/nest first call to a 404 by pointing the page at a bogus id
    pg.evaluate("state.designs[0].die.id = 'abcdef123456'; window.NB_FILES['abcdef123456'] = window.NB_FILES[%r]" % old)
    pg.click("#go"); pg.wait_for_selector("#results .kpi", timeout=60000)
    new = pg.evaluate("state.designs[0].die.id"); print("healed:", old, "->", new); assert new not in ("abcdef123456",) and pg.evaluate("state.layout.stats.cartons_per_sheet") > 0
    assert not errs, errs; print("UI HEAL OK")
