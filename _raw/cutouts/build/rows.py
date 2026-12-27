from common import *
W,H=1200,560; OUTD=M+'brush-cards/assets/'
def kraft(W,H,seed=1):
    A=src('menu-club.webp').convert('RGB'); B=src('menu-double.webp').convert('RGB'); k=H/515*1.02
    ps=[A.crop((0,0,335,515)),B.crop((0,0,335,515)),A.crop((850,0,1200,515)),B.crop((870,0,1200,515))]
    r=np.random.RandomState(seed); r.shuffle(ps); out=np.zeros((H,W,3)); wt=np.zeros((H,W,1)); x=-20; i=0; step=(W-60)/3.1/k*k
    while x<W:
        p=ps[i%4]; p=p.resize((int(p.width*k*1.25),int(p.height*k*1.25)),Image.LANCZOS); a=arr(p)
        a=a/blur(a,60)*np.array([.72,.575,.44]); y0=(a.shape[0]-H)//2; a=a[y0:y0+H]
        w=np.minimum(np.arange(a.shape[1]),np.arange(a.shape[1])[::-1]).astype('f4'); w=np.clip(w/90,0,1)[None,:,None]**1.5+1e-4; w=np.repeat(w,H,0)
        x0,x1=max(0,x),min(W,x+a.shape[1]); s=slice(x0-x,x1-x); out[:,x0:x1]+=a[:,s]*w[:,s]; wt[:,x0:x1]+=w[:,s]; x+=a.shape[1]-95; i+=1
    return out/np.maximum(wt,1e-6)
def trim(im): return im.crop(im.getchannel('A').point(lambda v:255 if v>20 else 0).getbbox())
def place(im,h,cx,base,W=W,H=H):
    im=trim(im); im=im.resize((round(im.width*h/im.height),h),Image.LANCZOS); C=Image.new('RGBA',(W,H),(0,0,0,0)); C.paste(im,(int(cx-im.width/2),base-h)); return C,im.width
def ground(col,W=W,H=H,hor=.70):
    y,x=np.mgrid[0:H,0:W].astype('f4'); x/=W; y/=H; c=np.array(col)
    l=np.exp(-(((x-.36)/.55)**2+((y-.30)/.75)**2)); s=.60+.56*l; fl=1/(1+np.exp(-(y-hor)/.05)); s=s*(1+.10*fl)
    a=np.where(s[...,None]<1, c**(1+(1-s[...,None])*1.5)*(.45+.55*s[...,None]), c*s[...,None]); a=a+np.clip(s-1,0,1)[...,None]*.35; return a+(np.random.RandomState(2).rand(H,W,1)-.5)*.012
def shadow(al,w,cx,base,W=W,H=H):
    y,x=np.mgrid[0:H,0:W].astype('f4')
    cont=np.exp(-((np.abs((x-cx)/(w*.47)))**6+((y-base+5)/9)**2)); soft=np.exp(-(((x-cx-w*.10)/(w*.58))**2)**1.4-((y-base-4)/34)**2)
    cast=blur(np.roll(np.roll(al,18,0),46,1),36)*(y/H)**1.5
    return np.clip(cont*.62+soft*.5+cast*.30,0,.85)
ROWS=[('club','burger-single',490,.80,(.80,.125,.095)),('double','burger-double',500,.80,(.94,.68,.06)),('fries','side-chilli-fries',430,.80,(.80,.125,.095)),('shake','drink-choc',930,.99,(.95,.66,.68))]
if __name__=='__main__':
    s=Image.new('RGB',(1230,1200),(255,243,223))
    for i,(n,f,h,hor,col) in enumerate(ROWS):
        base=990 if n=='shake' else 530; print(f,lib(f).size); o,w=place(lib(f),h,600,base); a=arr(o); al=a[...,3:]; sh=shadow(al[...,0],w,600,base)[...,None]
        g=ground(col,hor=hor); full=(g*(1-sh)+g*np.array([.42,.12,.10])*sh*.55)*(1-al)+a[...,:3]*al
        save(img(full),OUTD+f'menu-{n}.webp',80)
        # the resting state: the same picture, printed in one brown ink on kraft paper
        kr=kraft(W,H,3+i); l=a[...,:3]@np.array([.3,.59,.11]); l=np.clip((l-.10)/.72,0,1)**.92
        tone=(1-l)*al[...,0]*.90+sh[...,0]*.42*(1-al[...,0])+.10*al[...,0]
        grain=(np.random.RandomState(i).rand(H,W)-.5)*.10+(fnoise(W,H,4,i,2)-.5)*.22; tone=np.clip(tone+grain*tone*(1.3-tone),0,1)
        ink=np.array([.17,.085,.05]); pr=kr*(1-tone[...,None])+ (ink*.75+kr*ink*.5)*tone[...,None]
        pr=pr+(l*al[...,0])[...,None]**2.2*np.array([.16,.14,.11])            # paper left bare in the lights
        save(img(pr),OUTD+f'print-{n}.webp',74)
        for j,p in enumerate((pr,full)): s.paste(img(p).resize((600,280),Image.LANCZOS),(j*615,i*295))
    s.save('r.jpg',quality=92)
