"""Checks that the edit-mode SVG cursor becomes a crosshair for placement tools and the default
arrow for Nodes (select), matching the CAD "pencil" cursor the user asked for."""
import os, sys
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765")
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1500, "height": 900})
    pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    pg.add_init_script("localStorage.clear()")
    pg.goto(BASE + "/?modules=all"); pg.wait_for_selector("#home .htile")
    pg.click('.htile[data-k="design"]'); pg.wait_for_selector("#dsgn [data-p=L]")
    pg.fill("[data-p=L]", "100"); pg.fill("[data-p=H]", "150"); pg.wait_for_timeout(900)

    before = pg.evaluate("getComputedStyle(document.getElementById('view')).cursor")
    print("cursor before editing:", before)

    pg.click("#edOn"); pg.wait_for_selector("#edRole")
    move_cur = pg.evaluate("getComputedStyle(document.getElementById('view')).cursor")
    print("cursor on Nodes (move):", move_cur)
    assert move_cur != "crosshair", "Nodes/select should not show the drafting crosshair"

    for tool in ["line", "circle", "trim", "split", "role", "del"]:
        pg.click(f'[data-tool="{tool}"]')
        cur = pg.evaluate("getComputedStyle(document.getElementById('view')).cursor")
        print(f"cursor on {tool}:", cur)
        assert cur == "crosshair", f"{tool} should show the drafting crosshair cursor, got {cur}"

    pg.click('[data-tool="move"]')
    back = pg.evaluate("getComputedStyle(document.getElementById('view')).cursor")
    print("cursor back on Nodes:", back)
    assert back != "crosshair"

    pg.click("#edOff")
    after = pg.evaluate("getComputedStyle(document.getElementById('view')).cursor")
    print("cursor after leaving edit mode:", after)
    assert after != "crosshair"

    print("ERRORS:", errs); sys.exit(1 if errs else 0)
