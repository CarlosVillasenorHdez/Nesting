import asyncio, sys
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=["--no-sandbox"])
        pg = await b.new_page(viewport={"width":1500,"height":900})
        errs=[]; pg.on("pageerror", lambda e: errs.append(str(e))); pg.on("console", lambda m: m.type=="error" and errs.append(m.text))
        await pg.goto("http://localhost:8765/")
        await pg.screenshot(path="out/ui_0_empty.png")
        await pg.set_input_files("#file", sys.argv[1])
        await pg.wait_for_selector("#dieinfo", state="visible")
        await pg.select_option("#effort","fast")
        await pg.fill("#bar","8")
        await pg.screenshot(path="out/ui_1_loaded.png")
        await pg.click("#go")
        await pg.wait_for_function("document.querySelectorAll('#stats .stat').length>0", timeout=120000)
        await pg.screenshot(path="out/ui_2_nested.png")
        print("stats:", await pg.inner_text("#stats"))
        # change param -> stale badge; switch language; save profile
        await pg.fill("#gap","4"); print("stale visible:", await pg.is_visible("#stale"))
        await pg.click("button[data-lang=es]"); await pg.fill("#profname","Prensa B2"); await pg.click("#profsave")
        print("profiles:", await pg.eval_on_selector_all("#profsel option","o=>o.map(x=>x.textContent)"))
        await pg.screenshot(path="out/ui_3_es.png")
        # export link
        print("pdf href:", await pg.get_attribute("#x_pdf","href"))
        print("js errors:", errs)
        await b.close()
asyncio.run(main())
