from common import *
from PIL import ImageDraw, ImageFilter
import sys
OUTD=M+'press-wheels/assets/'; Z=1.8; CW,CH=540,792; Q=2   # Z px per unit of the 300 x 440 box; Q supersampling of the hanger
src=lib('shirt-pressed')
# ---- the hanger: hook from the photo, wood re-cut from the photo's own grain and continued to full arms
HK=.36*Z; cx=430
hook=arr(src.crop((cx-75,0,cx+75,103)))
pw=arr(src.crop((385,112,475,150)).convert('RGB'))                        # wood grain
def wood(w,h,seed):
    g=np.concatenate([pw,pw[:,::-1]],1); g=np.concatenate([g,g[::-1]],0); im=img(g).resize((520,h if h>90 else 90),Image.BICUBIC); a=arr(im)
    t=np.tile(a,(max(1,h//a.shape[0]+1),w//a.shape[1]+2,1))[:h,seed*37%200:][:,:w]; m=t.mean((0,1)); return np.clip(m+(t-m)*.9,0,1)
def hanger():
    W,H=480,250; y,x=np.mgrid[0:H,0:W].astype('f4'); u=np.abs(x-W/2)
    yt=100+np.interp(u,[0,18,36,54,72,90,120,160,205,225],[0,2,8,19,32,43,56,71,92,112]); yb=np.interp(u,[0,14,40,75,110,160,205,225],[151,156,172,190,203,216,226,214])
    yt=blur(np.repeat(yt[:1],3,0),3)[1][None].repeat(H,0) if False else yt
    a=np.clip(np.minimum(y-yt,yb-y)+.5,0,1)*np.clip(224-u+.5,0,1); t=(y-yt)/np.maximum(yb-yt,1)
    c=wood(W,H,3); sh=1.08-.30*np.clip(t,0,1)**1.6+.10*np.exp(-((y-yt-3)/2.5)**2)-.22*np.exp(-((yb-y)/3)**2)-.10*(x-W/2)/W; c=np.clip(c*sh[...,None],0,1)
    o=np.dstack([c,a]); h=np.zeros((H,W,4)); h[0:103,W//2-75:W//2+75]=hook; h[101:]=0
    al=o[...,3:]+h[...,3:]*(1-o[...,3:]); rgb=(o[...,:3]*o[...,3:]+h[...,:3]*h[...,3:]*(1-o[...,3:]))/np.maximum(al,1e-4)
    im=img(np.dstack([rgb,al])); return im.resize((round(W*HK),round(H*HK)),Image.LANCZOS)
def clips(width):                                                        # bar hanger for waistbands; width in units
    W=int((width+26)/.36); H=200; cxx=W/2; y,x=np.mgrid[0:H,0:W].astype('f4'); u=np.abs(x-cxx)
    yt=104+np.clip(u/ (W/2),0,1)*0+np.where(u<30,-9*np.cos(u/30*np.pi/2)**2,0); yb=130
    a=np.clip(np.minimum(y-yt,yb-y)+.5,0,1)*np.clip(W/2-2-u,0,1); t=(y-yt)/np.maximum(yb-yt,1); c=wood(W,H,5)*(1.08-.34*np.clip(t,0,1)**1.7+.1*np.exp(-((y-yt-3)/2.5)**2))[...,None]
    h=np.zeros((H,W,4)); h[0:100,W//2-75:W//2+75]=hook[:100]; al=a[...,None]+h[...,3:]*(1-a[...,None]); rgb=(c*a[...,None]+h[...,:3]*h[...,3:]*(1-a[...,None]))/np.maximum(al,1e-4)
    prof=lambda v:np.interp(v,[-1,-.7,-.4,-.1,.2,.55,.85,1],[.36,.62,.95,.80,.56,.44,.66,.36])
    for s in (-1,1):
        X=x-(cxx+s*(W/2-13/.36+4)); v=X/13
        k=np.clip(13-np.abs(X)+.5,0,1)*np.clip(np.minimum(y-99,176-y)+.5,0,1); col=prof(v)*.86*(1-.16*(y-97)/85)
        col=np.where(np.abs(y-140)<1.6,col*.5,col); col=np.where(np.abs(y-143)<1.2,np.minimum(1,col*1.35),col); d=np.hypot(X,y-117); col=np.where(d<4,.35+.4*np.clip(-(X+y-117)/7+.5,0,1),col)
        k=k[...,None]; rgb=rgb*(1-k)+np.stack([col,col*.985,col*.955],-1)*k; al=np.maximum(al,k)
    im=img(np.clip(np.dstack([rgb,al]),0,1)); return im.resize((round(W*HK),round(H*HK)),Image.LANCZOS)
HANG=hanger()
# id: (height in units, x0 of the opening's coords, points of the neck opening in photo px)
T={
'tee-white':(258,142,[(43,0),(52,20),(70,36),(92,45),(115,47),(138,45),(160,35),(178,18),(186,0)]),
'breton':(285,136,[(46,0),(53,20),(72,34),(100,40),(127,38),(155,30),(172,16),(181,0)]),
'tartan-shirt':(300,118,[(62,0),(69,30),(86,58),(119,84),(151,58),(165,30),(172,0)]),
'jumper':(278,137,[(58,0),(65,23),(93,38),(120,44),(148,38),(175,22),(182,0)]),
'striped-dress':(372,51,[(58,0),(69,16),(86,25),(113,29),(141,23),(155,13),(162,0)]),
'coat-1-new':(306,154,[(50,0),(55,44),(72,85),(119,139),(155,85),(177,44),(182,0)]),
'wool-jacket':(262,143,[(69,0),(71,37),(83,71),(110,99),(138,71),(149,37),(151,0)]),
'houndstooth-coat':(376,57,[(80,0),(82,58),(100,120),(108,139),(124,106),(140,51),(143,0)]),
'tee-navy':(258,112,[(55,0),(62,23),(83,43),(110,51),(138,44),(158,27),(165,0)]),
'oxford':(302,130,[(58,0),(65,34),(83,58),(107,80),(141,58),(156,34),(163,0)]),
'cardigan':(292,132,[(50,0),(53,34),(72,85),(112,176),(151,92),(172,37),(175,0)]),
'slip':(330,0,None),
'jacket-mended':(292,257,[(96,0),(98,61),(118,106),(180,160),(236,117),(276,61),(281,0)]),
'cord-blazer':(290,125,[(67,0),(69,72),(93,154),(110,212),(127,154),(148,72),(151,0)]),
'camel-coat':(376,68,[(83,0),(86,58),(103,133),(119,178),(133,120),(141,58),(142,0)]),
'trench':(376,59,[(79,0),(83,51),(103,92),(115,111),(138,65),(149,30),(151,0)]),
}
B={'denim-skirt':238,'jeans':366,'tartan-skirt':246,'black-jeans':366,'rust-cords':362,'houndstooth-skirt':196}
def edge(g,off):                                                          # soft shade under the hanger on the lining
    return g
def finish(c,n): save(c,OUTD+'rail-'+n+'.webp',82)
only=sys.argv[1:]
for n,(hu,x0,op) in T.items():
    if only and n not in only: continue
    g=lib(n if n in('coat-1-new','jacket-mended') else 'g-'+n); g=g.crop(g.getbbox()); k=hu*Z/g.height; gs=g.resize((round(g.width*k),round(g.height*k)),Image.LANCZOS)
    c=Image.new('RGBA',(CW,CH)); hx=round(CW/2-HANG.width/2); top=round((147*.36+1)*Z) if op else round((149*.36)*Z)
    if op:
        mx=(op[0][0]+op[-1][0])/2+x0; gx=round(CW/2-mx*k); py=top
        lay=Image.new('RGBA',(CW,CH)); lay.paste(gs,(gx,py))
        m=Image.new('L',(CW*3,CH*3)); P=[((gx+(x0+px)*k)*3,(py+pyy*k)*3) for px,pyy in op]; P=[(P[0][0],0)]+P+[(P[-1][0],0)]; ImageDraw.Draw(m).polygon(P,fill=255); m=m.resize((CW,CH),Image.LANCZOS)
        ga=lay.getchannel('A'); mm=np.maximum(arr(m),1-arr(ga)*(np.arange(CH)[:,None]>top+40)-(np.arange(CH)[:,None]>top+40)*(1-arr(ga)));  # the opening, and the air above the collar
        mm=np.where(np.arange(CH)[:,None]<=top+40,np.maximum(arr(m),1-arr(ga)),arr(m))
        # outside the opening nothing may show below the collar line
        hl=Image.new('RGBA',(CW,CH)); hl.paste(HANG,(hx,round(1*Z))); ha=arr(hl); lim=np.zeros((CH,CW)); lim[:]=mm; X=np.arange(CW)[None]; out=(X<P[0][0]/3-2)|(X>P[-1][0]/3+2); lim=np.where(out,0,lim); ha[...,3]*=lim
        sh=blur(np.roll(np.roll(ha[...,3],7,0),4,1),5)*arr(m)*.5; a=arr(lay); a[...,:3]*=(1-sh)[...,None]; c=img(a); c.alpha_composite(img(ha))
    else:                                                                # straps over the arms
        hl=Image.new('RGBA',(CW,CH)); hl.paste(HANG,(hx,round(1*Z))); c.alpha_composite(hl); c.alpha_composite(gs,(round(CW/2-gs.width/2-2),round(62*Z)))
    finish(c,n)
for n,hu in B.items():
    if only and n not in only: continue
    g=lib('g-'+n); g=g.crop(g.getbbox()); k=hu*Z/g.height; gs=g.resize((round(g.width*k),round(g.height*k)),Image.LANCZOS)
    al=arr(gs.getchannel('A'))[6]; al=arr(gs.getchannel('A'))[24]; idx=np.where(al>.5)[0]; ww=(idx[-1]-idx[0])/Z; h=clips(ww-30); c=Image.new('RGBA',(CW,CH)); top=round((156*.36+1)*Z); mid=(idx[0]+idx[-1])/2
    a=np.zeros((CH,CW,4)); lay=Image.new('RGBA',(CW,CH)); lay.paste(gs,(round(CW/2-mid),top)); hl=Image.new('RGBA',(CW,CH)); hl.paste(h,(round(CW/2-h.width/2),round(Z)))
    sh=blur(np.roll(np.roll(arr(hl)[...,3],4,0),3,1),3)*.45; a=arr(lay); a[...,:3]*=(1-sh)[...,None]; c=img(a); c.alpha_composite(hl); finish(c,n)
import glob
L=[n for n in list(T)+list(B)]; s=Image.new('RGB',(8*240,3*352),(228,220,205))
for i,n in enumerate(L):
    im=Image.open(OUTD+f'rail-{n}.webp').convert('RGBA').resize((236,346),Image.LANCZOS); s.paste(im,(i%8*240,i//8*352),im)
s.save('rail.jpg',quality=92)
