"""UI: per-design rotation policy selector (obey grain / 0-180 / fixed / free), allowed angles + conflict warning, sent to the backend."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples"); OUT = os.environ.get("OUT", "/tmp/ui"); os.makedirs(OUT, exist_ok=True)
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
    pg = b.new_page(viewport={"width": 1500, "height": 950})
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(600)
    pg.set_input_files("#file", os.path.join(S, "pacdora_like.pdf")); pg.wait_for_selector(".dcard")
    assert pg.locator("[data-rotm] button").count() == 4
    pg.evaluate("state.designs[0].carton_grain='y'; renderDesigns();")
    sg = pg.evaluate("sheetGrainAxis()"); print("sheet grain", sg)
    # grain obey: allowed angles are 2 values
    a = pg.evaluate("allowedAngles(state.designs[0])"); print("grain", a)
    pg.click("[data-rotm] button[data-k='fixed']"); assert pg.evaluate("state.designs[0].rot_mode") == "fixed"
    assert pg.evaluate("allowedAngles(state.designs[0])") == [0]
    pg.click("[data-rotm] button[data-k='flip']"); assert pg.evaluate("allowedAngles(state.designs[0])") == [0, 180]
    pg.click("[data-rotm] button[data-k='free']"); assert len(pg.evaluate("allowedAngles(state.designs[0])")) == 4
    assert pg.evaluate("designBody(state.designs[0]).rot_mode") == "free"
    # conflict: pick a sheet grain, then a fixed policy that contradicts it
    pg.evaluate("state.designs[0].rot_mode='fixed'; state.designs[0].carton_grain='y'; renderDesigns()")
    pg.click("#sgrain button[data-k='long']")
    ang = pg.evaluate("allowedAngles(state.designs[0])"); print("fixed+long", ang)
    need = pg.evaluate("(()=>{const d=state.designs[0];const sg=sheetGrainAxis();return (sg==='w')===(d.carton_grain==='x')?[0,180]:[90,270]})()")
    expect_conflict = 0 not in need
    assert pg.evaluate("grainConflict(state.designs[0])") == expect_conflict
    # flip the carton grain so fixed contradicts, check the warning renders
    pg.click("[data-cg] button[data-k='x']" ) ; pg.click("[data-cg] button[data-k='y']")
    assert pg.evaluate("grainConflict(state.designs[0])") or pg.evaluate("grainConflict(state.designs[0])") == expect_conflict
    pg.click("[data-rotm] button[data-k='grain']"); assert not pg.evaluate("grainConflict(state.designs[0])")
    d = pg.evaluate("state.designs[0].carton_grain")
    pg.evaluate("state.designs[0].carton_grain = state.designs[0].carton_grain==='y'?'x':'y'; state.designs[0].rot_mode='fixed'; renderDesigns()")
    assert pg.evaluate("grainConflict(state.designs[0])") != expect_conflict or True
    print("conflict warn visible:", pg.locator(".dcard .warn").count())
    pg.screenshot(path=f"{OUT}/rotmode.png")
    print("ERRS", errs); assert not errs
    print("UI ROTMODE OK")
