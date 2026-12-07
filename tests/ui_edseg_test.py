"""UI: vector editor — the view is kept while editing; a whole line can be dragged and its length changed from its dimension."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765")
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 900})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.add_init_script("localStorage.clear()"); pg.goto(BASE + "/?modules=all"); pg.wait_for_selector("#home .htile")
    pg.click('.htile[data-k="design"]'); pg.wait_for_selector("#dsgn [data-p=L]"); pg.wait_for_function("state.designs.length===1 && state.tab==='die'"); pg.wait_for_timeout(800)
    pg.click("#edOn"); pg.wait_for_selector("#edRole"); pg.click("#zin"); pg.click("#zin"); pg.wait_for_timeout(300)
    # a vertical segment that is on screen
    seg = pg.evaluate("""(()=>{const o=[];ST.box.paths.forEach((p,pi)=>{if(p.g!=='cut')return;for(let i=0;i<p.pts.length-1;i++){const a=p.pts[i],b=p.pts[i+1];
      if(Math.abs(a[0]-b[0])<0.05&&Math.abs(a[1]-b[1])>8){const x=sx(a[0]),y=(sy(a[1])+sy(b[1]))/2;if(x>420&&x<1200&&y>140&&y<760)o.push({pi,i,x,y,L:Math.abs(a[1]-b[1]),x0:a[0]})}}});return o[0]||null})()""")
    assert seg, "no visible vertical segment"; print("segment", seg)
    box = pg.locator("#view").bounding_box(); v0 = pg.evaluate("JSON.stringify(V())")
    pg.click('[data-tool="move"]'); x = box["x"] + seg["x"]; y = box["y"] + seg["y"]
    pg.mouse.click(x, y); pg.wait_for_selector("#esL"); pg.wait_for_timeout(300); pg.screenshot(path="/tmp/ed_sel.png"); L0 = float(pg.input_value("#esL")); print("length shown", L0); assert abs(L0 - seg["L"]) < 0.05
    # drag the whole line sideways
    pg.mouse.move(x, y); pg.mouse.down(); pg.mouse.move(x + 60, y + 25, steps=6); pg.mouse.up(); pg.wait_for_timeout(1500)
    x1 = pg.evaluate(f"ST.box.paths[{seg['pi']}].pts[{seg['i']}][0]"); print("moved x", seg["x0"], "->", x1); assert x1 > seg["x0"] + 3, "line did not move"
    assert pg.evaluate("JSON.stringify(V())") == v0, ("view changed", v0, pg.evaluate("JSON.stringify(V())"))
    # CAD dimensions: live Δ shown, distance to the neighbouring parallel lines, editable
    assert pg.evaluate("!!E.lastMove"), "the last displacement must be shown"
    ids = [i for i in ("esDn", "esDp") if pg.evaluate(f"!!document.getElementById('{i}')")]; print("distance fields", ids); assert ids, "no distance to a parallel line"
    assert pg.evaluate("document.querySelectorAll('#ovl polygon').length") >= 2, "dimension arrows are drawn"
    did = ids[0]; d0 = float(pg.input_value("#" + did)); xa = pg.evaluate(f"ST.box.paths[{seg['pi']}].pts[{seg['i']}][0]")
    pg.fill("#" + did, str(round(d0 + 5, 2))); pg.dispatch_event("#" + did, "change"); pg.wait_for_timeout(1500)
    xb = pg.evaluate(f"ST.box.paths[{seg['pi']}].pts[{seg['i']}][0]"); print("dist", d0, "->", d0 + 5, "x", xa, "->", xb)
    assert abs(abs(xb - xa) - 5) < 0.06, "line did not move by the typed distance change"
    # change its length
    pg.fill("#esL", str(round(L0 - 6.7, 2))); pg.dispatch_event("#esL", "change"); pg.wait_for_timeout(1500)
    s = pg.evaluate(f"(()=>{{const p=ST.box.paths[{seg['pi']}];return Math.hypot(p.pts[{seg['i']}][0]-p.pts[{seg['i']}+1][0],p.pts[{seg['i']}][1]-p.pts[{seg['i']}+1][1])}})()")
    print("new length", s); assert abs(s - (L0 - 6.7)) < 0.06
    assert pg.evaluate("JSON.stringify(V())") == v0, "view reset after editing a length"
    pg.keyboard.press("Control+z"); pg.wait_for_timeout(500)
    assert not errs, errs; print("UI EDSEG OK")
