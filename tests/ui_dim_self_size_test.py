"""UI test (v0.10.40): editing a rectangle's OWN size Cota (between two of its own corners, e.g. its
height) must stretch that one edge -- not rigid-whole-shape-translate the rectangle (which would leave
the measured size UNCHANGED while sliding the whole shape and disturbing any OTHER Cota anchored to
it). Client's report: after v0.10.39 made a 4-point rectangle move as a rigid whole when its distance-
to-a-wall Cota is edited (correct, and tested in ui_dim_rigid_shape_test.py), editing the rectangle's
OWN height Cota instead ALSO rigid-translated it -- so the height never actually changed, and the
separate gap-to-wall Cota moved "sin que la tocaras".
Root cause: setDimDist()'s generic node-to-node fallback branch now expands "b" to the whole rigid
shape (rigidShapeHits) unconditionally. When "a" (the dimension's own fixed/anchor corner) is ALSO one
of that shape's own corners, expanding "b" ends up including "a" too, so both ends shift together and
the measured distance between them never changes.
Fix: when "a" and "b" are both literal corners of the SAME 4-point rectangle, stretch it the old way
instead -- move "b"'s corner plus its *other* neighbour (not the one shared with "a"), leaving the far
edge (through "a") untouched. Same fix applied to the line-to-line (edge-interior) branch via a new
"plain" mode on moveLineByTracked/linkedMovableHits.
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

    # --- the rectangle's OWN height Cota: click the NEAR corner (520,400, the one closest to the
    #     wall) FIRST -- so it's the anchor ("a", stays put) -- then the FAR corner (520,440) second
    #     ("b", the one that moves on edit), same as a user who grabs the wall-side edge as their
    #     reference and stretches the rectangle away from it ---
    near_c = to_client(520, 400); far_c = to_client(520, 440)
    pg.click('[data-tool="dim"]')
    pg.mouse.click(near_c[0], near_c[1]); pg.wait_for_timeout(60)
    pg.mouse.click(far_c[0], far_c[1]); pg.wait_for_timeout(100)
    size_di = pg.evaluate("ST.box.dims.length - 1")

    # --- the gap-to-wall Cota: cut line's interior -> rectangle's near edge interior ---
    p1 = to_client(585, 300); p2 = to_client(570, 400)
    pg.click('[data-tool="dim"]')
    pg.mouse.click(p1[0], p1[1]); pg.wait_for_timeout(60)
    pg.mouse.click(p2[0], p2[1]); pg.wait_for_timeout(100)
    gap_di = pg.evaluate("ST.box.dims.length - 1")
    gap0 = pg.evaluate(f"ST.box.dims[{gap_di}]")
    L_gap0 = math.hypot(gap0["b"][0] - gap0["a"][0], gap0["b"][1] - gap0["a"][1])
    assert abs(L_gap0 - 100) < 0.5

    rect0 = pg.evaluate(f"ST.box.paths[{rect_i}].pts")
    print("rectangle before:", rect0, "gap Cota:", L_gap0)

    # --- edit ONLY the height Cota (40 -> 30mm): the gap-to-wall Cota must NOT change, because the
    #     near edge (y=400, closest to the wall) must stay put -- only the FAR edge (y=440) moves ---
    size_dim0 = pg.evaluate(f"ST.box.dims[{size_di}]")
    # a self-length Cota (both ends on the same rectangle's own corners) now gets an automatic
    # default offset (v0.10.41) so it doesn't land right on top of the edge -- click where it's
    # actually drawn, not the raw a/b midpoint, to select it.
    mid = pg.evaluate(f"(() => {{ const {{A,B}} = dimOffsetLine(ST.box.dims[{size_di}]); return [(A[0]+B[0])/2, (A[1]+B[1])/2]; }})()")
    ms = to_client(mid[0], mid[1])
    pg.click('[data-tool="dim"]')
    pg.mouse.click(ms[0], ms[1]); pg.wait_for_timeout(100)
    assert pg.evaluate("ST.ed.selDim") == size_di
    pg.fill("#edmL", "30"); pg.dispatch_event("#edmL", "change")
    pg.wait_for_timeout(150)

    rect1 = pg.evaluate(f"ST.box.paths[{rect_i}].pts")
    gap1 = pg.evaluate(f"ST.box.dims[{gap_di}]")
    size1 = pg.evaluate(f"ST.box.dims[{size_di}]")
    L_gap1 = math.hypot(gap1["b"][0] - gap1["a"][0], gap1["b"][1] - gap1["a"][1])
    L_size1 = math.hypot(size1["b"][0] - size1["a"][0], size1["b"][1] - size1["a"][1])
    print("after editing height to 30mm -- rectangle:", rect1, "gap Cota:", L_gap1, "size Cota:", L_size1)

    assert abs(L_size1 - 30) < 0.5, f"the height Cota must now read 30mm, got {L_size1}"
    assert abs(L_gap1 - 100) < 0.5, f"the UNTOUCHED gap-to-wall Cota must stay 100mm, got {L_gap1}"
    near_after = [q for q in rect1 if abs(q[1] - 400) < 0.5]
    far_after = [q for q in rect1 if abs(q[1] - 430) < 0.5]   # far edge moved from 440 to 440-10=430
    assert len(near_after) == 2, f"the near edge (closest to the wall) must stay at y=400, got {rect1}"
    assert len(far_after) == 2, f"the far edge must have moved to y=430 (440-10), got {rect1}"

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
