from PIL import Image, ImageFilter, ImageDraw, ImageChops
import math
R='/Users/chandra/StockMotion/'; L=R+'_raw/cutouts/lib/'; O=R+'motions/word-blocks/assets/'
G=lambda i,s:i.filter(ImageFilter.GaussianBlur(s))
def mul(i,m): return ImageChops.multiply(i,Image.merge('RGB',[m]*3))
def ramp(w,h,f):
    p=Image.new('L',(64,64)); q=p.load()
    for y in range(64):
        for x in range(64): q[x,y]=max(0,min(255,int(255*f((x+.5)/64,(y+.5)/64))))
    return p.resize((w,h),Image.BICUBIC)
# ---- food: walnut board ----
N=1100; b=Image.open('w1.ppm').convert('RGB'); b=mul(b,ramp(N,N,lambda x,y:1.02-.22*(x*.5+y*.5)))
ring=Image.new('L',(N,N),255); d=ImageDraw.Draw(ring); d.ellipse((38,38,N-38,N-38),outline=120,width=5); b=mul(b,G(ring,1.2))
hi=Image.new('L',(N,N),0); d=ImageDraw.Draw(hi); d.ellipse((5,5,N-5,N-5),outline=90,width=5); b=ImageChops.screen(b,Image.merge('RGB',[G(hi,2)]*3))
a=Image.new('L',(N*2,N*2),0); ImageDraw.Draw(a).ellipse((4,4,N*2-4,N*2-4),fill=255); b.putalpha(a.resize((N,N),Image.LANCZOS)); b.save(O+'board.webp',quality=76,method=6)
# ---- food: kraft faces ----
bag=Image.open(L+'prop-bag.webp').convert('RGBA'); box=Image.open(L+'prop-box.webp').convert('RGBA'); print(bag.size,box.size)
k=box.convert('RGB').crop((78,140,360,232)); W,H=600,420
base=k.resize((W,round(k.height*W/k.width)),Image.LANCZOS); K=Image.new('RGB',(W,H)); K.paste(base,(0,0)); K.paste(base.transpose(Image.FLIP_TOP_BOTTOM),(0,base.height)); K.paste(base,(0,base.height*2))
lo=G(K.convert('L'),40); m=sum(i*n for i,n in enumerate(lo.histogram()))/(W*H)   # even out the photo's own light
K=ImageChops.multiply(K,Image.new('RGB',(W,H),(255,255,255))); px=K.load(); q=lo.load()
for y in range(H):
    for x in range(W): px[x,y]=tuple(min(255,int(c*(m/q[x,y])*1.3)) for c in px[x,y])
def side(tab):
    lid=int(H*.66); s=mul(K,ramp(W,H,lambda x,y:.84-.16*y))
    m=Image.new('L',(W*2,H*2),0); d=ImageDraw.Draw(m); d.rectangle((0,0,W*2,lid*2),fill=255)
    if tab: d.polygon([(W-150,lid*2),(W-128,lid*2+54),(W+128,lid*2+54),(W+150,lid*2)],fill=255)
    m=m.resize((W,H),Image.LANCZOS); sh=Image.new('L',(W,H),0); sh.paste(m,(0,8)); sh=G(sh,7); s=mul(s,sh.point(lambda v:255-int(v*.55)))
    t=mul(K.transpose(Image.ROTATE_180),ramp(W,H,lambda x,y:1.08-.10*y)); s.paste(t,(0,0),m)
    e=ImageChops.subtract(m,ImageChops.offset(m,0,-3)); s=ImageChops.screen(s,Image.merge('RGB',[e.point(lambda v:v//5)]*3))
    return mul(s,ramp(W,H,lambda x,y:1-.12*max(0,abs(x-.5)*2-.86)/.14-.12*max(0,.05-y)/.05))
side(True).save(O+'kraft-front.webp',quality=70,method=6); side(False).save(O+'kraft-side.webp',quality=70,method=6)
T=Image.new('RGB',(W,W)); T.paste(K,(0,0)); T.paste(K.transpose(Image.FLIP_TOP_BOTTOM),(0,H)); T=mul(T,ramp(W,W,lambda x,y:1.04-.09*(x+y)/2-.10*max(0,max(abs(x-.5),abs(y-.5))*2-.94)/.06)); T.save(O+'kraft-lid.webp',quality=70,method=6)
# ---- vehicles ----
for n,w in [('cargo-bike',420),('scooter-side',300)]:
    i=Image.open(L+n+'.webp').convert('RGBA'); i.resize((w,round(i.height*w/i.width)),Image.LANCZOS).save(O+n+'.webp',quality=82,method=6)
# ---- fashion: oak ----
o=Image.open('w2.ppm').convert('RGB'); o2=Image.open('w3.ppm').convert('RGB').transpose(Image.ROTATE_90)
o.save(O+'oak.webp',quality=74,method=6)
mul(o2,ramp(560,560,lambda x,y:.62+.38*min(1,y/.35)-.18*max(0,abs(x-.5)*2-.7)/.3)).save(O+'oak-back.webp',quality=74,method=6)
S=['rust-shirt','oxford','tartan-shirt','rust-cords','linen-trousers','jeans','houndstooth-coat','camel-coat','trench','breton','jumper','cardigan','striped-dress','white-dress','slip','cord-blazer','jacket-mended','wool-jacket']
for n in S:
    i=Image.open(L+(n if n.startswith('jacket') else 'g-'+n)+'.webp').convert('RGBA'); i.thumbnail((500,520),Image.LANCZOS); i.save(O+'g-'+n.replace('jacket-mended','denim-jacket')+'.webp',quality=80,method=6)
C=Image.new('RGB',(1900,900),'white'); x=0
for n in ['kraft-front','kraft-side','kraft-lid']: i=Image.open(O+n+'.webp').convert('RGB'); C.paste(i,(x,0)); x+=620
for j,n in enumerate(['oak','oak-back']): C.paste(Image.open(O+n+'.webp').convert('RGB').resize((280,280)),(j*300,610))
i=Image.open(O+'board.webp'); i=i.resize((280,280)); C.paste(i,(620,610),i); C.save('c.jpg')
