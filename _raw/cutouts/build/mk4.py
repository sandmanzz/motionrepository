from PIL import Image,ImageEnhance
M="/Users/chandra/StockMotion/motions/"; L="/Users/chandra/StockMotion/_raw/cutouts/lib/"; O=M+"screen-tornado/assets/"
def sw(f,box,n,b=1,c=1):
  i=Image.open(f).convert("RGBA"); g=Image.new("RGBA",i.size,i.resize((1,1)).getpixel((0,0))[:3]+(255,)); g.alpha_composite(i); i=g.convert("RGB").crop(box).resize((112,112),Image.LANCZOS)
  ImageEnhance.Color(ImageEnhance.Brightness(i).enhance(b)).enhance(c).save(O+"pick-"+n+".webp",quality=84); return i
A=M+"akaru-projects/assets/"
r=[sw(A+"cut-vanilla.webp",(140,84,204,148),"vanilla"),sw(A+"cut-shake.webp",(96,84,160,148),"strawberry"),sw(L+"drink-choc.webp",(70,270,210,410),"chocolate"),sw(L+"pot-honey.webp",(60,60,260,220) and (100,62,250,212),"honeycomb")]
s=Image.new("RGB",(460,112)); [s.paste(i,(n*116,0)) for n,i in enumerate(r)]; s.resize((920,224)).save("x.jpg")
w=Image.open("out/waffle.png").resize((1024,683),Image.LANCZOS); a=w.getchannel("A"); w=ImageEnhance.Color(w.convert("RGB")).enhance(.84); w.putalpha(a); w.save(O+"waffle.webp",quality=74,alpha_quality=60,method=6)
import os; print(os.path.getsize(O+"waffle.webp"))
