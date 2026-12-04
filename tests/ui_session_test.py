"""UI: the session survives a page reload, a server restart and even a wiped server cache (files kept in IndexedDB)."""
import os, shutil, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); ND = os.environ.get("NESTBOX_DATA", "/tmp/nbdata")
S = os.path.join(os.path.dirname(__file__), "samples"); A = os.path.join(S, "rte.dxf"); B = os.path.join(S, "pacdora_like.pdf")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def restart(wipe):
    subprocess.run(["pkill", "-f", "uvicorn app.main"]); time.sleep(1)
    if wipe:
        for d in ("dielines", "layouts"): shutil.rmtree(os.path.join(ND, "cache", d), ignore_errors=True)
    env = dict(os.environ, NESTBOX_DATA=ND, PYTHONPATH=ROOT)
    subprocess.Popen(["python", "-m", "uvicorn", "app.main:app", "--port", BASE.rsplit(":", 1)[1]], cwd=ROOT, env=env, stdout=open("/tmp/srv2.log", "w"), stderr=subprocess.STDOUT)
    for _ in range(40):
        try: urllib.request.urlopen(BASE + "/api/health"); return
        except Exception: time.sleep(0.5)
    raise SystemExit("server did not start")


def nest(pg):
    pg.evaluate("document.querySelector('#results').innerHTML=''"); pg.select_option("#effort", "fast"); pg.click("#go")
    pg.wait_for_selector("#results .kpi", timeout=90000); pg.wait_for_timeout(300)
    return pg.evaluate("state.layout.stats.designs.map(d=>d.count)")


CHK = """()=>{const L=state.layout,NS='http://www.w3.org/2000/svg',sv=document.createElementNS(NS,'svg');document.body.appendChild(sv);
const bb=d=>{const p=document.createElementNS(NS,'path');p.setAttribute('d',d);sv.appendChild(p);const b=p.getBBox();sv.removeChild(p);return b};
const raw=state.designs.map(d=>bb(d.die.groups.filter(g=>['cut','bleed'].includes(g.role)).map(g=>g.d).join(' ')));let w=0;
L.placements.forEach(p=>{const r=raw[p.design],c=Math.cos(p.rot*Math.PI/180),s=Math.sin(p.rot*Math.PI/180);
const q=[[r.x,r.y],[r.x+r.width,r.y],[r.x,r.y+r.height],[r.x+r.width,r.y+r.height]].map(([x,y])=>[c*x-s*y+p.tx,s*x+c*y+p.ty]);
w=Math.max(w,Math.abs(Math.min(...q.map(a=>a[0]))-p.bbox[0]),Math.abs(Math.min(...q.map(a=>a[1]))-p.bbox[1]),Math.abs(Math.max(...q.map(a=>a[0]))-p.bbox[2]),Math.abs(Math.max(...q.map(a=>a[1]))-p.bbox[3]))});sv.remove();return w}"""

with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 950})
    errs = []; bad = []
    pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("response", lambda r: bad.append((r.status, r.url)) if r.status >= 400 and "/api/dielines/" not in r.url else None)
    pg.goto(BASE); pg.evaluate("localStorage.clear(); indexedDB.deleteDatabase('nestbox')"); pg.reload(); pg.wait_for_timeout(600)
    pg.set_input_files("#file", A); pg.wait_for_selector(".dcard"); pg.set_input_files("#file", B); pg.wait_for_function("state.designs.length==2")
    pg.select_option(".dcard:nth-child(2) [data-unit]", "cm"); pg.wait_for_timeout(500); pg.select_option(".dcard:nth-child(2) [data-unit]", "pt"); pg.wait_for_timeout(500)
    pg.evaluate("state.designs[0].quantity=500; state.designs[1].rot_mode='flip'; state.designs[1].carton_grain='y'")
    u0 = pg.evaluate("state.designs.map(d=>d.die.unit)"); base = nest(pg); assert pg.evaluate(CHK) < 0.05, "drawing differs from the server geometry"
    pg.wait_for_timeout(2500)   # let the session be saved
    print("1. built:", u0, base)

    pg.reload(); pg.wait_for_function("state.designs.length==2", timeout=20000)
    assert pg.evaluate("state.designs.map(d=>d.die.unit)") == u0 and pg.evaluate("state.designs[0].quantity") == 500 and pg.evaluate("state.designs[1].rot_mode") == "flip"
    assert nest(pg) == base and pg.evaluate(CHK) < 0.05; print("2. reload restored OK")

    restart(False); pg.wait_for_timeout(500); assert nest(pg) == base; print("3. server restart OK")

    pg.wait_for_timeout(2500); restart(True); pg.reload(); pg.wait_for_function("state.designs.length==2", timeout=30000)
    assert pg.evaluate("state.designs.map(d=>d.die.unit)") == u0
    assert nest(pg) == base and pg.evaluate(CHK) < 0.05; print("4. wiped server cache: rebuilt from stored files OK")

    # lost while the page is open (no reload): the request is repeated after healing
    restart(True); assert nest(pg) == base and pg.evaluate(CHK) < 0.05; print("5. lost with the page open OK")
    # layouts survive a restart so the exports keep working
    lid = pg.evaluate("state.layout.layout_id"); restart(False)
    r = urllib.request.urlopen(BASE + f"/api/layouts/{lid}/export/csv"); assert r.status == 200; print("6. layout export after restart OK")
    bad2 = [x for x in bad if x[0] != 404]; assert not errs and not bad2, (errs, bad2); print("UI SESSION OK")
