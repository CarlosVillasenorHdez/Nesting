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
    # edit from Dieline view. #edOn (studio.js's own toggle) only works in "design" mode and
    # must stay hidden here (we're in "carton" mode) -- showing it anyway, uselessly, next to
    # #tbEditDie (the one that actually works from here) was the exact duplicate-button bug a
    # client reported.
    pg.locator("[data-view]").first.click(); pg.wait_for_timeout(300)
    assert not pg.is_visible("#edOn"), "#edOn should stay hidden in carton mode (it silently no-ops there) -- duplicate-button bug"
    pg.wait_for_selector("#tbEditDie", state="visible"); pg.click("#tbEditDie"); pg.wait_for_selector("#edOff", timeout=10000)
    n0 = pg.evaluate("ST.box.paths.length"); pg.click("[data-tool='del']")
    box = pg.evaluate("(()=>{const p=ST.box.paths[0].pts[0];return [sx(p[0]),sy(p[1])]})()"); r = pg.evaluate("document.querySelector('#cw svg').getBoundingClientRect().toJSON()")
    pg.keyboard.down("Shift"); pg.mouse.click(r["x"] + box[0] + 0.0, r["y"] + box[1]); pg.keyboard.up("Shift"); pg.wait_for_timeout(500)
    n1 = pg.evaluate("ST.box.paths.length"); print("paths", n0, "->", n1); assert n1 == n0 - 1, (n0, n1)
    pg.screenshot(path=f"{OUT}/sets2.png"); print("UI SETS OK")
    # stray lines: register a die with junk through the API and load it as a design
    pg.evaluate("endEdit(); setMode(\"carton\", true)"); pg.wait_for_timeout(400)
    pg.evaluate("""(async()=>{
      const paths=await (await fetch('/api/dielines/'+state.designs[0].die.id+'/paths')).json();
      paths.push({g:'cut',closed:true,pts:[[0,500],[300,500],[300,515],[0,515]]},{g:'cut',closed:false,pts:[[-20,0],[-20,200]]},{g:'cut',closed:false,pts:[[-20,0],[0,0]]},{g:'cut',closed:false,pts:[[-20,200],[0,200]]});
      const r=await (await fetch('/api/box/from_paths',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'junk',paths})})).json();
      state.designs.push(mkDesign(r.dieline)); state.layout=null; renderDesigns(); renderDSel();
    })()""")
    pg.wait_for_selector("[data-clean]", timeout=8000); print("stray warning:", pg.inner_text("[data-clean-box]")[:60])
    h0 = pg.evaluate("state.designs.at(-1).die.size_mm"); pg.click("[data-clean]"); pg.wait_for_function("!document.querySelector('[data-clean]')", timeout=8000)
    h1 = pg.evaluate("state.designs.at(-1).die.size_mm"); print("size", h0, "->", h1); assert h1[1] < h0[1]
    assert not errs, errs; print("UI STRAYS OK")
