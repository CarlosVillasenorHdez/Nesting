import os
from playwright.sync_api import sync_playwright
BASE=os.environ.get("BASE","http://localhost:8765")
with sync_playwright() as p:
    b=p.chromium.launch(executable_path="/usr/bin/google-chrome",args=["--no-sandbox","--use-gl=swiftshader","--enable-unsafe-swiftshader"])
    pg=b.new_page(viewport={"width":1500,"height":900}); errs=[]; pg.on("pageerror",lambda e:errs.append(str(e)))
    pg.goto(BASE); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(800)
    pg.set_input_files("#file","tests/samples/rte.dxf"); pg.wait_for_selector(".dcard")
    pg.select_option("#effort","fast"); pg.fill("#gap","0.89"); pg.click("#go"); pg.wait_for_selector("#results .kpi",timeout=90000)
    pg.click("#btnCnc"); pg.wait_for_selector("#cnGen"); pg.click('#cnModeSeg [data-m="parts"]'); pg.click('#cnMachSeg [data-m="router"]'); pg.fill("#cn_bed_w","1000"); pg.fill("#cn_bed_h","1000"); pg.click("#cnGen"); pg.wait_for_function("CNC.segs.length>10",timeout=20000)
    # 2D zoom / pan / fit
    s0=pg.evaluate("cnView.s"); pg.click("#cnZin"); s1=pg.evaluate("cnView.s"); assert s1>s0*1.2, (s0,s1)
    pg.click("#cnZfit"); s2=pg.evaluate("cnView.s"); assert abs(s2-s0)<0.03*s0, (s0,s1,s2)
    box=pg.locator("#cnCv").bounding_box(); pg.mouse.move(box["x"]+300,box["y"]+200); pg.mouse.wheel(0,-300); pg.wait_for_timeout(200); assert pg.evaluate("cnView.s")>s0*1.1
    ox=pg.evaluate("cnView.ox"); pg.mouse.down(); pg.mouse.move(box["x"]+360,box["y"]+230); pg.mouse.up(); assert pg.evaluate("cnView.ox")!=ox
    # 3D
    pg.click('#cnViewSeg [data-v="3d"]'); pg.wait_for_function("CNC.m3",timeout=20000); pg.wait_for_timeout(800)
    assert pg.evaluate("document.querySelector('#cn3d canvas')!==null")
    pg.evaluate("CNC.T=CNC.total*0.4; cnRedraw(false)"); pg.click("#cnZin"); pg.click("#cnZfit")
    # the gap check offers the fix; the bit selector drives the diameter
    pg.click('#cnViewSeg [data-v="2d"]')
    assert pg.is_visible("[data-fixgap]")
    pg.select_option("#cn_tool_sel","6.35"); assert pg.input_value("#cn_tool_dia")=="6.35"
    pg.select_option("#cn_tool_sel","3.175")
    pg.click("[data-fixgap]"); pg.wait_for_function("document.querySelector('#mCnc.on')&&CNC.server&&CNC.server.some(c=>c.id=='gap'&&c.status=='ok')",timeout=150000)
    assert float(pg.input_value("#gap"))>=3.3
    assert not errs, errs
    print("UI CNC VIEW OK"); b.close()
