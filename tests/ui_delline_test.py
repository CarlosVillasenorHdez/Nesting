import os
from playwright.sync_api import sync_playwright
BASE=os.environ.get("BASE","http://localhost:8765")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1500,"height":900}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(800)
    pg.set_input_files("#file","tests/samples/rte.dxf"); pg.wait_for_selector(".dcard")
    n0=pg.locator("tr[data-k]").count(); assert n0>=2, n0
    roles=pg.evaluate("state.designs[0].die.groups.map(g=>g.role)")
    k=pg.evaluate("state.designs[0].die.groups.find(g=>g.role!=='cut').key")
    row=pg.locator(f'tr[data-k="{k}"]'); row.hover(); row.locator("[data-del]").click()
    assert pg.locator("tr[data-k]").count()==n0-1
    assert pg.evaluate("state.designs[0].die.groups.filter(g=>g.removed).length")==1
    assert pg.is_visible("[data-restore]")
    # survives a reload of the session
    pg.wait_for_timeout(2500); pg.reload(); pg.wait_for_timeout(3000)
    assert pg.locator("tr[data-k]").count()==n0-1, pg.locator("tr[data-k]").count()
    # the nesting still works without it and the exports ignore it
    pg.select_option("#effort","fast"); pg.click("#go"); pg.wait_for_selector("#results .kpi",timeout=90000)
    pg.click("[data-restore]"); assert pg.locator("tr[data-k]").count()==n0
    assert not errs, errs
    print("UI DELLINE OK"); b.close()
