"""UI test (v0.10.33): the segment panel's new editable "Ángulo" field. Typing an exact angle rotates
the line to that direction (around whichever end "Fijo" says is fixed, same as the existing Length
field), instead of only being able to drag it close by eye -- the client asked for this directly
("poder mover los ángulos para poder ajustar la línea"), closer to how SolidWorks lets you dimension a
sketch line's direction.
Server: uvicorn app.main:app --port 8720"""
import os, math
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8720"); OUT = os.environ.get("OUT", "/tmp/uis"); os.makedirs(OUT, exist_ok=True)
errs = []

def ang(a, b):
    return (math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) + 360) % 360

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1500, "height": 900})
    pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.add_init_script("localStorage.clear()")
    pg.goto(BASE + "/?modules=all"); pg.wait_for_selector("#home .htile")
    pg.click('.htile[data-k="design"]'); pg.wait_for_selector("#dsgn [data-p=L]")
    pg.wait_for_function("state.designs.length===1 && state.tab==='die'")
    pg.fill("[data-p=L]", "200"); pg.fill("[data-p=H]", "250"); pg.wait_for_timeout(900)
    pg.click("#edOn"); pg.wait_for_selector("#edRole")
    box = pg.locator("#view").bounding_box()

    pg.click('[data-tool="line"]')
    pg.mouse.click(box["x"] + 60, box["y"] + 500); pg.mouse.click(box["x"] + 160, box["y"] + 560)
    pg.wait_for_timeout(150)
    lineI = pg.evaluate("ST.box.paths.length - 1")
    a0 = pg.evaluate(f"ST.box.paths[{lineI}].pts.slice(0,2)")
    L0 = math.hypot(a0[1][0] - a0[0][0], a0[1][1] - a0[0][1])
    print("angle/length before:", ang(*a0), L0)

    pg.click('[data-tool="move"]'); pg.wait_for_timeout(80)
    seg_mid = pg.evaluate(f"(() => {{ const p = ST.box.paths[{lineI}]; return [sx((p.pts[0][0]+p.pts[1][0])/2), sy((p.pts[0][1]+p.pts[1][1])/2)]; }})()")
    pg.mouse.click(box["x"] + seg_mid[0], box["y"] + seg_mid[1])
    pg.wait_for_timeout(150)
    assert pg.is_visible("#edPanel")
    assert pg.locator("#esA").count() == 1, "the segment panel must have an editable Ángulo field"

    # "Fijo" defaults to "extremo A" (the lower/left end) -- set the angle to a known value and
    # confirm: the OTHER end moved, this end (and the length) stayed put
    pg.select_option("#esF", "A")
    pg.fill("#esA", "30")
    pg.press("#esA", "Tab")
    pg.wait_for_timeout(200)
    a1 = pg.evaluate(f"ST.box.paths[{lineI}].pts.slice(0,2)")
    ang1, L1 = ang(*a1), math.hypot(a1[1][0] - a1[0][0], a1[1][1] - a1[0][1])
    print("angle/length after setting Ángulo=30, Fijo=extremo A:", ang1, L1)
    assert abs(ang1 - 30) < 0.5, "the line's angle must match the typed value"
    assert abs(L1 - L0) < 0.05, "setting the angle should not change the line's length"

    # the first point (A, the fixed end) must not have moved
    a0_after = pg.evaluate(f"ST.box.paths[{lineI}].pts[0]")
    print("fixed end A before/after:", a0[0], a0_after)
    assert abs(a0_after[0] - a0[0][0]) < 0.05 and abs(a0_after[1] - a0[0][1]) < 0.05, "end A should have stayed fixed"

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
