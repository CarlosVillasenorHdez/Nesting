"""UI test: a dedicated "Lado curvo" (bulge) tool for the OLD editor (static/studio.js).
Client's report: wanting one whole straight SIDE of a rectangle to become a curve (so the result
reads as, e.g., a rectangle with one rounded/bulged end) by manually drawing a circle roughly
tangent to the two perpendicular edges and then Recortar(Trim)-ing away the excess kept creating a
stray/unwanted node right at the near-miss crossing, and trimming the leftover pieces was "casi
imposible" -- the same root cause the existing "Redondear esquina" (fillet) tool was built to
remove for CORNERS (see filletCornerPts's comment): the circle is only a 64-gon approximation, so
true tangency to another edge is fragile. This adds the equivalent for a whole EDGE instead of a
corner: click a straight side, type a radius (default = half its length, an exact semicircle), and
it replaces that edge in place with the exact arc -- no manual circle, no trim.
Server: uvicorn app.main:app --port 8720"""
import os, math
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8720")
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1500, "height": 900})
    pg.on("pageerror", lambda e: errs.append("PAGEERR " + str(e)))
    pg.on("console", lambda m: errs.append(m.text) if m.type == "error" and "favicon" not in (m.location or {}).get("url", "") else None)
    pg.add_init_script("localStorage.clear()")
    pg.goto(BASE + "/?modules=all"); pg.wait_for_selector("#home .htile")
    pg.click('.htile[data-k="design"]'); pg.wait_for_selector("#dsgn [data-p=L]")
    pg.wait_for_function("state.designs.length===1 && state.tab==='die'")
    pg.fill("[data-p=L]", "200"); pg.fill("[data-p=H]", "250"); pg.wait_for_timeout(900)
    pg.click("#edOn"); pg.wait_for_selector("#edRole")

    def to_client(wx_, wy_):
        return pg.evaluate(f"""(() => {{ const el = document.querySelector('#view'); const r = el.getBoundingClientRect(); const w = el.clientWidth||r.width; const k = (w? r.width/w:1)||1; return [sx({wx_})*k + r.left, sy({wy_})*k + r.top]; }})()""")

    def load_rect(pts):
        pg.evaluate(f"""
          push();
          ST.box.paths.push({{ g: 'crease', closed: true, pts: {pts} }});
          weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
        """)
        return pg.evaluate("ST.box.paths.length - 1")

    # ---- 1. default radius (= half the edge's length) gives an EXACT semicircle, bulging OUTWARD ----
    rect = [[520, 400], [620, 400], [620, 440], [520, 440]]  # centroid ~ (570, 420)
    ri = load_rect(rect)
    pg.click('[data-tool="bulge"]')
    mid = to_client(620, 420)  # midpoint of the right edge (620,400)-(620,440), length 40
    pg.mouse.click(mid[0], mid[1]); pg.wait_for_timeout(100)
    pg.wait_for_selector("#ebR")
    default_r = pg.input_value("#ebR")
    assert abs(float(default_r) - 20.0) < 0.01, f"default radius should be half the 40mm edge (20), got {default_r}"
    pg.click("#ebApply"); pg.wait_for_timeout(150)
    pts = pg.evaluate(f"ST.box.paths[{ri}].pts")
    print("after default (semicircle) bulge on the right edge:", pts)
    assert any(abs(q[0] - 620) < 0.01 and abs(q[1] - 400) < 0.01 for q in pts), "endpoint (620,400) must be preserved"
    assert any(abs(q[0] - 620) < 0.01 and abs(q[1] - 440) < 0.01 for q in pts), "endpoint (620,440) must be preserved"
    arc_pts = [q for q in pts if q[0] > 620.5]
    assert len(arc_pts) >= 3, f"expected several arc points bulging OUTWARD (x>620), got {pts}"
    for q in arc_pts:
        d = math.hypot(q[0] - 620, q[1] - 420)  # true semicircle: centre is the edge's own midpoint
        assert abs(d - 20) < 0.3, f"arc point {q} is {d}mm from the semicircle's centre (620,420), expected 20mm"
    print("1. default semicircle bulge, outward, exact radius -- OK")

    # ---- 2. "Cóncavo" checkbox bulges INWARD instead ----
    rect2 = [[520, 300], [620, 300], [620, 340], [520, 340]]
    ri2 = load_rect(rect2)
    pg.click('[data-tool="bulge"]')
    mid2 = to_client(620, 320)
    pg.mouse.click(mid2[0], mid2[1]); pg.wait_for_timeout(100)
    pg.wait_for_selector("#ebR")
    pg.check("#ebConcave")
    pg.click("#ebApply"); pg.wait_for_timeout(150)
    pts2 = pg.evaluate(f"ST.box.paths[{ri2}].pts")
    print("after concave bulge:", pts2)
    arc_pts2 = [q for q in pts2 if q[0] < 619.5]
    assert len(arc_pts2) >= 3, f"expected several arc points bulging INWARD (x<620) with 'Cóncavo' checked, got {pts2}"
    print("2. concave bulge goes inward -- OK")

    # ---- 3. a radius smaller than half the edge's length is rejected, shape unchanged ----
    rect3 = [[520, 200], [620, 200], [620, 240], [520, 240]]
    ri3 = load_rect(rect3)
    n_before = len(pg.evaluate(f"ST.box.paths[{ri3}].pts"))
    pg.click('[data-tool="bulge"]')
    mid3 = to_client(620, 220)
    pg.mouse.click(mid3[0], mid3[1]); pg.wait_for_timeout(100)
    pg.wait_for_selector("#ebR")
    pg.fill("#ebR", "5")  # the edge is 40mm long, minimum valid radius is 20
    pg.click("#ebApply"); pg.wait_for_timeout(150)
    n_after = len(pg.evaluate(f"ST.box.paths[{ri3}].pts"))
    assert n_after == n_before, f"a too-small radius must be rejected (toast), shape unchanged: {n_before} -> {n_after}"
    print("3. too-small radius correctly rejected, shape unchanged -- OK")

    b.close()

assert not errs, "console/page errors: " + "\n".join(errs)
print("UI BULGE (LADO CURVO) OK")
