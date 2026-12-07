"""UI: separate sheets per design — every sheet is drawn with its own dieline (no foreign geometry / shadows)."""
import os
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); S = os.path.join(os.path.dirname(__file__), "samples")
A = os.path.join(S, "rte.dxf"); B = os.path.join(S, "pacdora_like.pdf")
CHK = """()=>{const L=state.layout,NS='http://www.w3.org/2000/svg',sv=document.createElementNS(NS,'svg');document.body.appendChild(sv);
const bb=d=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',d);sv.appendChild(p);const b=p.getBBox();sv.removeChild(p);return b};
const raw=state.designs.map(d=>bb(d.die.groups.filter(g=>['cut','bleed'].includes(g.role)).map(g=>g.d).join(' ')));let w=0;
L.placements.forEach(p=>{const r=raw[p.design],c=Math.cos(p.rot*Math.PI/180),s=Math.sin(p.rot*Math.PI/180);
const q=[[r.x,r.y],[r.x+r.width,r.y],[r.x,r.y+r.height],[r.x+r.width,r.y+r.height]].map(([x,y])=>[c*x-s*y+p.tx,s*x+c*y+p.ty]);
w=Math.max(w,Math.abs(Math.min(...q.map(a=>a[0]))-p.bbox[0]),Math.abs(Math.max(...q.map(a=>a[0]))-p.bbox[2]))});sv.remove();
return {w, des:[...new Set(L.placements.map(p=>p.design))], outl:L.outlines.map(o=>!!o), uses:[...new Set([...document.querySelectorAll('#world g[data-i] use')].map(u=>u.getAttribute('href')))]}}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 950})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear(); localStorage.setItem('nestbox.sep','1')"); pg.reload(); pg.wait_for_timeout(600)
    pg.set_input_files("#file", A); pg.wait_for_selector(".dcard"); pg.set_input_files("#file", B); pg.wait_for_function("state.designs.length==2")
    pg.select_option("#effort", "fast"); pg.click("#go"); pg.wait_for_selector("[data-sep]", timeout=120000); pg.wait_for_timeout(500)
    for k in (0, 1, 0):
        pg.click(f'[data-sep="{k}"]'); pg.wait_for_timeout(500); r = pg.evaluate(CHK); print(k, r)
        assert r["w"] < 0.05 and r["des"] == [k] and r["outl"][k] and not r["outl"][1 - k] and r["uses"] == [f"#d{k}"], r
    assert not errs, errs; print("UI SEP OK")
