from q import *
from PIL import ImageDraw,ImageChops,ImageEnhance
import random
O="/Users/chandra/StockMotion/motions/screen-tornado/assets/"; LK="/Users/chandra/StockMotion/_raw/outfit-loader/"
# cloth
c=Image.open(LK+"look-01.png").convert("RGB").crop((440,1180,1100,1840)).resize((512,512),Image.LANCZOS)
c=ImageChops.multiply(ImageEnhance.Contrast(c).enhance(1.25),Image.new("RGB",c.size,(250,243,230))); c.save(O+"fab-cotton.webp",quality=86)
s=Image.open(LK+"look-06.png").convert("RGB").crop((580,1250,1080,1750)).resize((512,512),Image.LANCZOS); ImageEnhance.Brightness(ImageEnhance.Color(s).enhance(.85)).enhance(1.25).save(O+"fab-satin.webp",quality=86)
# dress form: a stretch of plain shaft taken out, and the shade the skirt throws on it
f=Image.open(L+"form.webp").convert("RGBA"); w,h=f.size; a,b=797,912
g=Image.new("RGBA",(w,h-(b-a))); g.paste(f.crop((0,0,w,a)),(0,0)); g.paste(f.crop((0,b,w,h)),(0,a))
al=g.getchannel("A"); m=Image.new("L",(1,g.height)); k=lambda y:1 if y<452 else .5 if y<700 else min(.9,.5+(y-700)/400*.4)
for y in range(g.height): m.putpixel((0,y),round(255*k(y)))
r=ImageChops.multiply(g.convert("RGB"),Image.merge("RGB",[m.resize(g.size)]*3)); r.putalpha(al)
r=r.resize((round(w*1.5),round(r.height*1.5)),Image.LANCZOS); q=r.convert("RGB").filter(ImageFilter.UnsharpMask(1.6,70,0)); q.putalpha(r.getchannel("A")); q.save(O+"form.webp",quality=68,alpha_quality=80,method=6); print("form",q.size)
# tape: real cloth and brass, printed scale
t=Image.open(L+"tape.webp").convert("RGBA"); p=Image.new("RGB",t.size,(225,175,40)); p.paste(t,(0,0),t)
y=quilt(up(p.crop((82,182,138,222)),2.2),"yellow",128,1120,44,16,.8,20,2,3)
W,H=128,1080; tip=t.crop((1,402,157,485)); tip=tip.resize((136,round(83*136/156)),Image.LANCZOS)
T=Image.new("RGBA",(136,H+tip.height-6)); body=y.crop((0,0,W,H)); ink=Image.new("L",(W*3,H*3),255); d=ImageDraw.Draw(ink); random.seed(4)
for n in range(91):
  yy=(1-n/90)*H*3; l=58 if n%15==0 else 40 if n%5==0 else 24
  d.line((0,yy,l*3+random.randint(-3,3),yy),fill=28,width=7 if n%5==0 else 5); d.line((W*3-12,yy,W*3,yy),fill=60,width=5)
ink=ink.resize((W,H),Image.LANCZOS); body=ImageChops.multiply(body,Image.merge("RGB",[ink]*3))
sh=Image.new("L",(W,1)); [sh.putpixel((x,0),round(255*min(1,.72+min(x,W-1-x)/14*.28))) for x in range(W)]
body=ImageChops.multiply(body,Image.merge("RGB",[sh.resize((W,H))]*3)); T.paste(body,(4,0)); T.alpha_composite(tip,(0,H-6)); T.save(O+"tape.webp",quality=84); print("tape",T.size)
v=Image.new("RGB",(1500,1200),"#ddd"); v.paste(q,(0,0),q); v.paste(T,(560,0),T); v.paste(c,(720,0)); v.paste(ImageEnhance.Brightness(s).enhance(1.2),(720,530)); v.save("x.jpg")
