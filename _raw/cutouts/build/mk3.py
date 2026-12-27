from q import *
from PIL import ImageOps,ImageChops,ImageEnhance
M="/Users/chandra/StockMotion/motions/"; G=M+"split-gate/assets/"
import os
sat=Image.open("/Users/chandra/StockMotion/_raw/outfit-loader/look-06.png").convert("RGB").crop((560,1290,1230,1890))
# cloth folds as light and shade only, taken from the satin photo
f=ImageOps.autocontrast(sat.split()[0].filter(ImageFilter.GaussianBlur(7)),cutoff=2)
f=f.point(lambda v:int(112+143*(v/255)**.8)); f.save("out/folds.png")
def w(i,n,q,a=None): i.save(G+n,quality=q,method=6,**({"alpha_quality":a} if a else {})); print(n,os.path.getsize(G+n)//1024)
w(f,"folds.webp",70)
c=Image.open("crumb.png").convert("RGB"); c=ImageEnhance.Brightness(ImageEnhance.Color(c).enhance(.9)).enhance(.95); w(c.crop((0,0,1600,640)),"tex-crumb.webp",58)
for n,src in (("patty","tex-crust"),("fries","tex-fries")):
  p=G+src+".webp"
  if os.path.exists(p): i=Image.open(p).convert("RGB"); w(i.crop((0,250,1152,250+300)),"band-%s.webp"%n,74)
for n,q in (("cheese",80),("pickles",78),("slaw",76)):
  i=Image.open("out/band-%s.png"%n); w(i.resize((2134,200),Image.LANCZOS),"band-%s.webp"%n,q,90)
for n in ("pickles","slaw"): w(Image.open("out/band-%s-back.png"%n).resize((1600,150),Image.LANCZOS),"band-%s-back.webp"%n,62)
for n in ("tooth-l","tooth-r"): w(Image.open("out/%s.png"%n),"zip-%s.webp"%n,88,95)
w(Image.open("out/pull.png"),"zip-pull.webp",88,95)
co=Image.open(L+"g-houndstooth-coat.webp"); w(co,"coat.webp",82,95)
l=Image.open("linen.png")
