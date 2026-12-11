"""UI test (v0.10.39): a shape's OWN size Cota (e.g. a rectangle's height, measured between two of its
OWN nodes) must survive editing a SEPARATE Cota that only measures its distance to something else (a
nearby cut line). Client's report (with screenshots): a rectangle (a crease/flap) had a "30 mm" height
Cota and a "10 mm" gap-to-wall Cota; editing the gap to 15mm also silently shrank the height to 25mm --
only the rectangle's near edge moved, stretching it, instead of the whole rectangle sliding over.
Client: "si pongo una cota de tamaño para una figura, debe mantenerse aunque cambie la cota de
distancia."
Root cause: setDimDist()'s line-to-line branch (v0.10.37) moved only the touched edge's own two
corners (plus anything welded to them) -- correct for a line, but wrong for a small closed shape like
a rectangle, whose OTHER edge needs to move too to keep its own size intact.
Fix: rigidShapeHits() -- a plain 4-point rectangle or a genuine circle (closedShapeInfo) now moves as
a whole (every one of its own vertices) when ANY of its nodes/edges gets dragged by a Cota or a
relation; the box's own big multi-vertex main outline deliberately does NOT get this treatment (that
would be far worse) -- see rigidShapeHits()'s own comment for why.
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

    # A standalone cut LINE (the "wall") and a separate closed 4-point RECTANGLE (the "flap"/crease
    # outline) 40mm tall, both clear of the box template and within the fitted visible world range.
    pg.evaluate("""
      push();
      ST.box.paths.push({ g: 'cut', closed: false, pts: [[520, 300], [650, 300]] });
      ST.box.paths.push({ g: 'crease', closed: true, pts: [[520, 400], [620, 400], [620, 440], [520, 440]] });
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    line_i = pg.evaluate("ST.box.paths.length - 2")
    rect_i = pg.evaluate("ST.box.paths.length - 1")

    # --- place the rectangle's OWN size Cota: top-left corner to bottom-left corner (its height) ---
    top_c = to_client(520, 440)
    bot_c = to_client(520, 400)
    pg.click('[data-tool="dim"]')
    pg.mouse.click(top_c[0], top_c[1]); pg.wait_for_timeout(60)
    pg.mouse.click(bot_c[0], bot_c[1]); pg.wait_for_timeout(100)
    size_di = pg.evaluate("ST.box.dims.length - 1")
    size_dim0 = pg.evaluate(f"ST.box.dims[{size_di}]")
    L_size0 = math.hypot(size_dim0["b"][0] - size_dim0["a"][0], size_dim0["b"][1] - size_dim0["a"][1])
    print("rectangle's own size Cota:", size_dim0, "=", L_size0, "mm")
    assert abs(L_size0 - 40) < 0.5

    # --- place the gap-to-wall Cota: cut line's interior -> rectangle's near edge interior ---
    p1 = to_client(585, 300); p2 = to_client(570, 400)
    pg.click('[data-tool="dim"]')
    pg.mouse.click(p1[0], p1[1]); pg.wait_for_timeout(60)
    pg.mouse.click(p2[0], p2[1]); pg.wait_for_timeout(100)
    gap_di = pg.evaluate("ST.box.dims.length - 1")
    gap_dim0 = pg.evaluate(f"ST.box.dims[{gap_di}]")
    L_gap0 = math.hypot(gap_dim0["b"][0] - gap_dim0["a"][0], gap_dim0["b"][1] - gap_dim0["a"][1])
    print("gap-to-wall Cota:", gap_dim0, "=", L_gap0, "mm")
    assert abs(L_gap0 - 100) < 0.5

    # --- edit ONLY the gap-to-wall Cota -- the rectangle's HEIGHT must stay exactly 40mm ---
    mid = [(gap_dim0["a"][0] + gap_dim0["b"][0]) / 2, (gap_dim0["a"][1] + gap_dim0["b"][1]) / 2]
    ms = to_client(mid[0], mid[1])
    pg.click('[data-tool="dim"]')
    pg.mouse.click(ms[0], ms[1]); pg.wait_for_timeout(100)
    assert pg.evaluate("ST.ed.selDim") == gap_di
    pg.fill("#edmL", "150"); pg.dispatch_event("#edmL", "change")
    pg.wait_for_timeout(150)

    rect1 = pg.evaluate(f"ST.box.paths[{rect_i}].pts")
    size_dim1 = pg.evaluate(f"ST.box.dims[{size_di}]")
    gap_dim1 = pg.evaluate(f"ST.box.dims[{gap_di}]")
    print("after editing the gap to 150mm -- rectangle:", rect1, "size Cota:", size_dim1, "gap Cota:", gap_dim1)

    L_size1 = math.hypot(size_dim1["b"][0] - size_dim1["a"][0], size_dim1["b"][1] - size_dim1["a"][1])
    assert abs(L_size1 - 40) < 0.5, f"the rectangle's OWN height Cota must stay 40mm, got {L_size1}"
    ys = sorted(set(round(q[1], 2) for q in rect1))
    assert len(ys) == 2 and abs(ys[1] - ys[0] - 40) < 0.5, f"the rectangle must have slid as a whole (still 40mm tall), got y's: {ys}"
    L_gap1 = math.hypot(gap_dim1["b"][0] - gap_dim1["a"][0], gap_dim1["b"][1] - gap_dim1["a"][1])
    assert abs(L_gap1 - 150) < 0.5, f"the gap Cota should now read 150mm, got {L_gap1}"

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
