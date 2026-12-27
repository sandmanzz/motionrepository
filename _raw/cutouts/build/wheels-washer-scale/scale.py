from polar import *
import scipy.ndimage as nd
from PIL import ImageFilter
O=M+'outfit-loader/assets/'
d=arr(lib('dial-scale')); H,W=d.shape[:2]; yy,xx=np.mgrid[0:H,0:W].astype('f4')
warm=np.array([1.0,.985,.95]); d[...,:3]=np.clip(d[...,:3]*warm,0,1)
def soft(m,s=.8): return nd.gaussian_filter(m.astype('f4'),s)
# 1 the lower hook, which moves with the pan
mv=((yy>1158)&(xx>403)&(xx<446.5)&(yy<1236))|(yy>=1234)
eye=np.hypot((xx-425)/22,(yy-1180)/22); top=(yy<1180)&(eye>1); hook=d.copy(); hook[...,3]*=soft(mv&~top); hk=hook[1150:1468,330:534]
save(img(hk),O+'scale-hook.webp',86)
# 2 the scale without it, with the wall bolt in its top hook
s=d.copy(); gap=(yy>1156)&(xx>403)&(xx<447)|(yy>1234); s[...,3]*=1-soft(gap); s=s[:1240]
rv=d[262-29:262+29,428-29:428+29].copy(); y,x=np.mgrid[0:58,0:58]; rv[...,3]=np.clip(26.5-np.hypot(x-28.5,y-28.5),0,1)
rim=img(rv).resize((84,84),Image.LANCZOS)
base=Image.new('RGBA',(W,1240)); sh=Image.new('RGBA',(W,1240)); m=rim.getchannel('A'); sh.paste((30,22,14,150),(380+5,34+7),m); base.alpha_composite(sh.filter(ImageFilter.GaussianBlur(5))); base.alpha_composite(rim,(380,34)); base.alpha_composite(img(s))
save(base.resize((720,round(1240*720/W)),Image.LANCZOS),O+'scale.webp',84); print('dial h/w',1240/W)
save(img(rv).resize((64,64),Image.LANCZOS),O+'scale-hub.webp',86)
# 3 pointer: a real sewing needle, blued; rods: the shaft of the same needle
n=arr(lib('needle')); a=n[...,3]; print([ (y,np.nonzero(a[y]>.5)[0][[0,-1]].tolist()) for y in (5,40,80,140,300,500,600,630)])
np.save('needle.npy',n)
g=n[:,:32].copy(); lum=g[...,:3].mean(2); lab,k=nd.label(g[...,3]>.35); big=np.argmax(np.bincount(lab.ravel())[1:])+1; g[...,3]*=(lab==big)
def tone(l,c0,c1): return np.array(c0)*(1-l[...,None])+np.array(c1)*l[...,None]
p=np.dstack([tone(np.clip(lum*1.0,0,1)**1.35,(.03,.035,.05),(.62,.66,.74)),g[...,3]])[::-1]
save(img(p),O+'pointer.webp',88)
rod=np.dstack([g[150:560,:24,:3]*np.array([.80,.78,.74]),g[150:560,:24,3]]); cc=np.nonzero(rod[...,3].mean(0)>.5)[0]; print('rod',cc[[0,-1]]); rod=rod[:,cc[0]:cc[-1]+1]; save(img(rod).resize((12,410),Image.LANCZOS),O+'scale-rod.webp',86)
# 4 the walnut tray seen from the front: the photo laid back in perspective, and its own rim as the front wall
t=arr(lib('tray-walnut')); th,tw=t.shape[:2]; OW,DH,FH=1300,104,66
v=(np.arange(DH)+.5)/DH; k=.90; w=1/(1/k+(1-1/k)*v) ; Yv=((1/k)*v*0+ ( (1/ (1/k*(1-v)+v)) -k)/(1-k)); hw=k+(1-k)*v
X=(np.arange(OW)+.5)/OW*2-1; U=(X[None]/hw[:,None]+1)/2; V=np.repeat(v[:,None]*.93,OW,1)
ins=(U>0)&(U<1); pre=np.dstack([t[...,:3]*t[...,3:],t[...,3]]); pre=nd.gaussian_filter(pre,(3.6,.4,0)); top_=samp(pre,np.clip(U,0,1)*(tw-1),V*(th-1)); A=top_[...,3]*ins; C=top_[...,:3]/np.maximum(top_[...,3:],1e-3)
C*= (.80+.22*v)[:,None,None]                                        # the back lies in the shade of the pile
rim=t[th-52:th-4,130:tw-130,:3]; f=np.asarray(img(rim).resize((OW,FH),Image.BICUBIC)).astype('f4')/255; y=np.arange(FH)/FH
f=f*(1.18-.55*y**1.4)[:,None,None]; f[:3]*=1.35; f*=(1-.16*np.clip((np.abs(X)-.95)/.05,0,1))[None,:,None]
yy,xx=np.mgrid[0:FH,0:OW]; r=16; dx=np.maximum(r-xx-.5,xx+.5-(OW-r)); dy=yy+.5-(FH-r); ca=np.where((dx>0)&(dy>0),np.clip(r-np.hypot(np.maximum(dx,0),np.maximum(dy,0))+.5,0,1),1)
TH=DH-14+FH; bk=np.zeros((TH,OW,4),'f4'); bk[:DH]=np.dstack([np.clip(C,0,1),A]); fr=np.zeros((TH,OW,4),'f4'); fr[DH-14:]=np.dstack([np.clip(f,0,1),ca])
# shadow of the lip on the inside
bk2=bk.copy(); bk2[DH-34:DH-14,:,:3]*=np.linspace(1,.62,20)[:,None,None]
o=img(bk2); o.alpha_composite(img(fr)); save(o,O+'pan-back.webp',82); save(img(fr),O+'pan-front.webp',82); print(OW,TH)
W0=Image.new('RGB',(1320,900),(222,212,194)); i=Image.open(O+'pan-back.webp').convert('RGBA'); W0.paste(i,(10,20),i)
i=Image.open(O+'scale.webp').convert('RGBA').resize((420,618)); W0.paste(i,(20,220),i); i=Image.open(O+'scale-hook.webp').convert('RGBA'); W0.paste(i,(500,220),i)
i=img(p).resize((96,1902//2)).rotate(0); i=i.crop((0,0,96,650)); W0.paste(i,(780,220),i); i=img(rod).resize((36,600)); W0.paste(i,(900,220),i); W0.save('sc.jpg',quality=92)
