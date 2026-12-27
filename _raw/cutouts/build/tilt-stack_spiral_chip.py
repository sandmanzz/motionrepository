from PIL import Image, ImageFilter, ImageChops, ImageEnhance, ImageOps, ImageStat
import os
R='/Users/chandra/StockMotion/'; L=R+'_raw/cutouts/lib/'; M=R+'motions/'
def put(src,dst,w=None,q=80,aq=92,fn=None):
    im=Image.open(src if '/' in src else L+src+'.webp'); im=im.convert('RGBA') if 'A' in im.getbands() else im.convert('RGB')
    if fn: im=fn(im)
    if w and w<im.width: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
    im.save(M+dst+'.webp',quality=q,alpha_quality=aq,method=6); print(dst,im.size,os.path.getsize(M+dst+'.webp')//1024,'KB')
T='tilt-stack/assets/'; S='spiral-index/assets/'; C='chip-drop/assets/'
for n in 'bun-top onion pickles cheese patty bun-bottom'.split(): put('layer-'+n,T+'layer-'+n,860,78)
for n in 'bun-top onion pickles cheese patty sauce bun-bottom'.split(): put('layer-'+n,S+'layer-'+n,900,78)
for n in 'bun-top lettuce tomato pickles cheese patty bun-bottom'.split(): put('layer-'+n,C+'layer-'+n,860,78)
put('pass',T+'pass',1800,74)
put('jacket-worn',T+'jacket-worn',None,80); put('button-terracotta',T+'button',110,86)
for n,w in [('shears',300),('spool',240),('needle',90),('button-pearl',150),('button-mustard',150)]: put(n,T+n,w,82)
for n in 'st-swatches st-camera star-balloon st-laptop'.split(): put(n,T+n,560,82)
for n in 'g-trench g-rust-shirt g-jumper g-camel-coat g-breton g-cord-blazer'.split(): put(n,T+n,420,76)
for n in 'jumper rust-shirt jeans cardigan tee blanket tartan cords'.split(): put('fold-'+n,C+'fold-'+n,700,78)
# chip icons: square canvas so every icon has the same optical size
def sq(im):
    k=max(im.size); o=Image.new('RGBA',(k,k),(0,0,0,0)); o.paste(im,((k-im.width)//2,(k-im.height)//2)); return o
def rot(d): return lambda im: sq(im.rotate(d,Image.BICUBIC,expand=True).crop(im.rotate(d,Image.BICUBIC,expand=True).getbbox()))
for n,d,f in [('st-clapper','motion',sq),('st-marker','type',rot(-38)),('st-box','packaging',sq),('st-camera','photo',sq),('st-laptop','interface',sq),('st-pencil','editorial',sq),('st-loupe','direction',sq)]: put(n,C+'icon-'+d,200,84,fn=f)
