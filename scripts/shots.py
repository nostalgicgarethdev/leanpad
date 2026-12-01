import sys, asyncio
from playwright.async_api import async_playwright
BASE = sys.argv[1]; OUT = sys.argv[2]
PAGES = [('home', '/'), ('coin', '/coin/6hb3pGtqzjTij6ZnxKUGPe73nCD7kqzC1TFvsRWepump'), ('launch', '/launch'), ('how', '/how'), ('lean', '/lean')]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        for tag, vp, full in [('d', {'width': 1440, 'height': 900}, True), ('m', {'width': 390, 'height': 844}, True)]:
            ctx = await b.new_context(viewport=vp, device_scale_factor=2 if tag == 'm' else 1)
            pg = await ctx.new_page()
            for name, path in PAGES:
                await pg.goto(BASE + path, wait_until='networkidle', timeout=60000)
                await pg.wait_for_timeout(1500)
                await pg.screenshot(path=f'{OUT}/{name}-{tag}.png', full_page=full)
                await pg.screenshot(path=f'{OUT}/{name}-{tag}-fold.png')
            await ctx.close()
        await b.close()
asyncio.run(main())
