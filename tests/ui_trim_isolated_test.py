"""UI test (v0.10.45): client's report (screenshot) -- a circle with a vertical diameter line
through it. Recortar (Trim) on the chord of the line INSIDE the circle said "No se encontró un
cruce en esa línea para recortar" and refused, even though that chord is plainly the piece to
remove. Same complaint for cutting away half the circle's own arc by clicking it directly.
Root cause: trimAt() only ever computed crossings of the EXACT clicked segment against every other
path's segments. autoIntersect() had already split the line into three pieces right where it meets
the circle, so the middle chord is a short 2-point path whose own two endpoints ARE the crossings --
it has no further crossing within itself, so the old code's "no ts.length" case refused outright.
Clicking the circle's own arc away from those two crossing points has the same problem: that one
tiny 64-gon edge doesn't itself cross anything either, even though the circle as a whole clearly
does a bit further around.
Fix: when the clicked edge has no crossing of its own, walk the path's own point chain away from it
in both directions until finding a vertex that coincides with a point on some OTHER path (i.e. a
crossing autoIntersect left there), and remove everything between those two vertices -- same as
SolidWorks' Trim Entities does on a polygon-approximated circle. An isolated piece/line with nothing
bounding it anywhere is simply deleted whole, matching SolidWorks' trim-on-an-isolated-entity too.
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
    pg.fill("[data-p=L]", "200"); pg.fill("[data-p=H]", "250"); pg.wait_for_timeout(900)
    pg.click("#edOn"); pg.wait_for_selector("#edRole")

    def to_client(wx_, wy_):
        return pg.evaluate(f"""(() => {{ const el = document.querySelector('#view'); const r = el.getBoundingClientRect(); const w = el.clientWidth||r.width; const k = (w? r.width/w:1)||1; return [sx({wx_})*k + r.left, sy({wy_})*k + r.top]; }})()""")

    # circle centred at (100,60) r=30, with a near-diameter vertical line through it (offset 0.3mm
    # off-centre so its crossings don't land exactly on one of the circle's own 64 tessellation
    # vertices -- a coincidence that would hide the very bug being tested).
    pg.evaluate("""
      push();
      ST.box.paths.push({ g: 'crease', closed: true, pts: circlePts(100,60,30,64) });
      ST.box.paths.push({ g: 'crease', closed: false, pts: [[100.3,10],[100.3,110]] });
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    circ_i = pg.evaluate("ST.box.paths.length - 2")
    line_before = pg.evaluate("ST.box.paths[ST.box.paths.length - 1].pts")
    assert len(line_before) == 4, f"expected the line auto-split into 3 pieces by the two crossings: {line_before}"

    # 1) trim the line's inner chord (already isolated -- both its own endpoints ARE the crossings)
    pg.click('[data-tool="trim"]')
    pg.mouse.click(*to_client(100.3, 60))
    line_pieces = pg.evaluate("ST.box.paths.filter(p => !p.closed && Math.abs(p.pts[0][0]-100.3)<0.5).map(p=>p.pts)")
    assert len(line_pieces) == 2, f"expected exactly the two outer stubs left, inner chord removed: {line_pieces}"
    assert all(len(seg) == 2 for seg in line_pieces), f"stubs should be plain 2-point segments: {line_pieces}"
    ys = sorted(pt[1] for seg in line_pieces for pt in seg)
    assert ys[0] == 10 and ys[-1] == 110 and 29 < ys[1] < 31 and 89 < ys[2] < 91, f"wrong stub endpoints, inner chord not cleanly removed: {line_pieces}"

    # 2) trim the circle's own arc on the side AWAY from where the line crosses it -- removes that
    #    whole half in one click, keeping the complementary arc as an open path
    pg.mouse.click(*to_client(130, 60))  # rightmost point of the circle
    circ_after = pg.evaluate(f"ST.box.paths[{circ_i}]")
    assert circ_after["closed"] is False, "a half-circle trim must leave an OPEN arc, not a closed shape"
    assert len(circ_after["pts"]) > 2, f"should keep the whole complementary arc, not collapse to just its two endpoints: {circ_after['pts']}"
    assert max(pt[0] for pt in circ_after["pts"]) <= 100.3 + 1e-6, f"the kept arc should be entirely on the LEFT side (the right half was clicked away): {circ_after['pts']}"

    real_errs = [e for e in errs if "404" not in e]
    assert not real_errs, "console/page errors: " + "; ".join(real_errs[:5])
    print("UI TRIM ISOLATED/ARC OK")
    b.close()
