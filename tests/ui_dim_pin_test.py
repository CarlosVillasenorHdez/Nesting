"""UI test (v0.10.38): a Cota edit, and a Paralelo/Perpendicular relation, must respect a 📌 fijado
(pinned) node exactly like dragging that node by hand already does -- they must not silently move
something the user deliberately locked. Client's follow-up (with screenshots): after a Cota edit
pushed the wrong line instead of the rectangle, and after a Paralelo relation badly distorted the die
outline, the client asked for "una herramienta para anclar líneas para evitar cosas raras". The pin
feature already existed per-node; this test checks it now also (a) stops setDimDist()'s line-to-line
branch from moving a pinned line, falling back to moving the OTHER side instead, and (b) stops
rotateLineAround() (used by the Paralelo/Perpendicular relations) from swinging a pinned node, and (c)
that the new "Fijar línea" button on the Línea edit panel pins both of a segment's own endpoints in
one click.
Server: uvicorn app.main:app --port 8720"""
import os, math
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
    pg.fill("[data-p=L]", "200"); pg.fill("[data-p=H]", "250"); pg.wait_for_timeout(900)
    pg.click("#edOn"); pg.wait_for_selector("#edRole")

    def to_client(wx_, wy_):
        return pg.evaluate(f"""(() => {{ const el = document.querySelector('#view'); const r = el.getBoundingClientRect(); const w = el.clientWidth||r.width; const k = (w? r.width/w:1)||1; return [sx({wx_})*k + r.left, sy({wy_})*k + r.top]; }})()""")

    pg.evaluate("""
      push();
      ST.box.paths.push({ g: 'cut', closed: false, pts: [[520, 300], [650, 300]] });
      ST.box.paths.push({ g: 'crease', closed: true, pts: [[520, 400], [620, 400], [620, 440], [520, 440]] });
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    line_i = pg.evaluate("ST.box.paths.length - 2")
    rect_i = pg.evaluate("ST.box.paths.length - 1")

    # --- PIN the cut line (via the new "Fijar línea" button) ---
    mid_line = to_client(585, 300)
    pg.click('[data-tool="move"]'); pg.wait_for_timeout(80)
    pg.mouse.click(mid_line[0], mid_line[1])
    pg.wait_for_timeout(100)
    assert pg.evaluate("!!E.seg"), "clicking the cut line should select it as a segment"
    pg.click("#esPin")
    pg.wait_for_timeout(100)
    line_pts0 = pg.evaluate(f"ST.box.paths[{line_i}].pts")
    assert pg.evaluate(f"isPinned({line_pts0[0]!r}) && isPinned({line_pts0[1]!r})"), "Fijar línea should pin BOTH endpoints"

    # --- place a line-to-line Cota (cut line interior -> rectangle's near edge interior) and edit it:
    #     since the cut line is pinned, the RECTANGLE must move instead, not the (pinned) cut line ---
    p1 = to_client(585, 300); p2 = to_client(570, 400)
    pg.click('[data-tool="dim"]')
    pg.mouse.click(p1[0], p1[1]); pg.wait_for_timeout(60)
    pg.mouse.click(p2[0], p2[1]); pg.wait_for_timeout(100)
    di = pg.evaluate("ST.box.dims.length - 1")
    dim0 = pg.evaluate(f"ST.box.dims[{di}]")
    mid = [(dim0["a"][0] + dim0["b"][0]) / 2, (dim0["a"][1] + dim0["b"][1]) / 2]
    ms = to_client(mid[0], mid[1])
    pg.click('[data-tool="dim"]')
    pg.mouse.click(ms[0], ms[1]); pg.wait_for_timeout(100)
    pg.fill("#edmL", "130"); pg.dispatch_event("#edmL", "change")
    pg.wait_for_timeout(150)
    line_pts1 = pg.evaluate(f"ST.box.paths[{line_i}].pts")
    rect_pts1 = pg.evaluate(f"ST.box.paths[{rect_i}].pts")
    print("pinned cut line before/after:", line_pts0, line_pts1)
    print("rectangle after:", rect_pts1)
    for o, n in zip(line_pts0, line_pts1):
        assert math.hypot(o[0] - n[0], o[1] - n[1]) < 0.05, "the PINNED cut line must not move at all"
    near_after = [q for q in rect_pts1 if abs(q[1] - 430) < 0.5]
    assert len(near_after) == 2, f"the rectangle's near edge should have moved to y=430 instead (300+130), got {rect_pts1}"

    # --- try a Paralelo relation between the (still pinned) cut line and the rectangle's far edge:
    #     the cut line must still not move; only the rectangle's edge should rotate to match ---
    far_mid = to_client(570, 440)
    pg.click('[data-tool="rel"]')
    pg.evaluate("E.relType='parallel'; E.relPicks=[];")
    pg.mouse.click(p1[0], p1[1]); pg.wait_for_timeout(60)
    pg.mouse.click(far_mid[0], far_mid[1]); pg.wait_for_timeout(100)
    line_pts2 = pg.evaluate(f"ST.box.paths[{line_i}].pts")
    print("pinned cut line after Paralelo attempt:", line_pts2)
    for o, n in zip(line_pts0, line_pts2):
        assert math.hypot(o[0] - n[0], o[1] - n[1]) < 0.05, "the PINNED cut line must not move/rotate even via a Paralelo relation"

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
