"""Photographed rods for rails: a steel one from the tray rail, a bronze one from the clothes rail. Run in the repo root."""
from PIL import Image
def solid(i):                                            # the rows where the rod is fully there
    a = i.getchannel('A').resize((1, i.height), Image.BOX); r = [y for y in range(i.height) if a.getpixel((0, y)) > 245]; return i.crop((0, r[0], i.width, r[-1] + 1))
t = Image.open('_raw/cutouts/lib/tray-rail.webp').convert('RGBA'); k = t.width / 1480
steel = solid(t.crop((round(262 * k), round(40 * k), round(1225 * k), round(76 * k))))
def loop(parts, fade=34):                                # parts one after the other with a soft seam, then mirrored: tiles without a joint
    W = sum(p.width for p in parts) - fade * (len(parts) - 1); o = Image.new('RGB', (W, parts[0].height)); x = 0
    for n, p in enumerate(parts):
        m = Image.new('L', p.size, 255)
        if n: [m.paste(round(255 * c / fade), (c, 0, c + 1, p.height)) for c in range(fade)]
        o.paste(p.convert('RGB'), (x, 0), m); x += p.width - fade
    r = Image.new('RGB', (W * 2, o.height)); r.paste(o, (0, 0)); r.paste(o.transpose(Image.FLIP_LEFT_RIGHT), (W, 0)); return r
s = Image.open('motions/scatter-stats/assets/rail.webp').convert('RGBA'); s = s.crop((0, 34, 1250, 60))
bronze = [solid(s.crop((a, 0, b, 26))) for a, b in ((206, 432), (500, 726), (794, 1020))]; h = min(b.height for b in bronze); bronze = [b.crop((0, 0, b.width, h)) for b in bronze]
S, B = loop([steel]), loop(bronze); print(S.size, B.size)
S.save('motions/hop-block/assets/rod-steel.webp', quality=90); B.save('motions/pixel-paint/assets/rod-bronze.webp', quality=92)
r = Image.open('motions/drift-footer/assets/rail.webp'); r.save('motions/hop-block/assets/rail-steel.webp', quality=90)
B.save('motions/mist-veil/assets/rod.webp', quality=92)
