import os, sys
from PIL import Image, ImageFilter, ImageChops, ImageDraw, ImageEnhance, ImageOps
R='/Users/chandra/StockMotion/'; L=R+'_raw/cutouts/lib/'; M=R+'motions/'
def load(n): return Image.open(n if n.startswith('/') else L+n+'.webp').convert('RGBA')
def save(im,p,q=82):
    os.makedirs(os.path.dirname(p),exist_ok=True); im.save(p,'WEBP',quality=q,alpha_quality=90,method=6)
def fit(im,mw,mh):
    s=min(mw/im.width,mh/im.height,1); return im.resize((round(im.width*s),round(im.height*s)),Image.LANCZOS) if s<1 else im
WARM=(43,22,16)
def shade(size,mask,col,op):
    s=Image.new('RGBA',size,col+(0,)); s.putalpha(mask.point(lambda v:int(v*op))); return s
def stand(im,op=1.0,wide=1.0):
    """object standing on a surface: tight contact + soft shadow falling to the lower right"""
    w,h=im.size; a=im.getchannel('A'); band=a.crop((0,int(h*.9),w,h)).point(lambda v:255 if v>60 else 0).getbbox() or (0,0,w,1)
    x0,x1=band[0],band[2]; bw=x1-x0; px=round(w*.07); pb=round(max(bw*.10,8)); W,H=w+2*px,h+pb
    e=max(bw*.07,5)
    m1=Image.new('L',(W,H),0); ImageDraw.Draw(m1).ellipse((px+x0+bw*.03,h-e*1.9,px+x1-bw*.01,h+e*.16),fill=255); m1=m1.filter(ImageFilter.GaussianBlur(max(bw*.016,2)))
    m2=Image.new('L',(W,H),0); ImageDraw.Draw(m2).ellipse((px+x0+bw*.02,h-e*2,px+x1+bw*.05*wide,h+e*.62),fill=255); m2=m2.filter(ImageFilter.GaussianBlur(max(bw*.032,3)))
    o=Image.alpha_composite(shade((W,H),m2,WARM,.34*op),shade((W,H),m1,WARM,.55*op)); t=Image.new('RGBA',(W,H),WARM+(0,)); t.paste(im,(px,0)); return Image.alpha_composite(o,t)
def flat(im,col=WARM,op=.34,d=.022,b=.02):
    """object lying on (or hanging against) a surface: the outline falls to the lower right"""
    w,h=im.size; k=max(w,h); p=round(k*(d+b*2.2)); W,H=w+2*p,h+2*p; a=Image.new('L',(W,H),0); a.paste(im.getchannel('A'),(p,p))
    m1=ImageChops.offset(a,round(k*d),round(k*d*1.3)).filter(ImageFilter.GaussianBlur(k*b)); m2=ImageChops.offset(a,round(k*.004)+1,round(k*.006)+1).filter(ImageFilter.GaussianBlur(k*.005+.6))
    o=Image.alpha_composite(shade((W,H),m1,col,op),shade((W,H),m2,col,op*.9)); t=Image.new('RGBA',(W,H),col+(0,)); t.paste(im,(p,p)); return Image.alpha_composite(o,t)
def dye(im,hexc,g=1.0,ref=None,keep=None):
    """multiply dye over a neutral cloth: shading kept, colour replaced"""
    t=tuple(int(hexc[i:i+2],16) for i in (1,3,5)); a=im.getchannel('A'); lum=im.convert('RGB').convert('L')
    if ref is None:
        h=lum.histogram(a.point(lambda v:255 if v>200 else 0)); n=sum(h)*.80; c=0
        for i,v in enumerate(h):
            c+=v
            if c>=n: ref=i; break
    ch=[lum.point(lambda l,c=c:max(0,min(255,round(c*(l/ref)**g+max(0,l/ref-1)*90)))) for c in t]
    o=Image.merge('RGB',ch)
    if keep:
        s=im.convert('RGB').convert('HSV').getchannel('S').point(lambda v:max(0,min(255,(v-keep)*8))).filter(ImageFilter.GaussianBlur(.8)); o=Image.composite(im.convert('RGB'),o,s)
    o=o.convert('RGBA'); o.putalpha(a); return o
def vanilla(im):
    """pink shake to vanilla: only the pale pinks move, paper, straw and berries stay"""
    a=im.load()
    for y in range(im.height):
        for x in range(im.width):
            r,g,b=a[x,y]; mx,mn=max(r,g,b),min(r,g,b); s=(mx-mn)/(mx or 1)
            if mx==r and b>=g-2 and mx>90: k=1
            elif mx==r and mx>90: # hue 0..20 fades out towards the paper
                h=60*(g-b)/((mx-mn) or 1); k=max(0,min(1,(17-h)/8))
            else: k=0
            if s>.50: k*=max(0,(.60-s)/.10)
            if k:
                l=(r*.45+g*.45+b*.1)/255; l=min(1,l*1.05); t=(258*l**.90,234*l**.98,198*l**1.08); a[x,y]=tuple(min(255,round(v*(1-k)+w*k)) for v,w in zip((r,g,b),t))
    return im
