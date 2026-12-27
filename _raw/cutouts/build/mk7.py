from q import *
import subprocess
D="/Users/chandra/StockMotion/motions/dither-hand/assets/"
G=["git","-C","/Users/chandra/StockMotion","show"]
for n,box,W,H,B,O,fl,br,k in (("denim",(0,0,158,310),460,460,96,36,1,24,80),("wool",(0,0,240,240),460,460,110,40,1,24,82)):
  open(A+n+"0.webp","wb").write(subprocess.check_output(G+["HEAD:motions/dither-hand/assets/fab-%s.webp"%n]))
  im=Image.open(A+n+"0.webp").convert("RGB"); print(n,im.size)
  quilt(im.crop(box),n,W,H,B,O,fl,br,1,7,1)
  Image.open(A+n+".png").convert("RGB").save(D+"fab-"+n+".webp",quality=k)
s=Image.new("RGB",(1500,900))
for i,n in enumerate(("denim","wool")):
  t=Image.open(A+n+".png").convert("RGB"); print(t.size)
  for x in range(0,740,t.width):
    for y in range(0,900,t.height): s.paste(t.crop((0,0,min(t.width,740-x),t.height)),(i*760+x,y))
s.save("x.jpg")
