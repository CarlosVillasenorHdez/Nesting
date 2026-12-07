"""UI: a design with NO original file (as if it came from the catalogue/designer) survives a server restart with wiped caches:
the browser snapshot is pushed back under the same id and nesting works without re-uploading anything."""
import os, shutil, subprocess, time, urllib.request
from playwright.sync_api import sync_playwright
BASE = os.environ.get("BASE", "http://localhost:8765"); ND = os.environ.get("NESTBOX_DATA", "/tmp/nbdata"); S = os.path.join(os.path.dirname(__file__), "samples")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
def restart():
    subprocess.run(["pkill", "-f", "uvicorn app.main"]); time.sleep(1)
    for d in ("dielines", "layouts"): shutil.rmtree(os.path.join(ND, "cache", d), ignore_errors=True)
    subprocess.Popen(["python", "-m", "uvicorn", "app.main:app", "--port", BASE.rsplit(":", 1)[1]], cwd=ROOT, env=dict(os.environ, NESTBOX_DATA=ND, PYTHONPATH=ROOT), stdout=open("/tmp/srv3.log", "w"), stderr=subprocess.STDOUT)
    for _ in range(40):
        try: urllib.request.urlopen(BASE + "/api/health"); return
        except Exception: time.sleep(0.5)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"]); pg = b.new_page(viewport={"width": 1500, "height": 950})
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear(); indexedDB.deleteDatabase('nestbox')"); pg.reload(); pg.wait_for_timeout(500)
    pg.set_input_files("#file", os.path.join(S, "rte.dxf")); pg.wait_for_selector(".dcard"); pg.wait_for_timeout(2500)
    pg.evaluate("window.NB_FILES={}"); idb = pg.evaluate("new Promise(r=>{const q=indexedDB.open('nestbox');q.onsuccess=()=>{const s=q.result.transaction('files','readwrite').objectStore('files');s.openCursor().onsuccess=e=>{const c=e.target.result;if(c){if(!String(c.key).startsWith('snap:'))c.delete();c.continue()}else r(true)}}})")
    print("original files removed; snapshots kept")
    did = pg.evaluate("state.designs[0].die.id")
    restart()
    assert urllib.request.urlopen(BASE + "/api/health")
    pg.select_option("#effort", "fast"); pg.click("#go"); pg.wait_for_selector("#results .kpi", timeout=90000)
    assert pg.evaluate("state.designs[0].die.id") == did and pg.evaluate("state.layout && state.layout.placements.length") > 0
    print("nested after restart, same id, up =", pg.evaluate("state.layout.placements.length"))
    # reload page after another wipe: session restored from the snapshot
    restart(); pg.reload(); pg.wait_for_selector(".dcard", timeout=20000); pg.wait_for_timeout(1500)
    assert pg.evaluate("state.designs.length") == 1 and "no se pudo" not in pg.inner_text("#toast").lower()
    print("errors", errs); assert not errs
print("UI RESTORE OK")
