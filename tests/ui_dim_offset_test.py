"""UI test (v0.10.41): two more client requests about Cotas (dimensions):
1) "cuando pongo una cota en la linea, debo seleccionar cada nodo de la linea ... si selecciono la
   linea automaticamente me deberia poder dejar poner la cota de esa linea" -- a new "Cota" button in
   the segment (Linea) edit panel places a length dimension for the already-selected line in one
   click, instead of switching tools and clicking each endpoint by hand.
2) "me esta poniendo la linea de cota sobre la misma linea, deberia poder ser como en solidworks de
   que puedo ponerla arriba o abajo, o a los lados" -- a Cota can now be dragged off to either side
   (an "offset"), with thin witness/extension lines drawn back to the real points; a brand-new
   self-length dimension also gets a sensible non-zero default offset automatically, instead of
   landing right on top of the line it measures.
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
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    line_i = pg.evaluate("ST.box.paths.length - 1")

    # --- #1: select the line in Nodos, then one-click "Cota" to dimension it ---
    pg.click('[data-tool="move"]')
    mid_c = to_client(585, 300)
    pg.mouse.click(mid_c[0], mid_c[1]); pg.wait_for_timeout(100)
    assert pg.evaluate("E.seg !== null"), "the line should be selected"
    pg.wait_for_selector("#esDim")
    pg.click("#esDim"); pg.wait_for_timeout(100)

    ndims = pg.evaluate("ST.box.dims.length")
    assert ndims == 1, f"expected exactly one dimension, got {ndims}"
    dim0 = pg.evaluate("ST.box.dims[0]")
    print("dim created from the panel button:", dim0)
    L = math.hypot(dim0["b"][0] - dim0["a"][0], dim0["b"][1] - dim0["a"][1])
    assert abs(L - 130) < 0.5, f"expected a 130mm dimension (the line's own length), got {L}"
    # --- #2: a self-length dimension should NOT land right on top of the line (nonzero default offset) ---
    assert abs(dim0.get("offset") or 0) > 0.5, f"a brand-new self-length Cota should get a nonzero default offset, got {dim0.get('offset')}"

    # --- dragging the placed dimension changes its offset further ---
    off_before = dim0["offset"]
    dim_mid_world = [(dim0["a"][0] + dim0["b"][0]) / 2, dim0["a"][1] + off_before]   # roughly where it's drawn (perp to a horizontal line is +/- y)
    dc = to_client(dim_mid_world[0], dim_mid_world[1])
    pg.mouse.move(dc[0], dc[1]); pg.mouse.down()
    pg.mouse.move(dc[0], dc[1] - 40, steps=5)   # drag further away (screen px; coarse, just needs to move the offset)
    pg.mouse.up(); pg.wait_for_timeout(150)
    dim1 = pg.evaluate("ST.box.dims[0]")
    print("dim after dragging it further away:", dim1)
    assert dim1["offset"] != off_before, f"dragging the dimension should change its offset, still {dim1['offset']}"
    # the measured length itself must be untouched by dragging the dimension's own placement
    L1 = math.hypot(dim1["b"][0] - dim1["a"][0], dim1["b"][1] - dim1["a"][1])
    assert abs(L1 - 130) < 0.5, f"dragging the dimension's placement must not change the measured length, got {L1}"

    # --- an ordinary (non-self-length) dimension still defaults to offset 0 / on-the-line, unchanged ---
    pg.evaluate("""
      push();
      ST.box.paths.push({ g: 'crease', closed: true, pts: [[520, 400], [620, 400], [620, 440], [520, 440]] });
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    p1 = to_client(585, 300); p2 = to_client(570, 400)
    pg.click('[data-tool="dim"]')
    pg.mouse.click(p1[0], p1[1]); pg.wait_for_timeout(60)
    pg.mouse.click(p2[0], p2[1]); pg.wait_for_timeout(100)
    gap_di = pg.evaluate("ST.box.dims.length - 1")
    gap0 = pg.evaluate(f"ST.box.dims[{gap_di}]")
    print("ordinary gap dimension:", gap0)
    assert not gap0.get("offset"), f"an ordinary (not self-length) dimension should default to offset 0, got {gap0.get('offset')}"

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
