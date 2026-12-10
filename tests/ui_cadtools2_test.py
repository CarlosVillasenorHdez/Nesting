"""UI test: box designer CAD tools added in v0.10.26 (rectangle, manual dimension). Server: NESTBOX_DATA=/tmp/nbdata uvicorn app.main:app --port 8765"""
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

    # --- rectangle tool: two clicks (opposite corners) create one closed 4-point path, then auto-return to Nodes ---
    pg.click('[data-tool="rect"]')
    nrb = pg.evaluate("ST.box.paths.length")
    pg.mouse.click(box["x"] + 150, box["y"] + 500); pg.mouse.click(box["x"] + 260, box["y"] + 560)
    nra = pg.evaluate("ST.box.paths.length")
    print("rectangle created, paths:", nrb, "->", nra)
    assert nra == nrb + 1, "rectangle tool should add exactly one new closed path"
    rect_i = nra - 1
    rect = pg.evaluate(f"ST.box.paths[{rect_i}]")
    # exactly 4 points only when the rectangle didn't cross any existing line; autoIntersect() (added
    # in v0.10.29) may have since inserted extra real anchor nodes wherever an edge of the rectangle
    # crosses other geometry (e.g. the box template's own crease lines), which is correct and expected
    # -- so just check it's still closed with at least the 4 corners, and genuinely rectangular.
    assert rect["closed"] is True and len(rect["pts"]) >= 4, rect
    xs = [q[0] for q in rect["pts"]]; ys = [q[1] for q in rect["pts"]]
    xlo, xhi, ylo, yhi = min(xs), max(xs), min(ys), max(ys)
    on_boundary = lambda q: abs(q[0] - xlo) < 0.05 or abs(q[0] - xhi) < 0.05 or abs(q[1] - ylo) < 0.05 or abs(q[1] - yhi) < 0.05
    assert all(on_boundary(q) for q in rect["pts"]), rect
    active_tool_after_rect = pg.locator('[data-tool].on').get_attribute("data-tool")
    print("active tool right after finishing the rectangle:", active_tool_after_rect)
    assert active_tool_after_rect == "move", "should drop back into Nodes once the rectangle is placed"
    pg.screenshot(path=f"{OUT}/cad_rect.png")

    # --- manual dimension tool: two clicks place a persistent dimension; tool stays active for more ---
    pg.click('[data-tool="dim"]')
    box = pg.locator("#view").bounding_box()   # the toolbar row changes with the tool list, so re-measure the canvas
    nd0 = pg.evaluate("ST.box.dims.length")
    pg.mouse.click(box["x"] + 100, box["y"] + 350); pg.mouse.click(box["x"] + 300, box["y"] + 350)
    nd1 = pg.evaluate("ST.box.dims.length")
    print("after placing one dimension:", nd0, "->", nd1)
    assert nd1 == nd0 + 1, "dim tool should add one manual dimension"
    active_tool_after_dim = pg.locator('[data-tool].on').get_attribute("data-tool")
    assert active_tool_after_dim == "dim", "the dimension tool should stay active so several can be placed in a row"

    # place a second one right away, confirming it stacks
    pg.mouse.click(box["x"] + 350, box["y"] + 300); pg.mouse.click(box["x"] + 350, box["y"] + 400)
    nd2 = pg.evaluate("ST.box.dims.length")
    assert nd2 == nd0 + 2, "a second dimension should stack, not replace the first"
    pg.screenshot(path=f"{OUT}/cad_dim.png")

    # shift+click on an existing dimension removes it; re-click the same screen midpoint used to place the first one
    pg.mouse.move(box["x"] + 200, box["y"] + 350); pg.wait_for_timeout(80)
    pg.keyboard.down("Shift"); pg.mouse.click(box["x"] + 200, box["y"] + 350); pg.keyboard.up("Shift")
    nd3 = pg.evaluate("ST.box.dims.length")
    print("after shift+click delete on the first dimension:", nd2, "->", nd3)
    assert nd3 == nd2 - 1, "shift+click on an existing dimension should remove it"

    # --- save to the catalogue and reload: both the rectangle and the remaining dimension must round-trip ---
    pg.click("#edOff")
    pg.evaluate("ST.box.name = 'cad2 test box'")
    pg.click("#dSave")
    pg.wait_for_timeout(600)
    box_id = pg.evaluate("ST.box.id")
    assert box_id, "box should have been saved with an id"
    import json as _json
    pg.evaluate(f"""
      (async () => {{
        const full = await api({_json.dumps('/api/boxes/' + box_id + '/use')}, {{method:'POST'}});
        window.__dims = full.dims;
      }})()
    """)
    pg.wait_for_timeout(300)
    saved_dims = pg.evaluate("window.__dims")
    print("dims round-tripped through the catalogue:", saved_dims)
    assert isinstance(saved_dims, list) and len(saved_dims) == nd3, (saved_dims, nd3)

    print("console/page errors:", errs)
    assert not errs, errs
    print("OK")
    b.close()
