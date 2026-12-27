"""Toned prints for iso-studio (run in motions/iso-studio): Food = heat camera, Fashion = cyanotype."""
from PIL import Image, ImageOps, ImageChops
def ramp(stops):                                                    # luminance → colour, as three lookup tables
    T = [[], [], []]
    for v in range(256):
        x = v / 255; k = max(i for i in range(len(stops) - 1) if stops[i][0] <= x); (a, c), (b, d) = stops[k], stops[k + 1]; t = (x - a) / (b - a)
        for n in range(3): p, q = int(c[1 + 2 * n:3 + 2 * n], 16), int(d[1 + 2 * n:3 + 2 * n], 16); T[n].append(round(p + (q - p) * t))
    return T
HEAT = ramp([(0, '#140603'), (.22, '#4a0f07'), (.45, '#a81f0c'), (.66, '#ea6a12'), (.85, '#f9b936'), (1, '#fff3cf')])
CYAN = ramp([(0, '#0e1a3a'), (.3, '#1d3a73'), (.6, '#5c86b4'), (.85, '#c3d6df'), (1, '#f3f3ea')])
def bake(src, dst, lut, w=900):
    i = Image.open(f'assets/{src}.webp').convert('RGBA'); i.thumbnail((w, w)); a = i.getchannel('A')
    l = ImageOps.autocontrast(i.convert('RGB').convert('L'), cutoff=1, mask=a.point(lambda v: 255 if v > 40 else 0))
    l = ImageChops.add(l, Image.effect_noise(l.size, 14), 1, -128)  # paper grain
    o = Image.merge('RGB', [l.point(t) for t in lut])
    if a.getextrema()[0] < 250: o.putalpha(a)
    o.save(f'assets/{dst}.webp', quality=78, method=5)
for n in ('double', 'hero', 'pass'): bake('food-' + n, 'heat-' + n, HEAT)
for n in ('stack', 'rail', 'table'): bake('fashion-' + n, 'blue-' + n, CYAN, 1000)
