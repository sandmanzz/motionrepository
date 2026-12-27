exec(open('assets.py').read().split("# fries:")[0])
import math
D=P+'dye/'
# rope: one fringe cord of the wool blanket, straightened and made to tile
b=lib('fold-blanket').convert('RGB'); A,B=(230,722),(740,890)
ax,ay=780+A[0]/4,A[1]/4; bx,by=780+B[0]/4,B[1]/4; Ln=math.hypot(bx-ax,by-ay); ca,sa=(bx-ax)/Ln,(by-ay)/Ln
w,h=int(Ln*2.4),53
im=np.array(b.transform((w,h),Image.AFFINE,(ca/2.4,-sa/2.4,ax+sa*11,sa/2.4,ca/2.4,ay-ca*11),Image.BICUBIC)).astype(float)
T=20; lum=im.mean(-1); k=np.ones(T)/T; sm=np.array([np.convolve(lum[:,x],k,'same') for x in range(w)]); cen=[]; c0=27
for x in range(w):
    lo=max(int(c0)-3,T//2); hi=min(int(c0)+4,h-T//2); c=lo+int(np.argmax(sm[x,lo:hi])); c0=.8*c0+.2*c; cen.append(c0)
x0,x1=20,int(w*.84); tile=np.stack([np.stack([im[min(h-1,max(0,int(round(cen[x]-T/2+j))))][x] for j in range(T)]) for x in range(x0,x1)],1)
ov=40; n=tile.shape[1]-ov; t=np.linspace(0,1,ov)[None,:,None]; tile[:,:ov]=tile[:,n:]*(1-t)+tile[:,:ov]*t; tile=tile[:,:n]
v=(np.arange(T)+.5)/T*2-1; shade=(1.02-.1*(v+.45)**2-.42*np.clip(v,0,1)**2)[:,None,None]; tile=np.clip((tile-128)*1.25+128,0,255)*shade*np.array([.86,.77,.64])
al=np.clip((1-np.abs(v))*T/2,0,1)[:,None]*np.ones((1,n))*255
r=Image.fromarray(np.dstack([np.clip(tile,0,255),al]).astype('uint8')); r=r.resize((int(n*.7),14),Image.LANCZOS); r.save('rope.png'); save(r,D+'rope.webp',90)

# peg: one slat of oak, rounded, with its steel spring
slat=lib('obj-bin').crop((166,150,193,258)).convert('RGB').resize((54,216),Image.LANCZOS)
m=Image.new('L',(54*2,216*2)); d=ImageDraw.Draw(m); d.rounded_rectangle((8,2,99,428),18,fill=255); m=m.resize((54,216),Image.LANCZOS)
a=np.array(slat).astype(float); u=((np.arange(54)+.5)/27-1)[None,:,None]; a*=(1.06-.22*np.clip(u+.1,0,1)**2-.12*np.clip(-u,0,1)**4)*np.array([1.05,1.0,.94])
yy=np.arange(216)[:,None,None]; a=a.mean(-1,keepdims=True)*.35*np.array([1.12,1.0,.82])+a*.65; a=np.clip(a*1.08,0,255); a*=1-.35*np.exp(-((yy-92)/7.0)**2)-.3*np.clip((yy-196)/20,0,1)
peg=Image.fromarray(np.clip(a,0,255).astype('uint8')).convert('RGBA'); peg.putalpha(m)
sp=Image.new('RGBA',(54,216)); d=ImageDraw.Draw(sp)
for y in (78,86,94):
    for j,c in enumerate([(60,57,54),(150,147,142),(246,245,242),(190,187,182),(110,106,102),(48,45,42)]): d.line((1,y+j,52,y+j),fill=c+(255,))
peg.alpha_composite(sp); peg=peg.resize((27,108),Image.LANCZOS); peg.save('peg.png'); save(peg,D+'peg.webp',90)

# the shirt in two registered layers: light grey cloth to dye, and what a dye bath leaves alone (hanger, buttons)
s=np.array(lib('shirt-pressed').resize((700,944),Image.LANCZOS)).astype(float); H,W=s.shape[:2]; yy,xx=np.mgrid[0:H,0:W]
rgb=s[...,:3]; sat=(rgb.max(-1)-rgb.min(-1))/(rgb.max(-1)+1); lum=rgb@np.array([.3,.59,.11])
poly=Image.new('L',(W,H)); ImageDraw.Draw(poly).polygon([((250+x/2)*.8264,y/2*.8264) for x,y in [(362,194),(325,200),(296,214),(266,240),(240,284),(214,326),(196,350),(195,393),(207,391),(362,309),(524,396),(530,396),(530,350),(510,324),(486,284),(458,240),(428,214),(399,200)]],fill=255); poly=np.array(poly.filter(ImageFilter.MaxFilter(3)))>0
wood=Image.fromarray(((sat>.19)&poly).astype('uint8')*255)
for f in (ImageFilter.MedianFilter(5),ImageFilter.MaxFilter(3),ImageFilter.GaussianBlur(.7)): wood=wood.filter(f)
keep=np.array(wood)/255.0; keep=np.where(yy<84,1,keep)
for x,y in [(429,359),(429,475),(429,586),(429,697),(429,809),(429,925),(30,1069),(820,1070)]:
    keep=np.maximum(keep,np.clip(8.2-np.hypot(xx-x*.8264,yy-y*.8264),0,1))
al=s[...,3]; print('mean cloth',lum[400:700,150:300].mean())
g=np.clip(((lum/189.0-1)*1.2+1)*205,0,255)
cloth=np.dstack([g,g,g,al*(1-keep)]).astype('uint8'); rest=np.dstack([rgb,al*keep]).astype('uint8')
Image.fromarray(cloth).save('cloth.png'); Image.fromarray(rest).save('rest.png'); save(Image.fromarray(cloth),D+'shirt.webp',84); save(Image.fromarray(rest),D+'hanger.webp',88)
