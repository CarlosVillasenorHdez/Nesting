"""UI test: box designer CAD tools (circle, auto-weld collinear lines, trim). Server: NESTBOX_DATA=/tmp/nbdata uvicorn app.main:app --port 8765"""
import os, sys
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); OUT = os.environ.get("OUT", "/tmp/uis"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1500, "height": 900})
    pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.add_init_script("localStorage.clear()")
    pg.goto(BASE + "/?modules=all"); pg.wait_for_selector("#home .htile")
    pg.click('.htile[data-k="design"]'); pg.wait_for_selector("#dsgn [data-p=L]")
    pg.wait_for_function("state.designs.length===1 && state.tab==='die'")
    pg.fill("[data-p=L]", "100"); pg.fill("[data-p=H]", "150"); pg.wait_for_timeout(900)
    pg.click("#edOn"); pg.wait_for_selector("#edRole")
    box = pg.locator("#view").bounding_box()
    n0 = pg.evaluate("ST.box.paths.length")

    # --- auto-weld: two separate lines drawn end-to-end and collinear should merge into one ---
    pg.click('[data-tool="line"]')
    pg.mouse.click(box["x"] + 200, box["y"] + 200); pg.mouse.click(box["x"] + 350, box["y"] + 200)
    pg.mouse.click(box["x"] + 350, box["y"] + 200); pg.mouse.click(box["x"] + 500, box["y"] + 200)
    n1 = pg.evaluate("ST.box.paths.length")
    print("after two collinear lines, paths:", n1, "expected", n0 + 1)
    assert n1 == n0 + 1, (n0, n1, "expected the two collinear lines to auto-weld into one")
    welded = pg.evaluate("ST.box.paths[ST.box.paths.length-1].pts")
    print("welded line pts:", welded)
    assert len(welded) == 2, "welded line should have exactly its two outer endpoints, no redundant middle node"

    # a non-collinear (bent) pair should NOT weld
    n1b = pg.evaluate("ST.box.paths.length")
    pg.mouse.click(box["x"] + 500, box["y"] + 200); pg.mouse.click(box["x"] + 500, box["y"] + 320)
    n2 = pg.evaluate("ST.box.paths.length")
    print("after bent line, paths:", n2, "expected", n1b + 1)
    assert n2 == n1b + 1, "a bent (non-collinear) line must stay a separate path"

    # --- circle tool: two clicks (center, radius) create one closed path, then auto-return to Nodes ---
    pg.click('[data-tool="circle"]')
    ncb = pg.evaluate("ST.box.paths.length")
    pg.mouse.click(box["x"] + 150, box["y"] + 500); pg.mouse.click(box["x"] + 190, box["y"] + 500)
    nca = pg.evaluate("ST.box.paths.length")
    print("circle created, paths:", ncb, "->", nca)
    assert nca == ncb + 1, "circle tool should add exactly one new closed path"
    circ_i = nca - 1
    circ = pg.evaluate(f"ST.box.paths[{circ_i}]")
    assert circ["closed"] is True and len(circ["pts"]) >= 16, circ
    active_tool_after_circle = pg.locator('[data-tool].on').get_attribute("data-tool")
    print("active tool right after finishing the circle:", active_tool_after_circle)
    assert active_tool_after_circle == "move", "should drop back into Nodes once the circle is placed, not stay stuck in Circle"
    pg.screenshot(path=f"{OUT}/cad_circle.png")

    # --- delete tool: a plain click on a closed shape (the circle) removes the WHOLE thing, not one segment ---
    pg.click('[data-tool="del"]')
    ndb = pg.evaluate("ST.box.paths.length")
    # the circle's rim passes right through its own radius-defining click point (angle 0), reuse it
    pg.mouse.move(box["x"] + 190, box["y"] + 500); pg.wait_for_timeout(80)
    pg.mouse.click(box["x"] + 190, box["y"] + 500)
    ndA = pg.evaluate("ST.box.paths.length")
    print("paths before/after deleting the circle with a single plain click:", ndb, "->", ndA)
    assert ndA == ndb - 1, "a plain click on a closed shape should delete the whole shape in one go"

    # --- trim tool: draw a line, draw a crossing line, trim the overshoot ---
    pg.click('[data-tool="line"]')
    pg.mouse.click(box["x"] + 700, box["y"] + 150); pg.mouse.click(box["x"] + 900, box["y"] + 150)
    long_line_i = pg.evaluate("ST.box.paths.length - 1")
    before_pts = pg.evaluate(f"ST.box.paths[{long_line_i}].pts")
    print("line to trim, before:", before_pts)
    pg.mouse.click(box["x"] + 800, box["y"] + 100); pg.mouse.click(box["x"] + 800, box["y"] + 200)
    ntb = pg.evaluate("ST.box.paths.length")
    crossing_i = pg.evaluate("ST.box.paths.length - 1")
    xCross = pg.evaluate(f"ST.box.paths[{crossing_i}].pts[0][0]")  # the vertical crossing line's own x
    pg.click('[data-tool="trim"]')
    pg.mouse.click(box["x"] + 870, box["y"] + 150)  # click the overshoot past the crossing, toward the right end
    pg.wait_for_timeout(200)
    nta = pg.evaluate("ST.box.paths.length")
    print("paths before/after trim:", ntb, nta)
    after_pts = pg.evaluate(f"ST.box.paths[{long_line_i}].pts")
    print("line after trim:", after_pts)
    x0, x1 = before_pts[0][0], before_pts[1][0]
    newLen = abs(after_pts[1][0] - after_pts[0][0])
    origLen = abs(x1 - x0)
    assert newLen < origLen - 1, (origLen, newLen, "expected the line to be shortened by the trim")
    assert abs(after_pts[1][0] - xCross) < 2 or abs(after_pts[0][0] - xCross) < 2, (after_pts, xCross, "trimmed end should sit at the crossing")
    pg.screenshot(path=f"{OUT}/cad_trim.png")

    # undo/redo sanity after all this (should not throw)
    pg.keyboard.press("Control+z"); pg.keyboard.press("Control+z"); pg.keyboard.press("Control+Shift+z")
    pg.wait_for_timeout(200)
    pg.click("#edOff")
    print("ERRORS:", errs); sys.exit(1 if errs else 0)
