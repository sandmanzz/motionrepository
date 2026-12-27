from PIL import Image, ImageFilter, ImageDraw, ImageOps, ImageChops
import numpy as np, os
R='/Users/chandra/StockMotion/'; L=R+'_raw/cutouts/lib/'
O=R+'motions/outfit-loader/assets/'; P=R+'motions/product-swap/assets/'
os.makedirs(P+'food',exist_ok=True); os.makedirs(P+'dye',exist_ok=True)
lib=lambda n: Image.open(L+n+'.webp').convert('RGBA')
def save(i,f,q=82): i.save(f,'WEBP',quality=q,alpha_quality=95,method=6); print(f.split('motions/')[1],i.size,os.path.getsize(f)//1024,'KB')
def fit(i,w=None,h=None):
    k=min((w or 9999)/i.width,(h or 9999)/i.height,1); return i.resize((round(i.width*k),round(i.height*k)),Image.LANCZOS)
def trim(i): return i.crop(i.getchannel('A').point(lambda v:255 if v>12 else 0).getbbox())

# fries: the trio of fries, many times, standing in the striped boat of the tots photo
boat=lib('side-tots'); W,H=boat.size
trio=lib('bite-fries')
yy,xx=np.mgrid[0:H+70,0:W].astype(float); a=(xx-251)/250.0
rim=70+243-36*a*a+(-1.5*a)              # front rim of the boat
f=Image.new('RGBA',(W,H+70))
def put(im,x,y,rot,dark=1):
    im=im.rotate(rot,Image.BICUBIC,expand=True)
    if dark<1:
        r,g,b,al=im.split(); im=Image.merge('RGBA',[c.point(lambda v:int(v*dark)) for c in(r,g,b)]+[al])
    f.alpha_composite(im,(int(x),int(y)))
import random; random.seed(5)
one=ImageOps.mirror(trio)
rows=[(6,-10,120,.62,.86),(7,6,165,.76,.84),(7,36,185,.9,.82),(6,78,165,1,.86)]      # count, top y, spread, light, size
for n,top,spread,dark,size in rows:
    for j in random.sample(range(n),n):
        u=(j+.5)/n*2-1; im=(trio if random.random()<.5 else one); im=im.resize((int(im.width*size*.62),int(im.height*size*.62)),Image.LANCZOS)
        rot=-u*32+random.uniform(-11,11); r2=im.rotate(rot,Image.BICUBIC,expand=True)
        x=251+u*spread*.98-r2.width/2; y=70+top+36*u*u*1.3+random.uniform(-15,12)-6
        put(im,max(0,x),max(0,y),rot,dark)
fa=np.array(f); fr=boat.copy(); front=Image.new('RGBA',(W,H+70)); front.paste(fr,(0,70)); fb=np.array(front).astype(float)
m=np.clip(yy-rim,0,1); fb[...,3]*=m
# fries only above the rim (paper of the cone goes behind the boat); keep them inside the boat's width near the rim
keep=np.clip(rim+6-yy,0,1); fa=fa.astype(float); fa[...,3]*=keep
sh=np.clip(1-(rim-yy)/26,0,1)*.45; fa[...,:3]*=(1-sh)[...,None]
fries=Image.alpha_composite(Image.fromarray(fa.astype('uint8')),Image.fromarray(fb.astype('uint8'))); fries=trim(fries); fries.save('fries.png')

berry=Image.open(R+'motions/akaru-projects/assets/cut-shake.webp').convert('RGBA'); van=Image.open(R+'motions/akaru-projects/assets/cut-vanilla.webp').convert('RGBA')
food={'single':lib('burger-single'),'double':lib('burger-double'),'chicken':lib('burger-chicken'),'garden':lib('burger-garden'),'fries':fries,'rings':lib('side-rings'),'cola':lib('drink-cola'),'lemonade':lib('drink-lemonade'),'berry':trim(berry)}
for k,i in {**food,'pickles':lib('side-pickles'),'mustard':lib('pot-mustard'),'ketchup':lib('pot-ketchup')}.items(): save(fit(i,w=520,h=560),O+'dish-'+k+'.webp',80)
for k,i in {**food,'melt':lib('burger-melt'),'tots':lib('side-tots'),'slaw':lib('side-slaw'),'vanilla':trim(van)}.items(): save(fit(i,w=520,h=460),P+'food/'+k+'.webp',80)

# card back: a burger with two tops, like a court card
half=Image.new('RGBA',(960,430)); half.alpha_composite(lib('layer-patty-cheese'),(5,215)); half.alpha_composite(lib('layer-bun-top'),(33,0))
bk=Image.new('RGBA',(960,820)); bk.alpha_composite(half.rotate(180),(0,390)); bk.alpha_composite(half,(0,0)); save(fit(trim(bk),w=480),O+'card-back.webp',80)

# garments with their shadow, on one square each (light from the upper left)
def garment(n,k,o,S=600):
    i=lib(n); s=S*k/max(i.size); i=i.resize((round(i.width*s),round(i.height*s)),Image.LANCZOS)
    a=Image.new('L',(S,S)); p=((S-i.width)//2,(S-i.height)//2-6); a.paste(i.getchannel('A'),p)
    sh=ImageChops.add(ImageChops.offset(a,9,14).filter(ImageFilter.GaussianBlur(11)).point(lambda v:int(v*.34)),ImageChops.offset(a,3,4).filter(ImageFilter.GaussianBlur(3)).point(lambda v:int(v*.22)))
    c=Image.new('RGBA',(S,S),(38,28,18,0)); c.putalpha(sh); c.alpha_composite(i,p); save(c,O+o+'.webp')
for n,k,o in [('g-jeans',.93,'g-jeans'),('g-jumper',.82,'g-jumper'),('g-houndstooth-skirt',.68,'g-skirt'),('g-tartan-shirt',.84,'g-shirt'),('g-slip',.93,'g-slip'),('g-tee-white',.76,'g-tee'),('prop-bag',.8,'g-parcel')]: garment(n,k,o)

# the platform of the scale: the seat of a wooden bench
b=np.array(lib('obj-bench').crop((29,154,683,199))).astype(float); h,w=b.shape[:2]; yy,xx=np.mgrid[0:h,0:w]
inset=np.clip((24-yy)/23,0,1)*18; al=np.clip(np.minimum(xx-inset,w-1-xx-inset)+1,0,1)*np.clip(h-yy,0,1); b[...,3]=np.minimum(b[...,3],al*255)
plank=Image.fromarray(b.astype('uint8')); plank.save('plank.png'); save(plank,O+'plank.webp',88)
save(plank,P+'food/plank.webp',88)

# cloth for the strips
T=R+'_raw/cutouts/lib/tex-'; op=lambda f: Image.open(f).convert('RGB')
K=R+'_raw/outfit-loader/look-'
shirt=lib('shirt-pressed')
cloth={'denim':op(T+'denim.webp').crop((190,0,958,864)),'tweed':op(T+'houndstooth.webp').crop((0,0,640,720)),'flannel':op(T+'tartan.webp').crop((120,0,888,864)),
 'wool':op(K+'04.png').crop((520,800,1300,1700)),'satin':op(K+'06.png').crop((575,1030,1095,1640)),'cotton':op(K+'01.png').crop((400,1330,1080,2080))}
for k,i in cloth.items(): i.thumbnail((560,640)); save(i,O+'fab-'+k+'.webp',88 if k in('satin','cotton') else 70)

# shirt split in two registered layers: cloth (grey, light) and what a dye bath leaves alone (hanger, buttons)
s=np.array(shirt.resize((700,944),Image.LANCZOS)).astype(float); H,W=s.shape[:2]; yy,xx=np.mgrid[0:H,0:W]
r,g,bl=s[...,0],s[...,1],s[...,2]; sat=(s[...,:3].max(-1)-s[...,:3].min(-1))/(s[...,:3].max(-1)+1); lum=.3*r+.59*g+.11*bl
np.save('shirt.npy',s); Image.fromarray(s.astype('uint8')).save('shirt.png')
print('sat hanger',sat[110,330:370].mean(),'cloth',sat[500,200:260].mean(),'lum cloth',lum[500,200:260].mean())
save(fit(lib('prop-lamp')),P+'food/lamp.webp',85)
