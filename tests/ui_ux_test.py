"""UX layer: autosave/resume, dims, PDF, sheet comparison, catalogue extras, shortcuts."""
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    pg = b.new_page(viewport={"width":1400,"height":900}); errs=[]
    pg.on("pageerror", lambda e: errs.append(str(e)))
    import os
    pg.goto(os.environ.get("URL","http://localhost:8765") + "/?modules=all"); pg.evaluate("localStorage.clear()"); pg.reload(); pg.wait_for_timeout(800)
    pg.evaluate("pickTile('design')"); pg.wait_for_selector("#dDims"); pg.wait_for_timeout(1500)
    print("coach:", pg.is_visible("#coach"), "hints:", pg.inner_text("#dWarn")[:80].replace("\n"," | "))
    pg.screenshot(path="/tmp/s3d/ux1.png")
    pg.click("#coachOk"); pg.fill("[data-p=glue]","6"); pg.wait_for_timeout(1500); print("warn:", pg.inner_text("#dWarn")[:120].replace("\n"," | "))
    pg.click("#dOut button[data-o='1']"); pg.wait_for_timeout(300); pg.screenshot(path="/tmp/s3d/ux2.png")
    pg.wait_for_timeout(2000); print("draft:", pg.evaluate("!!localStorage.getItem('nestbox.draft')"), pg.inner_text("#autoSave"))
    with pg.expect_download() as d: pg.click("#dPdf")
    print("pdf:", d.value.suggested_filename)
    pg.click("#dCmp"); pg.wait_for_selector("#cRun"); pg.fill(".cs[data-i='0'][data-k='2']","1.9"); pg.fill(".cs[data-i='1'][data-k='2']","2.5"); pg.click("#cRun"); pg.wait_for_selector(".cmptbl tr.best", timeout=60000); pg.wait_for_timeout(300)
    pg.screenshot(path="/tmp/s3d/ux3.png"); print("best:", pg.inner_text(".cmptbl tr.best")[:80])
    pg.keyboard.press("Escape")
    # resume from draft after reload
    pg.reload(); pg.wait_for_timeout(800); print("resume btn:", pg.is_visible("#hResume") if pg.query_selector("#hResume") else "none")
    pg.evaluate("localStorage.setItem('nestbox2.skiphome','1')")
    pg.evaluate("pickTile('design')"); pg.wait_for_timeout(2000); print("restored:", pg.evaluate("ST.box && ST.box.params.glue"))
    pg.keyboard.press("?"); pg.wait_for_timeout(200); print("keys modal:", pg.is_visible("#mKeys")); pg.keyboard.press("Escape")
    pg.evaluate("openCatalog()"); pg.wait_for_timeout(2500); print("iso:", pg.locator(".ccard .iso").count()); pg.screenshot(path="/tmp/s3d/ux4.png")
    assert not errs, errs
print("UX OK")
