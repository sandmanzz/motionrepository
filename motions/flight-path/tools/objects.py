"""Flight Path pictures. Cut-outs come from _raw/cutouts/lib; props get a soft contact shadow (light from the upper left), riders a separate cast shadow.
Run: python3 objects.py"""
import io, os, subprocess
from PIL import Image, ImageFilter
D = os.path.dirname(os.path.abspath(__file__)); R = D + "/../../../"; LIB = R + "_raw/cutouts/lib/"; OUT = D + "/../assets/"
def old(p): return Image.open(io.BytesIO(subprocess.check_output(["git", "-C", R, "show", "4a10acc:motions/" + p]))).convert("RGB")
def done(o, n, q=84): o.save(OUT + n + ".webp", quality=q, method=6); print(n, o.size, os.path.getsize(OUT + n + ".webp") // 1024, "KB")
def size(im, w): return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
def lay(name, out, w, rot=0, dark=.5, pad=.14, ink=(28, 14, 8)):
    im = Image.open(LIB + name + ".webp").convert("RGBA")
    if rot: im = im.rotate(rot, Image.BICUBIC, expand=True); im = im.crop(im.getchannel("A").getbbox())
    im = size(im, w); m = max(im.size); p = round(m * pad); s = (im.width + 2 * p, im.height + 2 * p); a = im.getchannel("A"); sh = Image.new("L", s)
    for off, blur, k in ((.04, .032, dark), (.010, .009, dark * .8)):
        q = Image.new("L", s); q.paste(a, (p + round(m * off), p + round(m * off * 1.25))); q = q.filter(ImageFilter.GaussianBlur(m * blur)).point(lambda v: int(v * k)); sh = Image.composite(Image.new("L", s, 255), sh, q)
    o = Image.new("RGBA", s, ink + (0,)); o.putalpha(sh); t = Image.new("RGBA", s); t.paste(im, (p, p)); o.alpha_composite(t); done(o, out)
def rider(name, w):
    im = size(Image.open(LIB + name + ".webp").convert("RGBA"), w); done(im, name, 86)
    p = round(w * .15); s = Image.new("L", (im.width + 2 * p, im.height + 2 * p)); s.paste(im.getchannel("A"), (p, p)); s = s.filter(ImageFilter.GaussianBlur(w * .035))
    o = Image.new("RGBA", s.size, (24, 12, 6, 0)); o.putalpha(s); done(size(o, 300), name + "-shadow", 70)
def photo(im, box, n, w=640, h=400):
    im = im.crop(box) if box else im; k = max(w / im.width, h / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); x, y = (im.width - w) // 2, (im.height - h) // 2; done(im.crop((x, y, x + w, y + h)), n, 80)
rider("plane-top", 640); rider("scooter-top", 230); 
for n in ("huila", "dalat", "crema", "tolima"): lay("pouch-" + n, "pouch-" + n, 348, dark=.62, pad=.11)
# the five stops of an order
photo(old("akaru-projects/assets/at-grill.webp"), (430, 200, 1190, 675), "stop-grill")
photo(Image.open(LIB + "pass.webp").convert("RGB"), (380, 560, 2380, 1420), "stop-pass")
f = old("chip-drop/assets/field.webp"); k = 860 / f.width; f = f.resize((860, round(f.height * k)), Image.LANCZOS); f = f.crop((110, f.height - 400, 750, f.height)).convert("RGBA")     # daylight grass and a park bench
b = size(Image.open(LIB + "obj-bench.webp").convert("RGBA"), 400); a = b.getchannel("A"); q = Image.new("L", f.size); q.paste(a.resize((b.width, round(b.height * .32))), (150, 262)); q = q.filter(ImageFilter.GaussianBlur(9)).point(lambda v: int(v * .7)); t = Image.new("RGBA", f.size, (24, 26, 12, 0)); t.putalpha(q); f.alpha_composite(t); f.alpha_composite(b, (120, 90)); done(f.convert("RGB"), "stop-park", 80)
st = Image.open(LIB + "street.webp").convert("RGBA"); bg = Image.new("RGBA", st.size, "#8f8a86"); bg.alpha_composite(st); photo(bg.convert("RGB"), (90, 560, 710, 950), "stop-door")
b = Image.open(D + "/../../scribble-path/assets/liner.webp").convert("RGB").crop((60, 1210, 700, 1610)); g = Image.new("RGBA", b.size); g.paste(b)
lay("prop-box", "_box", 290, dark=.6); lay("burger-double", "_bur", 250, dark=.6); x = Image.open(OUT + "_box.webp"); y = Image.open(OUT + "_bur.webp"); g.alpha_composite(x, (6, 30)); g.alpha_composite(y, (290, 80)); done(g.convert("RGB"), "stop-box", 80); os.remove(OUT + "_box.webp"); os.remove(OUT + "_bur.webp")
# the sewing table
n = size(Image.open(LIB + "needle.webp").convert("RGBA"), 110); done(n, "needle", 88)
s = Image.new("L", (190, 714)); s.paste(n.getchannel("A"), (40, 40)); s = s.filter(ImageFilter.GaussianBlur(6)); o = Image.new("RGBA", s.size, (0, 0, 0, 0)); o.putalpha(s); done(size(o, 95), "needle-shadow", 70)
for f, k, w, r in (("shears", "shears", 420, 38), ("spool", "spool", 300, 62), ("tape", "tape", 230, -24), ("button-terracotta", "button-1", 110, 0), ("button-pearl", "button-2", 110, 20), ("button-navy", "button-3", 110, 40)): lay(f, k, w, r, dark=.75, ink=(0, 0, 0))
lay("shirt-pressed", "shirt", 620, dark=.7, pad=.08, ink=(0, 0, 0))
