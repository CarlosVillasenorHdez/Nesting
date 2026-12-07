"""UI 3D: glue flap inside / outside selector places the flap on the requested side of the wall it is glued to, without collisions."""
import os, json
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-gl=swiftshader", "--enable-unsafe-swiftshader"]); pg = b.new_page(viewport={"width": 1400, "height": 850})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(800)
    pg.set_input_files("#file", os.path.join(S, "rte.dxf")); pg.wait_for_selector(".dcard"); pg.wait_for_timeout(1200)
    pg.click("#tab3d"); pg.wait_for_timeout(2500)
    res = {}
    for side in ("in", "out"):
        pg.select_option("#t3Glue", side); pg.wait_for_timeout(1200); g = json.loads(pg.evaluate("JSON.stringify(Fold3D.glueInfo())")); res[side] = g; print(side, g["sc"], g["ok"])
        assert g["ok"] and g["side"] == side
    assert res["in"]["sc"] > 0 > res["out"]["sc"]
    assert pg.evaluate("state.designs[0].glueSide") == "out"
    print("errors", errs); assert not errs
print("UI GLUESIDE OK")
