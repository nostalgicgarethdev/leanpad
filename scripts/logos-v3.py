# LeanPad logo directions, v3. Each mark is drawn on a 100x100 grid so it holds up at favicon size.
import cairosvg
INK, VIO, VIO2, LAV, PAPER = '#17132b', '#6d4ae0', '#4b2fb8', '#b9a6ff', '#f7f5fb'
def A(fg, acc):  # L monogram: an ink L whose foot ends in the proof square, lifting off up-right
    return (f'<path d="M24 16 h17 v51 h26 v17 h-43 z" fill="{fg}"/>'
            f'<rect x="58" y="16" width="26" height="26" rx="2.5" fill="{acc}"/>'
            f'<rect x="58" y="49" width="9" height="9" rx="1.2" fill="{acc}" opacity=".45"/>')
def B(fg, acc):  # turnstile, rotated to stand up: the pad (base) proves the craft (the stroke) leaving it
    return (f'<rect x="16" y="76" width="68" height="10" rx="2" fill="{fg}"/>'
            f'<path d="M41 66 V30 a9 9 0 0 1 18 0 V66 z" fill="{acc}"/>'
            f'<rect x="44.5" y="69.5" width="3.5" height="3.5" fill="{acc}" opacity=".55"/><rect x="52" y="69.5" width="3.5" height="3.5" fill="{acc}" opacity=".55"/>')
def C(fg, acc):  # a true lambda; the proof square lifts off its top like a payload leaving the pad
    return (f'<path d="M26 30 L76 88" stroke="{fg}" stroke-width="13" stroke-linecap="butt" fill="none"/>'
            f'<path d="M50.5 58 L24 88" stroke="{fg}" stroke-width="13" stroke-linecap="butt" fill="none"/>'
            f'<path d="M14 30 H30" stroke="{fg}" stroke-width="13" fill="none"/>'
            f'<rect x="34" y="8" width="17" height="17" rx="2" fill="{acc}"/>'
            f'<rect x="56" y="13" width="7" height="7" rx="1" fill="{acc}" opacity=".45"/>')
MARKS = {'A': (A, 'Proof L', 'An L built from the end-of-proof square, lifting off'), 'B': (B, 'Turnstile pad', 'Lean’s turnstile stood upright: the pad proves what leaves it'), 'C': (C, 'Lambda launch', 'A lambda, with the proof square lifting off its top')}
def tile(key, dark, px=1024, pad=0.0):
    f = MARKS[key][0]; fg, acc, bg = (PAPER, '#8b6cf0', INK) if dark else (INK, VIO, PAPER)
    s = f'<svg xmlns="http://www.w3.org/2000/svg" width="{px}" height="{px}" viewBox="0 0 100 100"><rect width="100" height="100" fill="{bg}"/><g transform="translate(20 20) scale(.6)">{f(fg, acc)}</g></svg>'
    return s
def appicon(key, px):
    f = MARKS[key][0]
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="{px}" height="{px}" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="{INK}"/><g transform="translate(14 14) scale(.72)">{f(PAPER, "#8b6cf0")}</g></svg>'
D = 'brand/v3'; OUT = '/workspace/deliverables/unclaimable/v3'
for k in MARKS:
    for dark in (False, True):
        name = f'{k}-{"dark" if dark else "light"}-1024.png'
        cairosvg.svg2png(bytestring=tile(k, dark).encode(), write_to=f'{OUT}/{name}')
    cairosvg.svg2png(bytestring=appicon(k, 512).encode(), write_to=f'{OUT}/{k}-app-icon-512.png')
    open(f'{D}/{k}.svg', 'w').write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">{MARKS[k][0](INK, VIO)}</svg>')
# comparison sheet
W, H, CW = 2400, 1500, 800
parts = [f'<rect width="{W}" height="{H}" fill="#efebf8"/>',
         f'<text x="80" y="110" font-family="Newsreader" font-size="64" fill="{INK}">Lean<tspan font-style="italic" fill="{VIO}">Pad</tspan> logo directions</text>',
         f'<text x="80" y="160" font-family="Geist" font-size="26" fill="#6b6585">Three options in Lean violet. Light and dark, the wordmark lockup, and real favicon sizes.</text>']
for i, k in enumerate(MARKS):
    f, title, sub = MARKS[k]; x0 = 80 + i * (CW - 26)
    parts.append(f'<rect x="{x0}" y="210" width="{CW-60}" height="1220" rx="28" fill="#fdfcff" stroke="#e2dbf2"/>')
    parts.append(f'<text x="{x0+40}" y="290" font-family="Newsreader" font-size="58" fill="{VIO}">{k}</text>')
    parts.append(f'<text x="{x0+100}" y="285" font-family="Newsreader" font-size="40" fill="{INK}">{title}</text>')
    parts.append(f'<text x="{x0+40}" y="335" font-family="Geist" font-size="22" fill="#6b6585">{sub}</text>')
    # big light + dark
    parts.append(f'<g transform="translate({x0+40} 370)"><rect width="320" height="320" rx="20" fill="{PAPER}" stroke="#e7e1f4"/><g transform="translate(40 40) scale(2.4)">{f(INK, VIO)}</g></g>')
    parts.append(f'<g transform="translate({x0+380} 370)"><rect width="320" height="320" rx="20" fill="{INK}"/><g transform="translate(40 40) scale(2.4)">{f(PAPER, "#8b6cf0")}</g></g>')
    # lockup
    parts.append(f'<g transform="translate({x0+40} 740)"><rect width="660" height="200" rx="20" fill="{PAPER}" stroke="#e7e1f4"/><g transform="translate(40 40) scale(1.2)">{f(INK, VIO)}</g>'
                 f'<text x="200" y="128" font-family="Newsreader" font-size="92" letter-spacing="-2" fill="{INK}">Lean<tspan font-style="italic" fill="{VIO}">Pad</tspan></text></g>')
    parts.append(f'<g transform="translate({x0+40} 960)"><rect width="660" height="200" rx="20" fill="{INK}"/><g transform="translate(40 40) scale(1.2)">{f(PAPER, "#8b6cf0")}</g>'
                 f'<text x="200" y="128" font-family="Newsreader" font-size="92" letter-spacing="-2" fill="{PAPER}">Lean<tspan font-style="italic" fill="{LAV}">Pad</tspan></text></g>')
    # favicon sizes (rendered at true size, app-icon style)
    parts.append(f'<text x="{x0+40}" y="1230" font-family="Geist" font-size="20" fill="#6b6585">favicon 64 · 32 · 16 px</text>')
    xx = x0 + 40
    for sz in (64, 32, 16):
        parts.append(f'<g transform="translate({xx} 1260) scale({sz/100})"><rect width="100" height="100" rx="22" fill="{INK}"/><g transform="translate(14 14) scale(.72)">{f(PAPER, "#8b6cf0")}</g></g>')
        xx += sz + 28
    xx += 30
    for sz in (64, 32, 16):
        parts.append(f'<g transform="translate({xx} 1260) scale({sz/100})"><rect width="100" height="100" rx="22" fill="{PAPER}" stroke="#ddd6ee" stroke-width="2"/><g transform="translate(14 14) scale(.72)">{f(INK, VIO)}</g></g>')
        xx += sz + 28
sheet = f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{"".join(parts)}</svg>'
cairosvg.svg2png(bytestring=sheet.encode(), write_to=f'{OUT}/options.png')
print('ok')
