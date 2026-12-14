"""UI test (v0.10.42): the "📏 Cota" one-click button (added in v0.10.41) must dimension the whole
VISIBLE line, not just the one physical segment under the click.
Client's report: "funciono correctamente lo de las cotas y rectangulos, aunque no correctamente lo de
seleccionar una linea y que automaticamente aparezca la cota de esa linea completa, solo aparece una
linea de cota a un punto en el aire." What looks like one straight line on screen is often several
small segments under the hood (a crossing or a weld point can split it invisibly, with no kink) --
clicking one of those sub-segments and pressing "Cota" dimensioned just that one piece, stopping short
at the internal split point instead of the line's real, visible end -- which is exactly what "a
dimension to a point in the air" describes.
Fix: visualLineExtent() walks outward from the clicked segment through collinear neighbours (in both
directions) to find the line's true visual extent, and the "Cota" button now uses that instead of the
single clicked segment.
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

    # a single straight 150mm line CROSSED by two unrelated short lines -- autoIntersect() splits the
    # long line into collinear sub-segments at each crossing (to support Recortar/Trim there), and
    # unlike an accidental duplicate point, that split is never re-merged by weldCollinear -- so what
    # still LOOKS like one uninterrupted straight line is really 3 segments under the hood, same as a
    # weld point would leave behind.
    pg.evaluate("""
      push();
      ST.box.paths.push({ g: 'cut', closed: false, pts: [[520, 300], [670, 300]] });
      ST.box.paths.push({ g: 'cut', closed: false, pts: [[560, 280], [560, 320]] });
      ST.box.paths.push({ g: 'cut', closed: false, pts: [[600, 280], [600, 320]] });
      weldCollinear(); autoIntersect(); solveConstraints(); syncSoon(); render();
    """)
    line_i = pg.evaluate("ST.box.paths.findIndex(p => p.pts.some(q => q[1]===300 && q[0]===520))")
    pts0 = pg.evaluate(f"ST.box.paths[{line_i}].pts")
    print("line points (should now be split into sub-segments by the two crossings, no visible kink):", pts0)
    assert len(pts0) >= 4, f"expected autoIntersect to have split the line at both crossings, got {pts0}"

    # click on the MIDDLE sub-segment (not either visible end) and select it
    pg.click('[data-tool="move"]')
    mid_c = to_client(580, 300)
    pg.mouse.click(mid_c[0], mid_c[1]); pg.wait_for_timeout(100)
    assert pg.evaluate("E.seg !== null"), "a sub-segment of the line should be selected"
    seg_len = pg.evaluate("segInfo().L")
    print("the clicked sub-segment's OWN length (should be much less than the full 150mm line):", seg_len)
    assert seg_len < 100, "sanity check: the click should have landed on a short sub-segment, not the whole line"

    pg.wait_for_selector("#esDim")
    pg.click("#esDim"); pg.wait_for_timeout(100)

    ndims = pg.evaluate("ST.box.dims.length")
    assert ndims == 1, f"expected exactly one dimension, got {ndims}"
    dim0 = pg.evaluate("ST.box.dims[0]")
    print("dimension placed by the one-click button:", dim0)
    L = math.hypot(dim0["b"][0] - dim0["a"][0], dim0["b"][1] - dim0["a"][1])
    assert abs(L - 150) < 0.5, f"expected the FULL 150mm visible line to be dimensioned, got {L}mm (a dimension to a point in the air is exactly this bug: it would read ~{40} or ~{70}mm, one sub-segment's own length)"
    # and its two ends should be the line's real, visible endpoints -- not an internal split point
    ends = {tuple(dim0["a"]), tuple(dim0["b"])}
    assert ends == {(520.0, 300.0), (670.0, 300.0)}, f"expected the dimension's ends at the line's real endpoints (520,300)/(670,300), got {ends}"

    real_errs = [e for e in errs if "Failed to load resource" not in e or "404" not in e]
    print("console/page errors:", errs); assert not real_errs, real_errs
    print("OK")
    b.close()
