"""UI regression: operations that rebuild a design must keep the user's settings (glue grooves, quantity, grain, calibre…) and deleted lines.
   - + Generar sangrado (see ui_bleed_test)  - Editar en el diseñador and back  - unit change  - page reload (session restore)."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples")
KEYS = "['grooves','groove_pitch','groove_angle','glue_flap','rot_mode','quantity','max_up','carton_grain','use_bleed','caliperMm','glueSide']"
SNAP = f"(()=>{{const d=state.designs[0];return Object.fromEntries({KEYS}.map(k=>[k,d[k]]))}})()"
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 950})
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    pg.set_input_files("#file", os.path.join(S, "pacdora_like.pdf")); pg.wait_for_selector(".dcard"); pg.wait_for_timeout(400)
    pg.locator(".dcard").first.locator("[data-gg]").check(); pg.wait_for_timeout(200)
    pg.evaluate("Object.assign(state.designs[0],{groove_pitch:4.5,groove_angle:30,glue_flap:'none',rot_mode:'fixed',quantity:2500,max_up:7,carton_grain:'v',use_bleed:false,caliperMm:0.55,glueSide:'out',label:'Mi caja',box_id:'bx1'}); renderDesigns()")
    before = pg.evaluate(SNAP); print("before", before)
    # 1) delete a line, then change units: the line must stay deleted, the roles kept
    pg.evaluate("(()=>{const g=state.designs[0].die.groups[0]; g.role='ignore'; g.removed=true; window.__k=g.key})()")
    pg.locator(".dcard").first.locator("[data-unit]").select_option("mm"); pg.wait_for_timeout(1200)
    assert pg.evaluate("state.designs[0].die.groups.find(g=>g.key===window.__k).removed") is True, "deleted line came back after unit change"
    assert pg.evaluate(SNAP) == before, "settings changed on unit change"; print("unit change OK")
    # 2) Edit in designer and back to nesting
    pg.locator(".dcard").first.locator("[data-edit]").click(); pg.wait_for_function("state.mode==='design' && state.designs.some(d=>d.studio)", timeout=20000); pg.wait_for_timeout(800)
    pg.evaluate("setMode('carton', true)"); pg.wait_for_timeout(500)
    d_after = pg.evaluate(SNAP); assert d_after == before, (before, d_after); print("designer round trip OK")
    # 3) page reload (session restore)
    pg.evaluate("state.designs[0].box_id='bx1'; window.dispatchEvent(new Event('beforeunload'))"); pg.wait_for_timeout(1500)
    pg.reload(); pg.wait_for_selector(".dcard", timeout=20000); pg.wait_for_timeout(1200)
    r = pg.evaluate(SNAP); assert r == before, (before, r); assert pg.evaluate("state.designs[0].box_id") == "bx1" and pg.evaluate("state.designs[0].label") == "Mi caja"
    print("reload OK"); assert not errs, errs; print("UI KEEPSETTINGS OK")
