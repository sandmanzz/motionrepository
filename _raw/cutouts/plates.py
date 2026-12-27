"""Plates for pack-rings (Food): real food photos set on a white stoneware plate. Writes motions/pack-rings/assets/plate-*.webp"""
from PIL import Image, ImageDraw, ImageFilter, ImageChops
import os
D = os.path.dirname(os.path.abspath(__file__)); L = D + '/lib/'; M = D + '/../../motions/'; S = 1080
def disc(r, blur=0):
    m = Image.new('L', (S, S)); ImageDraw.Draw(m).ellipse((S/2-r, S/2-r, S/2+r, S/2+r), fill=255); return m.filter(ImageFilter.GaussianBlur(blur)) if blur else m
def tilt(a, b):                                        # light from the upper left
    g = Image.linear_gradient('L').resize((S, S)).rotate(45, Image.BICUBIC, expand=False, fillcolor=128); return Image.composite(Image.new('RGB', (S, S), b), Image.new('RGB', (S, S), a), g)
def plate():
    o = Image.new('RGBA', (S, S)); R = S/2 - 10
    o.paste(tilt('#fbf8f1', '#d9d2c4'), (0, 0), disc(R)); o.paste(tilt('#cfc7b7', '#f4efe5'), (0, 0), ImageChops.multiply(disc(R*.74, 5), disc(R)))
    o.paste(tilt('#f1ece1', '#fbf8f2'), (0, 0), disc(R*.71, 7))
    speck = Image.effect_noise((S, S), 60).point(lambda v: 60 if v > 226 else 0); o.paste(Image.new('RGB', (S, S), '#8a7a62'), (0, 0), ImageChops.multiply(speck, disc(R))); return o
Z = 1.34                                               # food fills the plate: it is shown small
def put(o, im, w, x=0, y=0, rot=0):
    w, x, y = w*Z, x*Z, y*Z
    im = im.convert('RGBA'); im = im.resize((int(w), int(im.height*w/im.width)), Image.LANCZOS)
    if rot: im = im.rotate(rot, Image.BICUBIC, expand=True)
    p = (int(S/2+x-im.width/2), int(S/2+y-im.height/2)); sh = Image.new('L', (S, S)); sh.paste(im.getchannel('A'), (p[0]+14, p[1]+22)); sh = sh.filter(ImageFilter.GaussianBlur(16)).point(lambda v: int(v*.5))
    o.paste(Image.new('RGB', (S, S), '#2b1610'), (0, 0), sh); o.alpha_composite(Image.new('RGBA', (S, S)), (0, 0)); t = Image.new('RGBA', (S, S)); t.paste(im, p); o.alpha_composite(t)
def lib(n): return Image.open(L + n + '.webp')
def cut(n): return Image.open(M + 'akaru-projects/assets/cut-' + n + '.webp')
def save(o, n): o.resize((340, 340), Image.LANCZOS).save(M + 'pack-rings/assets/plate-' + n + '.webp', quality=86, method=5)
o = plate(); [put(o, lib('bite-ring'), 370, *p) for p in ((-150, -110), (150, -90), (0, 130))]; save(o, 'rings')
o = plate(); [put(o, lib('bite-chicken'), 220, *p) for p in ((-170, 10, 24), (10, -20, -8), (180, 20, 152))]; save(o, 'chicken')
o = plate(); [put(o, lib('bite-cheese'), 128, *p) for p in ((-190, -10, 10), (-60, 10, -6), (70, -10, 14), (200, 10, -4))]; save(o, 'cheese')
o = plate(); [put(o, lib('bite-pickle'), 130, *p) for p in ((-170, 0, -14), (-55, 10, 8), (65, -5, -5), (180, 5, 12))]; save(o, 'pickle')
o = plate(); [put(o, lib('bite-tots'), 250, *p) for p in ((-160, -60, 20), (150, -80, -30), (0, 130, 80))]; save(o, 'tots')
o = plate(); [put(o, lib('bite-fries'), 250, *p) for p in ((-170, 10, 30), (10, -30, -4), (170, 20, -38), (0, 120, 88))]; save(o, 'fries')
o = plate(); put(o, cut('mayo'), 330, -140, -130); put(o, cut('ketchup'), 330, 150, -90); put(o, cut('mustard'), 330, 0, 170); save(o, 'dips')
o = plate(); src = Image.open(M + 'pack-rings/assets/dish-club.webp').convert('RGB').resize((S, S), Image.LANCZOS)   # the burger lies on its round of paper
r = 420; o.paste(Image.new('RGB', (S, S), '#2b1610'), (8, 14), disc(r, 14).point(lambda v: v*2//5)); im = src.resize((r*2, r*2), Image.LANCZOS); t = Image.new('RGB', (S, S)); t.paste(im, (S//2-r, S//2-r)); o.paste(t, (0, 0), disc(r-3, 1)); save(o, 'club')
