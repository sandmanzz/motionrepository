# bake fabric patches shaped and lit for the jacket photo. coordinates = jacket pixels (875 x 1052)
from PIL import Image, ImageDraw, ImageFilter, ImageChops, ImageEnhance, ImageStat
import math, random
random.seed(4)
R='/Users/chandra/StockMotion/'; L=R+'_raw/cutouts/lib/'; K=2   # bake at 2x jacket pixels
jm=Image.open(L+'jacket-mended.webp').convert('RGBA'); jw=Image.open(L+'jacket-worn.webp').convert('RGBA')
flat=Image.new('RGB',jm.size,(80,95,115)); flat.paste(jm,(0,0),jm)
lum=flat.convert('L').filter(ImageFilter.GaussianBlur(9))
def tex(src,box,size,rot=0,scale=1):
    im=Image.open(src).convert('RGB')
    if box: im=im.crop(box)
    im=im.resize((int(im.width*scale),int(im.height*scale)),Image.LANCZOS)
    n=int(max(size)*1.7)+4; T=Image.new('RGB',(n,n)); x0=n//2-im.width//2; y0=n//2-im.height//2      # one tile centred on the patch
    for y in range(y0-im.height*2,n,im.height):
        for x in range(x0-im.width*2,n,im.width): T.paste(im,(x,y))
    T=T.rotate(rot,Image.BICUBIC); c=n//2
    return T.crop((c-size[0]//2,c-size[1]//2,c-size[0]//2+size[0],c-size[1]//2+size[1]))
def outline(w,h,edge,skew):
    # corners with a hand-cut wobble, then a pinked (zigzag) or frayed (straight + threads) edge
    P=[(skew[0],skew[1]),(w+skew[2],skew[3]),(w+skew[4],h+skew[5]),(skew[6],h+skew[7])]; pts=[]
    for i in range(4):
        a,b=P[i],P[(i+1)%4]; l=math.dist(a,b); n=int(l/ (11 if edge=='pink' else 6)); nx,ny=(b[1]-a[1])/l,-(b[0]-a[0])/l
        for k in range(n):
            f=k/n; x=a[0]+(b[0]-a[0])*f; y=a[1]+(b[1]-a[1])*f; bow=math.sin(f*math.pi)*2
            z=(5 if k%2 else 0) if edge=='pink' else random.uniform(-1.2,1.2)
            pts.append((x+nx*(z+bow),y+ny*(z+bow)))
    return P,pts
def bake(name,cx,cy,w,h,rot,src,box,scale,trot,edge,thread,skew=(0,)*8,inset=9,sashiko=None):
    W,H=w*K,h*K; pad=26; size=(W+pad*2,H+pad*2)
    T=tex(src,box,size,trot,scale).convert('RGBA'); P,pts=outline(W,H,edge,[s*K for s in skew]); off=lambda p:(p[0]+pad,p[1]+pad)
    m=Image.new('L',(size[0]*3,size[1]*3),0); ImageDraw.Draw(m).polygon([(off(p)[0]*3,off(p)[1]*3) for p in pts],fill=255); m=m.resize(size,Image.LANCZOS)
    # light from the jacket underneath: its folds and the upper left light
    R2=max(w,h)+40; g=lum.crop((cx-R2,cy-R2,cx+R2,cy+R2)).rotate(rot,Image.BICUBIC,fillcolor=90).crop((R2-size[0]//4,R2-size[1]//4,R2+size[0]//4,R2+size[1]//4)).resize(size,Image.BICUBIC)
    mean=ImageStat.Stat(g,m).mean[0]; g=g.point(lambda v:int(max(150,min(255,226*(1+(v/mean-1)*.75)))))
    A=ImageChops.multiply(T.convert('RGB'),Image.merge('RGB',(g,g,g))); A=ImageEnhance.Brightness(A).enhance(1.05)
    # bevel: a soft highlight on the upper left edge, shade on the lower right
    mf=m.filter(ImageFilter.GaussianBlur(3)); hi=ImageChops.subtract(ImageChops.offset(mf,-3,-3),ImageChops.offset(mf,3,3)).point(lambda v:int(v*.22)); lo=ImageChops.subtract(ImageChops.offset(mf,3,3),ImageChops.offset(mf,-3,-3)).point(lambda v:int(v*.3))
    A=ImageChops.subtract(ImageChops.add(A,Image.merge('RGB',(lo,lo,lo)).point(lambda v:int(v*.7))),Image.merge('RGB',(hi,hi,hi)).point(lambda v:int(v*1.4)))
    out=A.convert('RGBA'); out.putalpha(m); d=None
    if edge=='fray':      # loose threads along the edges, in the cloth's own colours
        lay=Image.new('RGBA',(size[0]*2,size[1]*2),(0,0,0,0)); d=ImageDraw.Draw(lay); arr=T.convert('RGB').load()
        for i in range(4):
            a,q=P[i],P[(i+1)%4]; l=math.dist(a,q); nx,ny=(q[1]-a[1])/l,-(q[0]-a[0])/l
            for k in range(int(l/2.2)):
                f=random.random(); x=a[0]+(q[0]-a[0])*f; y=a[1]+(q[1]-a[1])*f; ln=random.uniform(3,13); j=random.uniform(-3,3)
                p0=off((x-nx*3,y-ny*3)); p1=off((x+nx*ln+j*ny,y+ny*ln-j*nx)); cxx=int(min(max(p0[0],0),size[0]-1)); cyy=int(min(max(p0[1],0),size[1]-1))
                col=tuple(int(v*random.uniform(.8,1.08)) for v in arr[cxx,cyy]); col=tuple(min(255,v) for v in col)
                d.line([p0[0]*2,p0[1]*2,p1[0]*2,p1[1]*2],fill=col+(230,),width=3)
        lay=lay.resize(size,Image.LANCZOS); lay.alpha_composite(out); out=lay
    # hand stitching: short raised stitches with their own small shadow
    st=Image.new('RGBA',(size[0]*3,size[1]*3),(0,0,0,0)); sh=Image.new('RGBA',st.size,(0,0,0,0)); ds,dh=ImageDraw.Draw(st),ImageDraw.Draw(sh)
    def run(a,q,step=17,gap=9,wd=3.0):
        l=math.dist(a,q); n=max(1,int(l/(step+gap))); u=((q[0]-a[0])/l,(q[1]-a[1])/l); t=(l-n*(step+gap)+gap)/2
        for k in range(n):
            j=random.uniform(-.8,.8); s0=t+k*(step+gap)+random.uniform(-1,1); s1=s0+step+random.uniform(-2,2)
            p=[off((a[0]+u[0]*s0-u[1]*j,a[1]+u[1]*s0+u[0]*j)),off((a[0]+u[0]*s1+u[1]*j,a[1]+u[1]*s1-u[0]*j))]
            q3=[(v[0]*3,v[1]*3) for v in p]; o3=[(v[0]+4,v[1]+5) for v in q3]
            dh.line(o3,fill=(15,10,8,150),width=int(wd*3)); ds.line(q3,fill=thread+(255,),width=int(wd*3)); 
            for e in q3: ds.ellipse([e[0]-wd*1.5,e[1]-wd*1.5,e[0]+wd*1.5,e[1]+wd*1.5],fill=thread+(255,))
            ds.line([(q3[0][0]-1,q3[0][1]-3),(q3[1][0]-1,q3[1][1]-3)],fill=tuple(min(255,int(v*1.18)) for v in thread)+(200,),width=3)
    I=inset*K/2+3; ctr=(W/2,H/2)
    Q=[(p[0]+math.copysign(I,ctr[0]-p[0]),p[1]+math.copysign(I,ctr[1]-p[1])) for p in P]
    for i in range(4): run(Q[i],Q[(i+1)%4])
    if sashiko:
        n=sashiko
        for k in range(1,n): 
            f=k/n; a=(Q[0][0]+(Q[3][0]-Q[0][0])*f,Q[0][1]+(Q[3][1]-Q[0][1])*f); q=(Q[1][0]+(Q[2][0]-Q[1][0])*f,Q[1][1]+(Q[2][1]-Q[1][1])*f); run(a,q)
    out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(3)).resize(size,Image.LANCZOS)); out.alpha_composite(st.resize(size,Image.LANCZOS))
    out.save(f'patch-{name}.png'); print(name,out.size,'jacket size',size[0]/K,size[1]/K)
    return dict(img=out,cx=cx,cy=cy,rot=rot)
F=R+'motions/outfit-loader/assets/'
P=[ bake('tartan',84,612,112,124,8,F+'fab-flannel.webp',None,.66,0,'pink',(238,228,208),(2,0,-2,3,0,0,1,-2)),
    bake('wool',602,440,120,112,-2,L+'g-jumper.webp' if 0 else F+'fab-wool.webp',(0,0,360,340),.86,0,'fray',(181,83,47),(0,1,1,-1,-2,1,1,0),sashiko=5),
    bake('check',609,756,180,170,2,F+'fab-tweed.webp',None,.9,0,'pink',(181,83,47),(0,0,0,4,-2,-2,2,0)),
    bake('cord',318,972,150,74,1,R+'_raw/cutouts/folded.png',(1210,1200,1495,1318),1.75,0,'fray',(238,228,208),(0,1,0,-1,-1,0,1,1)) ]
# preview
S=Image.new('RGBA',(875*2,1052*2),(211,199,179,255)); S.alpha_composite(jw.resize(S.size,Image.LANCZOS))
for p in P:
    r=p['img'].rotate(-p['rot'],Image.BICUBIC,expand=True); a=r.getchannel('A'); x,y=int(p['cx']*2-r.width/2),int(p['cy']*2-r.height/2)
    sh=Image.new('RGBA',r.size,(10,8,6,0)); sh.putalpha(a.filter(ImageFilter.GaussianBlur(5)).point(lambda v:int(v*.6))); S.alpha_composite(sh,(max(0,x+3),y+5)); 
    S.alpha_composite(r.crop((max(0,-x),0,r.width,r.height)),(max(0,x),y))
b=Image.open(L+'button-terracotta.webp').convert('RGBA').resize((68,70),Image.LANCZOS); S.alpha_composite(b,(436*2-34,540*2-35))
S.convert('RGB').save('patched.jpg'); S.convert('RGB').crop((0,1000,1750,2104)).save('patched-c.jpg')

O=R+'motions/tilt-stack/assets/'
for p,n in zip(P,['tartan','wool','check','cord']): p['img'].save(O+'patch-%s.webp'%n,quality=84,alpha_quality=95,method=6)
W=Image.new('RGBA',(875*2,1052*2),(0,0,0,0)); W.alpha_composite(jw.resize(W.size,Image.LANCZOS)); base=W.getchannel('A')
for p in P:
    r=p['img'].rotate(-p['rot'],Image.BICUBIC,expand=True); a=r.getchannel('A'); x,y=int(p['cx']*2-r.width/2),int(p['cy']*2-r.height/2)
    sh=Image.new('RGBA',r.size,(10,8,6,0)); sh.putalpha(a.filter(ImageFilter.GaussianBlur(5)).point(lambda v:int(v*.6)))
    lay=Image.new('RGBA',W.size,(0,0,0,0)); lay.paste(sh,(x+3,y+5)); lay.putalpha(ImageChops.multiply(lay.getchannel('A'),base)); W.alpha_composite(lay)
    lay=Image.new('RGBA',W.size,(0,0,0,0)); lay.paste(r,(x,y)); W.alpha_composite(lay)
W.alpha_composite(b,(436*2-34,540*2-35)); W=W.resize((700,842),Image.LANCZOS); W.save(O+'jacket-repaired.webp',quality=80,alpha_quality=92,method=6)
