from polar import *
import scipy.ndimage as nd
z=np.load('enamel.npz'); C=z['clean']; W=z['W']; SCR=z['scr']; NR,NT=W.shape; r1=(np.arange(NR)+.5)/NR
_rn=np.random.RandomState(5)
def _calm():                              # the floor: soft colour only, plus fine grain; no marks that would stand still while the tray turns
    s=np.stack([nd.gaussian_filter(np.concatenate([C[:,-200:,c],C[...,c],C[:,:200,c]],1),(9,26))[:,200:-200] for c in range(3)],2)
    g=nd.gaussian_filter(_rn.randn(NR,NT),(1.0,1.0))*.022
    k=np.clip((.79-r1)/.03,0,1)[:,None,None]; return C*(1-k)+(s+g[...,None])*k
P=_calm()
SPEC=np.clip((P.min(2)-.015)*1.05,0,1); SHADE=np.clip((P[...,0]-SPEC)/.70,0,1.6)     # one light layer, one colour layer
SPEC=np.where(P[...,0]>.985,np.maximum(SPEC,.0),SPEC)
SHALLOW=([0,.895,.972,1],[0,.795,.948,1]); DEEP=None
def regrade(col,gain=1,floor=1):          # col None = the red of the photo
    if col is None: return P
    c=np.array(col); return np.clip(SHADE[...,None]*gain*c+SPEC[...,None]*(1-.0*c),0,1)
def tray(S,col=None,rmap=SHALLOW,win=0,rot=0,gain=1):
    p=regrade(col,gain)
    if win: w=np.roll(W,int(rot/360*NT),1)[...,None]*win; p=p+(1-p)*w
    o,al,r,t=frompolar(np.dstack([p,np.ones((NR,NT))]).astype('f4'),S,rmap); return np.dstack([o[...,:3],al])
def window(S,rot=0,k=1,rmap=SHALLOW):
    w=np.roll(W,int(rot/360*NT),1); o,al,r,t=frompolar(np.dstack([w]*3),S,rmap); o=o[...,0]; o=np.where(o<.02,0,o)*k
    return np.dstack([np.ones((S,S)),np.ones((S,S))*.97,np.ones((S,S))*.94,np.clip(o,0,1)])
def scratches(S,rmap=SHALLOW,extra=0):
    s=SCR if not extra else np.maximum(SCR,np.roll(SCR[:, ::-1],extra,1)); o,al,r,t=frompolar(np.dstack([s]*3).astype('f4'),S,rmap); return o[...,0]
def chip(i):                              # the chip cut out of the lip: white enamel edge and bare iron, no red
    c=arr(Image.open(f'chip{i}.png').convert('RGBA')); sat=c[...,:3].max(2)-c[...,:3].min(2); al=np.clip((.30-sat)/.12,0,1)*c[...,3]; al[c[...,3]<.99]=0
    lab,n=nd.label(al>.3); q=nd.sum(np.ones_like(al),lab,range(n+1)); q[0]=0; al*=nd.binary_dilation(lab==q.argmax(),iterations=1); return np.dstack([c[...,:3],al])
def stamp(dst,sp,x,y,k,rot):
    im=img(sp); im=im.resize((int(im.width*k),int(im.height*k)),Image.LANCZOS).rotate(rot,Image.BICUBIC,expand=True); d=img(dst); d.alpha_composite(im,(int(x-im.width/2),int(y-im.height/2))); return arr(d)
