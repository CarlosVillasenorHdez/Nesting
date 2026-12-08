import os, json
from playwright.sync_api import sync_playwright
BASE=os.environ.get("BASE","http://localhost:8765")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1500,"height":950}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(800)
    pg.set_input_files("#file","tests/samples/rte.dxf"); pg.wait_for_selector(".dcard")
    pg.select_option("#effort","fast"); pg.click("#go"); pg.wait_for_selector("#results .kpi",timeout=90000)
    pg.click("#btnCnc"); pg.wait_for_selector("#pkSave")
    pg.fill("#pk_from","Diseñador Demo"); pg.fill("#pk_notes","MDF 3 mm, cortar a 900 mm/min")
    with pg.expect_download() as d: pg.click("#pkSave")
    path="/tmp/demo.nestbox"; d.value.save_as(path)
    pk=json.load(open(path)); assert pk["format"]=="nestbox-pack" and pk["hash"] and len(pk["job"]["parts"])>=2
    # manufacturer: clean browser, no layout, no dieline
    pg2=b.new_page(viewport={"width":1500,"height":950}); pg2.on("pageerror",lambda e:errs.append(str(e)))
    pg2.goto(BASE); pg2.evaluate("localStorage.clear()"); pg2.reload(); pg2.wait_for_timeout(800)
    pg2.click("#btnCnc"); pg2.wait_for_selector("#cnLoad")
    pg2.set_input_files("#cnFile",path); pg2.wait_for_function("CNC.segs.length>10",timeout=20000)
    txt=pg2.inner_text("#pkIn"); assert "Diseñador Demo" in txt and pk["hash"] in txt and "✓" in txt, txt
    assert any(k in pg2.inner_text("#cnInfo") for k in ("TU perfil","YOUR machine"))
    pg2.fill("#cn_bed_w","2000"); pg2.fill("#cn_bed_h","2000"); pg2.click("#cnGen"); pg2.wait_for_timeout(1500)
    assert pg2.inner_text("#cnChecks").strip()
    assert pg2.evaluate("CNC.gcode.includes('DIE BOARD')")          # the designer's mode travels with the package
    # tampered hash is flagged, invalid file rejected
    pk["hash"]="AAAA-BBBB-CCCC"; json.dump(pk,open("/tmp/bad.nestbox","w"))
    pg2.set_input_files("#cnFile","/tmp/bad.nestbox"); pg2.wait_for_timeout(1500)
    assert "≠" in pg2.inner_text("#pkIn")
    open("/tmp/junk.nestbox","w").write('{"hello":1}'); pg2.set_input_files("#cnFile","/tmp/junk.nestbox"); pg2.wait_for_timeout(500)
    assert not errs, errs
    print("UI PACK OK"); b.close()
