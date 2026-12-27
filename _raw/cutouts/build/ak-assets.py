from PIL import Image, ImageFilter, ImageDraw, ImageChops, ImageEnhance
import math, random
R='/Users/chandra/StockMotion/'; M=R+'motions/'; L=R+'_raw/cutouts/lib/'; O=M+'akaru-projects/assets/'
G=lambda i,s:i.filter(ImageFilter.GaussianBlur(s)); rgb=lambda m:Image.merge('RGB',[m]*3); random.seed(8)
mul=lambda i,m:ImageChops.multiply(i,rgb(m)); scr=lambda i,m:ImageChops.screen(i,rgb(m))
def ramp(w,h,f,n=64):
    p=Image.new('L',(n,n)); q=p.load()
    for y in range(n):
        for x in range(n): q[x,y]=max(0,min(255,int(255*f((x+.5)/n,(y+.5)/n))))
    return p.resize((w,h),Image.BICUBIC)
def rr(w,h,box,r,k=2):
    m=Image.new('L',(w*k,h*k),0); ImageDraw.Draw(m).rounded_rectangle([v*k for v in box],r*k,fill=255); return m.resize((w,h),Image.LANCZOS)
def save(i,n,q=80): i.save(O+n+'.webp',quality=q,method=6)
def streaks(w,h,amt):
    n=Image.effect_noise((10,h),amt).resize((w//2,h),Image.BICUBIC); o=Image.new('L',(w,h)); o.paste(n,(0,0)); o.paste(n.transpose(Image.FLIP_LEFT_RIGHT),(w//2,0)); return o
# ===== FOOD: tray =====
W,H=1200,742; t=Image.open('k1.ppm').convert('RGB'); t=mul(t,ramp(W,H,lambda x,y:1.08-.3*(x*.4+y*.6)))
ins=(52,52,W-52,H-52); m=rr(W,H,ins,58); inner=G(ImageChops.invert(m),0)
wall=G(ImageChops.invert(rr(W,H,(52,60,W-46,H-46),58)),16); t=Image.composite(mul(t,wall.point(lambda v:int(178-v*.45))),t,m)
rim=ImageChops.subtract(m,ImageChops.offset(m,-3,-4)); t=scr(t,G(rim,1.2).point(lambda v:int(v*.35)))
out=rr(W,H,(0,0,W,H),94); e=ImageChops.subtract(out,ImageChops.offset(out,3,4)); t=scr(t,G(e,1.5).point(lambda v:int(v*.4)))
p=Image.open(O+'at-shakes.webp').convert('RGB').crop((545,10,1022,584)).rotate(90,expand=True); pw,ph=1018,560; p=p.resize((pw,ph),Image.LANCZOS)
p=ImageEnhance.Color(p).enhance(1.05); p=ImageChops.screen(p,Image.new('RGB',p.size,(112,96,72))); px0,py0=(W-pw)//2,(H-ph)//2
q=Image.new('L',(W,H),0); d=ImageDraw.Draw(q); pts=[(px0,py0+4),(px0+pw*.5,py0),(px0+pw-3,py0+5),(px0+pw,py0+ph*.55),(px0+pw-5,py0+ph),(px0+pw*.42,py0+ph-3),(px0+3,py0+ph-1)]; d.polygon(pts,fill=255); q=G(q,.8)
s=G(ImageChops.offset(q,4,9),9); t.paste((20,8,3),(0,0),s.point(lambda v:int(v*.55))); full=Image.new('RGB',(W,H)); full.paste(p,(px0,py0)); t.paste(full,(0,0),q)
t.putalpha(out); save(t,'tray',78)
# ===== FOOD: steel top, rail, reeded front, tiles =====
W,H=1200,92; prof=[(0,.98),(.05,1),(.12,.93),(.5,.86),(.72,.90),(.80,.99),(.86,.80),(.93,.56),(1,.34)]
def lin(pr,y):
    for (a,u),(b,v) in zip(pr,pr[1:]):
        if a<=y<=b: return u+(v-u)*(y-a)/(b-a)
base=ramp(W,H,lambda x,y:lin(prof,y)*.93,92); st=streaks(W,H,26); s=ImageChops.multiply(base,st.point(lambda v:min(255,int(228+(v-128)*.24)))); s=Image.merge('RGB',[s.point(lambda v:int(v*.975)),s.point(lambda v:int(v*.985)),s]); save(s,'steel',80)
W,H=1200,164; r=Image.new('RGBA',(W,H),(0,0,0,0)); tp=[(0,.34),(.1,.62),(.26,.97),(.36,1),(.5,.74),(.72,.46),(.88,.36),(.95,.46),(1,.3)]
for y0 in (4,64,124):
    h=34; b=ramp(W,h,lambda x,y:lin(tp,y)*.95,34); b=ImageChops.multiply(b,streaks(W,h,20).point(lambda v:min(255,int(232+(v-128)*.4)))); sh=Image.new('RGBA',(W,16),(0,0,0,0)); 
    r.paste(Image.merge('RGB',[b.point(lambda v:int(v*.97)),b.point(lambda v:int(v*.98)),b]),(0,y0))
save(r,'rail',80)
W,H=176,8; save(rgb(ramp(W,H,lambda x,y:(lambda u:.90+.10*math.sin(math.pi*min(1,u*1.08)**.8)-(.2 if u>.965 else 0))((x*2)%1),176)),'reed',92)
N=4; T=150; w=Image.new('RGB',(N*T,N*T),(228,217,196))
for j in range(N):
    for i in range(N):
        k=random.uniform(.982,1); c=Image.new('RGB',(T,T),(int(254*k),int(244*k),int(226*k))); a,b=random.uniform(-.03,.03),random.uniform(-.03,.03); c=mul(c,ramp(T,T,lambda x,y:.985+a*(x-.5)*2+b*(y-.5)*2-.05*max(0,max(abs(x-.5),abs(y-.5))*2-.93)/.07))
        mm=rr(T,T,(2.5,2.5,T-3,T-3),5); hl=ImageChops.subtract(mm,ImageChops.offset(mm,2,2)); c=scr(c,hl.point(lambda v:v//4)); w.paste(c,(i*T,j*T),mm)
save(w,'tiles',80)
# ===== FOOD: goods =====
def cut(src,name,w,trim=0):
    i=Image.open(src).convert('RGBA'); 
    if trim: i.putalpha(G(i.getchannel('A').filter(ImageFilter.MinFilter(5)),.7))
    i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS); save(i,name,84); print(name,i.size)
cut(L+'side-rings.webp','cut-rings',300); cut(M+'outfit-loader/assets/dish-fries.webp','cut-sharing',440); cut(L+'drink-choc.webp','cut-choc',300)
for a,b in [('ketchup','ketchup'),('mustard','mustard'),('garlic','mayo')]: cut(L+f'pot-{a}.webp',f'cut-{b}',260)
cut(R+'motions/akaru-projects/assets/cut-shake.webp','cut-shake',300,1) if False else None
# ===== FASHION: wood, felt, brass =====
W,H=1400,620; k=Image.open('k2.ppm').convert('RGB'); k=mul(k,ramp(W,H,lambda x,y:.98-.22*x-.12*y)); save(k,'chest-top',72)
k=Image.open('k3.ppm').convert('RGB'); save(mul(k,ramp(1400,560,lambda x,y:.92-.2*x)),'chest-front',72)
save(mul(Image.open('k4.ppm').convert('RGB'),Image.new('L',(900,500),225)),'oak',68)
f=Image.effect_noise((512,512),70); f1=G(f,.6); f2=G(Image.effect_noise((512,512),120),2.4); f3=G(Image.effect_noise((512,512),160),9)
felt=Image.blend(Image.blend(f1,f2,.5),f3,.35).point(lambda v:max(0,min(255,int(226+(v-128)*.85)))); save(rgb(felt),'felt',62)
N=240; kn=Image.new('RGBA',(N,N)); q=kn.load(); br=lambda v:(min(255,int(236*v)),min(255,int(184*v)),min(255,int(98*v)))
def env(nx,ny,nz):   # a room: window upper left, dark floor
    l=max(0,-nx*.52-ny*.62+nz*.58); v=.20+.62*l**1.5+1.15*max(0,l)**28+.20*max(0,ny-.35)*.8; return .12+v*1.22+.05*math.sin(5*ny+2*nx)*(1-nz)
for y in range(N):
    for x in range(N):
        a=(x-N/2+.5)/(N/2-2); b=(y-N/2+.5)/(N/2-2); d=math.hypot(a,b)
        if d>=1: continue
        if d>.80: u=(d-.9)/.1; nx,ny=a/d*u*.8,b/d*u*.8; nz=math.sqrt(max(.05,1-nx*nx-ny*ny)); v=env(nx,ny,nz)
        else: s=d/.80; nx,ny=a/max(d,1e-6)*s**1.6,b/max(d,1e-6)*s**1.6; nz=math.sqrt(max(0,1-nx*nx-ny*ny)); v=env(nx,ny,nz)*(1 if s<.96 else .55)
        q[x,y]=(*br(v),min(255,int((1-d)*(N/2)*255/1.5)))
save(kn.resize((180,180),Image.LANCZOS),'knob',88)
W,H=400,124; fr=rr(W,H,(0,0,W,H),7); hole=rr(W,H,(15,15,W-15,H-15),3); fm=ImageChops.subtract(fr,hole); b=Image.merge('RGB',[ramp(W,H,lambda x,y:v*(.80+.28*math.sin(3.1*x+1.6*y+.7))) for v in (.86,.67,.37)]); b=mul(b,streaks(W,H,22).point(lambda v:min(255,int(235+(v-128)*.35))))
b=scr(b,G(ImageChops.subtract(fr,ImageChops.offset(fr,2,2)),.7).point(lambda v:v//2)); b=scr(b,G(ImageChops.subtract(ImageChops.invert(hole),ImageChops.offset(ImageChops.invert(hole),2,2)),.7).point(lambda v:v//3)); lo=ImageChops.subtract(fr,ImageChops.offset(fr,-2,-2)); b=mul(b,G(lo,.8).point(lambda v:255-v//2))
b=b.convert('RGBA'); b.putalpha(fm); d=ImageDraw.Draw(b)
save(b,'frame',88)
# the pile
P=Image.new('RGBA',(820,760),(0,0,0,0)); y=750
for n,w,x in [('cords',800,8),('tartan',770,26),('jumper',750,22),('rust-shirt',716,54)]:
    i=Image.open(L+f'fold-{n}.webp').convert('RGBA'); i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS); top=y-i.height
    sh=Image.new('L',P.size,0); ImageDraw.Draw(sh).rounded_rectangle((x+14,y-26,x+w-8,y+12),20,fill=210); sh=ImageChops.multiply(G(sh,9),P.getchannel('A')); c=Image.new('RGBA',P.size,(24,10,5,0)); c.putalpha(sh); P.alpha_composite(c); P.alpha_composite(i,(x,top)); y=top+round(i.height*.36)
print(P.getbbox()); P=P.crop(P.getbbox()); save(P,'pile',82)
# ===== FASHION: what is in the drawers, 480 x 384 =====
CW,CH=960,768
def put(c,i,x,y,z=26,k=.5,hard=.45):
    s=Image.new('L',c.size,0); s.paste(i.getchannel('A'),(int(x+z*.35),int(y+z*.7))); a=G(s,z*.62).point(lambda v:int(v*k)); s=Image.new('L',c.size,0); s.paste(i.getchannel('A'),(int(x+5),int(y+7))); a=ImageChops.lighter(a,G(s,5).point(lambda v:int(v*hard))); l=Image.new('RGBA',c.size,(24,14,8,0)); l.putalpha(a); c.alpha_composite(l); c.alpha_composite(i,(int(x),int(y)))
def out2(c,n): save(c.resize((480,384),Image.LANCZOS),'kit-'+n,80)
sp=Image.open(L+'spool.webp').convert('RGBA'); w,h=sp.size; g=sp.convert('L'); mk=Image.new('L',sp.size,0); d=ImageDraw.Draw(mk); d.rectangle((0,int(h*.192),w,int(h*.872)),fill=255); mk=G(mk,1.6)
SR=sp.convert('RGB').split(); red=ImageChops.subtract(SR[0],SR[1]).point(lambda v:255 if v>62 else max(0,int((v-40)*11)))
mk=ImageChops.multiply(mk,G(red.filter(ImageFilter.MaxFilter(5)),1.2)); box=g.crop((int(w*.3),int(h*.3),int(w*.7),int(h*.7))); mean=sum(i*n for i,n in enumerate(box.histogram()))/(box.width*box.height)
for n,c in [('indigo',(52,68,98)),('terracotta',None),('ecru',(222,206,176)),('charcoal',(64,61,58)),('moss',(104,106,74))]:
    i=sp.copy()
    if c: tint=Image.merge('RGB',[g.point(lambda v,k=k:min(255,int(k*(v/mean)**1.05))) for k in c]).convert('RGBA'); tint.putalpha(sp.getchannel('A')); i=Image.composite(tint,sp,mk)
    i=i.resize((round(w*1.62),round(h*1.62)),Image.LANCZOS).rotate(74,Image.BICUBIC,expand=True); c2=Image.new('RGBA',(CW,CH),(0,0,0,0)); put(c2,i,(CW-i.width)//2,(CH-i.height)//2-20,40,.5); out2(c2,n)
def buttons(n,src,spots):
    b=Image.open(L+f'button-{src}.webp').convert('RGBA'); c=Image.new('RGBA',(CW,CH),(0,0,0,0))
    for x,y,r,a in spots: i=b.rotate(a,Image.BICUBIC).resize((r*2,r*2),Image.LANCZOS); put(c,i,x-r,y-r,18,.5,.6)
    out2(c,n)
buttons('navy','navy',[(300,250,142,10),(640,230,142,70),(330,540,142,140),(668,528,142,215)])
buttons('pearl','pearl',[(270,216,108,0),(500,180,108,50),(728,236,108,100),(236,450,108,160),(480,430,108,210),(706,490,108,290)])
buttons('clay','terracotta',[(314,262,150,20),(652,250,150,85),(486,540,150,200)])
buttons('mustard','mustard',[(340,384,178,15),(690,360,178,120)])
def patch(n,src,w,h,turn,box=None,zoom=1):
    t=Image.open(src).convert('RGB'); t=t.crop(box) if box else t; s=max(w/t.width,h/t.height)*zoom; t=t.resize((round(t.width*s),round(t.height*s)),Image.LANCZOS); t=t.crop(((t.width-w)//2,(t.height-h)//2,(t.width-w)//2+w,(t.height-h)//2+h)).filter(ImageFilter.UnsharpMask(1.2,60,2))
    st=26; nx,ny=round(w/st),round(h/st); pts=[]; j=lambda:random.uniform(-1.2,1.2)
    for i in range(nx*2): pts.append((i*w/nx/2+j(),(i%2)*13+2+j()))
    for i in range(ny*2): pts.append((w-2-(i%2)*13+j(),i*h/ny/2+j()))
    for i in range(nx*2): pts.append((w-i*w/nx/2+j(),h-2-(i%2)*13+j()))
    for i in range(ny*2): pts.append(((i%2)*13+2+j(),h-i*h/ny/2+j()))
    m=Image.new('L',(w*2,h*2),0); ImageDraw.Draw(m).polygon([(x*2,y*2) for x,y in pts],fill=255); m=m.resize((w,h),Image.LANCZOS); e=ImageChops.subtract(m,ImageChops.offset(m,3,3)); t=scr(t,G(e,1.2).point(lambda v:v//5)); e=ImageChops.subtract(m,ImageChops.offset(m,-4,-4)); t=mul(t,G(e,2).point(lambda v:255-int(v*.45)))
    t=mul(t,ramp(w,h,lambda x,y:1.0-.16*(x+y)/2+.05*math.sin(x*5+y*3))); i=t.convert('RGBA'); i.putalpha(m); i=i.rotate(turn,Image.BICUBIC,expand=True); c=Image.new('RGBA',(CW,CH),(0,0,0,0)); put(c,i,(CW-i.width)//2,(CH-i.height)//2-16,16,.5,.6); out2(c,n)
SS=M+'scatter-stats/assets/'; OL=M+'outfit-loader/assets/'
patch('denim','src/tex-denim.webp',620,560,5); patch('darn',SS+'tex-denim.webp',640,560,-6,(120,150,1060,740))
patch('tartan',SS+'tex-tartan.webp',600,570,-6); patch('hound',SS+'tex-houndstooth.webp',640,520,3,(0,0,800,650)); patch('rib',OL+'fab-wool.webp',580,580,-4,(20,20,535,535)); patch('satin',OL+'fab-satin.webp',620,540,7)
# needles on a felt swatch
fe=Image.new('RGB',(420,540),(58,72,66)); fe=ImageChops.multiply(fe,rgb(felt.resize((760,760)).crop((0,0,420,540)))); fe=ImageChops.screen(fe,Image.new('RGB',fe.size,(14,14,12))); m=rr(420,540,(0,0,420,540),10); fe=fe.convert('RGBA'); fe.putalpha(m); nd=Image.open(L+'needle.webp').convert('RGBA')
for x,a in [(118,7),(236,-5)]: i=nd.resize((round(nd.width*.72),round(nd.height*.72)),Image.LANCZOS).rotate(a,Image.BICUBIC,expand=True); put(fe,i,x-10,40,9,.5,.7)
c=Image.new('RGBA',(CW,CH),(0,0,0,0)); fe=fe.rotate(0); put(c,fe,(CW-420)//2,(CH-540)//2-10,18,.5,.6); out2(c,'needles')
cl=Image.open(OL+'fab-cotton.webp').convert('RGB'); cl=ImageChops.multiply(cl,Image.new('RGB',cl.size,(255,244,216))).rotate(90,expand=True).resize((1000,900),Image.LANCZOS).crop((0,100,1000,760)); save(cl,'cloth',74)
import glob
S=Image.new('RGB',(2100,1500),(205,190,165)); x=y=0
for n in 'tray steel rail reed tiles cut-rings cut-sharing cut-choc cut-ketchup cut-mayo chest-top chest-front oak felt knob frame pile cloth kit-needles kit-indigo kit-terracotta kit-ecru kit-charcoal kit-moss kit-navy kit-pearl kit-clay kit-mustard kit-denim kit-darn kit-tartan kit-hound kit-rib kit-satin'.split():
    i=Image.open(O+n+'.webp').convert('RGBA'); i.thumbnail((340,240)); 
    if x+350>2100: x=0;y+=245
    S.paste(i,(x+5,y+5),i); x+=350
S.save('c.jpg')
