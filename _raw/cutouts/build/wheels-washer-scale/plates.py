from tray import *
from PIL import ImageDraw, ImageFilter
S=1080; RM=([0,.80,.955,1],[0,.795,.948,1])
P0=tray(S,(1,.975,.925),rmap=RM,win=.55,rot=0,gain=1.0)            # the same enamel tray, white
lum=P0[...,:3]; P0[...,:3]=np.clip(lum*1.0+.0,0,1)
sc=scratches(S,RM)*.12; P0[...,:3]*=(1-sc[...,None]*np.array([.6,.8,1]))
BASE=img(P0); BASE.resize((400,400),Image.LANCZOS).save('plate0.png')
Z=1.22
def put(o,im,w,x=0,y=0,rot=0):
    w,x,y=w*Z,x*Z,y*Z; im=im.convert('RGBA'); im=im.resize((int(w),int(im.height*w/im.width)),Image.LANCZOS)
    if rot: im=im.rotate(rot,Image.BICUBIC,expand=True)
    p=(int(S/2+x-im.width/2),int(S/2+y-im.height/2))
    for d,bl,k in (((5,8),6,.42),((15,24),20,.38)):
        sh=Image.new('L',(S,S)); sh.paste(im.getchannel('A'),(p[0]+d[0],p[1]+d[1])); sh=sh.filter(ImageFilter.GaussianBlur(bl)).point(lambda v:int(v*k)); o.paste(Image.new('RGB',(S,S),'#2b1a10'),(0,0),sh)
    t=Image.new('RGBA',(S,S)); t.paste(im,p); al=o.getchannel('A'); o.alpha_composite(t)
def L_(n): return lib(n)
def done(o,n,outs,size=360):
    o.putalpha(Image.fromarray(np.maximum(np.array(o.getchannel('A')),0)))
    for m in outs: save(o.resize((size,size),Image.LANCZOS),M+m+'/assets/'+n+'.webp',84)
PR=['pack-rings']; BOTH=['pack-rings','orbit-words']
def P(): return BASE.copy()
o=P(); [put(o,L_('bite-ring'),350,*p) for p in ((-140,-105),(145,-80),(-5,125))]; done(o,'plate-rings',BOTH)
o=P(); [put(o,L_('bite-chicken'),205,*p) for p in ((-165,10,24),(5,-20,-8),(170,20,152))]; done(o,'plate-chicken',BOTH)
o=P(); [put(o,L_('bite-cheese'),122,*p) for p in ((-180,-10,10),(-58,10,-6),(66,-10,14),(188,10,-4))]; done(o,'plate-cheese',PR)
o=P(); [put(o,L_('bite-pickle'),124,*p) for p in ((-165,0,-14),(-55,10,8),(62,-5,-5),(172,5,12))]; done(o,'plate-pickle',BOTH)
o=P(); [put(o,L_('bite-tots'),235,*p) for p in ((-150,-60,20),(140,-75,-30),(0,120,80))]; done(o,'plate-tots',PR)
o=P(); [put(o,L_('bite-fries'),235,*p) for p in ((-160,10,30),(10,-30,-4),(160,20,-38),(0,110,88))]; done(o,'plate-fries',BOTH)
def cut(n):
    im=Image.open(f'cut-{n}.webp').convert('RGBA'); print(n,im.size); return im
o=P(); put(o,cut('mayo'),300,-130,-120); put(o,cut('ketchup'),300,140,-80); put(o,cut('mustard'),300,-5,155); done(o,'plate-dips',PR)
# the double smash from above, cut out of its photo and laid on a torn round of the same paper
c=Image.open(M+'zoom-field/assets/f-club.webp').convert('RGB'); R=226; c=c.crop((293-R,257-R,293+R,257+R)).resize((760,760),Image.LANCZOS)
import random; random.seed(4); m=Image.new('L',(1520,1520)); pts=[]
for i in range(100): r=745+random.uniform(-16,8); an=i/100*2*np.pi; pts.append((760+np.cos(an)*r,760+np.sin(an)*r))
ImageDraw.Draw(m).polygon(pts,fill=255); c.putalpha(m.resize((760,760),Image.LANCZOS))
o=P(); put(o,c,760/Z*1.02); done(o,'plate-club',PR); save(o.resize((680,680),Image.LANCZOS),M+'orbit-words/assets/club.webp',84)
W0=Image.new('RGB',(1640,820),(180,20,16)); 
for i,n in enumerate(['rings','chicken','cheese','pickle','tots','fries','dips','club']): im=Image.open(M+f'pack-rings/assets/plate-{n}.webp').convert('RGBA').resize((400,400)); W0.paste(im,(i%4*410,i//4*410),im)
W0.save('pl.jpg',quality=92)
