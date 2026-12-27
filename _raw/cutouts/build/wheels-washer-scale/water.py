from polar import *
import scipy.ndimage as nd
O=M+'pack-rings/assets/'; a=arr(lib('dye-tub'))[...,:3]; k=1385/1100
pt=np.array([(180,214),(200,196),(300,141),(400,113),(500,101),(580,97),(700,104),(800,128),(880,168),(930,212)],float)*k
c=np.polyfit(pt[:,0]-560*k,pt[:,1],6); x0,x1=int(190*k),int(925*k); W=x1-x0; H=int(245*k)
X,Y=np.meshgrid(np.arange(W)+x0,np.arange(H)); top=np.polyval(c,X-560*k); s=samp(a,X.astype('f4'),(top+Y-4).astype('f4'))
img(s).save('strip.jpg'); print(s.shape)
n=fnoise(W,H,46,7,3); L=s.mean(2)
mid=s[75:300,170:640]                                       # open water without foam, for everything below the suds
big=np.asarray(Image.fromarray((mid*255).astype('u1')).resize((W+160,560),Image.BICUBIC)).astype('f4')/255; big=big[40:40+470,80:80+W]
HH=470; s2=big.copy(); k0=np.clip((np.mgrid[0:HH,0:W][0]-62)/60,0,1); xx0=np.mgrid[0:HH,0:W][1]; k1=np.clip((np.minimum(xx0-40,690-xx0+0*xx0))/60,0,1)
top_=np.zeros((HH,W,3)); top_[:205]=s[:205]; k=np.maximum(k0,(1-k1)*np.clip((np.mgrid[0:HH,0:W][0]-48)/14,0,1))[...,None]; s2=top_*(1-k)+(s2*.8+s2.mean((0,1))*.2)*k; Y2,X2=np.mgrid[0:HH,0:W]
L=s2.mean(2); foam=nd.gaussian_filter((L*(Y2<92)>.42).astype(float),5); foam=np.clip((foam-.08)/.22,0,1)
edge=np.clip((Y2-13-(fnoise(W,HH,60,3,3)-.5)*16-(fnoise(W,HH,9,5,2)-.5)*7)/3.5,0,1)
L=np.clip((L-.03)*1.25,0,1)
def water(dark,light,al,fa,name):
    c=np.array(dark)*(1-L[...,None])+np.array(light)*L[...,None]; c=c*(1-foam[...,None]*.45)+np.clip(np.array(light)*(L[...,None]*.75+.35),0,1)*foam[...,None]*.45
    A=np.clip(al+L*.30,0,1)*(1-foam)+foam*fa; im=img(np.dstack([np.clip(c,0,1),A*edge])); save(im,O+name,80); return im
w1=water((.20,.145,.085),(.93,.87,.77),.60,.93,'water-dirty.webp'); w2=water((.27,.38,.41),(.98,.99,.98),.26,.88,'water-clear.webp')
f=s[6:78,250:640]; l=f.mean(2); fh,fw=l.shape; yy,xx=np.mgrid[0:fh,0:fw]
bub=nd.gaussian_filter((l>.40).astype(float),4); ef=np.hypot((xx-fw/2)/(fw/2),(yy-fh*.42)/(fh*.46)); A=np.clip((bub-.2)/.25,0,1)*np.clip((1-ef+(fnoise(fw,fh,30,2,3)-.5)*.6)/.16,0,1)
fo=np.dstack([np.clip(np.clip((l[...,None]-.06)*1.3,0,1)*np.array([1,.985,.95]),0,1),A*.95]); save(img(fo),O+'foam.webp',84)
B=Image.new('RGB',(1000,1100),(60,55,50)); B.paste(w1,(20,10),w1); B.paste(w2,(20,500),w2); t=img(fo); B.paste(t,(20,1000),t); B.save('wt.jpg')
