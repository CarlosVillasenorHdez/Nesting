"""UI test: real anchor-node creation at crossings (autoIntersect), circle-centre snapping, and
pin/unpin (v0.10.29) against the FULL (non-minified) app, where `ST` and other identifiers are not
renamed, so we can read ST.box.paths/pins directly.
Server: uvicorn app.main:app --port 8720"""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8720"); OUT = os.environ.get("OUT", "/tmp/uis"); os.makedirs(OUT, exist_ok=True)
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

    # --- 1) draw a line that genuinely crosses an existing crease line -> both get a real shared node
    n0 = len(pg.evaluate("ST.box.paths"))
    pg.click('[data-tool="line"]')
    # a crease line already runs down the middle of the box template; draw a line crossing it
    pg.mouse.click(box["x"] + 150, box["y"] + 300); pg.mouse.click(box["x"] + 650, box["y"] + 300)
    pg.wait_for_timeout(150)
    hit = pg.evaluate("""
      (() => {
        const P = ST.box.paths;
        for (let pi = 0; pi < P.length; pi++) for (let pj = 0; pj < P.length; pj++) {
          if (pi === pj) continue;
          for (const a of P[pi].pts) for (const b of P[pj].pts) {
            if (Math.hypot(a[0]-b[0], a[1]-b[1]) < 0.03) return true;
          }
        }
        return false;
      })()
    """)
    print("a real shared node now exists between two different paths after a crossing line:", hit)
    assert hit, "autoIntersect() should have inserted a real shared anchor node at the crossing"

    # --- 2) now that autoIntersect() already split the new line at a *real* shared node the instant
    #     it was drawn, each side of that node is a plain atomic segment between two real points --
    #     so "Borrar" (not "Recortar", which only has something to do when a segment still straddles
    #     an unsplit crossing) removes exactly the unwanted side in one click, cleanly, no "no crossing
    #     found" detour needed first.
    pts_before = pg.evaluate("ST.box.paths.reduce((s, p) => s + p.pts.length, 0)")
    pg.click('[data-tool="del"]')
    dbox = pg.locator("#view").bounding_box()
    pg.mouse.click(dbox["x"] + 200, dbox["y"] + 300)
    pg.wait_for_timeout(150)
    pts_after = pg.evaluate("ST.box.paths.reduce((s, p) => s + p.pts.length, 0)")
    print("total points across all paths before/after Borrar on the new atomic segment:", pts_before, pts_after)
    assert pts_after < pts_before, "Borrar should remove the atomic segment next to the new real anchor node"

    # --- 3) circle centre is snappable: draw a circle, then start a dimension and snap its first
    #     point onto the circle's centre instead of a tessellation node
    pg.click('[data-tool="circle"]')
    cbox = pg.locator("#view").bounding_box()
    pg.mouse.click(cbox["x"] + 900, cbox["y"] + 500); pg.mouse.click(cbox["x"] + 960, cbox["y"] + 500)
    pg.wait_for_timeout(150)
    centre = pg.evaluate("""
      (() => { const pi = ST.box.paths.length - 1; const info = closedShapeInfo(pi); return info ? [info.cx, info.cy] : null; })()
    """)
    print("last-drawn circle centre (world mm):", centre)
    assert centre, "the just-drawn shape should be detected as circle-like"
    # on-screen position of that centre -- via Playwright's own bounding_box() (real page-pixel
    # space, the same space mouse.click() uses), never via sx()/sy() (an internal, possibly
    # CSS-scaled coordinate space of their own -- mixing the two spaces silently clicks the wrong spot).
    circ_poly = pg.locator("#view polygon").last
    pbb = circ_poly.bounding_box()
    cs = [pbb["x"] + pbb["width"] / 2, pbb["y"] + pbb["height"] / 2]
    pg.click('[data-tool="dim"]')
    pg.mouse.click(cs[0], cs[1])  # first click of the Cota tool, right on the circle's centre
    snapped = pg.evaluate("E.pend")
    print("Cota's first point after clicking the circle centre:", snapped, "expected close to", centre)
    assert abs(snapped[0] - centre[0]) < 0.05 and abs(snapped[1] - centre[1]) < 0.05, "Cota should have snapped onto the circle's centre"
    pg.mouse.click(cs[0] + 150, cs[1])  # finish the dimension somewhere else so the tool doesn't stay mid-placement
    pg.wait_for_timeout(100)

    # --- 4) pin the circle centre, then dragging it should NOT move the circle
    pg.click('[data-tool="move"]')
    mbox = pg.locator("#view").bounding_box()
    pg.mouse.click(cs[0], cs[1]); pg.wait_for_timeout(100)
    assert pg.locator("#ecPin").count() == 1, "selecting a circle should show a pin/unpin button"
    pg.click("#ecPin"); pg.wait_for_timeout(100)
    centre_before = pg.evaluate("""(() => { const pi = ST.box.paths.length - 1; const info = closedShapeInfo(pi); return [info.cx, info.cy]; })()""")
    pg.mouse.move(cs[0], cs[1]); pg.mouse.down(); pg.mouse.move(cs[0] + 60, cs[1] + 40, steps=5); pg.mouse.up(); pg.wait_for_timeout(120)
    centre_after = pg.evaluate("""(() => { const pi = ST.box.paths.length - 1; const info = closedShapeInfo(pi); return [info.cx, info.cy]; })()""")
    print("pinned circle centre before/after an attempted drag:", centre_before, centre_after)
    assert abs(centre_before[0] - centre_after[0]) < 0.03 and abs(centre_before[1] - centre_after[1]) < 0.03, "a pinned circle centre should not move when dragged"
    pins = pg.evaluate("ST.box.pins")
    print("ST.box.pins after pinning:", pins)
    assert len(pins) == 1

    # unpin, then the same drag should work
    pg.click("#ecPin"); pg.wait_for_timeout(100)
    pg.mouse.move(cs[0], cs[1]); pg.mouse.down(); pg.mouse.move(cs[0] + 60, cs[1] + 40, steps=5); pg.mouse.up(); pg.wait_for_timeout(120)
    centre_after2 = pg.evaluate("""(() => { const pi = ST.box.paths.length - 1; const info = closedShapeInfo(pi); return [info.cx, info.cy]; })()""")
    print("centre after unpinning and dragging again:", centre_after2)
    assert abs(centre_after2[0] - centre_before[0]) > 1 or abs(centre_after2[1] - centre_before[1]) > 1, "after unpinning, the same drag should move the circle"

    pg.screenshot(path=f"{OUT}/anchor_full.png")
    print("console/page errors:", errs)
    assert not errs, errs
    print("OK")
    b.close()
