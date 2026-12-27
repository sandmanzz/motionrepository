from swatch import *
from swatch import FAB
FAB['cable']=lambda:compo('fold-jumper',(66,82,268,284))
FAB['denim']=lambda:src('tex-denim.webp').convert('RGB').crop((60,0,1092,864)).resize((S,S),Image.LANCZOS)
OUTD='/Users/chandra/StockMotion/motions/brush-cards/assets/'
yy,xx=np.mgrid[0:S,0:S].astype('f4')
def lum(a): return a@np.array([.3,.59,.11],'f4')
def cleandenim(a):
    top=int(S*.185); bot=int(S*.80); mid=(top+bot)//2; y=np.arange(S)
    tri=lambda v,p:p-1-np.abs(v%(2*p)-(p-1)).clip(0,p-1)
    src_t=a[tri(y,top)]; fb=a[S-1-tri(S-1-y,S-bot)]
    n=(fnoise(S,S,120,4)-.5)*160
    w=np.clip((yy+n-mid)/70+.5,0,1)[...,None]
    return src_t*(1-w)+fb*w
def thread(d,pts,w,col):
    d.line(pts,fill=col,width=int(w),joint='curve')
def curve(x,y,a,l,bend,n=9):
    pts=[]; 
    for i in range(n):
        t=i/(n-1); aa=a+bend*t; pts.append((x+math.cos(aa)*l*t+0, y+math.sin(aa)*l*t+ l*.12*t*t)) # gravity
    return pts
def worn(base,seed,hx,hy,R0,ax=1.15,weft=None,big=1.0):
    r=np.random.RandomState(seed); a=base.copy()
    # sun-faded: less contrast and colour, warmer, uneven
    g=lum(a)[...,None]; f=fnoise(S,S,420,seed+1,2)[...,None]
    a=a*(.72)+g*.28; a=a*(.80)+np.array([.80,.76,.69])*(.20); a+= (f-.5)*.16
    cre=fnoise(S,S,260,seed+7,4); gx=np.gradient(blur(cre,6),axis=1); a*=1-np.clip(gx*22,-.18,.18)[...,None]
    # an old tide mark
    sx,sy=S-hx+30,S-hy*.95; dn=(fnoise(S,S,150,seed+2)-.5)*110
    ds=np.hypot((xx-sx)/1.25,yy-sy)+dn; Rs=120
    ring=np.exp(-((ds-Rs)/9)**2)*.16+np.clip((Rs-ds)/60,0,1)*.07
    a*=1-ring[...,None]*np.array([.55,.8,1.1])
    # hole outline: distance field from a wobbly ellipse
    th=np.arctan2(yy-hy,(xx-hx)/ax); rr=np.hypot((xx-hx)/ax,yy-hy)
    wob=np.zeros_like(th)
    for k in range(2,15): wob+=r.normal()*(.26/k**.9)*np.cos(k*th+r.rand()*6.3)
    d=rr-R0*(1+wob*.62)+(fnoise(S,S,14,seed+3,2)-.5)*16   # <0 inside
    # thinning cloth around it: fibres pulled pale
    halo=np.clip(1-d/85,0,1)**1.6*(d>0); fib=(fnoise(S,S,5,seed+4,1)*.6+.5)
    pale=np.array([.93,.90,.84]) if weft is None else np.array(weft)
    a=a*(1-(halo*.55*fib)[...,None])+pale*(halo*.55*fib)[...,None]
    # what you see through it: dark lining, lit from the upper left
    ins=(d<0); depth=np.clip(-d/60,0,1)
    sh=np.clip(blur((np.roll(np.roll(~ins,16,0),14,1)).astype('f4'),13),0,1)
    lin=np.array([.23,.195,.165])*(1.05-.72*sh[...,None])*(.9+.25*fnoise(S,S,6,seed+5,2)[...,None])
    m=blur(ins.astype('f4'),1.6)[...,None]
    a=a*(1-m)+lin*m
    # the lip: light on the edge that faces it, shade on the other
    gy2,gx2=np.gradient(blur(np.clip(d,-60,60),5)); lip=np.exp(-((d-7)/8)**2); a*=1+(lip*(gx2*.5+gy2*.65)*.42)[...,None]
    im=img(a); shd=Image.new('L',(S,S),0); sd=ImageDraw.Draw(shd); jobs=[]
    srcc=np.clip(blur(base,5),0,1)
    N=int(560*big)
    for i in range(N):
        t=r.rand()*6.283; k=np.interp(t if t<=math.pi else t-6.283,[-math.pi,math.pi],[0,1])
        # walk outwards to the edge
        q=8.
        while True:
            x=hx+math.cos(t)*q*ax; y=hy+math.sin(t)*q; ix,iy=int(np.clip(x,0,S-1)),int(np.clip(y,0,S-1))
            if d[iy,ix]>1 or q>400: break
            q+=3
        cx=np.clip(int(hx+math.cos(t)*(q+34)*ax),0,S-1); cy=np.clip(int(hy+math.sin(t)*(q+34)),0,S-1)
        inward=r.rand()<.8; horiz=abs(math.cos(t))>abs(math.sin(t))
        base_a=(math.pi if math.cos(t)>0 else 0) if horiz else (-math.pi/2 if math.sin(t)>0 else math.pi/2)
        ang=base_a+r.normal()*.27+(0 if inward else math.pi); l=(16+r.gamma(1.5,24))*(1 if inward else .75); l=min(l,q*1.25)
        c=srcc[cy,cx]*.45+pale*.55 if r.rand()<.7 else srcc[cy,cx]*1.1
        jobs.append((curve(x-math.cos(ang)*8,y-math.sin(ang)*8,ang,l+8,r.normal()*.42),c*(.86+r.rand()*.24),1.6+r.rand()*1.7))
    if big>1.05 or weft is not None:                 # wefts that still hold across
        for i in range(int(7*big)):
            y=hy+(r.rand()-.5)*R0*1.5; half=math.sqrt(max(0,1-((y-hy)/R0)**2))*R0*ax*1.12; sag=r.rand()*20
            pts=[(hx-half+2*half*u, y+sag*math.sin(math.pi*u)+r.normal()*1.2) for u in np.linspace(0,1,14)]
            jobs.append((pts,pale*(.86+r.rand()*.16),3))
    for p,c,w in jobs: thread(sd,[(x+5,y+7) for x,y in p],w+1,120)
    shd=blur(arr(shd),4)[...,None]; im=img(arr(im)*(1-shd*.5)); dr=ImageDraw.Draw(im)
    for p,c,w in jobs:
        cc=lambda f:tuple(int(np.clip(v*f,0,1)*255) for v in c)
        thread(dr,[(x+.8,y+1) for x,y in p],w+1,cc(.6)); thread(dr,p,w,cc(.92)); thread(dr,[(x-.6,y-.7) for x,y in p],1,cc(1.12))
    return im
def rich(base):
    a=base; g=lum(a)[...,None]; a=g+(a-g)*1.12; return np.clip((a-.5)*1.06+.5,0,1)
def stitch(layer,sh,x0,y0,x1,y1,col,w):
    sd=ImageDraw.Draw(sh); d=ImageDraw.Draw(layer); n=max(2,int(math.hypot(x1-x0,y1-y0)/3))
    L_=math.hypot(x1-x0,y1-y0); nx,ny=-(y1-y0)/L_,(x1-x0)/L_
    sd.line([(x0+3,y0+5),(x1+3,y1+5)],fill=170,width=int(w)+1)
    for (dx,dy,f,ww) in ((.8,1.4,.58,w+1),(0,0,.95,w-1),(-.8,-1.2,1.16,max(1,w*.35))):
        c=tuple(int(min(1,v*f)*255) for v in col)+(255,); d.line([(x0+dx,y0+dy),(x1+dx,y1+dy)],fill=c,width=int(max(1,round(ww))))
    for (px,py) in ((x0,y0),(x1,y1)): d.ellipse([px-w*.55,py-w*.55,px+w*.55,py+w*.55],fill=tuple(int(v*.42*255) for v in col)+(200,))
    # twist of the thread
    for i in range(1,n):
        t=i/n; px,py=x0+(x1-x0)*t,y0+(y1-y0)*t
        if i%2: d.line([(px-nx*w*.4-1,py-ny*w*.4),(px+nx*w*.4+1,py+ny*w*.4)],fill=tuple(int(v*.72*255) for v in col)+(150,),width=1)
def patch(base,cloth,seed,hx,hy,w,h,rot,col,rows=6,cross=False,round_=10):
    """a cloth patch over the hole: turned edges, soft shadow, hand stitches"""
    r=np.random.RandomState(seed); K=1; W,H=w+80,h+80
    m=Image.new('L',(W,H),0); d=ImageDraw.Draw(m); pts=[]
    def edge(x0,y0,x1,y1,n=14):
        for i in range(n): t=i/n; pts.append((x0+(x1-x0)*t+r.normal()*1.1, y0+(y1-y0)*t+r.normal()*1.1))
    o=40; edge(o+round_,o,o+w-round_,o);edge(o+w,o+round_,o+w,o+h-round_);edge(o+w-round_,o+h,o+round_,o+h);edge(o,o+h-round_,o,o+round_)
    d.polygon(pts,fill=255); m=m.filter(ImageFilter.GaussianBlur(1.1))
    c=arr(cloth.convert('RGB').crop((200,200,200+W,200+H)))
    ma=arr(m); inner=blur(ma,9); gy,gx=np.gradient(blur(ma,5)); c=c*(1+(gx+gy)[...,None]*2.6)   # turned edge catches the light
    c*= .93+.14*fnoise(W,H,60,seed)[...,None]
    P=Image.merge('RGBA',(*img(c).split(),m)); sh=Image.new('L',(W,H),0); lay=Image.new('RGBA',(W,H),(0,0,0,0))
    def run(x0,y0,x1,y1,dash,gap,off=0):
        L_=math.hypot(x1-x0,y1-y0); ux,uy=(x1-x0)/L_,(y1-y0)/L_; p=off
        while p+dash*.6<L_:
            e=min(L_,p+dash*(.88+r.rand()*.24)); j=r.normal()*1.1; stitch(lay,sh,x0+ux*p-uy*j,y0+uy*p+ux*j,x0+ux*e-uy*j+r.normal()*.7,y0+uy*e+ux*j+r.normal()*.7,col,5.2); p=e+gap*(.85+r.rand()*.3)
    q=15
    run(o+q,o+q,o+w-q,o+q,20,12); run(o+q,o+h-q,o+w-q,o+h-q,20,12); run(o+q,o+q+18,o+q,o+h-q-14,20,12); run(o+w-q,o+q+18,o+w-q,o+h-q-14,20,12)
    for i in range(rows): y=o+q+(h-2*q)*(i+1)/(rows+1); run(o+q+22,y,o+w-q-18,y,18,13,(i%2)*15)
    if cross:
        cols=int(w/(h/(rows+1)))-1
        for i in range(cols): x=o+q+(w-2*q)*(i+1)/(cols+1); run(x,o+q+22,x,o+h-q-18,18,13,(i%2)*15)
    pc=arr(P); s=blur(arr(sh),2.4)*.55*pc[...,3]; pc[...,:3]*=1-s[...,None]
    # the cloth pulls in a little along every row
    P=Image.alpha_composite(img(pc),lay).rotate(rot,Image.BICUBIC,expand=True)
    a=arr(base) if isinstance(base,Image.Image) else base
    x,y=int(hx-P.width/2),int(hy-P.height/2); full=Image.new('L',(S,S),0); full.paste(P.getchannel('A'),(x,y)); fa=arr(full)
    sd=blur(np.roll(np.roll(fa,9,0),7,1),9)*.5+blur(fa,3)*.25
    pull=blur(fa,26)-fa; a=a*(1-np.clip(sd*(1-fa),0,1)[...,None]*.9)
    a=a*(1+((fnoise(S,S,22,seed+3,2)-.5)*np.clip(pull,0,1)*.7)[...,None])
    im=img(a).convert('RGBA'); im.alpha_composite(P,(max(0,x),max(0,y)),(max(0,-x),max(0,-y))); return im.convert('RGB')
def darn(base,seed,hx,hy,scale,rot,col,flip=False):
    """the real darn of the denim photo, lifted off its cloth by its colour and dyed"""
    p=src('tex-denim.webp').convert('RGB').crop((100,150,1040,690)); 
    if flip: p=p.transpose(Image.FLIP_LEFT_RIGHT)
    a=arr(p); red=a[...,0]-a[...,2]*.62-a[...,1]*.38; al=np.clip((red-.03)/.16,0,1)
    core=blur(al,26); al=np.clip(al*1.05,0,1)*np.clip((core-.05)/.18,0,1)
    g=lum(a); g=g/(g[al>.6].mean()); c=np.clip(g[...,None]**1.12*np.array(col),0,1)
    Pm=Image.merge('RGBA',(*img(c).split(),img(al))); w=int(p.width*scale); P=Pm.resize((w,int(p.height*scale)),Image.LANCZOS).rotate(rot,Image.BICUBIC,expand=True)
    a=base.copy(); x,y=int(hx-P.width/2),int(hy-P.height/2); full=Image.new('L',(S,S),0); full.paste(P.getchannel('A'),(x,y)); fa=arr(full)
    a*=1-np.clip(blur(np.roll(np.roll(fa,4,0),3,1),3)*.6*(1-fa*.7)+blur(fa,24)*.16,0,1)[...,None]
    im=img(a).convert('RGBA'); im.alpha_composite(P,(max(0,x),max(0,y)),(max(0,-x),max(0,-y))); return im.convert('RGB')
IND=(.16,.23,.40); CREAM=(.95,.92,.84); TER=(.76,.36,.22); MUS=(.74,.52,.20)
def plain(fab,tint,k=.9):   # a fabric photo dyed to one colour
    a=arr(fab); g=lum(a); g=g/g.mean(); return img(np.clip(g[...,None]*np.array(tint)*k,0,1))
def build():
    F={k:f() for k,f in FAB.items()}; B={k:arr(v) for k,v in F.items()}
    clean=cleandenim(B['denim']); indigo=plain(img(clean),(.15,.20,.30),.86); linenT=plain(F['linen'],(.70,.33,.21)); 
    W={}; Md={}
    P=dict(denim=(480,470,158,1.5),tartan=(540,440,116,1.2),corduroy=(430,540,118,1.05),linen=(550,500,112,1.25),houndstooth=(430,440,120,1.15),lambswool=(550,530,112,1.2),breton=(430,490,120,1.2),satin=(550,440,106,1.4),cable=(450,470,122,1.1))
    for i,(k,(hx,hy,R0,ax)) in enumerate(P.items()):
        b=clean if k=='denim' else B[k]
        W[k]=worn(b,31+i*7,hx,hy,R0,ax,weft=(.93,.93,.90) if k=='denim' else None,big=1.5 if k=='denim' else 1.0)
    Md['denim']=img(rich(B['denim']))
    Md['tartan']=patch(rich(B['tartan']),indigo,5,540,440,400,350,-4,CREAM,7)
    Md['corduroy']=patch(rich(B['corduroy']),F['tartan'],6,430,540,390,370,5,CREAM,0)
    Md['linen']=patch(rich(B['linen']),indigo,7,550,500,400,370,3,CREAM,5,True)
    Md['houndstooth']=darn(rich(B['houndstooth']),8,430,440,.58,-6,TER)
    Md['lambswool']=darn(rich(B['lambswool']),9,550,530,.56,8,MUS,True)
    Md['breton']=patch(rich(B['breton']),linenT,10,430,490,400,340,-3,CREAM,6)
    Md['satin']=patch(rich(B['satin']),F['houndstooth'].resize((620,620)).resize((S,S)),11,550,440,380,340,6,(.80,.62,.28),0)
    Md['cable']=darn(rich(B['cable']),12,450,470,.6,4,TER)
    return W,Md
if __name__=='__main__':
    W,Md=build(); s=Image.new('RGB',(1440*2,1440))
    for i,k in enumerate(W):
        for j,D in enumerate((W,Md)):
            s.paste(D[k].resize((480,480),Image.LANCZOS),(j*1440+i%3*480,i//3*480))
            D[k].save(f'q-{k}-{j}.png')
    s.save('q.jpg',quality=92)
