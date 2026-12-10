"""Regression test (v0.10.33): weldCollinear() must PRESERVE a path's stable id when it merges two
collinear/touching lines into one -- otherwise any sketch relation (Paralelo, Perpendicular, etc.)
that pointed at either of the merged lines silently loses its target the next time anything triggers
an ordinary auto-weld pass, even though the line itself never really moved. This is a direct,
deterministic repro (construct the exact merge scenario and call weldCollinear() straight from the
console) rather than an end-to-end UI simulation, since the bug is purely in that one function.
Server: uvicorn app.main:app --port 8720"""
import os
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

    # find an existing open (non-closed) straight template segment to extend collinearly, exactly the
    # scenario that broke: a relation pointing at a piece of the box's own geometry, which later gets
    # absorbed into a bigger path by the ordinary auto-weld pass.
    result = pg.evaluate("""
      (() => {
        let target = null;
        for (let pi = 0; pi < ST.box.paths.length; pi++) {
          const p = ST.box.paths[pi];
          if (p.closed) continue;
          for (let i = 0; i + 1 < p.pts.length; i++) {
            const A = p.pts[i], B = p.pts[i+1];
            const L = Math.hypot(B[0]-A[0], B[1]-A[1]);
            if (L > 15 && Math.abs(A[1]-B[1]) < 0.01) { target = { pi, A, B }; break; }
          }
          if (target) break;
        }
        if (!target) return { ok: false, reason: 'no suitable template segment found' };
        ensurePathIds();
        const p0 = ST.box.paths[target.pi];
        const origId = p0.id;
        const nBefore = ST.box.paths.length;
        // an extension line, same role, collinear, touching the segment's far endpoint -- exactly what
        // weldCollinear looks for (same "g", touching endpoints, collinear with the adjoining segment)
        const farPt = [target.B[0] + 40, target.B[1]];
        const ext = { g: p0.g, closed: false, pts: [target.B.slice(), farPt.slice()] };
        ST.box.paths.push(ext);
        weldCollinear();
        const nAfter = ST.box.paths.length;
        // find the merged path unambiguously: it must contain BOTH the original segment's start point
        // AND the extension's brand-new far endpoint (a coordinate no other template path touches)
        const merged = ST.box.paths.find(p =>
          p.pts.some(q => Math.hypot(q[0]-target.A[0], q[1]-target.A[1]) < 0.1) &&
          p.pts.some(q => Math.hypot(q[0]-farPt[0], q[1]-farPt[1]) < 0.1));
        return {
          ok: true, origId, nBefore, nAfter,
          mergedId: merged ? merged.id : null,
          mergedFound: !!merged,
        };
      })()
    """)
    print("weld-id-preservation result:", result)
    assert result["ok"], result.get("reason")
    # we pushed one extra path then welded it away again, so the count nets back to where it started
    assert result["nAfter"] == result["nBefore"], "the extension should have welded INTO the template path, netting back to the original path count"
    assert result["mergedFound"], "a single path containing both the original segment's start and the extension's far endpoint should exist after welding"
    assert result["mergedId"] == result["origId"], (
        "weldCollinear() must preserve the original path's stable id when merging -- otherwise any "
        "relation pointing at this line is silently orphaned the next time an edit triggers a weld"
    )

    print("console/page errors:", errs); assert not errs
    print("OK")
    b.close()
