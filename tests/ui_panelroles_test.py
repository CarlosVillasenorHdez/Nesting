"""UI: a closed Corte loop (e.g. a circle) fully inside a panel, touching no crease, must NOT show
up as its own panel in the 2D "Suaje" panel overlay (it's an auto-detected window/opening, folded
into a hole of its containing panel) -- and clicking any OTHER real panel opens a role menu letting
the user correct what that panel is (not just the glue flap, as before)."""
import os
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
    pg.fill("[data-p=L]", "200"); pg.fill("[data-p=H]", "250"); pg.wait_for_timeout(900)

    # ---- baseline: how many real fold panels does the stock template have, before any circle ----
    pg.wait_for_function("state.designs[0].fold && state.designs[0].fold.panels && state.designs[0].fold.panels.length > 0", timeout=10000)
    n_before = pg.evaluate("state.designs[0].fold.panels.length")
    assert n_before >= 2, f"expected at least 2 real panels on the stock template, got {n_before}"
    print("baseline panel count (stock template):", n_before)

    # ---- draw an isolated circle, fully inside one panel, touching no crease ----
    pg.click("#edOn"); pg.wait_for_selector("#edRole")
    # P6/"root" (the first body panel, area 50000 = 200x250) is centred at (115, 190.457) -- a
    # 25mm-radius circle there sits safely inside it, clear of every cut/crease line
    pg.evaluate("push(); ST.box.paths.push({g:'cut', closed:true, pts: circlePts(115, 190.457, 25)}); autoIntersect(); syncSoon(); render();")
    pg.evaluate("endEdit()"); pg.wait_for_timeout(300)
    assert pg.evaluate("!E.on"), "should have left edit mode"

    # ---- the circle must NOT become its own panel: panel count must stay the same, with exactly
    #      one panel now carrying it as a hole ----
    pg.evaluate("state.designs[0].foldKey=''")
    pg.wait_for_function(f"state.designs[0].fold && state.designs[0].fold.panels && state.designs[0].fold.panels.length === {n_before} && state.designs[0].fold.panels.some(p => p.holes && p.holes.length)", timeout=10000)
    panels = pg.evaluate("state.designs[0].fold.panels")
    assert len(panels) == n_before, f"the circle must be folded into a hole, not added as a new panel -- expected {n_before}, got {len(panels)}"
    with_hole = [p for p in panels if p.get("holes")]
    assert len(with_hole) == 1 and len(with_hole[0]["holes"][0]) >= 60, f"exactly one panel should carry the circle as a hole, got {[len(p.get('holes') or []) for p in panels]}"
    print("1. isolated circle is folded into a hole, panel count unchanged -- OK")

    # ---- click a REAL panel (not the one area the circle sits in, to keep the hit-test simple:
    #      any panel whose centroid pip-tests cleanly) -- open the role menu, set it to "Polvo" ----
    target = next(p for p in panels if not p.get("holes"))
    pid = target["id"]
    pg.evaluate("state.tog.panels = true; render();")
    wx_, wy_ = target["centroid"]
    scr = pg.evaluate(f"(() => [sx({wx_}), sy({wy_})])()")
    r = pg.evaluate("(() => { const el = document.querySelector('#view'); const rc = el.getBoundingClientRect(); const w = el.clientWidth||rc.width; const k=(w?rc.width/w:1)||1; return [rc.left, rc.top, k]; })()")
    px, py = r[0] + scr[0] * r[2], r[1] + scr[1] * r[2]
    pg.mouse.click(px, py)
    pg.wait_for_selector("#roleMenu button[data-r='dust']", timeout=5000)
    pg.click("#roleMenu button[data-r='dust']")
    pg.wait_for_function(f"state.designs[0].fold.panels.find(p=>p.id==={pid}).role === 'dust'", timeout=10000)
    print("2. clicking a real panel opens a role menu, and 'Polvo' (dust) is applied -- OK")

    # ---- "Automático" clears the override back to the auto-detected role ----
    pg.mouse.click(px, py)
    pg.wait_for_selector("#roleMenu button[data-r='auto']", timeout=5000)
    pg.click("#roleMenu button[data-r='auto']")
    pg.wait_for_function(f"!('{pid}' in (state.designs[0].role_overrides||{{}})) && !({pid} in (state.designs[0].role_overrides||{{}}))", timeout=10000)
    print("3. 'Automático' clears the manual override -- OK")

    pg.screenshot(path="/tmp/ui_panelroles.png")
    b.close()

assert not errs, "console/page errors: " + "\n".join(errs)
print("UI PANEL ROLES / WINDOW OK")
