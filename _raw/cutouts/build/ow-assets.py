from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance
L='/Users/chandra/StockMotion/_raw/cutouts/lib/'; O='/Users/chandra/StockMotion/motions/orbit-words/assets/'
def radial(w,h,cx,cy,rx,ry,a,b,p=1.0):   # small then scaled: a at centre, b at the edge
    s=Image.new('L',(200,200)); px=s.load()
    for y in range(200):
        for x in range(200):
            d=(((x/199-cx)/rx)**2+((y/199-cy)/ry)**2)**.5; t=min(1,d)**p; px[x,y]=round(a+(b-a)*t)
    return s.resize((w,h),Image.BICUBIC)
# the table: walnut boards in low light, brighter to the upper left
t=Image.open('t1.ppm').convert('RGB'); m=radial(1600,1000,.36,.36,.85,.95,150,34,1.1)
t=ImageChops.multiply(t,Image.merge('RGB',[m,m.point(lambda v:int(v*.86)),m.point(lambda v:int(v*.78))]))
t.save(O+'table.webp',quality=74,method=6)
# the turntable: glued oak, turned on a lathe: grooves and a rounded rim
N=1300; d=Image.open('t2.ppm').convert('RGB'); sh=Image.new('L',(N,N),255); g=ImageDraw.Draw(sh)
def ring(r,w,v): g.ellipse((N/2-r,N/2-r,N/2+r,N/2+r),outline=v,width=w)
R=N/2-2
for i in range(26): ring(R-i,2,int(150+105*(i/26)**.55))
ring(R-34,3,150); ring(R-38,2,255)
sh=sh.filter(ImageFilter.GaussianBlur(1.4)); d=ImageChops.multiply(d,Image.merge('RGB',[sh]*3))
hl=Image.new('L',(N,N),0); g=ImageDraw.Draw(hl); g.ellipse((N/2-R+30,N/2-R+30,N/2+R-30,N/2+R-30),outline=70,width=3); hl=hl.filter(ImageFilter.GaussianBlur(1.6)); d=ImageChops.screen(d,Image.merge('RGB',[hl]*3))
d=ImageChops.multiply(d,Image.new('RGB',(N,N),(236,216,200)))
a=Image.new('L',(N*2,N*2),0); ImageDraw.Draw(a).ellipse((4,4,N*2-4,N*2-4),fill=255); d.putalpha(a.resize((N,N),Image.LANCZOS)); d.save(O+'turntable.webp',quality=78,method=6)
# the burger on a round of kraft paper
c=Image.open('/Users/chandra/StockMotion/motions/zoom-field/assets/f-club.webp').convert('RGB').crop((265-194,316-194,265+194,316+194)).resize((520,520),Image.LANCZOS)
import random; random.seed(4); import math
a=Image.new('L',(1040,1040),0); pts=[]
for i in range(90):
    r=508+random.uniform(-7,5); an=i/90*math.tau; pts.append((520+math.cos(an)*r,520+math.sin(an)*r))
ImageDraw.Draw(a).polygon(pts,fill=255); c.putalpha(a.resize((520,520),Image.LANCZOS))
P=680; pl=Image.new('RGB',(P,P)); px=pl.load()                        # the plate under the paper: glazed white, light from the upper left
for y in range(P):
    for x in range(P):
        u=(x+y)/(2*P); r=math.hypot(x-P/2,y-P/2)/(P/2); v=251-26*u-(10 if r>.975 else 0); 
        if .83<r<.87: v-=9*math.sin((r-.83)/.04*math.pi)*(1 if x+y<P else -.4)
        px[x,y]=(int(v),int(v-2),int(v-8))
sd=Image.new('L',(P,P),0); sd.paste(c.getchannel('A'),(86,88)); sd=sd.filter(ImageFilter.GaussianBlur(9)); pl.paste((70,45,28),(0,0),sd.point(lambda v:int(v*.5)))
pl.paste(c,(80,80),c); m=Image.new('L',(P*2,P*2),0); ImageDraw.Draw(m).ellipse((3,3,P*2-3,P*2-3),fill=255); pl.putalpha(m.resize((P,P),Image.LANCZOS)); pl.save(O+'club.webp',quality=84,method=6)
import shutil
for n in ['fries','chicken','rings','pickle']: shutil.copy(f'/Users/chandra/StockMotion/motions/pack-rings/assets/plate-{n}.webp',O+f'plate-{n}.webp')
for n in ['worn','mended']: Image.open(L+f'jacket-{n}.webp').save(O+f'jacket-{n}.webp',quality=82,method=6)
al=Image.open(L+'jacket-mended.webp').getchannel('A'); W,H=al.size; k=Image.new('L',(W+200,H+200),0); k.paste(al,(100,100)); k=k.resize(((W+200)//4,(H+200)//4)).filter(ImageFilter.GaussianBlur(11)); s=Image.new('RGBA',k.size,(60,42,26,0)); s.putalpha(k.point(lambda v:int(v*.55))); s.save(O+'jacket-shadow.webp',quality=60)
n=Image.open(L+'needle.webp'); n.save(O+'needle.webp',quality=86)
# pickles: spears laid side by side on an empty plate
def blank(P):
    pl=Image.new('RGB',(P,P)); px=pl.load()
    for y in range(P):
        for x in range(P):
            u=(x+y)/(2*P); r=math.hypot(x-P/2,y-P/2)/(P/2); v=250-26*u-(9 if r>.975 else 0)
            if .70<r<.76: v-=11*math.sin((r-.70)/.06*math.pi)*(1 if x+y<P else -.35)
            px[x,y]=(int(v),int(v-2),int(v-8))
    m=Image.new('L',(P*2,P*2),0); ImageDraw.Draw(m).ellipse((3,3,P*2-3,P*2-3),fill=255); return pl,m.resize((P,P),Image.LANCZOS)
def lay(pl,name,cx,cy,h,ang,flip=False):
    i=Image.open(L+name).convert('RGBA'); 
    if flip: i=i.transpose(Image.FLIP_LEFT_RIGHT)
    i=i.resize((round(i.width*h/i.height),h),Image.LANCZOS).rotate(ang,Image.BICUBIC,expand=True); x,y=int(cx-i.width/2),int(cy-i.height/2)
    a=i.getchannel('A'); s=Image.new('L',pl.size,0); s.paste(a,(x+5,y+8)); s=s.filter(ImageFilter.GaussianBlur(7)); pl.paste((64,44,24),(0,0),s.point(lambda v:int(v*.55))); pl.paste(i,(x,y),i)
pl,m=blank(400)
for k,(cx,cy,an) in enumerate([(118,196,24),(168,186,30),(222,196,24),(272,204,31)]): lay(pl,'bite-pickle.webp',cx,cy,232 if k%3 else 200,-an,k%2==1)
pl.putalpha(m); pl.resize((340,340),Image.LANCZOS).save(O+'plate-pickle.webp',quality=84,method=6)
