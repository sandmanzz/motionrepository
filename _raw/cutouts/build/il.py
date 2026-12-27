from PIL import Image,ImageFilter,ImageChops,ImageDraw,ImageEnhance,ImageOps
import os,math,random
L='/Users/chandra/StockMotion/_raw/cutouts/lib/';M='/Users/chandra/StockMotion/motions/';O=M+'ink-logo/assets/';os.makedirs(O,exist_ok=True)
def save(im,n,q=82):
    im.save(O+n+'.webp',quality=q,alpha_quality=92,method=6);print(n,im.size,os.path.getsize(O+n+'.webp')//1024,'KB')
def grain(im,amt,size=1.0):
    n=Image.effect_noise((round(im.width/size),round(im.height/size)),60).resize(im.size,Image.BICUBIC)
    n=n.point(lambda v:int(128+(v-128)*amt)); return ImageChops.overlay(im.convert('RGB'),Image.merge('RGB',(n,n,n)))
def shadow(a,size,at,layers,col):
    s=Image.new('L',size,0)
    for dx,dy,bl,op in layers:
        t=Image.new('L',size,0);t.paste(a,(at[0]+dx,at[1]+dy));t=t.filter(ImageFilter.GaussianBlur(bl)).point(lambda v:int(v*op));s=ImageChops.lighter(s,t) if 0 else ImageChops.screen(s,t)
    b=Image.new('RGBA',size,col+(0,));b.putalpha(s);return b
# bag
b=Image.open(L+'prop-bag.webp').convert('RGBA').resize((1000,1073),Image.LANCZOS)
a=b.getchannel('A').filter(ImageFilter.GaussianBlur(1.6)).point(lambda v:max(0,min(255,int((v-90)*2.6))))
c=b.convert('RGB').filter(ImageFilter.UnsharpMask(4,70,1)).filter(ImageFilter.UnsharpMask(1.6,70,0))
c=ImageEnhance.Color(grain(grain(c,.07,1.0),.08,2.4)).enhance(.9)
c=c.convert('RGBA');c.putalpha(a)
P=(110,70);W=(1300,1310)
s=shadow(a,W,P,[(8,10,7,.55),(34,46,34,.5),(56,66,46,.32)],(10,4,0));s.alpha_composite(c,P);save(s,'bag',84)
m=Image.new('RGBA',(500,537),(0,0,0,0));m.putalpha(a.resize((500,537),Image.LANCZOS));save(m,'bag-mask',40)
# table: lighten the walnut a little, add grain
t=Image.open(M+'orbit-words/assets/table.webp').convert('RGB');t=ImageEnhance.Brightness(t).enhance(1.35);t=grain(t,.10,1.4);save(t,'table',74)
# linen
CW,CH=900,1800
d=Image.open(L+'g-white-dress.webp').convert('RGB').convert('L').crop((66,395,246,592))
d=d.resize((180,7),Image.BOX).resize((180,60),Image.BICUBIC).filter(ImageFilter.GaussianBlur(1))
f=d.resize((CW,CH),Image.BICUBIC).filter(ImageFilter.GaussianBlur(9)); f=ImageOps.autocontrast(f,cutoff=1).point(lambda v:int(96+v*.44))
x=Image.open(M+'chevron-lock/assets/linen.webp').convert('RGB').resize((450,1400),Image.LANCZOS)
w=Image.new('RGB',(CW,CH))
for i in range(2):
    for j in range(2): w.paste(ImageOps.flip(x) if j else x,(i*450,j*1400))
w=w.filter(ImageFilter.UnsharpMask(1.5,90,0)); w=ImageEnhance.Brightness(w).enhance(1.17)
k=Image.merge('RGB',(f.point(lambda v:min(255,int(v*1.30))),f.point(lambda v:min(255,int(v*1.30))),f.point(lambda v:min(255,int(v*1.29)))))
cl=ImageChops.multiply(w,k)
# dye climbing up from the vat, uneven along the folds
random.seed(4);cols=[f.getpixel((i,CH-60)) for i in range(CW)]
wob=[sum(math.sin(i*q+p)*z for q,p,z in ((.011,1,26),(.031,2,14),(.083,.4,7),(.19,3,3))) for i in range(CW)]
g=Image.new('L',(CW,CH),0);px=g.load();al=Image.new('L',(CW,CH),255);ap=al.load()
for i in range(CW):
    h=150+wob[i]+(170-cols[i])*.9; end=CH-26+(cols[i]-150)*.28
    lft=10+5*math.sin(0*i)
    for y in range(CH-420,CH):
        v=(y-(CH-26-h))/ (h*.75); px[i,y]=int(255*max(0,min(1,v))**.7*.94)
        ap[i,y]=int(255*max(0,min(1,(end-y)/5)))
g=g.filter(ImageFilter.GaussianBlur(3))
cl=Image.composite(ImageChops.multiply(cl,Image.new('RGB',(CW,CH),(48,66,112))),cl,g)
# selvedges: gently uneven, one thread darker
e=Image.new('L',(CW,CH),0);dr=ImageDraw.Draw(e);l=[(8+5*math.sin(y*.006)+2*math.sin(y*.021),y) for y in range(0,CH+8,8)];r=[(CW-9+5*math.sin(y*.005+2)+2*math.sin(y*.019),y) for y in range(CH+8,-8,-8)]
dr.polygon(l+r,fill=255);e=e.filter(ImageFilter.GaussianBlur(1));al=ImageChops.multiply(al,e)
inn=e.filter(ImageFilter.GaussianBlur(9)).point(lambda v:int(150+v*.41) if v<255 else 255);cl=ImageChops.multiply(cl,Image.merge('RGB',(inn,)*3))
cl=cl.convert('RGBA');cl.putalpha(al)
W=(1240,CH);P=(120,0);sa=al.copy();fade=Image.new('L',(CW,CH),255);fp=fade.load()
for y in range(CH-420,CH):
    for i in range(CW): fp[i,y]=int(255*max(0,(CH-150-y)/270)) if y<CH-150 else 0
s=shadow(ImageChops.multiply(sa,fade),W,P,[(14,8,16,.2),(62,30,54,.3)],(52,38,24));s.alpha_composite(cl,P);save(s,'cloth',80)
m=Image.new('RGBA',(450,900),(0,0,0,0));m.putalpha(al.resize((450,900),Image.LANCZOS));save(m,'cloth-mask',40)
# vat
p=Image.open(L+'pot-bbq.webp').convert('RGBA').resize((1200,1118),Image.LANCZOS);rgb=p.convert('RGB').filter(ImageFilter.UnsharpMask(3,60,1));A=p.getchannel('A').filter(ImageFilter.GaussianBlur(9)).point(lambda v:max(0,min(255,int((v-128)*5)))).filter(ImageFilter.GaussianBlur(1))
R,G,B=rgb.split()
warm=ImageChops.subtract(R,B).point(lambda v:255 if v>34 else 0); dark=rgb.convert('L').point(lambda v:255 if v<105 else 0)
mk=ImageChops.lighter(warm,dark)
el=Image.new('L',mk.size,0);ImageDraw.Draw(el).ellipse((92,78,1118,772),fill=255);mk=ImageChops.multiply(mk,el)
mk=mk.filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MaxFilter(15)).filter(ImageFilter.MinFilter(15)).filter(ImageFilter.MinFilter(13)).filter(ImageFilter.GaussianBlur(9)).point(lambda v:max(0,min(255,int((v-88)*3.2)))).filter(ImageFilter.GaussianBlur(1.5))
lum=Image.composite(rgb.convert('L'),Image.new('L',mk.size,38),mk.filter(ImageFilter.MinFilter(9))).filter(ImageFilter.GaussianBlur(15))
def ramp(ch): 
    st=[(0,(9,13,30)),(50,(18,26,56)),(90,(44,60,108)),(150,(128,146,190)),(255,(210,220,238))]
    o=[]
    for v in range(256):
        for (u,c),(u2,c2) in zip(st,st[1:]):
            if u<=v<=u2: o.append(int(c[ch]+(c2[ch]-c[ch])*(v-u)/(u2-u)));break
    return o
dye=Image.merge('RGB',[lum.point(ramp(i)) for i in range(3)])
out=Image.composite(dye,ImageEnhance.Color(rgb).enhance(.22),mk).convert('RGBA');out.putalpha(A)
W=(1400,1300);P=(100,40);s=shadow(A,W,P,[(20,46,24,.45),(40,44,34,.3)],(52,38,24));s.alpha_composite(out,P);save(s,'vat',82)
