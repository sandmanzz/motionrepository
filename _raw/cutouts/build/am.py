from lib import *
import random, math
A="ascii-morph/assets/"; random.seed(4)
# shake: caramel tone over the chocolate one
v=lib("drink-choc"); c=v.split(); v=Image.merge("RGBA",[c[0].point(lambda x:min(255,int(x*1.06))),c[1].point(lambda x:min(255,int(x*1.02))),c[2].point(lambda x:int(x*.74)),c[3]]); print(v.size); view(v,"shake")
f=trim(mo("akaru-projects/assets/cut-fries.webp").crop((0,0,300,476))); print("fries",f.size)
d=lib("burger-double")
co=Image.new("RGBA",(1240,900),(0,0,0,0)); 
for im,x,b in[(fit(f,h=560),250,760),(fit(v,h=700),1050,790),(fit(d,w=640),600,880)]: put(co,im,x-im.width//2,b-im.height,(10,8,14,.35))
co=trim(co); view(co,"combo")
save(d,A+"burger.webp",84); save(f,A+"fries.webp",84); save(v,A+"shake.webp",84); save(co,A+"combo.webp",78,w=900)
save(lib("spool"),A+"spool.webp",82)
for n in("camera","loupe","swatches"): save(lib("st-"+n),A+n+".webp",80)
# one tee through its life
t=lib("g-tee-navy"); a=t.getchannel("A"); g=ImageEnhance.Contrast(t.convert("L")).enhance(1.0)
lo,hi=g.crop((120,120,320,400)).getextrema(); print(lo,hi)
def tone(b,gain,warm=(1,1,1)):
    L=g.point(lambda x:max(0,min(255,int((x-44)*gain+b)))); L=ImageEnhance.Contrast(L).enhance(1)
    m=Image.merge("RGB",[L.point(lambda x,k=k:min(255,int(x*k))) for k in warm]); m.putalpha(a); return m
new=tone(96,2.6,(1,1.0,1.03)); worn=tone(134,2.0,(1,.995,.97))
save(new,A+"tee-new.webp",84); 
# wear: soft pale areas at shoulders, chest and hem
wm=Image.new("L",worn.size,0); dr=ImageDraw.Draw(wm)
for e in[(70,40,190,120),(270,40,380,110),(150,130,300,260),(90,410,360,455)]: dr.ellipse(e,fill=70)
wm=wm.filter(ImageFilter.GaussianBlur(26)); pale=Image.new("RGBA",worn.size,(205,202,194,255)); w2=Image.composite(pale,worn,wm); w2.putalpha(a); worn=w2; save(worn,A+"tee-worn.webp",84)
hx,hy=262,300
def blob(R,j,sx=1.25,n=46):
    return [(hx+math.cos(i/n*6.283)*R*sx*(1+random.uniform(-j,j)),hy+math.sin(i/n*6.283)*R*(1+random.uniform(-j,j))) for i in range(n)]
k=3; big=worn.resize((worn.width*k,worn.height*k),Image.LANCZOS)
edge=blob(46,.1,1.45,70); inner=[(hx+(x-hx)*.95,hy+(y-hy)*.94) for x,y in edge]
m=Image.new("L",big.size,0); ImageDraw.Draw(m).polygon([(x*k,y*k) for x,y in edge],fill=255)
rim=Image.new("RGBA",big.size,(226,222,212,0)); rim.putalpha(m.filter(ImageFilter.GaussianBlur(2)).point(lambda x:int(x*.6))); big.alpha_composite(rim)
m2=Image.new("L",big.size,0); ImageDraw.Draw(m2).polygon([(x*k,y*k) for x,y in inner],fill=255); al=big.getchannel("A"); al=ImageChops.subtract(al,m2.filter(ImageFilter.GaussianBlur(1.2))); big.putalpha(al)
D=ImageDraw.Draw(big)
for i in range(34):                       # loose threads across the opening
    x,y=random.choice(inner); an=math.atan2(hy-y,hx-x)+random.uniform(-.7,.7); L=random.uniform(8,30); D.line([(x*k,y*k),((x+math.cos(an)*L*.6)*k,(y+math.sin(an)*L*.6+2)*k),((x+math.cos(an)*L)*k,(y+math.sin(an)*L+7)*k)],fill=(214,209,198,255),width=3)
torn=big.resize(worn.size,Image.LANCZOS); view(torn,"torn"); save(torn,A+"tee-torn.webp",84)
p=mo(A+"mended-shirt.webp").crop((376,570,650,850)).transform((420,440),Image.QUAD,(4,15,22,274,261,243,228,0),Image.BICUBIC); view(p,"patch")
p=ImageEnhance.Brightness(p.resize((156,164),Image.LANCZOS)).enhance(.92); men=worn.copy(); sh,_=shadow(p,3,.45); paste(men,sh,hx-79+2-9,hy-p.height//2+3-9); paste(men,p,hx-79,hy-p.height//2); men.putalpha(a); view(men,"mended"); save(men,A+"tee-mended.webp",86)
