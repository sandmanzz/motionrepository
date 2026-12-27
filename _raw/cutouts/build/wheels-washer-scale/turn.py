from polar import *
import scipy.ndimage as nd
O=M+'orbit-words/assets/'; S=1240
a=arr(circle('turntable',S)); NT,NR=1440,620; p=topolar(a,NT,NR); L=p[...,:3]@np.array([.3,.59,.11])
eo=np.array([np.nonzero(p[:,t,3]>.6)[0].max() for t in range(NT)]); print(eo.min(),eo.max())
lo=nd.gaussian_filter(L,(10,70),mode=('nearest','wrap')); m=lo.mean(1,keepdims=True); K=lo/m; K=1+(K-1)*.9
K=np.clip(K,.6,1.5)
yy,xx=np.mgrid[0:S,0:S].astype('f4'); X=xx-S/2+.5; Y=yy-S/2+.5; r=np.hypot(X,Y)/(S/2); t=(np.arctan2(Y,X)/(2*np.pi))%1
k=samp(np.concatenate([K,K[:,:2]],1)[...,None],t*NT,np.clip(r,0,.995)*NR)[...,0]; w=np.clip((r-.05)/.25,0,1); k=1+(k-1)*w
# stretch away the soft last pixels of the cut-out, so the edge is a clean circle
e=nd.minimum_filter1d(eo.astype('f4'),41,mode='wrap'); e=nd.gaussian_filter1d(e,24,mode='wrap')/NR-.006; R2=r*np.interp(t*NT,np.arange(NT+1),np.append(e,e[0])).astype('f4'); C=samp(a[...,:3],S/2+np.cos(t*2*np.pi)*R2*S/2-.5,S/2+np.sin(t*2*np.pi)*R2*S/2-.5)
c=np.clip(C/k[...,None],0,1); A=np.clip((1-r)*S/2+.5,0,1)
c=np.clip(c*np.array([.98,.95,.92]),0,1); save(img(np.dstack([c,A])).resize((1080,1080),Image.LANCZOS),O+'turntable.webp',74)
d=np.where(k<1,1-k,0)*1.15+.30*np.clip((r-.90)/.10,0,1)**2*np.clip(.55+.45*(X+Y)/(S*.7),0,1); hi=np.where(k>1,(k-1)*.55,0)+.22*np.exp(-((r-.962)/.012)**2)*np.clip(-(X+Y)/(S*.7),0,1)**1.3
al=np.clip(d+hi,0,.8); col=(np.array([1,.93,.8])*hi[...,None]+np.array([.13,.06,.02])*d[...,None])/np.maximum(d+hi,1e-3)[...,None]
save(img(np.dstack([col,al*A])).resize((560,560),Image.LANCZOS),O+'turntable-light.webp',70)
# the table: walnut from the photo of the serving board / tray, in low light
TW,PH=1880,430
ch=arr(lib('chest'))[...,:3]; pa=ch[92:92+PH,72:72+TW]
tr=lib('tray-walnut').convert('RGB').crop((110,120,1246,870)); tr=arr(tr.resize((TW,int(750*TW/1136)),Image.LANCZOS))[...,:3]
def flat(q):
    l=q.mean(2); g=nd.gaussian_filter(l,(60,150),mode='nearest'); q=q/g[...,None]*.30; m=q.mean(2,keepdims=True); d=(m-m.mean())/m.std()*.062+.30; return np.clip(d*np.array([1.32,.86,.62]),0,1)
b1=flat(tr[60:60+PH]); b2=flat(pa); b3=flat(tr[760:760+PH][:, ::-1])
def edge(q):
    y=np.arange(PH); e=np.minimum(y,PH-1-y); return q*(1-.75*np.exp(-e/2.2)-.12*np.exp(-e/14))[:,None,None]*(1+.18*np.exp(-((y-5)/2.)**2))[:,None,None]
T=np.concatenate([edge(b1),edge(b2),edge(b3)],0); T=T[:,28:-28]; TW=T.shape[1]; TH=T.shape[0]; y,x=np.mgrid[0:TH,0:TW]
lg=.66*np.exp(-(((x-TW*.36)/(TW*.52))**2+((y-TH*.34)/(TH*.62))**2))+.20
T=np.clip(T*lg[...,None],0,1); save(img(T),O+'table.webp',62)
W0=Image.new('RGB',(1880,1290)); W0.paste(img(T),(0,0)); i=Image.open(O+'turntable.webp').convert('RGBA'); i=i.rotate(-90); j=Image.open(O+'turntable-light.webp').convert('RGBA').resize(i.size); i.alpha_composite(j); i=i.resize((900,900),Image.LANCZOS); W0.paste(i,(250,150),i); W0.save('tt.jpg',quality=90)
