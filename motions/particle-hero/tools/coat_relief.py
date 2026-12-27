"""particle-hero (Fashion): the trench photo, unpicked along its real seams (two armholes, the waist) and held together by the
thread that will close them again. Writes ../assets/coat-relief.webp (and -phone): bright = dense, black = empty, pure red = the thread.
Only the photo's own folds, lapels, buttons and belt are used; they get more local contrast so they survive as dots.  python3 coat_relief.py"""
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageMath
import math, os, random
D = os.path.dirname(os.path.abspath(__file__)); LIB = D + '/../../../_raw/cutouts/lib/'; OW, OH, K, Z = 1240, 1000, 2, 4
coat = Image.open(LIB + 'g-trench.webp').convert('RGBA'); w, h = coat.size; coat = coat.resize((w * Z, h * Z), Image.LANCZOS)
A = coat.getchannel('A').filter(ImageFilter.GaussianBlur(2)).point(lambda v: 255 if v > 140 else 0)

# relief: large light and shade kept low, folds and edges raised
flat = Image.new('RGB', coat.size, (176, 146, 108)); flat.paste(coat.convert('RGB'), (0, 0), coat.getchannel('A')); L = flat.convert('L')
B = lambda r: L.filter(ImageFilter.GaussianBlur(r))
G = ImageMath.lambda_eval(lambda e: e['convert'](e['min'](e['max'](((e['l'] - 150) * 11 + (e['m'] - e['f']) * 36 + (e['l'] - e['n']) * 32) / 10 + 118, 0), 255), 'L'), l=L, n=B(7), m=B(3), f=B(70))
G = G.point(lambda v: int(255 * (v / 255) ** 1.65))

# the seams, in photo pixels
ARM_L = [(68, 70), (78, 86), (84, 110), (85, 140), (84, 162), (92, 195)]; ARM_R = [(280, 72), (272, 82), (262, 105), (260, 135), (257, 165), (249, 195)]
WAIST = [(96, 214), (135, 216), (160, 221), (178, 229), (190, 224), (203, 227), (215, 220), (242, 214)]
PIECES = {
    'sleeve-l': [(0, 74)] + ARM_L + [(92, 200), (75, 292), (66, 335), (60, 365), (58, 390), (0, 390)],
    'sleeve-r': [(339, 74)] + ARM_R + [(249, 200), (266, 285), (277, 325), (283, 360), (285, 390), (339, 390)],
    'bodice': [(50, 0), (50, 71)] + ARM_L + WAIST + ARM_R[::-1] + [(296, 72), (296, 0)],
    'skirt': [(92, 214)] + WAIST + [(248, 214), (266, 285), (277, 325), (283, 360), (285, 386), (339, 400), (339, 650), (0, 650), (0, 400), (58, 386), (60, 365), (66, 335), (75, 292)]}
S, CX, TOP = 1.34, 470, 40                                       # one photo pixel in picture pixels, where the middle of the coat hangs
MOVE = {'bodice': (0, 0, 0, (169, 100)), 'skirt': (0, 20, 0, (169, 214)), 'sleeve-l': (-24, 10, 7, (68, 70)), 'sleeve-r': (24, 10, -7, (280, 72))}
def put(n, p):                                                   # photo pixel → picture pixel, with the piece's own shift and swing
    dx, dy, a, (px, py) = MOVE[n]; a = math.radians(a); c, s = math.cos(a), math.sin(a); x, y = p[0] - px, p[1] - py
    return CX + (px - 169 + c * x - s * y) * S + dx, TOP + (py + s * x + c * y) * S + dy
out, red = Image.new('L', (OW * K, OH * K)), Image.new('L', (OW * K, OH * K))
for n in ('skirt', 'sleeve-l', 'sleeve-r', 'bodice'):
    m = Image.new('L', coat.size); ImageDraw.Draw(m).polygon([(x * Z, y * Z) for x, y in PIECES[n]], fill=255); m = ImageChops.multiply(m, A)
    edge = ImageChops.subtract(m, m.filter(ImageFilter.MinFilter(9))); g = ImageChops.add(G, edge.point(lambda v: v // 3))      # a lit cut edge
    dx, dy, a, (px, py) = MOVE[n]; a = math.radians(a); c, s = math.cos(a), math.sin(a); u = 1 / (S * K); X0, Y0 = CX + (px - 169) * S + dx, TOP + py * S + dy
    T = [Z * c * u, Z * s * u, Z * (px - (c * X0 + s * Y0) / S), -Z * s * u, Z * c * u, Z * (py - (-s * X0 + c * Y0) / S)]
    g, m = (im.transform(out.size, Image.AFFINE, T, Image.BICUBIC) for im in (g, m)); out.paste(g, (0, 0), m)

# the thread
def walk(pts, step):
    o, d = [], 0
    for a, b in zip(pts, pts[1:]):
        l = math.dist(a, b)
        while d < l: o.append((a[0] + (b[0] - a[0]) * d / l, a[1] + (b[1] - a[1]) * d / l)); d += step
        d -= l
    return o
d = ImageDraw.Draw(red)
def thread(pts, width=3.2): d.line([(x * K, y * K) for x, y in pts], fill=255, width=round(width * K), joint='curve')
random.seed(3); r = random.uniform
for seam, one, two, (ix, iy) in ((ARM_L, 'bodice', 'sleeve-l', (4, 0)), (ARM_R, 'bodice', 'sleeve-r', (-4, 0)), (WAIST, 'bodice', 'skirt', (0, -4))):
    for x, y in walk(seam, 12.5):                                 # one hand-made tack after the other, none quite like the last
        thread([put(one, (x + ix * r(.8, 1.9) + (r(-1, 1) if iy else 0), y + iy * r(.8, 1.9))), put(two, (x - ix * r(.6, 1.7) + (r(3, 5) if iy else 0), y - iy * r(.6, 1.5) + (0 if iy else r(2, 5))))])
def bez(p, n=60): return [tuple((1 - t) ** 3 * p[0][k] + 3 * t * (1 - t) ** 2 * p[1][k] + 3 * t * t * (1 - t) * p[2][k] + t ** 3 * p[3][k] for k in (0, 1)) for t in (i / n for i in range(n + 1))]
def finish(cloth, line, name, box=None):
    cloth, line = cloth.resize((OW, OH), Image.BOX), line.resize((OW, OH), Image.BOX); N = Image.new('L', (OW, OH))
    halo = line.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1)); cloth = ImageChops.multiply(cloth, ImageChops.invert(halo))
    res = Image.composite(Image.merge('RGB', (line, N, N)), cloth.convert('RGB'), line.point(lambda v: 255 if v > 84 else 0))
    (res.crop(box) if box else res).save(D + '/../assets/' + name, quality=84, method=6, use_sharp_yuv=True); print(name, os.path.getsize(D + '/../assets/' + name) // 1024, 'KB')

# the needle (photo) waits at the end of that thread; its own bit of thread is found by colour
needle = Image.open(LIB + 'needle.webp').convert('RGBA'); nx, ny, ns, na = 985, 455, .52, math.radians(-62); c, sn = math.cos(na), math.sin(na); u = 1 / (ns * K)
T = [c * u, sn * u, 55 - (c * nx + sn * ny) / ns, -sn * u, c * u, 317 - (-sn * nx + c * ny) / ns]
nr, ng, nb, nal = needle.split(); solid = nal.point(lambda v: 255 if v > 120 else 0)
yarn = ImageMath.lambda_eval(lambda e: e['convert'](e['min'](e['max']((e['r'] - e['b'] - 42) * 12, 0), 255), 'L'), r=nr, b=nb); yarn = ImageChops.multiply(yarn, solid)
steel = ImageChops.multiply(needle.convert('L').point(lambda v: min(255, int(40 + v * 1.15))), ImageChops.multiply(solid, ImageChops.invert(yarn)))
wide = ImageChops.lighter(out, steel.transform(out.size, Image.AFFINE, T, Image.BICUBIC)); long = ImageChops.lighter(red, yarn.transform(out.size, Image.AFFINE, T, Image.BICUBIC)); d = ImageDraw.Draw(long)
at = lambda x, y: (nx + (c * (x - 55) - sn * (y - 317)) * ns, ny + (sn * (x - 55) + c * (y - 317)) * ns); E, S0 = at(81, 537), put('sleeve-r', (274, 74)); t = at(77, 580)
tx, ty = t[0] - E[0], t[1] - E[1]; thread(bez([E, (E[0] + tx * 3, E[1] + ty * 3), (1215, 330), (1090, 262)]) + bez([(1090, 262), (960, 192), (820, 70), S0]), 3.6)
finish(wide, long, 'coat-relief.webp')

# phones: the coat alone, the thread hangs loose from the shoulder
d = ImageDraw.Draw(red); thread(bez([S0, (735, 92), (842, 300), (800, 440)]) + bez([(800, 440), (776, 520), (838, 590), (806, 690)]), 4.4); finish(out, red, 'coat-relief-phone.webp', (110, 0, 890, 1000))
