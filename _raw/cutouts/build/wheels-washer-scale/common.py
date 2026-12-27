import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
L='/Users/chandra/StockMotion/_raw/cutouts/lib/'; M='/Users/chandra/StockMotion/motions/'
def lib(n): return Image.open(L+n+'.webp').convert('RGBA')
def src(p): return Image.open('/private/tmp/claude-501/s/476582661314/scratchpad/qa/a6/src/'+p)
def mot(p): return Image.open(M+p)
def fnoise(w,h,cell,seed,oct=3):
    r=np.random.RandomState(seed); out=np.zeros((h,w)); amp=1;tot=0
    for o in range(oct):
        c=max(1,cell/2**o); n=r.rand(int(h/c)+3,int(w/c)+3).astype('f4')
        im=Image.fromarray(n).resize((int(n.shape[1]*c),int(n.shape[0]*c)),Image.BICUBIC); a=np.asarray(im)[:h,:w]; out+=a*amp; tot+=amp; amp*=.5
    return out/tot
def _bx(a,r,ax):
    a=np.moveaxis(a,ax,0); n=a.shape[0]; p=np.concatenate([np.repeat(a[:1],r+1,0),a,np.repeat(a[-1:],r,0)]).astype('f8')
    c=np.cumsum(p,0); o=(c[2*r+1:]-c[:-2*r-1])/(2*r+1); return np.moveaxis(o,0,ax)
def blur(a,s):
    r=max(1,int(round(s*.98)))   # three box passes ~ gaussian
    for _ in range(3): a=_bx(_bx(a,r,0),r,1)
    return a.astype('f4')
def save(im,p,q=82):
    im.save(p,'WEBP',quality=q,alpha_quality=95,method=6); print(os.path.basename(p),im.size,os.path.getsize(p)//1024,'KB')
def arr(im): return np.asarray(im).astype('f4')/255
def img(a): return Image.fromarray((np.clip(a,0,1)*255+.5).astype('u1'))
