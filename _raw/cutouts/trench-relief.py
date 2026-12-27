"""particle-hero (Fashion): the trench photo taken apart into five pattern pieces, as a relief the particles can sample.
Bright = dense, black = empty, pure red = the cut lines. Writes motions/particle-hero/assets/trench-relief.webp"""
from PIL import Image, ImageDraw, ImageFilter, ImageOps, ImageChops
import os
D = os.path.dirname(os.path.abspath(__file__)); W, H = 920, 515; K = 2
coat = Image.open(D + '/lib/g-trench.webp').convert('RGBA'); w, h = coat.size; A = coat.getchannel('A').point(lambda v: 255 if v > 128 else 0)
g = ImageOps.autocontrast(coat.convert('L'), cutoff=2, mask=A)
g = ImageChops.add(g.filter(ImageFilter.UnsharpMask(3, 220, 2)).point(lambda v: int(24 + 231*(v/255)**1.5)), Image.new('L', g.size, 0))
# outlines in photo fractions; the photo's own edge does the rest
P = {'sleeve-l': [(0, .13), (.16, .07), (.24, .12), (.262, .3), (.2, .45), (.183, .6), (0, .62)],
     'sleeve-r': [(1, .13), (.8, .07), (.755, .12), (.742, .3), (.8, .45), (.827, .6), (1, .62)],
     'bodice':   [(.2, 0), (.8, 0), (.72, .13), (.73, .335), (.28, .335), (.27, .13)],
     'belt':     [(.27, .332), (.74, .332), (.74, .398), (.27, .398)],
     'skirt':    [(.25, .4), (.75, .4), (1, 1), (0, 1)]}
def piece(n):
    m = Image.new('L', (w, h)); ImageDraw.Draw(m).polygon([(x*w, y*h) for x, y in P[n]], fill=255); m = ImageChops.multiply(m, A); b = m.getbbox(); return g.crop(b), m.crop(b)
out = Image.new('RGB', (W*K, H*K))
def lay(n, cx, cy, height, rot=0):
    a, m = piece(n); s = height*K/a.height; pad = 34; size = (int(a.width*s), int(a.height*s))
    c, k = Image.new('L', (size[0]+pad*2, size[1]+pad*2)), Image.new('L', (size[0]+pad*2, size[1]+pad*2)); c.paste(a.resize(size, Image.LANCZOS), (pad, pad)); k.paste(m.resize(size, Image.LANCZOS), (pad, pad))
    c, k = c.rotate(rot, Image.BICUBIC, expand=True), k.rotate(rot, Image.BICUBIC, expand=True).filter(ImageFilter.MedianFilter(9)).point(lambda v: 255 if v > 128 else 0)
    ring = ImageChops.subtract(k.filter(ImageFilter.MaxFilter(33)), k.filter(ImageFilter.MaxFilter(23)))          # the cut line, just outside the cloth
    p = (int(cx*K - c.width/2), int(cy*K - c.height/2)); out.paste((255, 0, 0), p, ring); out.paste(c.convert('RGB'), p, k)
lay('sleeve-l', 92, 262, 410, 4); lay('bodice', 312, 186, 300); lay('belt', 312, 420, 70, -3); lay('skirt', 592, 262, 450); lay('sleeve-r', 834, 262, 410, -4)
out.resize((W, H), Image.BOX).save(D + '/../../motions/particle-hero/assets/trench-relief.webp', lossless=True)
