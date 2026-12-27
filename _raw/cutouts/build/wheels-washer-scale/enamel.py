from polar import *
import scipy.ndimage as nd
S0=1256; NT=2880; NR=628
a=arr(circle('enamel-red',S0))
p=topolar(a,NT,NR)
# true circle: the outer edge of every angle is stretched to radius 1
al=p[...,3]; edge=np.array([ (np.nonzero(al[:,t]>.5)[0].max()+1)/NR for t in range(NT)]); edge=nd.gaussian_filter1d(edge,20,mode='wrap'); print('edge',edge.min(),edge.max())
T,R=np.meshgrid(np.arange(NT)/NT*2*np.pi,(np.arange(NR)+.5)/NR)
rr=R*edge*.996
rgb=samp(a[...,:3],S0/2+np.cos(T)*rr*S0/2-.5,S0/2+np.sin(T)*rr*S0/2-.5)
L=rgb.mean(2)
k=NT//1440
# reflection of the window: what is lighter than the same radius elsewhere
floor=R<.80
med=np.stack([nd.median_filter(rgb[...,c],(17,33),mode='nearest') for c in range(3)],2)
sc=rgb-med; scl=np.clip(sc.mean(2),0,1)
win=np.zeros_like(L); t0,t1=745*k,1000*k
def fillang(im,lo,hi,rows):       # replace a stretch of angles by the blend of both sides, with real grain from beside it
    n=hi-lo; w=np.linspace(0,1,n)[None,:,None]; w=w*w*(3-2*w)
    A=im[:,lo-8*k:lo].mean(1,keepdims=True); B=im[:,hi:hi+8*k].mean(1,keepdims=True)
    A=nd.gaussian_filter1d(A,2,axis=0); B=nd.gaussian_filter1d(B,2,axis=0)
    g=im[:,lo-n:lo]; g=(g-np.stack([nd.gaussian_filter(g[...,c],6) for c in range(3)],2))[:,::-1]
    out=im.copy(); f=A*(1-w)+B*w+g; m=rows[:,None,None]
    out[:,lo:hi]=np.where(m,f,im[:,lo:hi]); return out
r1=R[:,0]; rows=(r1>.44)&(r1<.802)
nowin=fillang(rgb,t0,t1,rows)
W=np.clip((rgb-nowin).mean(2)*1.0,0,1); W[:, :t0]=0; W[:, t1:]=0; W[~rows]=0
W=np.where(W>.03,W,0)*np.clip((.798-R)/.014,0,1)
# scratches: thin light lines on the floor
G=nowin.mean(2); th=G-nd.median_filter(G,(15,31),mode='nearest'); scr=np.clip((th-.016)/.10,0,1)*(R<.78)*(R>.05)
lab,n=nd.label(scr>.10,structure=np.ones((3,3))); size=nd.sum(np.ones_like(lab),lab,range(n+1)); keep=size[lab]>34; scr=scr*nd.binary_dilation(keep&(lab>0),iterations=1)
m2=nd.binary_dilation(scr>.02,iterations=2)[...,None]; medn=np.stack([nd.median_filter(nowin[...,c],(21,41),mode='nearest') for c in range(3)],2)
clean=np.where(m2,medn+np.random.RandomState(1).normal(0,.006,medn.shape[:2])[...,None],nowin)
# chips on the lip
chips=[]
for ct,cr in ((543,595),(1245,617)):
    lo,hi=(ct-16)*k,(ct+16)*k; chips.append((ct/1440*2*np.pi,cr/NR*edge[ct*k]))
    clean=fillang(clean,lo,hi,(r1>.90))
np.savez_compressed('enamel.npz',clean=clean.astype('f4'),W=W.astype('f4'),scr=scr.astype('f4'))
img(clean).resize((1440,628)).save('e-clean.jpg'); img(np.repeat(W[...,None],3,2)).resize((1440,628)).save('e-win.jpg'); img(np.repeat(scr[...,None],3,2)).resize((1440,628)).save('e-scr.jpg')
# chip sprites
for i,(t,r) in enumerate(chips):
    x,y=S0/2+np.cos(t)*r*S0/2,S0/2+np.sin(t)*r*S0/2; c=img(a[int(y)-34:int(y)+34,int(x)-34:int(x)+34]); c.save(f'chip{i}.png'); print(t,r)
