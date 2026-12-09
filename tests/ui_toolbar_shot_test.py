"""Just grabs a screenshot of the redesigned box-designer edit toolbar, for visual review."""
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
    pg.screenshot(path=f"{OUT}/toolbar_before_edit.png")
    pg.click("#edOn"); pg.wait_for_selector("#edRole")
    pg.screenshot(path=f"{OUT}/toolbar_editing.png")
    pg.click('[data-tool="circle"]')
    pg.screenshot(path=f"{OUT}/toolbar_editing_circle_active.png")
    print("saved screenshots to", OUT)
