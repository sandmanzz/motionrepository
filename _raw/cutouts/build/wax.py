from common import *
from rows import kraft,ground,shadow,trim
OUTD=M+'dither-trail/assets/'; S=1100
# the burger, big, on a deep red ground lit from the upper left
im=trim(lib('burger-honey')); w=850; h=round(im.height*w/im.width); im=im.resize((w,h),Image.LANCZOS).filter(ImageFilter.UnsharpMask(2,60,1))
base=820; C=Image.new('RGBA',(S,S),(0,0,0,0)); C.paste(im,(S//2-w//2,base-h)); a=arr(C); al=a[...,3:]
g=ground((.70,.095,.075),S,S,.70); y,x=np.mgrid[0:S,0:S].astype('f4')
sh=np.exp(-((np.abs((x-S/2)/(w*.44)))**6+((y-base+10)/16)**2))*.75+np.exp(-(((x-S/2-90)/(w*.55))**2)**1.4-((y-base-2)/60)**2)*.6+blur(np.roll(np.roll(al[...,0],30,0),90,1),60)*(y/S)**1.5*.35
sh=np.clip(sh,0,.9)[...,None]; full=g*(1-sh*np.array([.86,.97,.97]))*(1-al)+a[...,:3]*al
save(img(full),OUTD+'secret-burger.webp',82)
# printed greaseproof paper, creased by a real sheet
k=kraft(S,S//2+30,5); k2=kraft(S,S//2+30,9); t=np.zeros((S,S,3)); n=S//2+30; wv=np.clip((np.arange(S)-(S-n))/60,0,1)[:,None,None]
A=np.zeros((S,S,3));A[:n]=k;B=np.zeros((S,S,3));B[S-n:]=k2[:, ::-1]; t=A*(1-wv)+B*wv
l=t@np.array([.3,.59,.11]); l=l/blur(l,50); cre=l-1
def fold(c,p,s): d=(c-p)+ (fnoise(S,S,200,int(p),2)-.5)*5; return np.exp(-(d/2.2)**2)*-.10*s+np.exp(-((d-7)/9)**2)*.045*s+np.exp(-((d+9)/14)**2)*-.03*s
cre=cre*.85+fold(x,S*.335,1)+fold(x,S*.672,-1)+fold(y,S*.335,1)+fold(y,S*.668,1)
paper=np.array([.945,.915,.845])*(1+cre)[...,None]*(1.05-.13*((x+y)/(2*S)))[...,None]
# it is thin: the burger warms it a little, and the fat has gone through where it touches
glow=blur(full,46); touch=blur(al[...,0],30)
gre=np.clip((fnoise(S,S,120,21,2)*touch-.60)/.03,0,1)*.9; gre=blur(gre,2)
paper=paper*(1-(touch*.10)[...,None])+glow*(touch*.10)[...,None]
paper=paper*(1-gre[...,None]*np.array([.035,.065,.15]))
p=arr(Image.open('print.png').convert('L')); ink=(1-p)*(.86+.22*(fnoise(S,S,5,3,2)-.5)*2+cre*1.5); ink=np.clip(blur(ink,.5),0,.94)[...,None]
paper=paper*(1-ink)+(np.array([.80,.12,.09])*(1+cre*.8)[...,None])*ink*(.75+.25*paper)
save(img(paper),OUTD+'wax-paper.webp',78)
s=Image.new('RGB',(2200,1100)); s.paste(img(paper),(0,0)); s.paste(img(full),(1100,0)); s.save('wax.jpg',quality=90)
# the jacket, before and after, on the page colour: the ground stays flat so the picture has no edge on the page
W,H=1040,1200; bgc=np.array([228,220,205])/255
for n,o in (('jacket-worn','before'),('jacket-mended','after')):
    C=Image.new('RGBA',(W,H),(0,0,0,0)); C.paste(lib(n),(82,56)); a=arr(C); al=a[...,3]
    sh=blur(np.roll(np.roll(al,34,0),26,1),30)*.34+blur(np.roll(np.roll(al,8,0),6,1),7)*.30
    y,x=np.mgrid[0:H,0:W]; edge=np.minimum(np.minimum(x,W-1-x),np.minimum(y,H-1-y)); sh=sh*np.clip(edge/46,0,1)
    out=(bgc*(1-sh[...,None]*np.array([.75,.82,.9])))*(1-al[...,None])+a[...,:3]*al[...,None]
    save(img(out),OUTD+f'jacket-{o}.webp',80); img(out).save(f'jk-{o}.jpg')
