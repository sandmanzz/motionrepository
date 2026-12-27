from lib import *
import math
A="ascii-form/assets/"
# four photo layers, one under the other, each filling its own strip
at=Image.new("RGB",(1024,1024))
for i,n in enumerate(["bun-top","cheese","patty","bun-bottom"]):
    im=lib("layer-"+n).resize((1024,256),Image.LANCZOS); a=im.getchannel("A"); m=im.convert("RGB")
    mean=m.resize((1,1),Image.BOX,box=(300,90,720,170)).getpixel((0,0)); bg=Image.new("RGB",im.size,mean); bg.paste(m,(0,0),a); bg=bg.filter(ImageFilter.GaussianBlur(26)); bg.paste(m,(0,0),a); at.paste(bg,(0,i*256))
view(at,"atlas"); save(at.resize((640,640),Image.LANCZOS),A+"burger-layers.webp",84)
save(lib("prop-lamp"),A+"lamp.webp",84)
k=mo("press-wheels/assets/kraft.webp").convert("L"); k=ImageEnhance.Contrast(k).enhance(.75); lo=60
def tone(c0,c1): return Image.merge("RGB",[k.point(lambda v,a=a,b=b:max(0,min(255,int(a+(b-a)*(v-90)/110)))) for a,b in zip(c0,c1)])
p=tone((206,184,152),(255,247,230)); view(p,"paper"); save(p,A+"paper.webp",68,w=1000)
# jumper map: R thickness, G stitch symbol, B light of the photo
j=lib("g-jumper"); W,H=480,544; j=j.resize((W,H),Image.LANCZOS); al=j.getchannel("A").point(lambda v:255 if v>127 else 0)
L=Image.new("L",(W,H),190); L.paste(j.convert("L"),(0,0),al)
b1=al.filter(ImageFilter.GaussianBlur(26)).load(); b2=al.filter(ImageFilter.GaussianBlur(7)).load(); ap=al.load()
big=L.filter(ImageFilter.GaussianBlur(16)).load(); fine=L.filter(ImageFilter.GaussianBlur(1.6)); f=fine.load()
R=Image.new("L",(W,H),0); Rp=R.load(); B=Image.new("L",(W,H),200); Bp=B.load()
for y in range(H):
    for x in range(W):
        if not ap[x,y]: continue
        h=.62*math.sqrt(max(0,min(1,(b1[x,y]/255-.42)/.58)))+.38*math.sqrt(max(0,min(1,(b2[x,y]/255-.48)/.52)))
        d=(f[x,y]-big[x,y])
        Rp[x,y]=int(255*max(.14,min(1,.12+.82*h+d*.0022)))
        Bp[x,y]=int(max(0,min(255,(f[x,y]-196)*2.1+d*2.2+150)))
cw,ch=W//4,H//4; s=fine.resize((cw,ch),Image.BOX); hp=s.load(); sb=s.filter(ImageFilter.GaussianBlur(5)).load()
g=lambda x,y:hp[max(0,min(cw-1,x)),max(0,min(ch-1,y))]-sb[max(0,min(cw-1,x)),max(0,min(ch-1,y))]
G=Image.new("L",(cw,ch)); Gp=G.load(); cnt=[0]*4
for y in range(ch):
    for x in range(cw):
        xx=yy=xy=0
        for v in range(-3,4):
            for u in range(-3,4):
                gx=g(x+u+1,y+v)-g(x+u-1,y+v); gy=g(x+u,y+v+1)-g(x+u,y+v-1); xx+=gx*gx; yy+=gy*gy; xy+=gx*gy
        co=math.hypot(xx-yy,2*xy)/(xx+yy+1); th=.5*math.atan2(2*xy,xx-yy)   # gradient angle; strand runs across it
        t=0
        if g(x,y)<-9: t=1
        elif co>.32 and abs(th)>.24 and abs(th)<1.25: t=2 if th>0 else 3
        Gp[x,y]=t*60; cnt[t]+=1
print(cnt)
soft=B.filter(ImageFilter.GaussianBlur(5)).load()   # the dark gaps beside the sleeves are deep, not just dark
for y in range(H):
    for x in range(W):
        if Rp[x,y]: Rp[x,y]=max(28,int(Rp[x,y]*(.38+.62*min(1,soft[x,y]/120))))
m=Image.merge("RGB",(R.resize((240,272),Image.BOX),G.resize((240,272),Image.NEAREST),B.resize((240,272),Image.BOX))); view(m,"jm"); m.save(M+A+"jumper-map.webp","WEBP",lossless=True,method=6); print(os.path.getsize(M+A+"jumper-map.webp")//1024,"KB")
# a knitting needle turned from the same pale wood as the hanger
hg=Image.open("hanger.png").convert("RGB").crop((55,118,115,135)); wood=hg.resize((40,560),Image.BICUBIC) if False else hg.rotate(90,expand=True).resize((36,620),Image.LANCZOS)
nd=Image.new("RGBA",(60,680),(0,0,0,0)); np_=nd.load(); wp=wood.load()
for y in range(40,680):
    r=15*(1 if y<600 else max(0,(680-y)/80)**.62)
    for x in range(60):
        q=(x+.5-30)/max(r,.4)
        if abs(q)<=1:
            c=wp[min(35,max(0,int(18+q*17))),min(619,y-40)]; l=.52+.62*math.sqrt(max(0,1-(q+.38)**2*.72))+(.22*max(0,1-abs(q+.42)*7)); np_[x,y]=tuple(min(255,int(v*l)) for v in c)+(255,)
for y in range(0,58):
    for x in range(60):
        X=(x+.5-30)/27; Y=(y+.5-29)/28; d=X*X+Y*Y
        if d<=1: l=.42+.7*max(0,1-((X+.35)**2+(Y+.4)**2)*.62); np_[x,y]=(min(255,int(74*l*1.6)),min(255,int(46*l*1.6)),min(255,int(30*l*1.6)),255)
nd=nd.resize((20,227),Image.LANCZOS); view(nd,"nd"); save(nd,A+"needle.webp",90)
