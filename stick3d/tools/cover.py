"""Shorts cover (thumbnail) in the measured reference layout: 2 short lines of heavy caps at the top
(line 1 white, line 2 yellow, thick black outline + drop shadow), a red ring around the key object, tiny brand mark.
usage: python3 -I cover.py frame.png out.jpg "LINE ONE" "LINE TWO" [cx,cy,r in 0-1 frame units] [--brand NAME]"""
import sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
a = [x for x in sys.argv[1:] if not x.startswith("--")]; brand = sys.argv[sys.argv.index("--brand") + 1] if "--brand" in sys.argv else ""
src, out, l1, l2 = a[:4]; ring = [float(v) for v in a[4].split(",")] if len(a) > 4 and a[4] != brand else None
W, H = 1080, 1920; im = Image.open(src).convert("RGB").resize((W, H), Image.LANCZOS)
F = "/usr/share/fonts/opentype/inter/Inter-Black.otf"
def fit(txt, maxw, size):
    while size > 40:
        f = ImageFont.truetype(F, size)
        if f.getbbox(txt)[2] <= maxw: return f
        size -= 4
    return ImageFont.truetype(F, size)
top = im.crop((0, 0, W, 700)).filter(ImageFilter.GaussianBlur(0)); shade = Image.new("L", (W, H), 0); ImageDraw.Draw(shade).rectangle((0, 0, W, 620), fill=70)
im = Image.composite(Image.new("RGB", (W, H), (0, 0, 0)), im, shade.filter(ImageFilter.GaussianBlur(120)))
d = ImageDraw.Draw(im); y = 150
for txt, col, size in [(l1, (255, 255, 255), 170), (l2, (255, 208, 40), 190)]:
    if not txt: continue
    f = fit(txt.upper(), W - 120, size); bb = f.getbbox(txt.upper()); x = (W - (bb[2] - bb[0])) // 2 - bb[0]
    sh = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(sh).text((x + 8, y + 12), txt.upper(), font=f, fill=(0, 0, 0, 170), stroke_width=16, stroke_fill=(0, 0, 0, 170))
    im.paste(sh.filter(ImageFilter.GaussianBlur(6)), (0, 0), sh.filter(ImageFilter.GaussianBlur(6)))
    d = ImageDraw.Draw(im); d.text((x, y), txt.upper(), font=f, fill=col, stroke_width=14, stroke_fill=(12, 12, 16)); y += (bb[3] - bb[1]) + 40
if ring:
    cx, cy, r = ring[0] * W, ring[1] * H, ring[2] * W
    for k, (wd, c) in enumerate([(26, (0, 0, 0, 110)), (14, (226, 30, 36, 255))]):
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0)); ImageDraw.Draw(lay).ellipse((cx - r, cy - r, cx + r, cy + r), outline=c, width=wd)
        if k == 0: lay = lay.filter(ImageFilter.GaussianBlur(5))
        im.paste(lay, (0, 0), lay)
if brand: ImageDraw.Draw(im).text((40, 40), brand.upper(), font=ImageFont.truetype(F, 30), fill=(255, 255, 255))
im.save(out, quality=92); print(out)
