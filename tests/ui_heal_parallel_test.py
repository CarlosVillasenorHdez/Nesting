"""'Dieline not found' answered more than once in a row (restart or another instance): the request must still recover."""
import os, subprocess, time
from playwright.sync_api import sync_playwright
BASE=os.environ.get("BASE","http://localhost:8765")
def restart():
    subprocess.run('pkill -f "[u]vicorn app.main"; sleep 1; (NESTBOX_DATA=/tmp/nbdata nohup python -m uvicorn app.main:app --port 8765 >/tmp/uv.log 2>&1 &); sleep 4',shell=True)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1500,"height":900}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(800)
    pg.set_input_files("#file","tests/samples/rte.dxf"); pg.wait_for_selector(".dcard"); pg.wait_for_timeout(3500)   # let the snapshot be stored
    did=pg.evaluate("state.designs[0].die.id")
    # an instance that does not know the dieline answers 404 twice in a row (restart / serverless), then it is there
    n={"c":0}
    def fake(route):
        if n["c"]<2:
            n["c"]+=1; route.fulfill(status=404,content_type="application/json",body='{"detail":"Dieline not found (the server may have restarted). Upload the file again."}')
        else: route.continue_()
    pg.route("**/api/dielines/*/snapshot",fake)
    res=pg.evaluate("async id => (await fetch('/api/dielines/'+id+'/snapshot')).status",did)
    assert res==200, res
    assert n["c"]==2
    assert not errs, errs
    print("UI HEAL PARALLEL OK"); b.close()
