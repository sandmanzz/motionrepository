"""Scribble Path pictures: photo cut-outs from _raw/cutouts/lib with a soft contact shadow baked in (light from the upper left).
Run from anywhere: python3 objects.py. The padding is the same on every side (PAD of the object's width), so the CSS can undo it."""
import os
from PIL import Image, ImageFilter
D = os.path.dirname(os.path.abspath(__file__)); LIB = D + "/../../../_raw/cutouts/lib/"; AK = D + "/../../akaru-projects/assets/"; OUT = D + "/../assets/"
PAD = .14
def lay(src, name, w, rot=0, dark=.42, ink=(43, 22, 16)):
    im = Image.open(src).convert("RGBA")
    if rot: im = im.rotate(rot, Image.BICUBIC, expand=True); im = im.crop(im.getchannel("A").getbbox())
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); p = round(w * PAD); size = (w + 2 * p, im.height + 2 * p); a = im.getchannel("A")
    sh = Image.new("L", size)
    for off, blur, k in ((.045, .035, dark), (.012, .010, dark * .8)):          # a wide soft shadow and a tight contact shadow
        m = Image.new("L", size); m.paste(a, (p + round(w * off), p + round(w * off * 1.25))); m = m.filter(ImageFilter.GaussianBlur(w * blur)).point(lambda v: int(v * k))
        sh = Image.composite(Image.new("L", size, 255), sh, m)
    o = Image.new("RGBA", size, ink + (0,)); o.putalpha(sh); t = Image.new("RGBA", size); t.paste(im, (p, p)); o.alpha_composite(t)
    o.save(OUT + name + ".webp", quality=84, method=6); print(name, o.size, os.path.getsize(OUT + name + ".webp") // 1024, "KB")
def rider(src, name, w):                                                        # the picture plus its blurred silhouette as a separate cast shadow
    im = Image.open(src).convert("RGBA"); im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS); im.save(OUT + name + ".webp", quality=86, method=6)
    p = round(w * .3); s = Image.new("L", (im.width + 2 * p, im.height + 2 * p)); s.paste(im.getchannel("A"), (p, p)); s = s.filter(ImageFilter.GaussianBlur(w * .1))
    o = Image.new("RGBA", s.size, (43, 22, 16, 0)); o.putalpha(s); o.resize((s.width // 2, s.height // 2), Image.LANCZOS).save(OUT + name + "-shadow.webp", quality=70, method=6); print(name, im.size)
for n, f, w in (("balloon", "star-balloon", 420), ("swatches", "st-swatches", 420), ("laptop", "st-laptop", 520), ("pencil", "st-pencil", 340), ("clapper", "st-clapper", 420), ("box", "st-box", 440), ("camera", "st-camera", 500)): lay(LIB + f + ".webp", n, w)
rider(LIB + "st-marker.webp", "marker", 100)
for n, f, w in (("double", LIB + "burger-double", 560), ("pickles", LIB + "side-pickles", 360), ("dip", LIB + "pot-club", 340), ("fries", AK + "cut-fries", 300), ("shake", AK + "cut-vanilla", 300)): lay(f + ".webp", n, w, dark=.5)
rider(LIB + "prop-ketchup.webp", "bottle", 149)
f = Image.open(LIB + "form.webp").convert("RGBA"); f.save(OUT + "form.webp", quality=88, method=6); print("form", f.size, os.path.getsize(OUT + "form.webp") // 1024)
