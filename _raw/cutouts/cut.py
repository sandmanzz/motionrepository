"""Cut the contact sheets in this folder into single transparent WebP files (lib/<name>.webp)."""
import os
from collections import deque
from PIL import Image, ImageChops, ImageFilter
S = {
 'burgers': (3,2,'burger-single burger-double burger-chicken burger-garden burger-melt burger-honey'),
 'layers': (2,5,'layer-bun-top layer-cheese layer-lettuce layer-patty layer-tomato layer-patty-cheese layer-onion layer-sauce layer-pickles layer-bun-bottom'),
 'sides': (4,2,'side-rings side-tots side-slaw side-chilli-fries drink-cola drink-lemonade drink-choc side-pickles'),
 'dips': (5,3,'bite-fries bite-ring bite-bun bite-slider bite-pickle bite-chicken bite-tots bite-cheese pot-ketchup pot-honey pot-garlic pot-bbq pot-club pot-mustard burger-bacon'),
 'props': (3,3,'prop-ketchup prop-hot-sauce prop-bag prop-box prop-lamp prop-chilli scooter-top scooter-side cargo-bike'),
 'tops': (4,2,'g-jumper g-tartan-shirt g-tee-white g-rust-shirt g-cardigan g-breton g-oxford g-cord-shirt'),
 'outer': (4,2,'g-trench g-houndstooth-coat g-camel-coat g-cord-blazer g-slip g-white-dress g-striped-dress g-wool-jacket'),
 'bottoms': (5,2,'g-jeans g-black-jeans g-rust-cords g-linen-trousers g-denim-skirt g-tartan-skirt g-houndstooth-skirt g-scarf g-bag g-tee-navy'),
 'folded': (2,4,'fold-jumper fold-rust-shirt fold-jeans fold-cardigan fold-tee fold-blanket fold-tartan fold-cords'),
 'notions': (5,2,'button-terracotta button-pearl button-mustard button-navy spool needle tape iron shears pincushion'),
 'coat': (5,1,'coat-1-new coat-2-patched coat-3-short coat-4-dyed coat-5-remade'),
 'studio': (4,2,'st-swatches st-laptop st-pencil st-clapper st-box st-camera st-marker st-loupe'),
 'pouches': (5,2,'pouch-lagos pouch-sidamo pouch-huila pouch-dalat pouch-crema pouch-flores pouch-kivu pouch-tolima pouch-minas pouch-oaxaca'),
 'objects': (3,2,'obj-table obj-bench obj-light obj-bin plane-top star-balloon'),
}
os.makedirs('lib', exist_ok=True)
FINE = {'coat': 2}                                      # objects close together need a finer map than the usual 1/8
Q = 8
def save(im, n):
    im.save(f'lib/{n}.webp', quality=88, method=4); print(f'{n} {im.width}x{im.height}', end=' | ')
def clean(f):                                           # drop the faint haze the generator leaves in empty areas
    im = Image.open(f + '.png').convert('RGBA'); a = im.getchannel('A').point(lambda v: 0 if v < 14 else v); im.putalpha(a); return im
def solid(im): return im.getchannel('A').point(lambda v: 255 if v > 40 else 0)
def parts(im):                                          # connected parts of the small map: (cells, size)
    m = solid(im); w, h = (im.width + Q - 1) // Q, (im.height + Q - 1) // Q
    s = Image.new('L', (w * Q, h * Q)); s.paste(m); px = s.reduce(Q).load(); seen = set(); out = []
    for y in range(h):
        for x in range(w):
            if px[x, y] < 20 or (x, y) in seen: continue
            q = deque([(x, y)]); seen.add((x, y)); c = []
            while q:
                u, v = q.popleft(); c.append((u, v))
                for du in (-1, 0, 1):
                    for dv in (-1, 0, 1):
                        p = (u + du, v + dv)
                        if 0 <= p[0] < w and 0 <= p[1] < h and p not in seen and px[p] >= 20: seen.add(p); q.append(p)
            if len(c) > 768 // (Q * Q): out.append(c)
    return out, w, h
for f, (c, r, names) in S.items():
    if not os.path.exists(f + '.png'): continue
    if all(os.path.exists(f'lib/{n}.webp') for n in names.split()): continue
    Q = FINE.get(f, 8); im = clean(f); ps, w, h = parts(im); cells = {}
    for p in ps:
        xs = [a for a, _ in p]; ys = [b for _, b in p]
        cells.setdefault(int((min(ys) + max(ys) + 1) / 2 * r / h) * c + int((min(xs) + max(xs) + 1) / 2 * c / w), []).extend(p)
    for k, nm in enumerate(names.split()):
        m = Image.new('L', (w, h)); [m.putpixel(p, 255) for p in cells[k]]
        if Q == 8: m = m.filter(ImageFilter.MaxFilter(3))
        m = m.resize((w * Q, h * Q), 0).crop((0, 0) + im.size)
        o = im.copy(); o.putalpha(ImageChops.multiply(im.getchannel('A'), m)); save(o.crop(solid(o).getbbox()), nm)
for pair in (('jacket-worn', 'jacket-mended'), ('shirt-creased', 'shirt-pressed')):    # before and after share one crop box
    A = [clean(p) for p in pair]; b = ImageChops.lighter(solid(A[0]), solid(A[1])).getbbox()
    for a, p in zip(A, pair): save(a.crop(b), p)
for one in ('form', 'street'): a = clean(one); save(a.crop(solid(a).getbbox()), one)
Image.open('pass.png').convert('RGB').save('lib/pass.webp', quality=85, method=4)
# sheets without a regular grid: each picture is cut out of its own box (fractions of the sheet)
BOX = {
 'zip': {'zip-closed': (.05,0,.22,1), 'zip-left': (.32,0,.44,1), 'zip-right': (.56,0,.68,1), 'zip-pull': (.76,0,.97,1)},
 'softserve': {'ss-head': (0,0,.327,.70), 'ss-bowl': (.327,.1,.76,.63), 'ss-rope': (0,.72,.80,.93), 'ss-cone': (.785,0,1,1)},
 'machines': {'blender-full': (0,.1,.208,.85), 'blender-shake': (.208,.1,.415,.85), 'sewing-machine': (.39,.1,.75,.85), 'yarn-ball': (.75,.1,1,.85)},
 'fixtures': {'belt': (0,0,1,.17), 'tray-rail': (0,.2,1,.45), 'cubby': (0,.46,.40,1), 'peg': (.44,.46,.58,1), 'boxes': (.62,.46,1,1)},
 'rounds': {'turntable': (0,0,.5,.5), 'enamel-red': (.5,0,1,.5), 'tray-walnut': (0,.5,.49,1), 'board-walnut': (.49,.5,1,1)},
 'shop': {'dye-tub': (0,0,.5,.47), 'washer-door': (.5,0,1,.47), 'dial-scale': (0,.47,.5,1), 'round-rack': (.5,.47,1,1)},
 'interiors': {'drawer-felt': (0,0,.5,.5), 'linen-panel': (.5,0,1,.5), 'washer-knob': (0,.5,.5,1), 'tiles-cream': (.5,.5,1,1)},
 'chest': {'chest': (0,0,1,1)},
}
for f, B in BOX.items():
    if not os.path.exists(f + '.png') or all(os.path.exists(f'lib/{n}.webp') for n in B): continue
    im = clean(f); Q = 8
    for n, b in B.items():
        o = im.crop((round(b[0]*im.width), round(b[1]*im.height), round(b[2]*im.width), round(b[3]*im.height))); big = max(parts(o)[0], key=len)        # a neighbour may reach into the box: keep the largest part
        m = Image.new('L', parts(o)[1:]); [m.putpixel(p, 255) for p in big]; m = m.filter(ImageFilter.MaxFilter(3)).resize((m.width * Q, m.height * Q), 0).crop((0, 0) + o.size)
        o.putalpha(ImageChops.multiply(o.getchannel('A'), m)); save(o.crop(solid(o).getbbox()), n)
for one in ('coat-front', 'city'):
    if os.path.exists(one + '.png') and not os.path.exists(f'lib/{one}.webp'): Image.open(one + '.png').convert('RGB').save(f'lib/{one}.webp', quality=88, method=4)
