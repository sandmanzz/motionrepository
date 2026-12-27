from common import *
from rows import kraft
OUTD=M+'press-wheels/assets/'; S=1800
y,x=np.mgrid[0:S,0:S].astype('f4'); X=x-S/2+.5; Y=y-S/2+.5; r=np.hypot(X,Y)/(S/2); th=np.arctan2(Y,X)
def disc(name,col,seed,text):
    c=np.array(col); a=np.ones((S,S,3))*c
    a*=1+((fnoise(S,S,260,seed,3)-.5)*.16+(fnoise(S,S,9,seed+1,2)-.5)*.045)[...,None]     # uneven glaze, orange peel
    rn=np.random.RandomState(seed); a*=1+((np.interp(r,np.linspace(0,1.5,1500),rn.rand(1500))-.5)*.035)[...,None]   # spun metal below it
    def groove(a,at,w=.0022,s=1): d=(r-at)/w; return a*(1-(np.exp(-d**2)*.42*s-np.exp(-((d-2.2)/1.2)**2)*.16*s)[...,None])
    a=groove(a,.955,.002); a=groove(a,.70 if text else .82,.0018,.7)
    if text:
        t=1-arr(Image.open('ring.png').convert('L')); t=blur(t,.7)*.97
        cream=np.array([1,.945,.86])*(1+(fnoise(S,S,9,seed+6,2)-.5)*.06)[...,None]; sh=np.roll(np.roll(t,2,0),2,1)*.35
        al=np.maximum(t,sh); save(img(np.dstack([np.clip(cream*(t/np.maximum(al,1e-3))[...,None],0,1),al])),OUTD+'disc-letters.webp',70)
    # screws, one per notch
    for i in range(24):
        ang=i*np.pi/12; cx,cy=np.cos(ang)*.975*S/2,np.sin(ang)*.975*S/2; d=np.hypot(X-cx,Y-cy); R0=8.5
        halo=np.clip(1-(d-R0)/7,0,1)*(d>R0)*.38; a*=1-halo[...,None]; k=np.clip(R0-d+.5,0,1)[...,None]
        s=.62+.5*np.clip((-(X-cx)*.0-(np.hypot(X,Y)-.975*S/2))/R0*.35+.2,-.4,.5); slot=np.exp(-(((X-cx)*np.sin(ang+.6+i)-(Y-cy)*np.cos(ang+.6+i))/1.5)**2)*(d<R0-2); s=s*(1-.6*slot)
        a=a*(1-k)+(np.array([.86,.83,.79])*s[...,None])*k
    al=np.clip((1-r)*S/2,0,1); save(img(np.dstack([np.clip(a,0,1),al])),OUTD+name,78)
disc('disc-mustard.webp',(.925,.655,.05),3,False); disc('disc-ketchup.webp',(.745,.10,.075),11,True)
# steel skewer: a turned rod with an eye on top
W,H=60,420; yy,xx=np.mgrid[0:H,0:W].astype('f4'); xx-=W/2-.5
prof=lambda u:np.interp(u,[-1,-.72,-.42,-.18,.10,.45,.75,1],[.28,.55,.98,.80,.52,.40,.62,.30])
rod=np.clip(6.5-np.abs(xx)+.5,0,1)*(yy>40); s=prof(xx/6.5); col=np.repeat(s[...,None],3,2)*np.array([1,.985,.96])
collar=np.clip(12-np.abs(xx)+.5,0,1)*((yy>62)&(yy<78)); sc=prof(xx/12); col=np.where(collar[...,None]>0,sc[...,None]*np.array([1,.985,.96]),col); al=np.maximum(rod,collar)
d=np.hypot(xx,yy-26); ring=np.clip(5.5-np.abs(d-18)+.5,0,1); n=(d-18)/5.5; lx=-(xx/np.maximum(d,1))*n*.6-((yy-26)/np.maximum(d,1))*n*.8+np.sqrt(np.clip(1-n*n,0,1))*.35; sr=np.clip(.42+.62*lx,.2,1.05)
col=np.where(ring[...,None]>0,sr[...,None]*np.array([1,.985,.96]),col); al=np.maximum(al,ring)
save(img(np.dstack([np.clip(col,0,1),al])).resize((30,210),Image.LANCZOS),OUTD+'skewer.webp',88)
for n in 'fries ring bun slider pickle chicken tots cheese'.split(): save(lib('bite-'+n),OUTD+f'bite-{n}.webp',82)
for n in 'ketchup honey garlic bbq club mustard'.split(): im=lib('pot-'+n); save(im.resize((365,round(im.height*365/im.width)),Image.LANCZOS),OUTD+f'pot-{n}.webp',84)
save(img(kraft(1200,560,4)),OUTD+'kraft.webp',72)
s=Image.new('RGB',(1500,760),(255,243,223))
for i,n in enumerate(('mustard','ketchup')): im=Image.open(OUTD+f'disc-{n}.webp').convert('RGBA'); c=im.crop((400,0,1150,520)); s.paste(c,(i*750,20),c)
sk=Image.open(OUTD+'skewer.webp').convert('RGBA'); s.paste(sk,(20,545),sk); s.save('disc.jpg',quality=92)
