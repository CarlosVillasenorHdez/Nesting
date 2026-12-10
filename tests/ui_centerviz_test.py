"""UI test: circle-centre is visually marked even outside Nodos/Borrar (so Cota/Línea/Rectángulo/
Círculo can see it to snap onto it), and Escape now returns straight to Nodos from any drawing tool.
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

    # draw a circle
    pg.click('[data-tool="circle"]')
    pg.mouse.click(box["x"] + 300, box["y"] + 300)
    pg.mouse.click(box["x"] + 360, box["y"] + 300)
    pg.wait_for_timeout(150)
    tool_after_circle = pg.evaluate("E.tool")
    print("tool right after finishing circle:", tool_after_circle)
    assert tool_after_circle == "move"

    # switch to Cota: the centre should now be shown with a small permanent reference cross
    pg.click('[data-tool="dim"]')
    pg.wait_for_timeout(150)
    cross_count = pg.evaluate("document.querySelectorAll('#view circle[r=\"2.6\"]').length")
    print("centre reference crosses visible while in Cota:", cross_count)
    assert cross_count >= 1

    # Escape from a drawing tool (mid-draw) should jump straight back to Nodos
    pg.click('[data-tool="line"]')
    pg.mouse.click(box["x"] + 100, box["y"] + 100)
    pg.wait_for_timeout(100)
    pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
    tool_after_esc = pg.evaluate("E.tool")
    print("tool after Escape from Línea (mid-draw):", tool_after_esc)
    assert tool_after_esc == "move"

    # Escape also works with no pending click (tool selected, nothing placed yet)
    pg.click('[data-tool="rect"]')
    pg.keyboard.press("Escape"); pg.wait_for_timeout(150)
    print("tool after Escape from Rectángulo (no pending point):", pg.evaluate("E.tool"))
    assert pg.evaluate("E.tool") == "move"

    print("console/page errors:", errs); assert not errs
    print("OK")
    b.close()
