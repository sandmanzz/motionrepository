"""flight-path (Food): the aerial photo of the neighbourhood, graded for the page. Writes ../assets/city.webp.
Source: _raw/cutouts/lib/city.webp (2560 x 3200), stretched to the 2400 x 2900 route units it covers (x -600...1800, y -620...2280).
The grade is a low evening sun: deep brown shadows, amber light, calm greens; the red kitchen roof and the yellow roof
of the last stop stay bright. The top, bottom and sides fade into the page colour, so the page needs no CSS mask.  python3 city.py"""
from PIL import Image, ImageChops, ImageDraw, ImageEnhance, ImageFilter, ImageOps
import os
D = os.path.dirname(os.path.abspath(__file__)); W, H = 2100, 2537; BG = (24, 13, 8); U = W / 2400
src = Image.open(D + '/../../../_raw/cutouts/lib/city.webp').convert('RGB').resize((W, H), Image.LANCZOS)

def curve(pts):                                   # smooth-ish tone curve through (in, out) points
    t = []
    for v in range(256):
        for (a, b), (c, d) in zip(pts, pts[1:]):
            if a <= v <= c: t.append(round(b + (d - b) * (v - a) / (c - a))); break
    return t
im = ImageEnhance.Color(src).enhance(.88)
im = im.point(curve([(0, 9), (60, 34), (110, 92), (160, 160), (205, 220), (255, 252)]) + curve([(0, 8), (60, 30), (110, 77), (160, 133), (205, 188), (255, 230)]) + curve([(0, 12), (60, 32), (110, 65), (160, 107), (205, 152), (255, 196)]))
im = im.filter(ImageFilter.UnsharpMask(1.4, 60, 2))

# the two addresses keep their own light: photo colour, brighter, with a soft glow round them
def box(x0, y0, x1, y1): return [(x0 + 600) * U, (y0 + 620) * U, (x1 + 600) * U, (y1 + 620) * U]
for b, glow in ((box(137, 224, 201, 311), (255, 70, 40)), (box(970, 1890, 1033, 1990), (255, 190, 50))):
    m = Image.new('L', (W, H)); ImageDraw.Draw(m).rectangle(b, fill=255)
    im = Image.composite(ImageEnhance.Contrast(ImageEnhance.Color(src).enhance(1.05)).enhance(1.12), im, m.filter(ImageFilter.GaussianBlur(1.2)))
    g = ImageChops.multiply(m.filter(ImageFilter.GaussianBlur(46)).point(lambda v: min(255, int(v * 1.3))), ImageOps.invert(m.filter(ImageFilter.GaussianBlur(1.2))))
    im = ImageChops.screen(im, Image.composite(Image.new('RGB', (W, H), tuple(int(c * .4) for c in glow)), Image.new('RGB', (W, H)), g))

# fades to the page colour
def ramp(stops, n):                               # 0...1 along an axis, smoothstep between the stops
    t = []
    for i in range(n):
        p = i / (n - 1); v = stops[-1][1]
        if p <= stops[0][0]: v = stops[0][1]
        else:
            for (a, b), (c, d) in zip(stops, stops[1:]):
                if a <= p <= c: q = (p - a) / (c - a); v = b + (d - b) * q * q * (3 - 2 * q); break
        t.append(int(255 * v))
    return t
v = Image.new('L', (1, H)); v.putdata(ramp([(0, 0), (.06, .1), (.17, .26), (.275, 1), (.865, 1), (.98, 0)], H)); v = v.resize((W, H))
h = Image.new('L', (W, 1)); h.putdata(ramp([(.0, 0), (.16, .72), (.32, 1), (.68, 1), (.84, .72), (1, 0)], W)); h = h.resize((W, H))
im = Image.composite(im, Image.new('RGB', (W, H), BG), ImageChops.multiply(v, h))
im.save(D + '/../assets/city.webp', quality=48, method=6)
print(os.path.getsize(D + '/../assets/city.webp') // 1024, 'KB')
