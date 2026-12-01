# LeanPad v2 brand: a phyllotaxis halftone disc (the coin) around a solid end-of-proof square (the proof).
# The dots thin out to nothing before the square: the core is untouched. Outputs SVGs and PNGs.
import math, cairosvg, os
GA = math.pi * (3 - math.sqrt(5))
INK, INK2, VIO, VIO2, LAV, PAPER = '#17132b', '#2a2150', '#6d4ae0', '#4b2fb8', '#b9a6ff', '#f7f5fb'
def lerp(a, b, t):
    a = [int(a[i:i+2], 16) for i in (1, 3, 5)]; b = [int(b[i:i+2], 16) for i in (1, 3, 5)]
    return '#%02x%02x%02x' % tuple(round(x + (y - x) * t) for x, y in zip(a, b))
def mark_elems(cx, cy, R, dark=False, n=820, core=0.205, detail=1.0):
    n = int(n * detail)
    c = R / math.sqrt(n)
    out = []
    side = R * core * 2
    for k in range(1, n):
        r = c * math.sqrt(k); th = k * GA
        x, y = cx + r * math.cos(th), cy + r * math.sin(th)
        u = r / R
        # distance from the square core, in square metric
        dq = max(abs(x - cx), abs(y - cy)) / R
        g = (dq - core * 1.0) / 0.2  # quiet zone then ramp
        if g <= 0: continue
        size = min(1, g) ** 1.4
        edge = 1 - max(0, (u - 0.72) / 0.28) ** 1.6  # soft rim
        rad = c * 0.5 * size * (0.35 + 0.65 * edge)
        if rad < c * 0.06: continue
        # light falls from top-left
        t = max(0, min(1, ((x - cx) + (y - cy)) / (2 * R) * 0.9 + 0.5))
        col = (lerp(LAV, VIO, t*1.6) if t < .625 else lerp(VIO, VIO2, (t-.625)/.375)) if not dark else lerp('#d9cfff', '#8f6cff', t)
        out.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="{rad:.2f}" fill="{col}"/>')
    h = side / 2
    sq = INK if not dark else PAPER
    out.append(f'<rect x="{cx-h:.2f}" y="{cy-h:.2f}" width="{side:.2f}" height="{side:.2f}" rx="{side*0.06:.2f}" fill="{sq}"/>')
    return '\n'.join(out)
def svg(w, h, body, bg=None):
    b = f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{b}{body}</svg>'
def png(s, path, w=None, h=None): cairosvg.svg2png(bytestring=s.encode(), write_to=path, output_width=w, output_height=h)
D = 'brand/v2'
# bare marks (transparent) for the site
open('public/mark.svg', 'w').write(svg(1000, 1000, mark_elems(500, 500, 480)))
open('public/mark-dark.svg', 'w').write(svg(1000, 1000, mark_elems(500, 500, 480, dark=True)))
open('public/mark-small.svg', 'w').write(svg(1000, 1000, mark_elems(500, 500, 480, detail=0.11)))
tile = lambda sz: svg(1000, 1000, f'<rect width="1000" height="1000" rx="224" fill="{INK}"/>' + mark_elems(500, 500, 380, dark=True, detail=0.1 if sz < 100 else 1))
open('public/mark-tile.svg', 'w').write(tile(32))
# square logos
png(svg(1000, 1000, mark_elems(500, 500, 330), PAPER), f'{D}/logo-1024-light.png', 1024, 1024)
png(svg(1000, 1000, mark_elems(500, 500, 330, dark=True), INK), f'{D}/logo-1024-dark.png', 1024, 1024)
# app icon tile (rounded square, deep ink) for favicon / apple icon
png(tile(512), 'public/icon.png', 512, 512); png(tile(180), 'app/apple-icon.png', 180, 180); png(tile(64), f'{D}/favicon-64.png', 64, 64); png(tile(32), 'app/icon-32.png', 32, 32)
png(tile(512), f'{D}/app-icon-512.png', 512, 512)
# wordmark lockups
def lockup(dark):
    fg = PAPER if dark else INK; bg = INK if dark else PAPER
    body = mark_elems(330, 400, 210, dark=dark) + f'<text x="600" y="455" font-family="Newsreader" font-size="170" letter-spacing="-4" fill="{fg}">Lean<tspan font-style="italic" fill="{VIO if not dark else LAV}">Pad</tspan></text>'
    return svg(1260, 800, body, bg)
png(lockup(False), f"{D}/lockup-light.png", 1890, 1200); png(lockup(True), f"{D}/lockup-dark.png", 1890, 1200)
# OG image
og = svg(1200, 630, f'<rect width="1200" height="630" fill="{PAPER}"/>' + mark_elems(960, 315, 215) +
    f'<text x="80" y="250" font-family="Newsreader" font-size="92" letter-spacing="-2" fill="{INK}">Coins that come</text>'
    f'<text x="80" y="345" font-family="Newsreader" font-size="92" letter-spacing="-2" fill="{INK}">with a <tspan font-style="italic" fill="{VIO}">proof.</tspan></text>'
    f'<text x="82" y="430" font-family="Geist" font-size="26" fill="#5a5470">Lean 4 theorems on every coin.</text>'
    f'<text x="82" y="540" font-family="Newsreader" font-size="34" fill="{INK}">Lean<tspan font-style="italic" fill="{VIO}">Pad</tspan></text>')
png(og, 'app/opengraph-image.png', 1200, 630); png(og, 'app/twitter-image.png', 1200, 630); png(og, f'{D}/og-1200x630.png', 1200, 630)
print('ok')
