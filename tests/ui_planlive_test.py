"""UI: the die-maker plan dialog has an instant 3D preview (no PDF round trip): sliders, pose and drag-to-orbit redraw it at once;
the PDF frame is marked as pending and refreshed only after the change is released."""
import os, time
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples")
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"]); pg = b.new_page(viewport={"width": 1500, "height": 950})
    pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(500)
    pg.set_input_files("#file", os.path.join(S, "pacdora_like.pdf")); pg.wait_for_selector(".dcard"); pg.select_option("#effort", "fast"); pg.click("#go"); pg.wait_for_selector("#results .kpi", timeout=60000)
    pg.click("#xPdf"); pg.wait_for_selector("#mXp.on"); pg.click("#xpPlan"); pg.wait_for_selector("#plThumb", state="attached")
    pg.wait_for_function("document.querySelector('#plThumb').dataset.live==='1'", timeout=30000)
    pg.wait_for_function("!document.querySelector('#plPvSt').textContent", timeout=60000)   # first PDF done
    src0 = pg.evaluate("document.querySelector('#plThumb').src")
    # 1) slider: the live image changes within a fraction of a second, long before the PDF is rebuilt
    t0 = time.time(); pg.evaluate("(()=>{const e=document.querySelector('#pl_az'); e.value=-60; e.dispatchEvent(new Event('input',{bubbles:true}))})()")
    pg.wait_for_function("s=>document.querySelector('#plThumb').src !== s", arg=src0, timeout=5000); dt = time.time() - t0
    print("live redraw after slider: %.2fs" % dt); assert dt < 1.5, dt
    assert "pendientes" in pg.inner_text("#plPvSt") or "pending" in pg.inner_text("#plPvSt"); assert pg.evaluate("document.querySelector('#plFrame').style.opacity") == "0.5"
    # while only dragging (input events), no PDF request is made
    n0 = pg.evaluate("performance.getEntriesByType('resource').filter(r=>r.name.includes('/plan')).length")
    for a in (-30, 0, 40, 80):
        pg.evaluate(f"(()=>{{const e=document.querySelector('#pl_az'); e.value={a}; e.dispatchEvent(new Event('input',{{bubbles:true}}))}})()"); pg.wait_for_timeout(120)
    assert pg.evaluate("performance.getEntriesByType('resource').filter(r=>r.name.includes('/plan')).length") == n0, "PDF requested while dragging"
    # 2) pose + partial fold
    s1 = pg.evaluate("document.querySelector('#plThumb').src"); pg.select_option("#pl_pose", "open"); pg.wait_for_function("s=>document.querySelector('#plThumb').src !== s", arg=s1, timeout=5000)
    s2 = pg.evaluate("document.querySelector('#plThumb').src"); pg.select_option("#pl_pose", "part"); pg.evaluate("(()=>{const e=document.querySelector('#pl_pf'); e.value=30; e.dispatchEvent(new Event('input',{bubbles:true}))})()")
    pg.wait_for_function("s=>document.querySelector('#plThumb').src !== s", arg=s2, timeout=5000)
    # 3) drag on the live image orbits the camera and moves the sliders
    pg.locator("#plThumb").scroll_into_view_if_needed(); a0 = pg.evaluate("+document.querySelector('#pl_az').value"); bx = pg.locator("#plThumb").bounding_box()
    pg.mouse.move(bx["x"] + 100, bx["y"] + 100); pg.mouse.down(); pg.mouse.move(bx["x"] + 180, bx["y"] + 130, steps=6); pg.mouse.up()
    a1 = pg.evaluate("+document.querySelector('#pl_az').value"); print("drag az", a0, "->", a1); assert abs(a1 - a0) > 20
    # 4) after release the PDF is rebuilt and the pending state clears
    pg.wait_for_function("!document.querySelector('#plPvSt').textContent && document.querySelector('#plFrame').style.opacity===''", timeout=60000)
    assert not errs, errs; print("UI PLANLIVE OK"); b.close()
