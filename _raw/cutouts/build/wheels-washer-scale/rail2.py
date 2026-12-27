from common import *
import glob
OUT=M+'press-wheels/assets/'; BASE=64; K=1.45
src=lib('shirt-pressed'); hk=src.crop((355,0,505,103)); s=.36*1.8*K; hk=hk.resize((round(150*s),round(103*s)),Image.LANCZOS); hh=hk.height
peg=lib('peg'); pg=peg.resize((21,94),Image.LANCZOS); SH=hh-BASE-3; print('shift',SH,hh)
from PIL import ImageFilter
for f in sorted(glob.glob('rail0/*.webp')):
    n=os.path.basename(f); im=Image.open(f).convert('RGBA'); a=np.array(im); body=a.copy(); body[:BASE]=0; body=Image.fromarray(body)
    bot=np.nonzero(arr(im)[...,3].max(1)>.3)[0].max(); bb=body.crop((0,BASE,540,792)); room=792-BASE-SH
    if bot+SH>790: bb=bb.resize((540,round((792-BASE)*(790-BASE-SH)/(bot-BASE))),Image.LANCZOS)
    o=Image.new('RGBA',(540,792)); h=np.array(hk); h[int(hh-1):]=0
    o.alpha_composite(Image.fromarray(h),(270-hk.width//2,0)); 
    t=Image.new('RGBA',(540,792)); t.paste(bb,(0,BASE+SH)); o.alpha_composite(t)
    al=arr(im); row=np.nonzero((al[92,:,3]>.8)&(np.ptp(al[92,:,:3],axis=1)<.05))[0]
    if n.split('-',1)[1][:-5] in ('black-jeans','jeans','denim-skirt','tartan-skirt','houndstooth-skirt','rust-cords'):
        L=row[row<270]; R=row[row>270]
        for c in (L,R):
            cx=int(round((c.min()+c.max())/2))
            y=57+SH; sh=Image.new('L',(540,792)); sh.paste(pg.getchannel('A'),(cx-10+2,y+3)); sh=sh.filter(ImageFilter.GaussianBlur(2)).point(lambda v:int(v*.4)); sh=Image.composite(sh,Image.new('L',(540,792)),o.getchannel('A'))
            o.alpha_composite(Image.merge('RGBA',[Image.new('L',(540,792),v) for v in (30,20,10)]+[sh])); o.alpha_composite(pg,(cx-10,y))
    save(o,OUT+n,84)
W=Image.new('RGB',(1600,760),(228,220,205)); x=0
for n in ['cardigan','jeans','houndstooth-skirt','slip','tartan-skirt']:
    im=Image.open(OUT+f'rail-{n}.webp').convert('RGBA'); w=im.width; c=im.crop((int(w*.2),0,int(w*.8),324)).resize((320,320),Image.LANCZOS); W.paste(c,(x,0),c); t=im.resize((270,int(im.height*270/w))); W.paste(t,(x,340),t); x+=320
W.save('hk.jpg')
