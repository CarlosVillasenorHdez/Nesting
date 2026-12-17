"""UI/3D: the "Solapa de pegado: Interna/Externa" control (static/fold3d.js's glueSide option)
relies on solveLayers() finding which real wall the folded glue flap ends up parallel to, by
comparing each candidate wall's plane normal to the glue flap's own normal (both computed by
slab()). slab() used to derive a panel's normal from just two arbitrary polygon edges
(edges[0] and edges[floor(n/3)]), which is degenerate (gives [0,0,0] or a bogus direction) for
many ordinary rectangular dieline panels -- not every panel's point list is a clean 4-corner
rectangle (extra/collinear vertices from crease-extension math are common), so picking an
arbitrary pair of edges can land on two that are parallel. When that happened, the glue-wall
match (W) was never found, opt.glueSide's "in" vs "out" choice silently had no effect, and the
glue flap could be left at whatever its default stacking offset was -- which is exactly what a
user reported as "the glue flap renders outside the box, everything else is inside". Fixed by
computing the normal with Newell's method (sums over every edge), which is robust regardless of
vertex count or collinear points.
"""
from playwright.sync_api import sync_playwright
BASE = "http://localhost:8720"
errs = []
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width": 1500, "height": 950})
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
    pg.add_init_script("localStorage.clear()")
    pg.goto(BASE + "/?modules=all"); pg.wait_for_selector("#home .htile")
    pg.click('.htile[data-k="design"]'); pg.wait_for_selector("#dsgn [data-p=L]")
    pg.wait_for_function("state.designs.length===1 && state.tab==='die'")
    # tuck-end box, L=200 W=50 H=250 -- a real multi-panel dieline (not a synthetic hand-built
    # polygon), the kind that exposed the degenerate-normal bug in practice
    pg.select_option("#dTpl", "tuck_end")
    pg.fill("[data-p=L]", "200"); pg.fill("[data-p=W]", "50"); pg.fill("[data-p=H]", "250")
    pg.wait_for_timeout(900)
    pg.wait_for_function("state.designs[0].fold && state.designs[0].fold.panels && state.designs[0].fold.panels.length > 0", timeout=10000)

    pg.click("#tab3d"); pg.wait_for_timeout(800)
    pg.click("#p3End"); pg.wait_for_timeout(1000)

    # ---- the glue flap's wall-match must be found, for both "in" and "out" ----
    pg.evaluate("Fold3D.setOptions({glueSide:'in'})"); pg.wait_for_timeout(400)
    gin = pg.evaluate("Fold3D.glueInfo()")
    assert gin and gin["ok"], f"glueSide 'in' should find a matching wall and succeed, got {gin}"

    pg.evaluate("Fold3D.setOptions({glueSide:'out'})"); pg.wait_for_timeout(400)
    gout = pg.evaluate("Fold3D.glueInfo()")
    assert gout and gout["ok"], f"glueSide 'out' should find a matching wall and succeed, got {gout}"

    # "in" and "out" must land on genuinely different stacking offsets -- otherwise the control
    # is a no-op (exactly the bug: W stayed null, so the chosen side never had any effect)
    assert gin["d"] != gout["d"], f"'in' and 'out' picked the same offset ({gin['d']}) -- the glue side control had no effect"
    print("glueSide 'in':", gin)
    print("glueSide 'out':", gout)

    # ---- every real wall panel must end up with a well-formed (non-degenerate) normal ----
    norms = pg.evaluate("""() => {
      const {groups, THREE} = Fold3D.dbg(); const M = Fold3D.model();
      return M.panels.filter(p => p.hinge).map(p => {
        const n = new THREE.Vector3(0,0,1).applyQuaternion(groups[p.id].getWorldQuaternion(new THREE.Quaternion()));
        return {role: p.role, len: Math.hypot(n.x, n.y, n.z)};
      });
    }""")
    bad = [n for n in norms if abs(n["len"] - 1) > 1e-3]
    assert not bad, f"every folded panel should have a unit-length normal, got degenerate ones: {bad}"

    assert not errs, f"console/page errors: {errs}"
    print("UI GLUE SIDE (3D normal / in-out) OK")
    b.close()
