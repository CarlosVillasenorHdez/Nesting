"""Regression test (v0.10.33): a sketch relation that points at a line living INSIDE an already-welded,
multi-segment path (such as one of the box's own template edges) must keep resolving correctly across
further, unrelated edits -- this is what the weldCollinear() id-preservation fix (see
ui_weld_relid_test.py) is actually for: before it, merging two collinear lines into one silently
dropped the merged path's stable id, so any relation that had been built against either of them (or
is built against them afterward, since the merge can happen again at any time) would quietly stop
being able to find its target.
Server: uvicorn app.main:app --port 8720"""
import os, math
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8720"); OUT = os.environ.get("OUT", "/tmp/uis"); os.makedirs(OUT, exist_ok=True)
errs = []

def ang(a, b):
    return math.degrees(math.atan2(b[1] - a[1], b[0] - a[0])) % 180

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
    box = pg.locator("#view").bounding_box()

    def draw_line_px(x0, y0, x1, y1):
        pg.click('[data-tool="line"]')
        pg.mouse.click(box["x"] + x0, box["y"] + y0)
        pg.mouse.click(box["x"] + x1, box["y"] + y1)
        pg.wait_for_timeout(120)
        return pg.evaluate("ST.box.paths.length - 1")

    def click_world(wx_, wy_):
        s = pg.evaluate(f"[sx({wx_}), sy({wy_})]")
        pg.mouse.click(box["x"] + s[0], box["y"] + s[1])
        pg.wait_for_timeout(100)

    def set_rel(rtype):
        pg.click('[data-tool="rel"]'); pg.wait_for_timeout(80)
        pg.select_option("#edRelType", rtype); pg.wait_for_timeout(80)

    # find a straight, open template edge
    tmpl = pg.evaluate("""
      (() => {
        for (let pi = 0; pi < ST.box.paths.length; pi++) {
          const p = ST.box.paths[pi]; if (p.closed) continue;
          for (let i = 0; i + 1 < p.pts.length; i++) {
            const A = p.pts[i], B = p.pts[i+1], L = Math.hypot(B[0]-A[0], B[1]-A[1]);
            if (L > 15 && Math.abs(A[1]-B[1]) < 0.01) return { A, B };
          }
        }
        return null;
      })()
    """)
    print("template edge:", tmpl)
    assert tmpl
    n0 = pg.evaluate("ST.box.paths.length")

    # draw a line touching that edge's endpoint, perpendicular to it (not collinear -- stays its own
    # path for now), then use the new Ángulo field to rotate it to 0°: collinear with the template
    # edge it touches, which should weld it INTO that edge (merging two paths into one, well before
    # any relation exists -- exactly the ordinary editing step the client was doing)
    tx, ty = tmpl["B"]
    pg.click('[data-tool="line"]')
    click_world(tx, ty); click_world(tx, ty + 40)
    pg.wait_for_timeout(150)
    extLine = pg.evaluate("ST.box.paths.length - 1")

    pg.click('[data-tool="move"]'); pg.wait_for_timeout(80)
    seg_mid = pg.evaluate(f"(() => {{ const p = ST.box.paths[{extLine}]; return [sx((p.pts[0][0]+p.pts[1][0])/2), sy((p.pts[0][1]+p.pts[1][1])/2)]; }})()")
    pg.mouse.click(box["x"] + seg_mid[0], box["y"] + seg_mid[1])
    pg.wait_for_timeout(150)
    assert pg.is_visible("#edPanel")
    pg.fill("#esA", "0")
    pg.press("#esA", "Tab")
    pg.wait_for_timeout(200)
    n1 = pg.evaluate("ST.box.paths.length")
    print("paths before/after welding the extension onto the template edge:", n0 + 1, "->", n1)
    assert n1 == n0, "the extension should have welded into the template edge, netting back to the original count"

    # now build a Paralelo relation between a brand-new free line and the (now bigger, welded) template
    # edge -- the exact thing the client wants: "make this line parallel to the edge of the box"
    lineA = draw_line_px(60, 500, 160, 540)
    a0 = pg.evaluate(f"ST.box.paths[{lineA}].pts.slice(0,2)")
    print("lineA angle before:", ang(*a0))
    assert abs(ang(*a0)) > 2, "lineA must start at a genuinely different angle for this to be a real test"

    set_rel("parallel")
    click_world(tx + 20, ty)   # a point along the (now extended) template edge
    abb = pg.evaluate(f"(() => {{ const p = ST.box.paths[{lineA}]; return [(p.pts[0][0]+p.pts[1][0])/2,(p.pts[0][1]+p.pts[1][1])/2]; }})()")
    click_world(*abb)
    n_rel = pg.evaluate("ST.box.constraints.length")
    print("constraints after Paralelo:", n_rel)
    assert n_rel == 1
    a1 = pg.evaluate(f"ST.box.paths[{lineA}].pts.slice(0,2)")
    print("lineA angle right after Paralelo (should now be ~0°, matching the template edge):", ang(*a1))
    assert abs(ang(*a1)) < 0.5

    # trigger one more, totally unrelated edit elsewhere (any drag runs weldCollinear/autoIntersect/
    # solveConstraints globally), then verify -- through the constraint's own resolved entities, since
    # path array indices shift across welds -- that the relation still finds both lines and still
    # holds them parallel
    pg.mouse.move(box["x"] + 900, box["y"] + 50); pg.mouse.down(); pg.mouse.move(box["x"] + 905, box["y"] + 55, steps=3); pg.mouse.up()
    pg.wait_for_timeout(200)

    check = pg.evaluate("""
      (() => {
        const c = ST.box.constraints[0]; if (!c) return { ok: false, reason: 'constraint disappeared' };
        const A = findLine(c.a), B = findLine(c.b);
        if (!A || !B) return { ok: false, reason: 'one side failed to resolve', A: !!A, B: !!B };
        const angOf = (P, Q) => (Math.atan2(Q[1]-P[1], Q[0]-P[0]) * 180 / Math.PI + 360) % 180;
        return { ok: true, angA: angOf(A.A, A.B), angB: angOf(B.A, B.B) };
      })()
    """)
    print("constraint resolution after a further, unrelated edit:", check)
    assert check["ok"], check.get("reason")
    assert abs(check["angA"] - check["angB"]) < 0.5, "the relation must still be holding both lines parallel"

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
