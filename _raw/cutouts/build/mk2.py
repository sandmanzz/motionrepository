from q import *
from PIL import ImageChops,ImageEnhance,ImageDraw
import random
G="/Users/chandra/StockMotion/motions/split-gate/assets/"
def cut(n): 
  i=Image.open(L+n+".webp").convert("RGBA"); return i
def rs(i,k,flip=0,rot=0):
  i=i.resize((round(i.width*k),round(i.height*k)),Image.LANCZOS)
  if flip: i=i.transpose(Image.FLIP_LEFT_RIGHT)
  if rot: i=i.rotate(rot,Image.BICUBIC,expand=True)
  return i
def put(bg,i,x,y,sh=14,op=.6,dy=8):
  a=i.getchannel("A"); s=Image.new("RGBA",bg.size,(20,8,2,0)); m=Image.new("L",bg.size,0); m.paste(a,(x+4,y+dy)); m=m.filter(ImageFilter.GaussianBlur(sh)).point(lambda v:int(v*op)); s.putalpha(m); bg.alpha_composite(s)
  t=Image.new("RGBA",bg.size,(0,0,0,0)); t.paste(i,(x,y)); bg.alpha_composite(t)
def dim(i,k): r=ImageEnhance.Brightness(i.convert("RGB")).enhance(k); r.putalpha(i.getchannel("A")); return r
def tint(i,c): r=ImageChops.multiply(i.convert("RGB"),Image.new("RGB",i.size,c)); r.putalpha(i.getchannel("A")); return r
W,H=3200,300
# cheddar
ch=cut("layer-cheese"); f=Image.new("RGBA",(W,H),(0,0,0,0))
for k,x,y,fl in [(1.2,-420,6,0),(1.2,1160,0,1),(1.35,300,8,0),(1.3,2350,4,0),(1.22,1840,14,1)]: put(f,rs(ch,k,fl),x,y)
f.save("out/band-cheese.png")
# pickles
pk=cut("layer-pickles"); b=Image.new("RGBA",(W,H),"#1d260c")
for k,x,y,fl in [(1.35,-500,-12,1),(1.35,560,-24,1),(1.35,1500,-10,0),(1.35,2600,-14,1),(1.35,-200,30,1),(1.35,900,36,0),(1.35,2050,28,1)]: put(b,dim(rs(pk,k,fl),.62),x,y)
f=Image.new("RGBA",(W,H),(0,0,0,0))
for k,x,y,fl in [(1.42,-330,80,0),(1.42,1330,82,0),(1.42,2500,90,1),(1.42,520,72,1),(1.42,2080,84,0)]: put(f,rs(pk,k,fl),x,y,16,.75)
b.convert("RGB").save("out/band-pickles-back.png"); f.save("out/band-pickles.png")
# slaw: the mound of the tub, without the tub
s=cut("side-slaw"); m=s.crop((0,0,s.width,205)); a=m.getchannel("A").copy(); d=ImageDraw.Draw(a)
e=Image.new("L",m.size,0); ImageDraw.Draw(e).ellipse((14,-60,s.width-14,188),fill=255); e=e.filter(ImageFilter.GaussianBlur(5)); a=ImageChops.multiply(a,e); m.putalpha(a); m=tint(m,"#ffcbd9")
m.save("m.png")
random.seed(4)
def heap(y0,k,n,dimk,bg):
  o=Image.new("RGBA",(W,H),bg)
  for i in random.sample(range(n),n):
    im=dim(rs(m,k*(.92+.2*random.random()),i%2,random.uniform(-14,14)),dimk); put(o,im,int(-180+i*(W+80)/n),int(y0+random.uniform(-16,16)),10,.6)
  return o
b=heap(-70,1.3,13,.72,"#5a2036"); t=heap(30,1.3,13,.72,(0,0,0,0)); b.alpha_composite(t); b.convert("RGB").save("out/band-slaw-back.png")
heap(66,1.35,13,1,(0,0,0,0)).save("out/band-slaw.png")
