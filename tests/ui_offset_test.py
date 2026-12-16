"""UI test: a new "Desfase" (offset) tool for the OLD editor (static/studio.js).
Client's report: drawing a line parallel to a cut that bends at a corner meant placing every node
by hand and dimensioning EACH straight stretch to the same distance separately via Cota -- "sumamente
dificil", wanting "un flujo de trabajo mas sencillo". This adds a one-click offset: click any line,
the tool walks the WHOLE connected run of same-role open lines through it (stopping at a branch or a
dead end), type one distance, and a new, exactly parallel line (corners properly mitered, not two
disconnected parallel stretches) is added alongside it. Closed shapes (a whole rectangle/outline) are
offset as a whole in one click too, same as "Cambiar tipo" already treats closed vs. open.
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
    # Start from a blank sheet -- the stock box template's own cut/crease lines sit in roughly the
    # same coordinate range as anything convenient to place by hand, and autoIntersect() correctly
    # (if confusingly, for a test that doesn't care about them) splits a brand-new offset line
    # wherever it happens to cross one of THOSE, not just the geometry this test is about.
    pg.evaluate("push(); ST.box.paths = [];")

    def to_client(wx_, wy_):
        return pg.evaluate(f"""(() => {{ const el = document.querySelector('#view'); const r = el.getBoundingClientRect(); const w = el.clientWidth||r.width; const k = (w? r.width/w:1)||1; return [sx({wx_})*k + r.left, sy({wy_})*k + r.top]; }})()""")

    def load_path(pts, role="cut", closed=False):
        pg.evaluate(f"""
          push();
          ST.box.paths.push({{ g: {role!r}, closed: {str(closed).lower()}, pts: {pts} }});
          syncSoon(); render();
        """)
        return pg.evaluate("ST.box.paths.length - 1")

    def pt_infline_dist(pt, a, b):
        # perpendicular distance to the INFINITE line through a,b (not clamped to the segment) --
        # a miter vertex at a corner is exactly `dist` from each original line's own direction, but
        # its perpendicular foot usually falls past that original segment's own endpoint.
        ax, ay = a; bx, by = b; px, py = pt
        dx, dy = bx - ax, by - ay
        L = math.hypot(dx, dy)
        return abs((px - ax) * dy - (py - ay) * dx) / L

    # ---- 1. a bent 3-segment chain (a "staircase", like the user's corner) offsets as ONE run,
    #         with every new vertex exactly `dist` away from its own original segment ----
    A, Bp, C, D = [500, 50], [500, 90], [540, 90], [540, 130]
    piA = load_path([A, Bp], "cut"); piB = load_path([Bp, C], "cut"); piC = load_path([C, D], "cut")
    pg.click('[data-tool="offset"]')
    mid = to_client(520, 90)  # a point ON the middle segment (Bp-C)
    pg.mouse.click(mid[0], mid[1]); pg.wait_for_timeout(100)
    pg.wait_for_selector("#eoD")
    pg.fill("#eoD", "5")
    n_before = len(pg.evaluate("ST.box.paths"))
    pg.click("#eoApply"); pg.wait_for_timeout(150)
    n_after = len(pg.evaluate("ST.box.paths"))
    assert n_after == n_before + 1, f"offset should ADD one new path, not touch the originals: {n_before} -> {n_after}"
    # originals untouched
    assert pg.evaluate(f"ST.box.paths[{piA}].pts") == [A, Bp], "original segment A-B must be untouched"
    assert pg.evaluate(f"ST.box.paths[{piB}].pts") == [Bp, C], "original segment B-C must be untouched"
    assert pg.evaluate(f"ST.box.paths[{piC}].pts") == [C, D], "original segment C-D must be untouched"
    new_pts = pg.evaluate(f"ST.box.paths[{n_after - 1}].pts")
    print("offset result:", new_pts)
    assert len(new_pts) == 4, f"3 segments in, 3 segments (4 points) out, got {new_pts}"
    # every new vertex sits exactly 5mm from BOTH of its neighbouring original segments
    segs = [(A, Bp), (Bp, C), (C, D)]
    for i in range(3):
        a2, b2 = new_pts[i], new_pts[i + 1]
        for t in (0.0, 1.0):
            pt = [a2[j] + t * (b2[j] - a2[j]) for j in range(2)]
            d = pt_infline_dist(pt, *segs[i])
            assert abs(d - 5) < 0.2, f"offset segment {i} endpoint {pt} is {d}mm from its original {segs[i]}, expected 5"
    print("1. bent 3-segment chain offsets as one run, exact 5mm miter at every corner -- OK")

    # ---- 2. the walk stops at a BRANCH: a 4th same-role segment sharing node B with the chain
    #         must NOT be swept in just because it touches the same point ----
    pg.evaluate("push(); ST.box.paths = [];")  # fresh sheet -- test 1's own offset result is still lying around otherwise, and genuinely (if confusingly for this test) crosses the diagonal branch below
    piA = load_path([A, Bp], "cut"); piB = load_path([Bp, C], "cut"); piC = load_path([C, D], "cut")
    E_ = [460, 60]  # a diagonal, so it's not collinear with either arm already meeting at Bp
    piBranch = load_path([Bp, E_], "cut")  # shares Bp with piB, making Bp a 3-way junction
    pg.click('[data-tool="offset"]')
    midC = to_client(540, 110)  # a point on segment C-D
    pg.mouse.click(midC[0], midC[1]); pg.wait_for_timeout(100)
    pg.wait_for_selector("#eoD")
    pg.fill("#eoD", "3")
    n_before2 = len(pg.evaluate("ST.box.paths"))
    pg.click("#eoApply"); pg.wait_for_timeout(150)
    new_pts2 = pg.evaluate(f"ST.box.paths[{len(pg.evaluate('ST.box.paths')) - 1}].pts")
    print("offset result starting from the far side of a branch:", new_pts2)
    assert len(new_pts2) == 3, f"must stop at the Bp branch (only B-C, C-D), got {len(new_pts2)} points: {new_pts2}"
    assert pg.evaluate(f"ST.box.paths[{piBranch}].pts") == [Bp, E_], "the branch segment itself must stay untouched"
    print("2. offset correctly stops at a branch node instead of guessing past it -- OK")

    # ---- 3. a CLOSED shape (e.g. a rectangle) offsets as a WHOLE outline in one click, same
    #         "closed = whole shape" convention already used by Cambiar tipo/Borrar ----
    pg.evaluate("push(); ST.box.paths = [];")  # fresh sheet again
    rect = [[250, 50], [330, 50], [330, 110], [250, 110]]
    ri = load_path(rect, "cut", closed=True)
    pg.click('[data-tool="offset"]')
    midTop = to_client(290, 50)
    pg.mouse.click(midTop[0], midTop[1]); pg.wait_for_timeout(100)
    pg.wait_for_selector("#eoD")
    pg.fill("#eoD", "4")
    pg.check("#eoInward")  # ask explicitly for the shrink direction, so this also checks the checkbox itself
    pg.click("#eoApply"); pg.wait_for_timeout(150)
    closed_new = pg.evaluate(f"ST.box.paths[{len(pg.evaluate('ST.box.paths')) - 1}]")
    print("closed-shape offset result:", closed_new)
    assert closed_new["closed"], "offsetting a closed shape must produce a closed shape"
    xs = sorted(set(round(q[0], 1) for q in closed_new["pts"]))
    ys = sorted(set(round(q[1], 1) for q in closed_new["pts"]))
    assert len(xs) == 2 and len(ys) == 2, f"expected an axis-aligned rectangle back, got {closed_new['pts']}"
    w = xs[1] - xs[0]; h = ys[1] - ys[0]
    assert abs(w - (80 - 8)) < 0.2 and abs(h - (60 - 8)) < 0.2, f"'Hacia adentro' by 4mm a side should shrink each dimension by 8mm, got {w}x{h}"
    print("3. closed shape offsets as a whole outline, 'Hacia adentro' shrinks it as expected -- OK")

    # ---- 4. a near-duplicate vertex (a hair's-width apart, the kind a tessellated circle can end
    #         up with after a few autoIntersect/weldCollinear passes) must not block the whole
    #         offset -- it should just be dropped, not reported as "a segment would collapse" ----
    pg.evaluate("push(); ST.box.paths = [];")
    pi4 = pg.evaluate("""(() => {
      push();
      const pts = circlePts(100, 100, 40);
      pts.splice(10, 0, [pts[10][0] + 0.0001, pts[10][1] + 0.0001]);
      ST.box.paths.push({ g: 'cut', closed: true, pts });
      syncSoon(); render();
      return ST.box.paths.length - 1;
    })()""")
    pg.click('[data-tool="offset"]')
    midCirc = to_client(100, 140)  # bottom of the circle, r=40 so (100,60) to (100,140) is the rim
    pg.mouse.click(midCirc[0], midCirc[1]); pg.wait_for_timeout(100)
    pg.wait_for_selector("#eoD")
    pg.fill("#eoD", "5")
    pg.click("#eoApply"); pg.wait_for_timeout(150)
    paths_after = pg.evaluate("ST.box.paths")
    assert len(paths_after) == 2, f"a near-duplicate vertex must be silently dropped, not block the offset -- got {len(paths_after)} paths: {paths_after}"
    assert paths_after[1]["closed"] and len(paths_after[1]["pts"]) == 64, f"offsetting a 64-gon circle (minus its dup point) should yield a clean 64-point closed shape, got {paths_after[1]}"
    print("4. a stray near-duplicate vertex on a closed shape is dropped instead of blocking the offset -- OK")

    b.close()

assert not errs, "console/page errors: " + "\n".join(errs)
print("UI OFFSET (DESFASE) OK")
