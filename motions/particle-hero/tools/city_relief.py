"""particle-hero (Food): the aerial photo of the neighbourhood as a night flight, for the particles to sample. Writes ../assets/city-relief.webp.
Bright = dense, black = empty, pure red = the accent (route, both addresses).  python3 city_relief.py
1. Ground: roofs, courtyards and trees come from the photo (local contrast, parks kept dark), the streets of the same photo become
   light: street lamps wash on to the walls beside them, cars are beads of light.
2. Camera: the ground is seen from a low plane, so the city runs away from you.
3. The route is the one of flight-path Food; it was read off the photo's lane lines and the footpath of its park."""
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageMath
import math, os, random
D = os.path.dirname(os.path.abspath(__file__)); W, H = 2400, 2900; OW, OH = 1400, 1000; random.seed(4)
src = Image.open(D + '/../../../_raw/cutouts/lib/city.webp').convert('RGB').resize((W, H), Image.LANCZOS)
mul, add, blur = ImageChops.multiply, ImageChops.add, lambda im, r: im.filter(ImageFilter.GaussianBlur(r))
def scale(im, k): return im.point(lambda v: min(255, int(v * k)))

# streets of the photo in map units (x from the left edge, y from the top); in each row the lines that a courtyard or a park interrupts are left out
XS = [222, 462, 702, 942, 1182, 1425, 1667, 1905, 2139, 2385]; YS = [380, 805, 1240, 1721, 2123, 2473]
gone = {0: (462, 942), 1: (462, 942, 2385), 2: (2139,), 3: (1425, 2385), 4: (222, 702, 1182, 1667, 2139), 5: (222, 1425), 6: (462, 1182, 2139)}
rows = [0] + YS + [H]; segs = [((0, y), (W, y)) for y in YS] + [((x, rows[j]), (x, rows[j + 1])) for j in range(7) for x in XS if x not in gone[j]]
def strips(w, v=255):
    m = Image.new('L', (W, H)); d = ImageDraw.Draw(m)
    for a, b in segs: d.line([a, b], fill=v, width=w)
    return m
road = blur(strips(56), 2)

# the photo by night
r, g, b = src.split(); L = src.convert('L')
local = ImageMath.lambda_eval(lambda e: e['convert'](e['min'](e['max']((e['a'] - e['b']) * 2 + 92, 0), 255), 'L'), a=L, b=blur(L, 26))
local = local.filter(ImageFilter.UnsharpMask(3, 160, 2))
green = blur(ImageMath.lambda_eval(lambda e: e['convert'](e['min'](e['max']((e['g'] * 2 - e['r'] - e['b'] - 8) * 9, 0), 255), 'L'), r=r, g=g, b=b), 5)
roofs = local.point(lambda v: int(255 * (v / 255) ** 2.3)); roofs = mul(roofs, scale(ImageChops.invert(green), .92).point(lambda v: v + 20))
lamps = add(scale(blur(strips(60), 34), .95), scale(blur(strips(30), 10), .5))                     # what the street lamps light: the road and the walls beside it
night = add(scale(roofs, .62), scale(mul(roofs, lamps), 1.7)); night = mul(night, ImageChops.invert(scale(road, .8)))
night = add(night, mul(blur(road, 5), scale(blur(strips(24), 9), .66)))                            # rivers of light
beads = Image.new('L', (W, H)); d = ImageDraw.Draw(beads)
for (x0, y0), (x1, y1) in segs:                                                                    # traffic: two lanes of head and tail lights
    n = math.hypot(x1 - x0, y1 - y0); t = 0
    while t < n:
        x, y = x0 + (x1 - x0) * t / n, y0 + (y1 - y0) * t / n; s = random.choice((-9, 9)); dx, dy = (0, s) if y0 == y1 else (s, 0); R = random.uniform(2.5, 5)
        d.ellipse([x + dx - R, y + dy - R, x + dx + R, y + dy + R], fill=random.randint(170, 255)); t += random.expovariate(1 / 26) + 8
night = add(night, add(beads, scale(blur(beads, 7), 1.1)))

rim = Image.new('L', (W, H)); ImageDraw.Draw(rim).rectangle([190, 190, W - 190, H + 400], fill=255); night = mul(night, blur(rim, 90))

# the camera over the ground plane
yaw, pitch, dist, f = math.radians(-24), math.radians(38), 2600, 1330; tx, ty = 1230, 1600
cy, sy, cp, sp = math.cos(yaw), math.sin(yaw), math.cos(pitch), math.sin(pitch)
def mm(A, B): return [[sum(A[i][k] * B[k][j] for k in range(3)) for j in range(3)] for i in range(3)]
G = [[cy, sy, -cy * tx - sy * ty], [-sy, cy, sy * tx - cy * ty], [0, 0, 1]]                           # turn round the target
C = [[f, 0, 0], [0, f * sp, 0], [0, -cp, dist]]                                                      # the picture's y grows towards the viewer
M = mm([[1, 0, OW / 2], [0, 1, OH / 2 - 10], [0, 0, 1]], mm(C, G))
def see(x, y): X, Y, Z = (M[i][0] * x + M[i][1] * y + M[i][2] for i in range(3)); return X / Z, Y / Z
def inv(m):
    (a, b, c), (d, e, f), (g, h, i) = m; q = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g)
    return [(e * i - f * h) / q, (c * h - b * i) / q, (b * f - c * e) / q, (f * g - d * i) / q, (a * i - c * g) / q, (c * d - a * f) / q, (d * h - e * g) / q, (b * g - a * h) / q, (a * e - b * d) / q]
I = inv(M); I = [v / I[8] for v in I[:8]]; K = 2
def view(im): return im.transform((OW * K, OH * K), Image.PERSPECTIVE, [I[0] / K, I[1] / K, I[2], I[3] / K, I[4] / K, I[5], I[6] / K, I[7] / K], Image.BICUBIC).resize((OW, OH), Image.BOX)

# the route and the two addresses
def corner(pts, r):
    o = [pts[0]]
    for i in range(1, len(pts) - 1):
        p = pts[i]; a, c = [(p[0] + (q[0] - p[0]) * r / math.dist(p, q), p[1] + (q[1] - p[1]) * r / math.dist(p, q)) for q in (pts[i - 1], pts[i + 1])]
        o += [((1 - t) ** 2 * a[0] + 2 * t * (1 - t) * p[0] + t * t * c[0], (1 - t) ** 2 * a[1] + 2 * t * (1 - t) * p[1] + t * t * c[1]) for t in (k / 8 for k in range(9))]
    return o + [pts[-1]]
def bez(p): return [tuple((1 - t) ** 3 * p[0][k] + 3 * t * (1 - t) ** 2 * p[1][k] + 3 * t * t * (1 - t) * p[2][k] + t ** 3 * p[3][k] for k in (0, 1)) for t in (i / 16 for i in range(17))]
route = corner([(169, 185), (1067, 185), (1067, 620), (342, 620), (342, 1101), (528, 1101), (596, 1147)], 40) + bez([(596, 1147), (634, 1172), (670, 1200), (671, 1238)]) + bez([(671, 1238), (672, 1290), (622, 1314), (578, 1344)]) + bez([(578, 1344), (534, 1374), (498, 1400), (499, 1444)]) + corner([(499, 1444), (502, 1503), (100, 1503), (100, 1853), (1001, 1853)], 40)
route = [(x + 600, y + 620) for x, y in route]; A, B = route[0], route[-1]
def line(w): m = Image.new('L', (W, H)); ImageDraw.Draw(m).line(route, fill=255, width=w, joint='curve'); return m
red, dark = line(14), line(40); dr, dk = ImageDraw.Draw(red), ImageDraw.Draw(dark)
for (x, y), R in ((A, 78), (B, 78)):
    dk.ellipse([x - R - 14, y - R - 14, x + R + 14, y + R + 14], fill=255)
    for a, c, v in ((R, R - 13, 255), (R * .52, 0, 255)): dr.ellipse([x - a, y - a, x + a, y + a], fill=v); c and dr.ellipse([x - c, y - c, x + c, y + c], fill=0)
relief, red, dark = view(night), view(red), view(blur(dark, 5))
beam = Image.new('L', (OW, OH)); db = ImageDraw.Draw(beam)                                           # over each address a column of light, thinning out upwards
for (x, y), tall in ((A, 170), (B, 230)):
    X, Y = see(x, y)
    for k in range(tall): t = k / tall; w = 4.5 * (1 - t) + 1; db.line([X - w, Y - k, X + w, Y - k], fill=int(255 * (1 - t) ** .8))
relief = mul(relief, ImageChops.invert(scale(dark, .9)))

# far away and at the sides the city thins out into the night
edge = Image.new('L', (140, 100)); edge.putdata([int(255 * max(0, min(1, (1 - ((abs(x - 74) / 74) ** 3.2 + (abs(y - 52) / (53 if y < 52 else 50)) ** 3.4)) * 1.7))) for y in range(100) for x in range(140)]); edge = blur(edge.resize((OW, OH), Image.BICUBIC), 6)
relief = mul(relief, edge)
hot = ImageChops.lighter(red, beam); mask = hot.point(lambda v: 255 if v > 84 else 0)
out = Image.composite(Image.merge('RGB', (hot, Image.new('L', (OW, OH)), Image.new('L', (OW, OH)))), relief.convert('RGB'), mask)
out.save(D + '/../assets/city-relief.webp', quality=80, method=6, use_sharp_yuv=True)
print(os.path.getsize(D + '/../assets/city-relief.webp') // 1024, 'KB', [tuple(map(round, see(*p))) for p in (A, B)])
