# Renders the 3D mark at 1024x1024 via /render in headless Chrome (SwiftShader WebGL).
import sys, asyncio
from playwright.async_api import async_playwright
BASE = sys.argv[1]
JOBS = [('brand/v2/mark-3d-light.png', 'f7f5fb'), ('brand/v2/mark-3d-dark.png', '17132b'), ('public/mark-3d.png', '')]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        pg = await b.new_page(viewport={'width': 1024, 'height': 1024})
        for out, bg in JOBS:
            await pg.goto(f'{BASE}/render' + (f'?bg={bg}' if bg else ''), wait_until='networkidle')
            await pg.wait_for_selector('.mark3d[data-ready="1"]', timeout=60000)
            await pg.wait_for_timeout(500)
            await pg.locator('.mark3d').screenshot(path=out, omit_background=not bg)
            print('ok', out)
        await b.close()
asyncio.run(main())
