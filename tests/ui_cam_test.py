import os
from playwright.sync_api import sync_playwright
BASE=os.environ.get("BASE","http://localhost:8765")
BAD="G21 G90\nG0 X10 Y10\nG1 Z-2 F500\nG1 X900 Y10\nG0 X0 Y0 Z-2\n"
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox"])
    pg=b.new_page(viewport={"width":1500,"height":950}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(800)
    # reviewer mode without layout
    pg.click("#btnCnc"); pg.wait_for_selector("#cnLoad"); assert pg.is_disabled("#cnGen")
    pg.set_input_files("#cnFile",{"name":"ajeno.nc","mimeType":"text/plain","buffer":BAD.encode()})
    pg.wait_for_function("CNC.segs.length>0")
    txt=pg.inner_text("#cnChecks"); assert ("Spindle" in txt or "Husillo" in txt) and ("Rapid" in txt or "rápidos" in txt), txt
    assert pg.evaluate("cnLint(CNC.P).filter(c=>c.status=='fail').length")>=3
    pg.click("#cnClose")
    # generate from layout
    pg.set_input_files("#file","tests/samples/rte.dxf"); pg.wait_for_selector(".dcard")
    pg.select_option("#effort","fast"); pg.click("#go"); pg.wait_for_selector("#results .kpi",timeout=90000)
    pg.click("#xPdf"); pg.click("#xpCnc"); pg.wait_for_selector("#cnGen:not([disabled])")
    pg.select_option("#cn_preset","card"); assert pg.input_value("#cn_machine")=="laser"
    pg.fill("#cn_bed_w","2000"); pg.fill("#cn_bed_h","2000"); pg.click("#cnGen")
    pg.wait_for_function("CNC.segs.length>10",timeout=20000)
    assert pg.input_value("#cn_mode")=="die"                     # carton nesting -> die board by default
    assert "M4" in pg.evaluate("CNC.gcode") and "DIE BOARD" in pg.evaluate("CNC.gcode")
    assert any(k in pg.inner_text("#cnKpis").upper() for k in ("BRIDGES","PUENTES"))
    pg.click('#cnModeSeg [data-m="parts"]'); pg.click("#cnGen"); pg.wait_for_function("!CNC.gcode.includes('DIE BOARD')&&CNC.segs.length>10",timeout=20000)
    pg.click("#cnPlay"); pg.wait_for_timeout(600); assert pg.evaluate("CNC.T")>0
    pg.click("#cnPlay"); pg.click("#cnRestart"); assert pg.evaluate("CNC.T")==0
    with pg.expect_download() as d: pg.click("#cnDl")
    assert d.value.suggested_filename.endswith(".nc")
    assert not errs, errs
    print("UI CAM OK"); b.close()
