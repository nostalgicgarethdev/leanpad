# LeanPad v4: an original parody of a pharmacy pint syrup bottle, filled with Lean violet.
# No real brand names, logos, NDC numbers or drug names. Drawn in SVG and rendered with cairosvg.
import cairosvg
OUT = '/workspace/deliverables/unclaimable/v4'
INK, PAPER, RED, OR1, OR2 = '#17132b', '#f7f5fb', '#d3262e', '#ffa22e', '#f06a0f'
BOTTLE = 'M425 252 L425 286 C425 322 282 330 282 392 L282 858 Q282 906 330 906 L670 906 Q718 906 718 858 L718 392 C718 330 575 322 575 286 L575 252 Z'
def defs(p):
    return f'''<defs>
<clipPath id="{p}bt"><path d="{BOTTLE}"/></clipPath>
<clipPath id="{p}lb"><rect x="300" y="452" width="400" height="372" rx="6"/></clipPath>
<linearGradient id="{p}liq" x1="0" x2="1"><stop offset="0" stop-color="#3a1b98"/><stop offset=".22" stop-color="#7a50f2"/><stop offset=".55" stop-color="#6d4ae0"/><stop offset="1" stop-color="#2c1478"/></linearGradient>
<linearGradient id="{p}liqv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff" stop-opacity=".18"/><stop offset=".25" stop-color="#ffffff" stop-opacity="0"/><stop offset="1" stop-color="#12062e" stop-opacity=".35"/></linearGradient>
<linearGradient id="{p}cap" x1="0" x2="1"><stop offset="0" stop-color="#d9d7e3"/><stop offset=".3" stop-color="#ffffff"/><stop offset=".7" stop-color="#f4f3f8"/><stop offset="1" stop-color="#c9c6d6"/></linearGradient>
<linearGradient id="{p}lab" x1="0" x2="1"><stop offset="0" stop-color="#e2dfea"/><stop offset=".12" stop-color="#ffffff"/><stop offset=".85" stop-color="#ffffff"/><stop offset="1" stop-color="#dcd9e6"/></linearGradient>
<linearGradient id="{p}sw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="{OR1}"/><stop offset="1" stop-color="{OR2}"/></linearGradient>
<radialGradient id="{p}sh" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#2a1d5c" stop-opacity=".45"/><stop offset="1" stop-color="#2a1d5c" stop-opacity="0"/></radialGradient>
<filter id="{p}blur"><feGaussianBlur stdDeviation="14"/></filter>
</defs>'''
def swoosh():  # the L / proof-square swoosh: a stem that sweeps into a long foot, ending in a square
    return (f'<path d="M318 470 L392 470 L392 682 Q396 728 452 730 Q590 736 702 728 L702 800 Q560 818 432 812 Q318 808 318 700 Z" fill="url(#P_sw)"/>')
def label(p):
    s = swoosh().replace('P_', p)
    return f'''<g clip-path="url(#{p}lb)">
<rect x="300" y="452" width="400" height="372" fill="url(#{p}lab)"/>
{s}
<text x="410" y="492" font-family="Barlow Condensed" font-weight="600" font-size="17" letter-spacing="2.5" fill="#6b6585">LEAN 4 · KERNEL CHECKED</text>
<path d="M412 556 L436 506" stroke="{RED}" stroke-width="9" stroke-linecap="square"/>
<text x="444" y="553" font-family="Barlow" font-style="italic" font-weight="800" font-size="56" letter-spacing="-1" fill="{RED}">LeanPad</text>
<text x="410" y="596" font-family="Barlow Condensed" font-weight="800" font-size="30" letter-spacing=".5" fill="{RED}">PROVEN WITH</text>
<text x="410" y="652" font-family="Barlow Condensed" font-weight="900" font-size="62" letter-spacing="-.5" fill="{RED}">LEAN 4</text>
<text x="410" y="688" font-family="Barlow Condensed" font-weight="800" font-size="27" letter-spacing=".5" fill="{RED}">CURVE SOLUTION</text>
<text x="410" y="715" font-family="Barlow Condensed" font-weight="600" font-size="17" letter-spacing="1" fill="{INK}">9 THEOREMS PER BOTTLE · 0 SORRY</text>
<text x="356" y="790" font-family="Barlow Condensed" font-weight="800" font-size="22" letter-spacing="1" fill="#ffffff">NET: 1 PROOF</text>
<rect x="478" y="774" width="15" height="15" fill="#ffffff"/>
<text x="688" y="782" text-anchor="end" font-family="Barlow Condensed" font-weight="700" font-size="17" letter-spacing="1" fill="#ffffff">16 FL OZ · 1 PINT</text>
</g>
<rect x="300" y="452" width="400" height="372" rx="6" fill="none" stroke="#cfcadb" stroke-width="2"/>'''
def bottle(p, gloss=False):
    hi = ''
    if gloss:
        hi = f'''<g clip-path="url(#{p}bt)">
<rect x="300" y="380" width="30" height="500" rx="15" fill="#ffffff" opacity=".42"/>
<rect x="342" y="400" width="9" height="440" rx="4.5" fill="#ffffff" opacity=".22"/>
<rect x="676" y="400" width="16" height="460" rx="8" fill="#ffffff" opacity=".16"/>
<path d="M300 380 Q330 330 420 318" stroke="#ffffff" stroke-width="10" stroke-linecap="round" fill="none" opacity=".45"/>
</g>
<rect x="318" y="462" width="16" height="352" rx="8" fill="#ffffff" opacity=".35"/>
<rect x="416" y="150" width="20" height="96" rx="10" fill="#ffffff" opacity=".7"/>'''
    ribs = ''.join(f'<rect x="{x}" y="150" width="4" height="98" rx="2" fill="#bebbcc" opacity=".55"/>' for x in range(418, 584, 13))
    return f'''{defs(p)}
<g clip-path="url(#{p}bt)">
<rect x="250" y="240" width="500" height="700" fill="#f3efff" opacity=".55"/>
<path d="M250 348 Q500 334 750 348 L750 940 L250 940 Z" fill="url(#{p}liq)"/>
<path d="M250 348 Q500 334 750 348 L750 940 L250 940 Z" fill="url(#{p}liqv)"/>
<path d="M282 350 Q500 336 718 350" stroke="#b9a6ff" stroke-width="5" fill="none" opacity=".8"/>
</g>
<path d="{BOTTLE}" fill="none" stroke="{'#2c1f66' if not gloss else '#3a2a85'}" stroke-opacity=".55" stroke-width="5"/>
<rect x="418" y="244" width="164" height="24" rx="6" fill="url(#{p}cap)" stroke="#bcb8cc" stroke-width="2"/>
<rect x="404" y="140" width="192" height="114" rx="14" fill="url(#{p}cap)" stroke="#bcb8cc" stroke-width="2"/>
{ribs}
{label(p)}
{hi}'''
def svg(body, bg=None, w=1000, h=1000, extra=''):
    b = f'<rect width="{w}" height="{h}" fill="{bg}"/>' if bg else ''
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}">{b}{extra}{body}</svg>'
def shadow(p): return f'<ellipse cx="500" cy="918" rx="250" ry="26" fill="url(#{p}sh)"/>'
def glossy(p, bg):
    floor = f'<g opacity=".18" transform="translate(0 1812) scale(1 -1)" clip-path="url(#{p}fl)"><g>{bottle(p+"r", True)}</g></g>' 
    cl = f'<defs><clipPath id="{p}fl"><rect x="0" y="906" width="1000" height="94"/></clipPath><radialGradient id="{p}gl" cx=".5" cy=".42" r=".6"><stop offset="0" stop-color="#6d4ae0" stop-opacity=".35"/><stop offset="1" stop-color="#6d4ae0" stop-opacity="0"/></radialGradient></defs>'
    glow = f'<rect width="1000" height="1000" fill="url(#{p}gl)"/>'
    return cl + glow + floor + shadow(p) + bottle(p, True)
def png(s, path, px=1024): cairosvg.svg2png(bytestring=s.encode(), write_to=path, output_width=px, output_height=px)
# 1) full bottle logo
png(svg(shadow('a') + bottle('a')), f'{OUT}/bottle-transparent-1024.png')
png(svg(shadow('b') + bottle('b'), INK), f'{OUT}/bottle-ink-1024.png')
png(svg(shadow('c') + bottle('c'), PAPER), f'{OUT}/bottle-light-1024.png')
# 3) glossy render
png(svg(glossy('g', INK), INK), f'{OUT}/bottle-glossy-ink-1024.png')
png(svg(glossy('h', PAPER), PAPER), f'{OUT}/bottle-glossy-light-1024.png')
# 2) simplified icon on a 100 grid: cap, violet bottle, white label band with the orange L
def icon(fg_bg=None, tile=True):
    t = f'<rect width="100" height="100" rx="22" fill="{INK}"/>' if tile else ''
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{t}'
            f'<rect x="38" y="10" width="24" height="13" rx="2.5" fill="#ffffff"/>'
            f'<path d="M41 23 L41 27 C41 31 24 32 24 39 L24 85 Q24 91 30 91 L70 91 Q76 91 76 85 L76 39 C76 32 59 31 59 27 L59 23 Z" fill="#6d4ae0"/>'
            f'<path d="M24 39 C24 32 41 31 41 27 L41 23 L47 23 L47 28 C47 33 31 34 31 41 L31 84 L24 84 Z" fill="#8f70ff" opacity=".55"/>'
            f'<rect x="29" y="46" width="42" height="38" rx="2" fill="#ffffff"/>'
            f'<path d="M33 49 L42 49 L42 68 Q43 73 48 73 Q58 73 67 69.5 L67 79 Q57 81.5 45 81 Q33 80.5 33 70 Z" fill="{OR2}"/>'
            f'<rect x="56" y="52" width="9" height="9" fill="{RED}"/></svg>')
cairosvg.svg2png(bytestring=icon().encode(), write_to=f'{OUT}/icon-tile-1024.png', output_width=1024, output_height=1024)
cairosvg.svg2png(bytestring=icon(tile=False).encode(), write_to=f'{OUT}/icon-transparent-1024.png', output_width=1024, output_height=1024)
for sz in (512, 64, 32, 16): cairosvg.svg2png(bytestring=icon().encode(), write_to=f'{OUT}/icon-{sz}.png', output_width=sz, output_height=sz)
open('brand/v4/icon.svg', 'w').write(icon())
open('brand/v4/bottle.svg', 'w').write(svg(shadow('a') + bottle('a')))
# comparison sheet
import base64
def emb(path, x, y, w): return f'<image x="{x}" y="{y}" width="{w}" height="{w}" href="data:image/png;base64,{base64.b64encode(open(path,"rb").read()).decode()}"/>'
W, H = 2400, 1480
parts = [f'<rect width="{W}" height="{H}" fill="#efebf8"/>',
         f'<text x="80" y="110" font-family="Newsreader" font-size="64" fill="{INK}">Lean<tspan font-style="italic" fill="#6d4ae0">Pad</tspan> · the bottle</text>',
         f'<text x="80" y="160" font-family="Geist" font-size="26" fill="#6b6585">Original parody pint bottle in Lean violet. No real brand, logo, NDC or drug names.</text>']
cards = [('1', 'Bottle logo', 'bottle-ink-1024.png', 'bottle-light-1024.png'), ('2', 'Simple icon', 'icon-tile-1024.png', 'icon-transparent-1024.png'), ('3', 'Glossy render', 'bottle-glossy-ink-1024.png', 'bottle-glossy-light-1024.png')]
for i, (n, title, a, b) in enumerate(cards):
    x0 = 80 + i * 760
    parts.append(f'<rect x="{x0}" y="210" width="720" height="1200" rx="28" fill="#fdfcff" stroke="#e2dbf2"/>')
    parts.append(f'<text x="{x0+40}" y="290" font-family="Newsreader" font-size="58" fill="#6d4ae0">{n}</text><text x="{x0+90}" y="285" font-family="Newsreader" font-size="40" fill="{INK}">{title}</text>')
    parts.append(f'<g><clipPath id="c{i}"><rect x="{x0+40}" y="320" width="640" height="640" rx="20"/></clipPath><g clip-path="url(#c{i})">{emb(f"{OUT}/{a}", x0+40, 320, 640)}</g></g>')
    if n == '2':
        parts.append(f'<text x="{x0+40}" y="1010" font-family="Geist" font-size="20" fill="#6b6585">real sizes: 64 · 32 · 16 px</text>')
        xx = x0 + 40
        for sz in (64, 32, 16): parts.append(emb(f'{OUT}/icon-{sz}.png', xx, 1040, sz)); xx += sz + 30
        parts.append(f'<rect x="{x0+40}" y="1130" width="240" height="240" rx="20" fill="{PAPER}"/>' + emb(f'{OUT}/{b}', x0+50, 1140, 220))
    else:
        parts.append(f'<g><clipPath id="d{i}"><rect x="{x0+40}" y="990" width="380" height="380" rx="20"/></clipPath><g clip-path="url(#d{i})">{emb(f"{OUT}/{b}", x0+40, 990, 380)}</g></g>')
sheet = f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{"".join(parts)}</svg>'
cairosvg.svg2png(bytestring=sheet.encode(), write_to=f'{OUT}/options.png')
print('ok')
