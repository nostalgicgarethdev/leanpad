# LeanPad v5: the glossy parody bottle rebuilt as a Crema-style halftone. The glass, liquid and glow are dots
# (big where the source is dark, small in the highlights); cap and label stay crisp vector on top.
# Writes the dot data the hero canvas animates, the label overlay, static renders, icons and the OG image.
import io, json, math, base64, cairosvg, numpy as np
from PIL import Image
src = open('scripts/logos-v4.py').read().split('# 1) full bottle logo')[0]
src = src.replace("OUT = '/workspace/deliverables/unclaimable/v4'", "OUT = '/workspace/deliverables/unclaimable/v5'")
g = {}; exec(src, g)
OUT, INK, PAPER, RED, OR2 = g['OUT'], g['INK'], g['PAPER'], g['RED'], g['OR2']
BOTTLE, defs, label = g['BOTTLE'], g['defs'], g['label']
# ---- 1. source raster: glossy bottle with no label/cap, so the dots only carry glass + liquid
g['label'] = lambda p: ''
body = g['bottle']('s', True).replace('<rect x="318" y="462" width="16" height="352" rx="8" fill="#ffffff" opacity=".35"/>', '')
raw = cairosvg.svg2png(bytestring=g['svg'](body).encode(), output_width=1000, output_height=1000)
im = np.asarray(Image.open(io.BytesIO(raw)).convert('RGBA')).astype(float) / 255
GAP = 9.5
def lum(c): return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
dots, pal = [], {}
def pi(hexc):
    if hexc not in pal: pal[hexc] = len(pal)
    return pal[hexc]
row = 0
y = GAP / 2
while y < 1000:
    off = (GAP / 2) * (row % 2)  # offset rows: a hex-ish screen reads finer than a square one
    x = GAP / 2 + off
    while x < 1000:
        x0, y0 = int(max(0, x - GAP / 2)), int(max(0, y - GAP / 2))
        cell = im[y0:int(y + GAP / 2), x0:int(x + GAP / 2)]
        a = cell[..., 3].mean() if cell.size else 0
        if 140 < y < 262 and 400 < x < 600: a = 0  # cap is drawn crisp
        if a > 0.35:
            c = (cell[..., :3] * cell[..., 3:4]).sum((0, 1)) / max(1e-6, cell[..., 3].sum())
            d = 1 - lum(c)  # darkness
            r = GAP * 0.5 * (0.1 + 1.12 * d ** 1.6) * min(1, a * 1.25)
            # dot colour: the source colour pushed a touch deeper so small dots still read
            k = 0.9
            col = '#%02x%02x%02x' % tuple(int(max(0, min(255, v * 255 * k))) for v in c)
            # quantise to keep the palette small
            q = tuple(int(round(int(col[i:i + 2], 16) / 12) * 12) for i in (1, 3, 5))
            col = '#%02x%02x%02x' % tuple(min(255, v) for v in q)
            if r > 0.7: dots.append([round(x, 1), round(y, 1), round(r, 2), pi(col), 1])
        else:
            # the glow: sparse lavender dots fading out from behind the bottle
            dx, dy = (x - 500) / 330, (y - 560) / 420
            gl = math.exp(-(dx * dx + dy * dy) * 1.6)
            r = GAP * 0.5 * 0.62 * gl ** 1.3
            if r > 0.75: dots.append([round(x, 1), round(y, 1), round(r, 2), pi('#b9a6ff' if gl < .55 else '#9d84f6'), 0])
        x += GAP
    y += GAP * 0.866; row += 1
palette = [k for k, _ in sorted(pal.items(), key=lambda kv: kv[1])]
json.dump({'gap': GAP, 'palette': palette, 'dots': dots}, open('public/bottle-dots.json', 'w'), separators=(',', ':'))
print('dots', len(dots), 'palette', len(palette))
# ---- 2. crisp overlay: faint outline, cap, neck ring, label (with a light dot screen on the swoosh)
ribs = ''.join(f'<rect x="{x}" y="150" width="4" height="98" rx="2" fill="#bebbcc" opacity=".55"/>' for x in range(418, 584, 13))
lab = label('o').replace('fill="url(#o_sw)"/>', 'fill="url(#o_sw)"/><path d="M318 470 L392 470 L392 682 Q396 728 452 730 Q590 736 702 728 L702 800 Q560 818 432 812 Q318 808 318 700 Z" fill="url(#o_sdots)"/>')
over = (defs('o').replace('</defs>', '<pattern id="o_sdots" width="9" height="7.8" patternUnits="userSpaceOnUse"><circle cx="2.2" cy="2" r="1.5" fill="#c94f06" opacity=".35"/><circle cx="6.7" cy="5.9" r="1.5" fill="#c94f06" opacity=".35"/></pattern></defs>')
        + f'<path d="{BOTTLE}" fill="none" stroke="#4b2fb8" stroke-opacity=".28" stroke-width="2.5"/><g clip-path="url(#obt)"><path d="M270 350 Q500 336 730 350" stroke="#b9a6ff" stroke-width="3.5" fill="none" opacity=".85"/></g>'
        + '<rect x="418" y="244" width="164" height="24" rx="6" fill="url(#ocap)" stroke="#bcb8cc" stroke-width="2"/>'
        + '<rect x="404" y="140" width="192" height="114" rx="14" fill="url(#ocap)" stroke="#bcb8cc" stroke-width="2"/>' + ribs
        + '<rect x="416" y="150" width="20" height="96" rx="10" fill="#ffffff" opacity=".7"/>'
        + lab + '<rect x="318" y="462" width="16" height="352" rx="8" fill="#ffffff" opacity=".35"/>')
open('public/bottle-label.svg', 'w').write(g['svg'](over))
# ---- 3. static renders (dots + overlay), used as the hero fallback and as deliverables
def dots_svg(scale=1.0, shift=(0, 0)):
    return ''.join(f'<circle cx="{d[0]*scale+shift[0]:.1f}" cy="{d[1]*scale+shift[1]:.1f}" r="{d[2]*scale:.2f}" fill="{palette[d[3]]}"/>' for d in dots)
def bottle_svg(bg=None, glow=True):
    ds = dots if glow else [d for d in dots if d[4]]
    c = ''.join(f'<circle cx="{d[0]}" cy="{d[1]}" r="{d[2]}" fill="{palette[d[3]]}"/>' for d in ds)
    return g['svg'](c + over, bg)
def png(s, path, w=1024, h=None): cairosvg.svg2png(bytestring=s.encode(), write_to=path, output_width=w, output_height=h or w)
png(bottle_svg(), f'{OUT}/bottle-dots-transparent-1024.png')
png(bottle_svg(PAPER), f'{OUT}/bottle-dots-light-1024.png')
png(bottle_svg(INK), f'{OUT}/bottle-dots-ink-1024.png')
png(bottle_svg(), 'public/bottle-dots.png', 1080)
open(f'{OUT}/bottle-dots.svg', 'w').write(bottle_svg())
# ---- 4. dot icon on a 100 grid: crisp cap, a bottle of violet dots, white label with the orange L
def icon(tile=True, dark=True):
    P = 'M41 23 L41 27 C41 31 24 32 24 39 L24 85 Q24 91 30 91 L70 91 Q76 91 76 85 L76 39 C76 32 59 31 59 27 L59 23 Z'
    out = [f'<rect width="100" height="100" rx="22" fill="{INK if dark else PAPER}"/>' if tile else '',
           f'<defs><clipPath id="ib"><path d="{P}"/></clipPath><linearGradient id="il" x1="0" x2="1"><stop offset="0" stop-color="#9a7bff"/><stop offset=".5" stop-color="#6d4ae0"/><stop offset="1" stop-color="#3e22a8"/></linearGradient></defs>',
           f'<path d="{P}" fill="#6d4ae0" opacity=".22"/><g clip-path="url(#ib)">']
    gp, row, y = 4.6, 0, 22.0
    while y < 94:
        x = 22 + (gp / 2) * (row % 2)
        while x < 79:
            u = (x - 24) / 52  # left-lit: smaller dots on the lit side, bigger in the shadow
            r = gp * 0.5 * (0.78 + 0.34 * u) if y > 30 else gp * 0.5 * 0.55
            col = '#8f6cff' if u < .35 else '#6d4ae0' if u < .75 else '#4b2fb8'
            out.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{min(gp*.56, r):.2f}" fill="{col}"/>')
            x += gp
        y += gp * .866; row += 1
    out.append('</g>')
    out.append('<rect x="38" y="10" width="24" height="13" rx="2.5" fill="#ffffff"/>')
    out.append('<rect x="29" y="46" width="42" height="38" rx="2" fill="#ffffff"/>')
    out.append(f'<path d="M33 49 L42 49 L42 68 Q43 73 48 73 Q58 73 67 69.5 L67 79 Q57 81.5 45 81 Q33 80.5 33 70 Z" fill="{OR2}"/>')
    out.append(f'<rect x="56" y="52" width="9" height="9" fill="{RED}"/>')
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{"".join(out)}</svg>'
for name, s in {'icon-dots-tile': icon(), 'icon-dots-transparent': icon(tile=False), 'icon-dots-light': icon(dark=False)}.items():
    open(f'{OUT}/{name}.svg', 'w').write(s); png(s, f'{OUT}/{name}-1024.png')
for sz in (512, 180, 64, 32, 16): png(icon(), f'{OUT}/icon-dots-{sz}.png', sz)
open('public/mark-bottle.svg', 'w').write(icon(tile=False))
open('public/mark-bottle-tile.svg', 'w').write(icon())
png(icon(), 'public/icon.png', 512); png(icon(), 'app/apple-icon.png', 180); png(icon(), 'app/icon-32.png', 32)
# ---- 5. OG / share image 1200x630
b64 = base64.b64encode(cairosvg.svg2png(bytestring=bottle_svg().encode(), output_width=1000, output_height=1000)).decode()
og = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="{PAPER}"/>
<image x="640" y="-10" width="650" height="650" href="data:image/png;base64,{b64}"/>
<g transform="translate(80 92)">{icon(tile=False).replace('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">', '<svg width="58" height="58" viewBox="0 0 100 100">')}</g>
<text x="152" y="135" font-family="Newsreader" font-size="44" fill="{INK}">Lean<tspan font-style="italic" fill="#6d4ae0">Pad</tspan></text>
<text x="80" y="300" font-family="Newsreader" font-size="78" fill="{INK}" letter-spacing="-2">Coins that come</text>
<text x="80" y="384" font-family="Newsreader" font-size="78" fill="{INK}" letter-spacing="-2">with a <tspan font-style="italic" fill="#6d4ae0">proof.</tspan></text>
<text x="80" y="460" font-family="Geist" font-size="25" fill="#3b3554">Every curve rule is a Lean 4 theorem, checked live</text>
<text x="80" y="494" font-family="Geist" font-size="25" fill="#3b3554">against Solana mainnet.</text>
<text x="80" y="566" font-family="JetBrains Mono" font-size="18" fill="#7a7491" letter-spacing="1">lean-pad.vercel.app</text>
</svg>'''
cairosvg.svg2png(bytestring=og.encode(), write_to=f'{OUT}/og.png')
cairosvg.svg2png(bytestring=og.encode(), write_to='app/opengraph-image.png')
cairosvg.svg2png(bytestring=og.encode(), write_to='app/twitter-image.png')
print('ok')
