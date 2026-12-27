from tray import *
from PIL import ImageFilter
O=M+'pack-rings/assets/'; S=1280; NT2=2880; NR2=640
def smooth(e,s=16): return nd.gaussian_filter1d(e,s,mode='wrap')
a=arr(circle('washer-door',S))[:, ::-1]                       # mirrored: hinge right, handle left
p=topolar(a,NT2,NR2); al=p[...,3]
ei=smooth(np.array([np.nonzero(al[:,t]>.5)[0].min() for t in range(NT2)])/NR2); eo=smooth(np.array([np.nonzero(al[:,t]>.5)[0].max()+1 for t in range(NT2)])/NR2)
T=np.arange(NT2)/NT2*2*np.pi
def ring(rows):                                              # sample radii given in the 0 (glass edge) .. 1 (outer edge) of the ring
    r=ei[None]*(1-rows[:,None])+eo[None]*rows[:,None]; r=np.clip(r,ei+.002,eo-.003); t=np.broadcast_to(T,r.shape)
    return samp(a[...,:3],S/2+np.cos(t)*r*S/2-.5,S/2+np.sin(t)*r*S/2-.5)
q=ring(np.linspace(0,1,420)); warm=np.array([1.03,1.0,.95]); q=np.clip(q*warm,0,1); img(q).save('door-polar.jpg')
def paint(q,S,rin,seam,steel=None):                          # rin: glass radius, seam: rubber / steel border (at .33 of the ring on the photo)
    y,x=np.mgrid[0:S,0:S].astype('f4'); X=x-S/2+.5; Y=y-S/2+.5; r=np.hypot(X,Y)/(S/2); t=(np.arctan2(Y,X)/(2*np.pi))%1
    u=np.interp(r,[rin,seam,1],[0,.33,1]); o=samp(np.concatenate([q,q[:,:2]],1),t*NT2,u*419); A=np.clip((1-r)*S/2+.5,0,1)*np.clip((r-rin)*S/2+.5,0,1); return np.dstack([o,A])
save(img(paint(q,1240,.665,.775)),O+'door.webp',84)
# the frame of the machine behind it: the same ring without hinge and handle
b=q.copy(); k=2
def fill(b,lo,hi):
    b=np.roll(b,-lo+300,1); n=hi-lo; A=b[:,280:300].mean(1,keepdims=True); B=b[:,300+n:320+n].mean(1,keepdims=True); w=np.linspace(0,1,n)[None,:,None]; w=w*w*(3-2*w)
    src=b[:,300+n:300+2*n]; g=(src-np.stack([nd.gaussian_filter(src[...,c],7) for c in range(3)],2))[:,::-1]; b[:,300:300+n]=A*(1-w)+B*w+g; return np.roll(b,lo-300,1)
b=fill(b,NT2-190,NT2+190) if False else b
c0=NT2//2                                                    # after mirroring: handle at 180 deg, hinge at 0 deg
b=fill(b,c0-150,c0+150); b=np.roll(b,c0,1); b=fill(b,c0-185,c0+185); b=np.roll(b,c0,1)
fr=paint(b,1000,.70,.86); y,x=np.mgrid[0:1000,0:1000]; r=np.hypot(x-499.5,y-499.5)/500; fr[...,:3]*=(.80-.25*np.clip((.86-r)/.12,0,1))[...,None]; save(img(fr),O+'frame.webp',80)
# the drum: the brushed steel of the door drawn in to the middle, in the dark
st=b[185:395]; D=860; y,x=np.mgrid[0:D,0:D].astype('f4'); X=x-D/2+.5; Y=y-D/2+.5; r=np.hypot(X,Y)/(D/2); t=(np.arctan2(Y,X)/(2*np.pi))%1
o=samp(np.concatenate([st,st[:,:2]],1),t*NT2,np.clip(np.abs((r*2.2+.15)%2-1),0,1)*208)
lum=.44+.2*np.exp(-(((X+D*.10)/(D*.34))**2+((Y+D*.12)/(D*.34))**2)); lum*=np.clip(1.12-.75*np.clip(r-.35,0,1)**1.2,0,1); lum*=1-.35*np.exp(-((r-.84)/.03)**2)
save(img(np.dstack([np.clip(o*lum[...,None]*np.array([1,.97,.93]),0,1),np.clip((1-r)*D/2+.5,0,1)])),O+'drum.webp',80)
# its bolts and holes: the screw of the scale, in the dark; they turn with the drum
sc=lib('dial-scale'); cx,cy=430,370; print(sc.size)
s0=arr(sc.crop((409,349,452,392))); hh,ww=s0.shape[:2]; yy,xx=np.mgrid[0:hh,0:ww]; s0=np.dstack([s0[...,:3]*np.array([.62,.6,.57]),np.clip(20.5-np.hypot(xx-ww/2+.5,yy-hh/2+.5),0,1)])
img(s0).resize((200,200)).save('screw.png'); h=np.zeros((D,D,4)); 
for rr,n,kk,dk in ((.93,40,.42,.55),(.80,34,.42,.6),(.67,28,.42,.65),(.54,22,.42,.7),(.41,16,.42,.75),(.26,8,.85,1.0)):
    for i in range(n):
        an=(i+.5*((round(rr*100))%2))/n*2*np.pi; sp=s0.copy(); sp[...,:3]*=dk; h=stamp(h,sp,D/2+np.cos(an)*rr*D/2,D/2+np.sin(an)*rr*D/2,kk,0)
save(img(h),O+'drum-bolts.webp',84)
save(img(window(700,rot=0,k=.62,rmap=([0,1],[0,.80]))),O+'glass.webp',84)
# the knob
ka=arr(circle('washer-knob',1000)); kp=topolar(ka,NT2,500); eo=smooth(np.array([np.nonzero(kp[:,t,3]>.5)[0].max()+1 for t in range(NT2)])/500)
def kn(rows): r=eo[None]*rows[:,None]*.995; t=np.broadcast_to(T,r.shape); return samp(ka[...,:3],500+np.cos(t)*r*500-.5,500+np.sin(t)*r*500-.5)
kq=np.dstack([kn((np.arange(500)+.5)/500),np.ones((500,NT2))]).astype('f4'); f,A,r,t=frompolar(kq,420)
face=np.dstack([np.clip(f[...,:3]*1.15,0,1),np.clip((.888-r)*210+.5,0,1)]); save(img(face),O+'knob.webp',86)
rg=np.dstack([f[...,:3],A]); inner=np.clip((r-.875)*210,0,1); rg[...,:3]=rg[...,:3]*inner[...,None]+(1-inner[...,None])*np.array([.09,.09,.09]); save(img(rg),O+'knob-ring.webp',86)
W0=Image.new('RGB',(1900,960),(228,220,205))
for f,x,y,w in (('frame',0,0,470),('door',480,0,470),('drum',960,0,470),('drum-bolts',960,0,470),('glass',960,0,470),('knob-ring',1440,0,200),('knob',1440,0,200)): im=Image.open(O+f+'.webp').convert('RGBA'); im=im.resize((w,w),Image.LANCZOS); W0.paste(im,(x,y),im)
im=Image.open('screw.png'); W0.paste(im,(1660,0),im); im=Image.open('door-polar.jpg').resize((1400,400)); W0.paste(im,(0,490)); W0.save('wash.jpg',quality=92)
