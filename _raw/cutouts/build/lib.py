from PIL import Image, ImageFilter, ImageEnhance, ImageChops, ImageDraw
import os
R="/Users/chandra/StockMotion/"; L=R+"_raw/cutouts/lib/"; M=R+"motions/"; S="/private/tmp/claude-501/s/476582661314/scratchpad/qa/a10/"
def lib(n): return Image.open(L+n+".webp").convert("RGBA")
def mo(p): return Image.open(M+p).convert("RGBA")
def fit(im,w=None,h=None):
    k=(w/im.width) if w else (h/im.height)
    return im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS)
def shadow(im,blur,op,color=(20,12,6),sy=1.0):
    a=im.getchannel("A").point(lambda v:int(v*op)); pad=blur*3
    s=Image.new("RGBA",(im.width+2*pad,im.height+2*pad),color+(0,)); m=Image.new("L",s.size,0); m.paste(a,(pad,pad)); m=m.filter(ImageFilter.GaussianBlur(blur)); s.putalpha(m); return s,pad
def put(c,im,x,y,sh=None):
    """sh=(dx,dy,blur,opacity)"""
    if sh:
        s,p=shadow(im,sh[2],sh[3]); c.alpha_composite(s,(0,0)) if False else paste(c,s,x+sh[0]-p,y+sh[1]-p)
    paste(c,im,x,y)
def paste(c,im,x,y):
    x=int(x);y=int(y); l=max(0,-x);t=max(0,-y); r=min(im.width,c.width-x);b=min(im.height,c.height-y)
    if r>l and b>t: c.alpha_composite(im.crop((l,t,r,b)),(x+l,y+t))
def ground(c,x,y,w,h,op,blur,color=(20,12,6)):
    m=Image.new("L",c.size,0); ImageDraw.Draw(m).ellipse((x-w/2,y-h/2,x+w/2,y+h/2),fill=int(255*op)); m=m.filter(ImageFilter.GaussianBlur(blur)); s=Image.new("RGBA",c.size,color+(0,)); s.putalpha(m); c.alpha_composite(s)
def save(im,path,q=82,w=None,h=None):
    if w or h: im=fit(im,w,h)
    os.makedirs(os.path.dirname(M+path),exist_ok=True); im.save(M+path,"WEBP",quality=q,method=6,alpha_quality=92); print(path,im.size,os.path.getsize(M+path)//1024,"KB")
def trim(im,p=0):
    b=im.getchannel("A").point(lambda v:255 if v>6 else 0).getbbox(); return im.crop((max(0,b[0]-p),max(0,b[1]-p),min(im.width,b[2]+p),min(im.height,b[3]+p)))
def cover(im,w,h,ax=.5,ay=.5):
    k=max(w/im.width,h/im.height); im=fit(im,w=round(im.width*k)+1); x=int((im.width-w)*ax);y=int((im.height-h)*ay); return im.crop((x,y,x+w,y+h))
def view(im,name,bg="#c9c0b0",mx=1400):
    b=Image.new("RGB",im.size,bg); b.paste(im,(0,0),im if im.mode=="RGBA" else None); b.thumbnail((mx,mx)); b.save(S+name+".jpg",quality=88)
