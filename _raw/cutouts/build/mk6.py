from q import *
from PIL import ImageEnhance,ImageChops,ImageOps
O="/Users/chandra/StockMotion/motions/dither-hand/assets/"
0 and quilt(Image.open(A+"linen0.png").convert("RGB").crop((30,0,220,500)),"linen",900,700,110,40,1,10,4,2,1)
0 and quilt(Image.open(A+"tops.png").convert("RGB").crop((1145,1055,1262,1300)),"oxford",700,400,90,34,1,9,4,2,1)
p=Image.open(R+"pass.png").convert("RGB")
m=p.crop((1125,130,1655,740)); w=Image.new("RGB",(1590,610)); w.paste(ImageOps.mirror(m),(0,0)); w.paste(m,(530,0)); w.paste(ImageOps.mirror(m),(1060,0)); w=w.resize((1100,422),Image.LANCZOS).filter(ImageFilter.GaussianBlur(13)); w=ImageEnhance.Contrast(w).enhance(1.1); w.save(O+"kitchen.webp",quality=88)
c=p.crop((150,1222,2550,1290)).resize((1400,200),Image.LANCZOS).filter(ImageFilter.GaussianBlur(3)); c=ImageEnhance.Brightness(ImageEnhance.Color(c).enhance(.5)).enhance(.8); c.save(O+"counter.webp",quality=86)
for n,k in(("linen",86),("oxford",84)):
  f=Image.open(A+n+".png").convert("RGB")
  if n=="oxford": f=ImageChops.multiply(ImageEnhance.Brightness(ImageEnhance.Color(f).enhance(.8)).enhance(1.12),Image.new("RGB",f.size,(222,240,246)))
  f.save(O+"fab-"+n+".webp",quality=k)
s=Image.new("RGB",(1700,1400)); s.paste(w,(0,0)); s.paste(c,(0,466)); s.paste(Image.open(A+"linen.png"),(0,680)); s.paste(Image.open(A+"oxford.png"),(920,680)); s.save("x.jpg")
