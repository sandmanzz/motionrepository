from bake import *
O=M+'card-helix/assets/'
for n,o in (('burger-single','classic'),('burger-double','double'),('burger-honey','honey'),('burger-garden','garden'),('burger-bacon','bacon'),('bite-slider','slider')): save(stand(load(n)),O+o+'.webp',70)
# one trench, four owners
base=load('g-trench')
def tone(im,sat,bri,lift):
    a=im.getchannel('A'); r=ImageEnhance.Brightness(ImageEnhance.Color(im.convert('RGB')).enhance(sat)).enhance(bri)
    r=r.point(lambda v:round(lift+v*(255-lift)/255)).convert('RGBA'); r.putalpha(a); return r
def big(im,k):
    im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS); a=im.getchannel('A'); r=im.convert('RGB').filter(ImageFilter.UnsharpMask(1.6*k/2,70,2)).convert('RGBA'); r.putalpha(a); return r
def out(im,n,q=84): save(flat(im,(31,29,27),.32,.018,.017),O+n+'.webp',q)
# 1987: new, deep cloth, plain black buttons
one=tone(base,1.12,.93,0); m=Image.new('L',one.size,0); d=ImageDraw.Draw(m)
for x,y in ((138,189),(203,189),(139,321),(204,321),(139,401),(204,401)): d.ellipse((x-9,y-9,x+9,y+9),fill=255)
m=m.filter(ImageFilter.GaussianBlur(1)); dark=ImageEnhance.Brightness(ImageEnhance.Color(one.convert('RGB')).enhance(.15)).enhance(.62).convert('RGBA'); dark.putalpha(one.getchannel('A')); one=Image.composite(dark,one,m)
out(big(one,1.3),'owner-1')
# 1999: horn buttons, first fade
out(big(tone(base,.98,1.0,8).crop((0,0,339,420)),1.7),'owner-2')
# 2012: the hem let down: the cloth that was folded inside kept its colour, a hand-sewn line above it
three=tone(base,.80,1.03,16); band=tone(base,1.05,.90,4); m=Image.new('L',base.size,0); ImageDraw.Draw(m).polygon([(0,588),(120,596),(228,599),(339,590),(339,650),(0,650)],fill=255); m=m.filter(ImageFilter.GaussianBlur(1.1)); three=Image.composite(band,three,m)
k=1.7; b3=big(three,k); d=ImageDraw.Draw(b3); al=b3.getchannel('A')
def hem(x): return (588+8*(x/120) if x<120 else 596+3*((x-120)/108) if x<228 else 599-9*((x-228)/111))-5
x=30.
import random; random.seed(4)
while x<312:
    l=5+random.random()*1.6; y0=hem(x)+random.random()*.8; y1=hem(x+l)+random.random()*.8
    if al.getpixel((int(x*k),int(y0*k)))>250 and al.getpixel((min(b3.width-1,int((x+l)*k)),int(y1*k)))>250:
        d.line((x*k,y0*k+1.6,(x+l)*k,y1*k+1.6),fill=(92,66,38,255),width=2); d.line((x*k,y0*k,(x+l)*k,y1*k),fill=(236,222,196,255),width=2)
    x+=l+4.2+random.random()*1.2
out(b3.crop((0,round(210*k),b3.width,b3.height)),'owner-3')
# 2026: pressed, faded, the elbow darned in terracotta wool
four=tone(base,.82,1.05,14); k=1.7; b4=big(four,k)
t=Image.open(M+'pack-rings/assets/tex-darn.webp').convert('RGB').crop((14,24,206,130)); t=Image.blend(t,ImageOps.colorize(t.convert('L'),(70,24,12),(236,140,104),(188,88,56)),.78); t=t.resize((int(192*.62),int(106*.62)),Image.LANCZOS).rotate(90,expand=True)
W,H=60,92; t=ImageOps.fit(t,(W,H)); pm=Image.new('L',(W*4,H*4),0); ImageDraw.Draw(pm).rounded_rectangle((10,10,W*4-10,H*4-10),90,fill=255); pm=pm.resize((W,H),Image.LANCZOS)
p=t.convert('RGBA'); p.putalpha(pm); p=p.rotate(-9,expand=True,resample=Image.BICUBIC); cx,cy=int(43*k),int(222*k); box=(cx-p.width//2,cy-p.height//2)
lay=Image.new('RGBA',b4.size,(0,0,0,0)); sh=Image.new('L',b4.size,0); sh.paste(p.getchannel('A'),(box[0]+2,box[1]+3)); sh=sh.filter(ImageFilter.GaussianBlur(2.5)); inside=b4.getchannel('A')
b4=Image.alpha_composite(b4,Image.merge('RGBA',(*[Image.new('L',b4.size,v) for v in (60,38,20)],ImageChops.multiply(sh,inside).point(lambda v:int(v*.5)))))
lay.paste(p,box); lum=b4.convert('L').point(lambda v:min(255,int(v*1.85))); rgb=ImageChops.multiply(lay.convert('RGB'),Image.merge('RGB',(lum,)*3)); la=ImageChops.multiply(lay.getchannel('A'),inside); rgb=rgb.convert('RGBA'); rgb.putalpha(la); b4=Image.alpha_composite(b4,rgb)
out(b4,'owner-4')
