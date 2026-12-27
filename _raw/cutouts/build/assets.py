# builds the pictures of drift-footer, chevron-lock and hop-block from the raw library
import os
from PIL import ImageStat
from PIL import Image, ImageFilter, ImageDraw, ImageEnhance, ImageOps, ImageChops
R='/Users/chandra/StockMotion/'; L=R+'_raw/cutouts/lib/'; M=R+'motions/'
def out(im,m,n,q=82,aq=92):
    d=M+m+'/assets/'; os.makedirs(d,exist_ok=True); im.save(d+n+'.webp',quality=q,alpha_quality=aq,method=6); print(m,n,im.size,os.path.getsize(d+n+'.webp')//1024,'KB')
def lib(n,w=None):
    i=Image.open(L+n+'.webp').convert('RGBA')
    return i.resize((w,round(i.height*w/i.width)),Image.LANCZOS) if w and w<i.width else i
def hang(i,k=.30,dx=.07,dy=.06,blur=.045,op=.34,tint=(52,40,28)):
    """bake the shadow a hung piece throws on the wall behind it; pad: 8% left/top, 22% right/bottom of the width"""
    w,h=i.size; l=round(w*.08); r=round(w*.22); c=Image.new('RGBA',(w+l+r,h+l+r),(0,0,0,0)); a=i.getchannel('A')
    for (ox,oy,b,o) in ((dx,dy,blur,op),(dx*.35,dy*.35,blur*.35,op*.6)):
        s=Image.new('L',c.size,0); s.paste(a,(round(l+w*ox),round(l+w*oy))); s=s.filter(ImageFilter.GaussianBlur(w*b)).point(lambda v:int(v*o))
        q=Image.new('RGBA',c.size,tint+(0,)); q.putalpha(s); c=Image.alpha_composite(c,q)
    c.alpha_composite(i,(l,l)); return c
def flat(a,b=60):
    """take the uneven light out of a texture"""
    f=a.filter(ImageFilter.GaussianBlur(b)); return Image.merge('RGB',[ImageChops.subtract(x,y,1,round(ImageStat.Stat(y).mean[0])) for x,y in zip(a.split(),f.split())])
def ramp(n,pts,vert=False):
    r=Image.new('L',(n,1))
    for i in range(n):
        for (p0,v0),(p1,v1) in zip(pts,pts[1:]):
            if p0<=i<=p1: r.putpixel((i,0),int(255*(v0+(v1-v0)*(i-p0)/(p1-p0)))); break
    return r.transpose(Image.ROTATE_270) if vert else r
def mirror(a):
    w,h=a.size;o=Image.new(a.mode,(2*w,2*h));o.paste(a,(0,0));o.paste(ImageOps.mirror(a),(w,0));o.paste(ImageOps.flip(o.crop((0,0,2*w,h))),(0,h));return o

p=Image.open(R+'_raw/cutouts/pass.png').convert('RGB')
steel=p.crop((180,1285,2500,1402))                       # the front lip of the real pass
steel=ImageEnhance.Color(steel).enhance(.75)

# ---- drift-footer
D='drift-footer'
v=Image.open(R+'_raw/akaru-projects/0-villa.png').convert('RGB'); v=ImageEnhance.Color(v).enhance(.62)
r,g,b=v.split(); v=Image.merge('RGB',(r.point(lambda x:min(255,int(x*1.03))),g,b.point(lambda x:int(x*.86)))); out(v.resize((2000,1131),Image.LANCZOS),D,'villa',74)
for n in ('table','light','bench','bin'): out(lib('obj-'+n),D,'obj-'+n,86)
out(lib('street',1900),D,'street',72,80)
for n,w in (('burger-double',560),('burger-chicken',480),('side-chilli-fries',480),('drink-cola',250),('prop-lamp',419)): out(lib(n,w),D,n)
out(steel.resize((2000,round(117*2000/2320)),Image.LANCZOS),D,'steel',80)
lk=Image.open(R+'_raw/outfit-loader/look-02.png').convert('RGB'); print('look bg',lk.getpixel((30,300)),lk.getpixel((1700,300)),lk.getpixel((30,1900)))
out(lk.crop((150,0,1650,2336)).resize((1100,1713),Image.LANCZOS),D,'look',78)
for n in ('breton','oxford','scarf','jeans','slip','cardigan'): out(hang(lib('g-'+n,400)),D,'g-'+n,80,86)
# the folded pile, three real folds on top of each other, one picture
f=[lib('fold-'+n,640) for n in ('tartan','jumper','jeans')]
pile=Image.new('RGBA',(700,600),(0,0,0,0)); y=600
for i,k in enumerate(reversed(f)):
    y-=k.height-(26 if i else 0); pile.alpha_composite(k,(30+(12,-8,4)[i],y))
out(pile.crop(pile.getbbox()),D,'pile')
# clothes peg: a slat of the oak bin, cut to a peg, with a steel spring
slat=Image.open(L+'obj-bin.webp').convert('RGB').crop((135,112,158,430)); slat=slat.resize((46,230),Image.LANCZOS)
slat=ImageEnhance.Brightness(slat).enhance(1.16)
gx=ramp(46,[(0,.62),(5,1),(26,.96),(40,.84),(45,.48)]).resize((46,230)); gy=ramp(230,[(0,1),(190,.94),(229,.66)],True).resize((46,230))
peg=slat
for t in (gx,gy): peg=ImageChops.multiply(peg,Image.merge('RGB',(t,t,t)))
peg=peg.convert('RGBA')
S=4; m=Image.new('L',(46*S,230*S),0); d=ImageDraw.Draw(m); d.polygon([(8*S,0),(38*S,0),(45*S,40*S),(45*S,229*S),(1*S,229*S),(1*S,40*S)],fill=255); m=m.filter(ImageFilter.GaussianBlur(5)).point(lambda v:255 if v>128 else 0).resize((46,230),Image.LANCZOS); peg.putalpha(m)
c=Image.new('RGBA',(78,250),(0,0,0,0)); s=Image.new('L',c.size,0); s.paste(m,(24,16)); s=s.filter(ImageFilter.GaussianBlur(6)).point(lambda v:int(v*.45)); q=Image.new('RGBA',c.size,(40,28,18,0)); q.putalpha(s); c=Image.alpha_composite(c,q); c.alpha_composite(peg,(12,4))
wire=Image.new('RGBA',c.size,(0,0,0,0)); wd=ImageDraw.Draw(wire)
for yy in (92,99,106):
    for t,col in ((0,(70,68,66)),(1,(150,148,146)),(2,(226,224,220)),(3,(170,168,166)),(4,(84,80,78))): wd.line([(9,yy+t),(61,yy+t+1)],fill=col+(255,))
wd.line([(10,111),(60,112)],fill=(40,26,14,110),width=3)
c=Image.alpha_composite(c,wire); out(c,D,'peg',90)

# ---- chevron-lock
C='chevron-lock'
for n,w in (('bun-top',900),('bun-bottom',900),('patty-cheese',900),('lettuce',880),('tomato',860),('sauce',880)): out(lib('layer-'+n,w),C,'layer-'+n,82)
for n,w in (('burger-double',599),('burger-honey',600),('side-chilli-fries',591),('prop-bag',383)): out(lib(n,w),C,n,80)
os.system(f'cp {M}bracket-scroll/assets/hour-griddle.webp {M}{C}/assets/griddle.webp')
out(steel.resize((2000,round(117*2000/2320)),Image.LANCZOS),C,'steel',78)
out(lib('button-terracotta'),C,'button',88)
os.system(f'cp {M}scatter-stats/assets/tex-denim.webp {M}{C}/assets/denim.webp; cp {M}scatter-stats/assets/tex-houndstooth.webp {M}{C}/assets/houndstooth.webp')
ln=Image.open(R+'_raw/cutouts/shirt-pressed.png').convert('RGB').crop((232,420,412,980)); ln=mirror(flat(ln,40)); out(ln,C,'linen',84)
for n,w in (('needle',110),('spool',276),('shears',320),('tape',243)): out(hang(lib(n,w),dx=.05,dy=.05,blur=.05,op=.5),C,n,84)

# ---- hop-block
H='hop-block'
out(lib('prop-box'),H,'box',88)
for n,w in (('pickles',640),('onion',640),('cheese',640)): out(lib('layer-'+n,w),H,'layer-'+n,82)
os.system(f'cp {M}akaru-projects/assets/cut-fries.webp {M}{H}/assets/fries.webp')
st=steel.resize((1400,round(117*1400/2320)),Image.LANCZOS); o=Image.new('RGB',(2800,st.height)); o.paste(st,(0,0)); o.paste(ImageOps.mirror(st),(1400,0)); out(o,H,'steel',78)
out(hang(lib('g-tee-white',460)),H,'tee',82)
out(hang(lib('g-camel-coat',357)),H,'coat',82); out(hang(lib('g-slip',265)),H,'slip',82); out(hang(lib('g-cardigan',460)),H,'cardigan',80)
for n in ('worn','mended'): out(hang(lib('jacket-'+n,480)),H,'jacket-'+n,80)
