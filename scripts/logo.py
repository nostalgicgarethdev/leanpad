# Renders the dot mark (end-of-proof square in halftone, one red bounty dot) as square PNGs.
from PIL import Image, ImageDraw
def mark(S, bg=(242,239,231), ink=(22,21,15), acc=(200,67,43), pad=0.2, n=6):
    ss = 4; W = S*ss
    im = Image.new('RGB', (W, W), bg); d = ImageDraw.Draw(im)
    box = W*(1-2*pad); cell = box/n; o = W*pad
    for y in range(n):
        for x in range(n):
            t = (x + (n-1-y)) / (2*(n-1))
            r = cell*(0.46 - 0.3*t*t)
            last = x == n-1 and y == n-1
            if last: r = cell*0.42
            cx, cy = o+cell*(x+.5), o+cell*(y+.5)
            d.ellipse([cx-r, cy-r, cx+r, cy+r], fill=acc if last else ink)
    return im.resize((S, S), Image.LANCZOS)
mark(1024).save('brand/logo-1024.png')
mark(1024, bg=(22,21,15), ink=(242,239,231)).save('brand/logo-1024-dark.png')
mark(512, pad=0.14).save('public/icon.png')
mark(180, pad=0.14).save('app/apple-icon.png')
