from PIL import Image, ImageFilter, ImageDraw, ImageChops
import math, random
R='/Users/chandra/StockMotion/'; L=R+'_raw/cutouts/lib/'; O=R+'motions/o-portal/assets/'
G=lambda i,s:i.filter(ImageFilter.GaussianBlur(s))
# ---- coat front ----
T=Image.open(R+'motions/scatter-stats/assets/tex-houndstooth.webp').convert('RGB'); T=T.resize((round(T.width*1.15),round(T.height*1.15)),Image.LANCZOS)
def grow(t):   # a second tile below / beside the first, at the offset where the checks meet
    def best(a,vert):
        g=a.convert('L').resize((a.width//3,a.height//3)); b=(1e9,0,0); w,h=g.size
        for d in range(16,60):
            for e in range(-24,25):
                if vert: x=g.crop((30,h-20,w-30,h)); y=g.crop((30+e,d-10,w-30+e,d+10))
                else: x=g.crop((w-20,30,w,h-30)); y=g.crop((d-10,30+e,d+10,h-30+e))
                v=sum(k*n for k,n in enumerate(ImageChops.difference(x,y).histogram()))
                if v<b[0]: b=(v,d,e)
        return b[1]*3,b[2]*3
    d,e=best(t,True); H=t.height; out=Image.new('RGB',(t.width-2*abs(e)-0,H*2-d-10)); 
    out.paste(t.crop((abs(e),0,t.width-abs(e),H)),(0,0)); low=t.crop((abs(e)+e,d+10-40,t.width-abs(e)+e,H)); m=Image.new('L',low.size,255); r=Image.linear_gradient('L').resize((low.width,40)); m.paste(r,(0,0))
    out.paste(low,(0,H-40),m); return out
F=grow(T); print(F.size)
W,H=1200,1400
def cloth(dx=0,dy=0,rot=0):
    if rot:
        b=Image.new('RGB',(F.width*2,F.height*2)); 
        for i in range(2):
            for j in range(2): b.paste(F,(i*F.width,j*F.height))
        b=b.rotate(rot,Image.BICUBIC); return b.crop((b.width//2-W//2,b.height//2-H//2,b.width//2+W//2,b.height//2+H//2))
    return F.crop((dx,dy,dx+W,dy+H)) if F.width>=dx+W and F.height>=dy+H else F.resize((W,round(F.height*W/F.width))).crop((0,0,W,H))
def mask(pts):
    m=Image.new('L',(W*2,H*2),0); ImageDraw.Draw(m).polygon([(x*2,y*2) for x,y in pts],fill=255); return m.resize((W,H),Image.LANCZOS)
def shade(img,m,k): return ImageChops.multiply(img,Image.merge('RGB',[m.point(lambda v:int(255-(255-v)*k))]*3))
def curve(p0,p1,p2,n=30): return [((1-t)**2*p0[0]+2*(1-t)*t*p1[0]+t*t*p2[0],(1-t)**2*p0[1]+2*(1-t)*t*p1[1]+t*t*p2[1]) for t in [i/n for i in range(n+1)]]
E=528; BR=(E+4,352)
S=cloth(0,0)
# under panel falls into shade towards the edge
g=Image.linear_gradient('L').rotate(90).resize((W,H)) ; S=shade(S,g.point(lambda v:min(255,int(150+v*.62))),1)
def lay(S,img,m,off,blur,k):
    s=Image.new('L',(W,H),0); s.paste(m,off); s=G(s,blur).point(lambda v:int(v*k)); S.paste((12,9,7),(0,0),s); S.paste(img,(0,0),m); return S
def bevel(img,m,w=7,k=.5):   # lit edge upper left, dark edge lower right
    a=G(m,w); hi=ImageChops.subtract(m,ImageChops.offset(a,w,w)); lo=ImageChops.subtract(m,ImageChops.offset(a,-w,-w))
    img=ImageChops.screen(img,Image.merge('RGB',[hi.point(lambda v:int(v*.16))]*3)); return ImageChops.multiply(img,Image.merge('RGB',[lo.point(lambda v:int(255-v*k))]*3))
def stitch(S,pts,step=17,ln=10):
    d=ImageDraw.Draw(S); acc=0; 
    for a,b in zip(pts,pts[1:]):
        L2=math.hypot(b[0]-a[0],b[1]-a[1]); u=((b[0]-a[0])/L2,(b[1]-a[1])/L2); t=-acc
        while t<L2:
            p=(a[0]+u[0]*max(t,0),a[1]+u[1]*max(t,0)); e=min(L2,t+ln); q=(a[0]+u[0]*e,a[1]+u[1]*e)
            if e>max(t,0): d.line((p[0]+1.5,p[1]+2,q[0]+1.5,q[1]+2),fill=(20,16,14),width=4); d.line((p[0],p[1],q[0],q[1]),fill=(150,132,108),width=3)
            t+=step
        acc=step-(t-L2)
    return S
over=mask([(E+4,300),(E,700),(E-3,1100),(E,H),(W,H),(W,0),(E+4,0)])
S=lay(S,bevel(cloth(4,108),over,9),over,(-16,6),16,.85); S=stitch(S,[(E+24,300),(E+20,700),(E+17,1100),(E+20,H)])
# the opening at the neck: dark knit
kn=Image.open(R+'motions/outfit-loader/assets/fab-wool.webp').convert('RGB').resize((700,700)); inner=Image.new('RGB',(W,H),(30,28,27)); inner.paste(ImageChops.multiply(kn,Image.new('RGB',kn.size,(74,68,64))),(200,-120))
vee=mask([(330,-60),(760,-60)]+[BR]); S=lay(S,inner,vee,(0,0),1,0)
ig=G(ImageChops.invert(vee),40); S.paste((8,6,5),(0,0),ImageChops.multiply(ig.point(lambda v:min(255,int(v*1.4))),vee))
left=mask(curve((BR[0]-6,BR[1]+18),(470,190),(352,-60))+[(40,-60),(22,70),(138,128),(66,196)]+curve((66,196),(300,330),(BR[0]-6,BR[1]+18)))
S=lay(S,shade(bevel(cloth(rot=-27),left),Image.new('L',(W,H),205),1),left,(10,22),18,.8); S=stitch(S,[(88,204),(300,308),(470,340)][:0] or curve((92,184),(300,296),(500,338)))
right=mask(curve(BR,(590,190),(712,-60))+[(1052,-60),(1070,74),(950,134),(1024,204)]+curve((1024,204),(790,340),BR))
S=lay(S,bevel(cloth(rot=27),right),right,(12,26),20,.85); S=stitch(S,curve((996,190),(790,302),(BR[0]+40,BR[1]-26)))
# broad folds and light from the upper left
f=Image.new('L',(W,H),128); d=ImageDraw.Draw(f); random.seed(5)
for x0,x1,w,v in [(250,190,70,70),(330,300,50,190),(130,90,60,180),(760,800,80,74),(880,960,60,186),(1060,1120,70,82),(690,700,36,176)]: d.line(curve((x0,420),((x0+x1)/2+20,900),(x1,H+60)),fill=v,width=w)
f=G(f,38); S=Image.blend(S,ImageChops.overlay(S,Image.merge('RGB',[f]*3)),.85)
v=Image.new('L',(W,H)); p=Image.new('L',(60,70)); q=p.load()
for y in range(70):
    for x in range(60): q[x,y]=int(max(170,min(255,275-45*(x/60)-45*(y/70))))
S=ImageChops.multiply(S,Image.merge('RGB',[p.resize((W,H),Image.BICUBIC)]*3)); S=ImageChops.multiply(S,Image.new('RGB',(W,H),(246,238,226)))
S=S.point(lambda v:min(255,int(v*1.1+4)));S.save(O+'coat-front.webp',quality=66,method=6); S.save('c.jpg')
# ---- buttons, people ----
for n in 'terracotta navy pearl mustard'.split():
    i=Image.open(L+f'button-{n}.webp').convert('RGBA'); s=max(i.size); c=Image.new('RGBA',(s,s),(0,0,0,0)); c.paste(i,((s-i.width)//2,(s-i.height)//2)); c.resize((240,240),Image.LANCZOS).save(O+f'button-{n}.webp',quality=84,method=6)
for f,x,y,s in [('02',120,0,1360),('03',160,0,1440),('04',180,0,1440),('06',150,0,1480)]:
    Image.open(R+f'_raw/outfit-loader/look-{f}.png').convert('RGB').crop((x,y,x+s,y+s)).resize((900,900),Image.LANCZOS).save(O+f'look-{f}.webp',quality=80,method=6)
