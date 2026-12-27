from common import *
def rd(n): return arr(lib(n))
def samp(a,x,y):                      # bilinear sample, premultiplied outside
    h,w=a.shape[:2]; x=np.clip(x,0,w-1.001); y=np.clip(y,0,h-1.001); x0=x.astype(int); y0=y.astype(int); fx=(x-x0)[...,None]; fy=(y-y0)[...,None]
    if a.ndim==2: a=a[...,None]
    r=(a[y0,x0]*(1-fx)+a[y0,x0+1]*fx)*(1-fy)+(a[y0+1,x0]*(1-fx)+a[y0+1,x0+1]*fx)*fy
    return r.astype('f4')
def circle(n,S): return lib(n).resize((S,S),Image.LANCZOS)   # cut-outs are tight: stretching the box to a square makes a true circle
def topolar(a,NT,NR,c=None,R=None):   # rows = radius 0..1, cols = angle (0 = right, clockwise)
    S=a.shape[0]; cx,cy=c or (S/2,S/2); R=R or S/2; t=np.arange(NT)/NT*2*np.pi; r=(np.arange(NR)+.5)/NR; T,Rr=np.meshgrid(t,r)
    return samp(a,cx+np.cos(T)*Rr*R-.5,cy+np.sin(T)*Rr*R-.5)
def frompolar(p,S,rmap=None):         # rmap: output radius 0..1 -> source radius
    NR,NT=p.shape[:2]; y,x=np.mgrid[0:S,0:S].astype('f4'); X=x-S/2+.5; Y=y-S/2+.5; r=np.hypot(X,Y)/(S/2); t=(np.arctan2(Y,X)/(2*np.pi))%1
    rs=np.interp(r,*rmap) if rmap else r
    p2=np.concatenate([p,p[:,:2]],1); o=samp(p2,t*NT,rs*NR-.5); al=np.clip((1-r)*S/2+.5,0,1); return o,al,r,t
