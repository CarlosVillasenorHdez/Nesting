"""UI test (v0.10.42): a dedicated "Redondear esquina" (fillet) tool.
Client's report: trying to round a box corner the manual way (draw a circle near it, eyeball it
tangent to both edges, then Recortar/Trim the corner off) was "muy dificil" -- there's no relation
that links a circle to a LINE for exact tangency -- and when the circle fell even slightly short of
really touching the edge, Trim correctly refused with "No se encontro un cruce en esa linea para
recortar", which read as a bug but was really the workaround failing from imprecision.
This adds a one-step tool instead: click the corner, type a radius, and it computes and inserts the
exact tangent arc itself (standard CAD fillet math), replacing the sharp vertex -- no manual circle,
no tangency-by-eye, no separate trim.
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
      ST.box.paths.push({ g: 'crease', closed: true, pts: [[520, 400], [620, 400], [620, 440], [520, 440]] });
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    rect_i = pg.evaluate("ST.box.paths.length - 1")
    npts_before = pg.evaluate(f"ST.box.paths[{rect_i}].pts.length")

    # --- round off the (620,400) corner with a 10mm radius ---
    pg.click('[data-tool="fillet"]')
    c = to_client(620, 400)
    pg.mouse.click(c[0], c[1]); pg.wait_for_timeout(100)
    pg.wait_for_selector("#efR")
    pg.fill("#efR", "10")
    pg.click("#efApply"); pg.wait_for_timeout(150)

    pts = pg.evaluate(f"ST.box.paths[{rect_i}].pts")
    npts_after = len(pts)
    print(f"points before/after: {npts_before} -> {npts_after}")
    print("rectangle points after fillet:", pts)
    assert npts_after > npts_before, "the corner should have been replaced by several arc points"

    # the two edges leading into the rounded corner must now stop 10mm short of the old (620,400)
    # vertex -- i.e. there should be points at (620,410) and (610,400) (tangent points), and NO point
    # left exactly at the old sharp corner (620,400)
    has_tangent_a = any(abs(q[0] - 620) < 0.5 and abs(q[1] - 410) < 0.5 for q in pts)
    has_tangent_b = any(abs(q[0] - 610) < 0.5 and abs(q[1] - 400) < 0.5 for q in pts)
    has_old_corner = any(abs(q[0] - 620) < 0.5 and abs(q[1] - 400) < 0.5 for q in pts)
    assert has_tangent_a, f"expected a tangent point near (620,410), got {pts}"
    assert has_tangent_b, f"expected a tangent point near (610,400), got {pts}"
    assert not has_old_corner, f"the old sharp corner (620,400) should be gone, got {pts}"

    # the arc points themselves should all sit (very close to) exactly 10mm from the arc's centre,
    # which for this corner is at (610,410)
    arc_pts = [q for q in pts if 609 < q[0] < 621 and 399 < q[1] < 411]
    assert len(arc_pts) >= 2, f"expected several arc sample points, got {arc_pts}"
    for q in pts:
        if (abs(q[0] - 620) < 0.5 and abs(q[1] - 410) < 0.5) or (abs(q[0] - 610) < 0.5 and abs(q[1] - 400) < 0.5):
            continue
        if 609 < q[0] < 621.5 and 399 < q[1] < 411.5:
            d = math.hypot(q[0] - 610, q[1] - 410)
            assert abs(d - 10) < 0.3, f"arc point {q} is {d}mm from the centre, expected 10mm"

    # --- radius too large for the corner: should toast and NOT modify the shape ---
    pg.evaluate("""
      push();
      ST.box.paths.push({ g: 'crease', closed: true, pts: [[560, 330], [590, 330], [590, 360], [560, 360]] });
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    small_i = pg.evaluate("ST.box.paths.length - 1")
    n_small_before = pg.evaluate(f"ST.box.paths[{small_i}].pts.length")
    c2 = to_client(590, 330)
    pg.click('[data-tool="fillet"]')
    pg.mouse.click(c2[0], c2[1]); pg.wait_for_timeout(100)
    pg.wait_for_selector("#efR")
    pg.fill("#efR", "9999")
    pg.click("#efApply"); pg.wait_for_timeout(150)
    n_small_after = pg.evaluate(f"ST.box.paths[{small_i}].pts.length")
    print(f"too-large-radius attempt: points before/after {n_small_before} -> {n_small_after}")
    assert n_small_after == n_small_before, "an oversized radius must be refused, not silently applied"

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
