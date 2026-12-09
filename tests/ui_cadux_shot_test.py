"""Screenshots for visual review: circle-tool crosshair cursor, and the delete-tool whole-shape highlight."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); OUT = os.environ.get("OUT", "/tmp/uis"); os.makedirs(OUT, exist_ok=True)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1500, "height": 900})
    pg.add_init_script("localStorage.clear()")
    pg.goto(BASE + "/?modules=all"); pg.wait_for_selector("#home .htile")
    pg.click('.htile[data-k="design"]'); pg.wait_for_selector("#dsgn [data-p=L]")
    pg.fill("[data-p=L]", "100"); pg.fill("[data-p=H]", "150"); pg.wait_for_timeout(900)
    pg.click("#edOn"); pg.wait_for_selector("#edRole")
    box = pg.locator("#view").bounding_box()

    pg.click('[data-tool="circle"]')
    pg.mouse.move(box["x"] + 150, box["y"] + 500); pg.wait_for_timeout(120)
    pg.screenshot(path=f"{OUT}/cad_crosshair_before_center.png")
    pg.mouse.click(box["x"] + 150, box["y"] + 500)
    pg.mouse.move(box["x"] + 210, box["y"] + 500); pg.wait_for_timeout(120)
    pg.screenshot(path=f"{OUT}/cad_crosshair_radius.png")
    pg.mouse.click(box["x"] + 210, box["y"] + 500)
    pg.wait_for_timeout(150)

    pg.click('[data-tool="del"]')
    pg.mouse.move(box["x"] + 150 + 60, box["y"] + 500); pg.wait_for_timeout(150)
    pg.screenshot(path=f"{OUT}/cad_delete_whole_highlight.png")

    pg.click("#edOff")
    print("saved")
