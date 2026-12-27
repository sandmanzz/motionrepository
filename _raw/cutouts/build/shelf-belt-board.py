# pictures for product-swap, word-blocks, drift-footer, chip-drop: everything is cut from library photos
from PIL import Image, ImageFilter, ImageChops, ImageDraw, ImageEnhance, ImageOps
import math, sys
L='/Users/chandra/StockMotion/_raw/cutouts/lib/'; M='/Users/chandra/StockMotion/motions/'
def lib(n): return Image.open(L+n+'.webp').convert('RGBA')
def save(i,p,q=84): i.save(M+p,'WEBP',quality=q,method=6,alpha_quality=92); import os; print(p,i.size,os.path.getsize(M+p)//1024,'KB')
what=sys.argv[1:]
def lin(w,h,stops,vert=False):            # grey gradient
    n=h if vert else w; g=Image.new('L',(n,1)); p=g.load()
    for x in range(n):
        t=x/(n-1)
        for (a,va),(b,vb) in zip(stops,stops[1:]):
            if a<=t<=b: p[x,0]=int(va+(vb-va)*(t-a)/(b-a or 1)); break
    return g.rotate(-90,expand=True).resize((w,h)) if vert else g.resize((w,h))
def quad(im,q,w,h):                       # four source corners (tl, bl, br, tr) -> upright rectangle, true perspective
    s=[(0,0),(0,h),(w,h),(w,0)]; A=[];B=[]
    for (x,y),(X,Y) in zip(s,q): A.append([x,y,1,0,0,0,-X*x,-X*y]);B.append(X);A.append([0,0,0,x,y,1,-Y*x,-Y*y]);B.append(Y)
    n=8
    for i in range(n):
        p=max(range(i,n),key=lambda r:abs(A[r][i])); A[i],A[p]=A[p],A[i]; B[i],B[p]=B[p],B[i]
        for r in range(n):
            if r!=i:
                f=A[r][i]/A[i][i]; A[r]=[a-f*b for a,b in zip(A[r],A[i])]; B[r]-=f*B[i]
    return im.transform((w,h),Image.PERSPECTIVE,[B[i]/A[i][i] for i in range(n)],Image.BICUBIC)
def rope(W=0):                            # one strand of the yarn ball, laid straight; tiles left to right
    y=lib('yarn-ball'); px=y.load(); P=[(150,362),(166,322),(181,287),(201,250),(226,215),(256,183),(292,160)]
    pts=[]                                # Catmull-Rom through the middle of the strand
    for i in range(len(P)-1):
        a=P[max(0,i-1)];b=P[i];c=P[i+1];d=P[min(len(P)-1,i+2)]
        for k in range(40):
            t=k/40; pts.append(tuple(.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t*t+(3*b[j]-a[j]-3*c[j]+d[j])*t**3) for j in (0,1)))
    s=[0]
    for a,b in zip(pts,pts[1:]): s.append(s[-1]+math.hypot(b[0]-a[0],b[1]-a[1]))
    K=2.4; T=7.6; n=int(s[-1]*K); H=int(T*2*K); o=Image.new('RGB',(n,H)); q=o.load(); j=0
    def at(x,y):
        x0=int(x);y0=int(y);fx=x-x0;fy=y-y0; r=[0,0,0]
        for dx,dy,w in((0,0,(1-fx)*(1-fy)),(1,0,fx*(1-fy)),(0,1,(1-fx)*fy),(1,1,fx*fy)):
            c=px[x0+dx,y0+dy]
            for i in range(3): r[i]+=c[i]*w
        return tuple(int(v) for v in r)
    for i in range(n):
        d=i/K
        while j<len(s)-2 and s[j+1]<d: j+=1
        t=(d-s[j])/((s[j+1]-s[j]) or 1); a,b=pts[j],pts[j+1]; x=a[0]+(b[0]-a[0])*t; y0=a[1]+(b[1]-a[1])*t
        L0=pts[max(0,j-6)];R0=pts[min(len(pts)-1,j+6)]; tx=R0[0]-L0[0];ty=R0[1]-L0[1]; m=math.hypot(tx,ty); nx,ny=-ty/m,tx/m   # left to right, normal points down
        for v in range(H): u=(v+.5)/K-T+1.9; q[i,v]=at(x+nx*u,y0+ny*u)
    # even light along the strand, then close the loop with a crossfade
    lo=o.resize((n,1),Image.BOX).filter(ImageFilter.GaussianBlur(26)).load(); q=o.load(); m=[sum(lo[i,0][c] for i in range(n))/n for c in range(3)]
    for i in range(n):
        for v in range(H): q[i,v]=tuple(min(255,int(q[i,v][c]*m[c]/lo[i,0][c])) for c in range(3))
    F=70; w=n-F; tile=o.crop((F,0,n,H)); tile.paste(Image.composite(o.crop((0,0,F,H)),o.crop((w,0,n,H)),lin(F,H,[(0,0),(1,255)])),(w-F,0))
    sh=lin(w,H,[(0,235),(.3,255),(.6,235),(1,120)],True); tile=ImageChops.multiply(tile,Image.merge('RGB',(sh,sh,sh)))
    al=lin(w,H,[(0,0),(.07,255),(.93,255),(1,0)],True); tile=tile.convert('RGBA'); tile.putalpha(al); return tile
def stretch(im,box,size): return im.crop(box).resize(size,Image.LANCZOS)

if 'rope' in what:
    r=rope(); save(r,'product-swap/assets/dye/rope.webp'); save(r,'drift-footer/assets/rope.webp')
if 'peg' in what:
    p=lib('peg'); save(p.resize((60,270),Image.LANCZOS),'product-swap/assets/dye/peg.webp'); save(p.resize((67,300),Image.LANCZOS),'drift-footer/assets/peg.webp')
if 'belt' in what:                        # between two rivets, closed with a crossfade
    b=lib('belt'); a,z,F=186,1810,120; t=b.crop((a,0,z,135)); f=Image.composite(b.crop((a-F,0,a,135)),b.crop((z-F,0,z,135)),lin(F,135,[(0,0),(1,255)]))
    t.paste(f,(t.width-F,0)); save(t.resize((t.width*90//135,90),Image.LANCZOS),'product-swap/assets/food/belt.webp')
if 'rack' in what:                        # one oak rack with three openings and red enamel backs, cut into three shelves
    c=lib('cubby').convert('RGB'); W,H=684,1350; B=33; op=406
    e=lib('enamel-red').convert('RGB'); red=[e.crop(b).filter(ImageFilter.MedianFilter(5)) for b in((560,420,1010,820),(430,560,880,920),(330,500,780,860))]
    o=Image.new('RGB',(W,H))
    post=c.crop((0,60,50,610)); r=c.crop((618,60,668,610))
    for k in range(3):                    # grain runs up the posts; pieces flipped so it does not repeat
        for im,x in((post,0),(r,W-B)):
            o.paste((ImageOps.flip(im) if k%2 else im).resize((B,H//3+1),Image.LANCZOS),(x,k*H//3))
    inner=c.crop((51,50,618,622)); iw=W-2*B; sx=iw/567; sy=op/572
    g=inner.convert('L').filter(ImageFilter.GaussianBlur(14)); 
    for k in range(3):
        y=B+k*(op+B); im=inner.resize((iw,op),Image.LANCZOS)
        bx=(int(40*sx),int(39*sy),int(521*sx)+1,int(520*sy)+1); bw,bh=bx[2]-bx[0],bx[3]-bx[1]
        sh=g.resize((iw,op)).crop(bx).point(lambda v:min(255,int(v*(1.95 if k==0 else 1.75)))); sh=Image.merge('RGB',(sh,sh,sh))
        back=ImageChops.multiply(ImageEnhance.Brightness(red[k].resize((bw,bh),Image.LANCZOS)).enhance(1.12),sh)
        # contact shade where the panel meets the oak
        ed=Image.new('L',(bw,bh),0); ImageDraw.Draw(ed).rectangle((3,5,bw-4,bh-3),fill=255); ed=ed.filter(ImageFilter.GaussianBlur(5)).point(lambda v:90+v*165//255)
        back=ImageChops.multiply(back,Image.merge('RGB',(ed,ed,ed))); im.paste(back,bx[:2]); o.paste(im,(B,y))
        # the lamp above: warm light falling down the middle, less on every shelf
        gl=Image.new('L',(iw,op),0); ImageDraw.Draw(gl).ellipse((iw*.18,op*.1,iw*.82,op*.95),fill=[95,45,25][k]); gl=gl.filter(ImageFilter.GaussianBlur(70))
        warm=Image.new('RGB',(iw,op),(255,150,90)); o.paste(ImageChops.screen(o.crop((B,y,B+iw,y+op)),ImageChops.multiply(warm,Image.merge('RGB',(gl,gl,gl)))),(B,y))
    top=c.crop((52,0,616,50)); bot=c.crop((52,622,616,668))
    for k,(im,fl) in enumerate(((top,0),(bot,0),(top,1),(bot,1))):
        y=k*(op+B); im=ImageOps.mirror(im) if fl else im; b=im.resize((W if k in(0,3) else iw,B),Image.LANCZOS); o.paste(b,(0 if k in(0,3) else B,y))
    # thin shade under every board edge
    for k in range(3):
        y=B+k*(op+B); s=lin(iw,26,[(0,150),(1,255)],True); o.paste(ImageChops.multiply(o.crop((B,y,B+iw,y+26)),Image.merge('RGB',(s,s,s))),(B,y))
    for k,n in enumerate(('main','side','sip')): save(o.crop((0,k*450,W,(k+1)*450)),f'product-swap/assets/food/rack-{n}.webp')
    o.save('p5-rack.png')
if 'cloth' in what:                       # undyed linen: the lower part of the panel with its frayed hem, in light grey
    p=lib('linen-panel').crop((10,260,911,1318)); a=p.getchannel('A'); g=ImageOps.autocontrast(p.convert('L'),cutoff=(2,1),mask=a.point(lambda v:255 if v>200 else 0)).point(lambda v:int(92+v*.64))
    o=Image.merge('RGBA',(g,g,g,a)).resize((372,392),Image.LANCZOS); save(o,'product-swap/assets/dye/linen.webp')
def flat(im,r,keep=0):                    # take the slow light out of a photo, leave its grain (r = blur in px); PIL has no divide, so per pixel
    lo=im.filter(ImageFilter.GaussianBlur(r)); a=im.load(); b=lo.load(); W,H=im.size; m=[v/(W*H) for v in (sum(p) for p in zip(*im.get_flattened_data()))]; o=Image.new('RGB',im.size); q=o.load()
    for y in range(H):
        for x in range(W): q[x,y]=tuple(min(255,int(a[x,y][c]*(keep+(1-keep)*m[c]/max(1,b[x,y][c])))) for c in range(3))
    return o
if 'board' in what:                       # the walnut board seen from above, and its rim unrolled
    b=lib('board-walnut'); rgb=Image.new('RGB',b.size,(84,52,36)); rgb.paste(b,(0,0),b); S=900
    t=rgb.transform((S,S),Image.AFFINE,(1352/S,0,3,0,718/S,0),Image.BICUBIC); t=flat(t,140,.45)
    al=Image.new('L',(S*2,S*2),0); ImageDraw.Draw(al).ellipse((3,3,S*2-4,S*2-4),fill=255); t=t.convert('RGBA'); t.putalpha(al.resize((S,S),Image.LANCZOS)); save(t,'word-blocks/assets/board.webp',80)
    W,H=1400,110; px=rgb.load(); r=Image.new('RGB',(W,H)); q=r.load()
    for i in range(W):
        th=math.radians(168-156*i/(W-1)); c,s=math.cos(th),math.sin(th); x0,y0=679+676*c,359+359*s+3; x1,y1=677+664*c,498+371*s-4
        for v in range(H):
            t=v/(H-1); q[i,v]=px[min(1357,max(0,int(x0+(x1-x0)*t))),min(870,int(y0+(y1-y0)*t))]
    save(flat(r,150,.1),'word-blocks/assets/board-rim.webp')
if 'kraft' in what:                       # carton faces, straightened out of the photographed burger box
    p=lib('prop-box'); k=Image.new('RGB',p.size,(150,108,70)); k.paste(p,(0,0),p); W,H=600,420; m=276
    def face(im): return im
    lid=quad(k,[(53,117),(17,242),(433,242),(388,117)],W,m); tray=quad(k,[(20,243),(38,323),(407,323),(426,243)],W,H-m)
    f=Image.new('RGB',(W,H)); f.paste(lid,(0,0)); f.paste(tray,(0,m)); save(f,'word-blocks/assets/kraft-front.webp')
    h=f.crop((0,0,232,H)); s=Image.new('RGB',(464,H)); s.paste(h,(0,0)); s.paste(ImageOps.mirror(h),(232,0)); save(s.resize((W,H),Image.LANCZOS),'word-blocks/assets/kraft-side.webp')
    t=quad(k,[(62,3),(54,116),(387,116),(380,3)],600,206); t2=k.crop((70,130,380,232)).resize((600,206),Image.LANCZOS)
    a=[sum(v)/len(v) for v in zip(*t.get_flattened_data())]; b2=[sum(v)/len(v) for v in zip(*t2.get_flattened_data())]; t2=Image.merge('RGB',[c.point(lambda v,g=a[i]/b2[i]:min(255,int(v*g))) for i,c in enumerate(t2.split())])
    L_=Image.new('RGB',(600,600)); y=0
    for i,im in enumerate((t,ImageOps.mirror(t2),ImageOps.mirror(t),t2)):
        if i==0: L_.paste(im,(0,0)); y=206-60
        else: L_.paste(im,(0,y),lin(600,206,[(0,0),(60/206,255),(1,255)],True)); y+=146
    save(flat(L_,60,.3),'word-blocks/assets/kraft-lid.webp')
if 'oak' in what:                         # one cubby taken apart: back, the four inner walls, the front frame, and a plain oak side
    c=lib('cubby').convert('RGB'); D='word-blocks/assets/cubby-'
    save(quad(c,[(91,89),(90,570),(572,570),(572,88)],480,451),D+'back.webp'); save(quad(c,[(91,89),(90,570),(51,622),(53,50)],220,451),D+'left.webp')
    save(quad(c,[(617,49),(617,621),(572,570),(572,88)],220,451),D+'right.webp'); save(quad(c,[(91,89),(53,50),(617,49),(572,88)],480,220),D+'top.webp'); save(quad(c,[(51,621),(90,570),(572,570),(617,621)],480,220),D+'floor.webp')
    W,H=640,602; P,T,F=24,20,115; o=Image.new('RGBA',(W,H),(0,0,0,0))
    post=c.crop((3,60,50,610)); pr=c.crop((619,60,666,610)); o.paste(post.resize((P*2,H),Image.LANCZOS).crop((P,0,P*2,H)),(0,0)); o.paste(pr.resize((P*2,H),Image.LANCZOS).crop((0,0,P,H)),(W-P,0))
    top=c.crop((56,3,612,49)); bot=c.crop((56,624,612,666)); o.paste(top.resize((W,T*2),Image.LANCZOS).crop((0,T,W,T*2)),(0,0)); o.paste(bot.resize((W,F),Image.LANCZOS),(0,H-F)); save(o,D+'frame.webp')
    s=flat(c.crop((97,95,566,564)),45,.15).resize((500,470),Image.LANCZOS); f=[sum(v)/len(v) for v in zip(*bot.get_flattened_data())]; g=[sum(v)/len(v) for v in zip(*s.get_flattened_data())]
    save(Image.merge('RGB',[ch.point(lambda v,k=f[i]/g[i]:min(255,int(v*k))) for i,ch in enumerate(s.split())]),D+'side.webp')
    h=lib('chest').crop((840,632,1180,772)); m=Image.new('L',(340*4,140*4),0); d=ImageDraw.Draw(m)
    q=lambda *v:tuple(int(x*4) for x in v)
    d.rounded_rectangle(q(38,11,300,130),16,fill=255); d.ellipse(q(5,48,50,92),fill=255); d.ellipse(q(288,48,333,92),fill=255); e=[(40,34),(37,43),(29,48),(16,50),(16,90),(29,92),(37,97),(40,106)]; d.polygon(q(*[v for p in e for v in p]),fill=255); d.polygon(q(*[v for x,y in e for v in (339-x,y)]),fill=255)
    h.putalpha(m.resize((340,140),Image.LANCZOS)); h.save('p5-holder.png')
    a,b=74,266; o=Image.new('RGBA',(840,140),(0,0,0,0)); o.paste(h.crop((0,0,a,140)),(0,0)); o.paste(h.crop((a,0,b,140)).resize((840-a-(340-b),140),Image.LANCZOS),(a,0)); o.paste(h.crop((b,0,340,140)),(840-(340-b),0)); save(o,D+'label.webp')
    g=Image.open(M+'product-swap/assets/dye/hanger.webp').convert('RGBA').crop((0,0,700,175)); g=g.crop(g.getbbox()); save(g,'word-blocks/assets/hanger.webp')
def warp(im,src,dst,size):                # any four points to any four points (both tl, bl, br, tr); outside the target stays empty
    A=[];B=[]
    for (x,y),(X,Y) in zip(dst,src): A.append([x,y,1,0,0,0,-X*x,-X*y]);B.append(X);A.append([0,0,0,x,y,1,-Y*x,-Y*y]);B.append(Y)
    for i in range(8):
        p=max(range(i,8),key=lambda r:abs(A[r][i])); A[i],A[p]=A[p],A[i]; B[i],B[p]=B[p],B[i]
        for r in range(8):
            if r!=i:
                f=A[r][i]/A[i][i]; A[r]=[a-f*b for a,b in zip(A[r],A[i])]; B[r]-=f*B[i]
    o=im.convert('RGB').transform(size,Image.PERSPECTIVE,[B[i]/A[i][i] for i in range(8)],Image.BICUBIC)
    m=Image.new('L',(size[0]*2,size[1]*2),0); ImageDraw.Draw(m).polygon([(x*2,y*2) for x,y in dst],fill=255); return o,m.resize(size,Image.LANCZOS)
if 'shelf' in what:                       # the cubby, drawn out to a shelf of three bays: same light, same eye level, true corners
    c=lib('cubby').convert('RGB'); W,H=1640,450; D='chip-drop/assets/'
    d=.138; bx=int(W/2*d*.62); by0=int(H*.068); by1=int(H*.09); o=Image.new('RGB',(W,H))
    back=c.crop((93,91,570,568)); g=flat(back,60,.12); bw,bh=W-2*bx,H-by0-by1; tw=bw//3+80; tiles=[g,ImageOps.mirror(g),ImageOps.flip(g)]
    B=Image.new('RGB',(bw,bh))
    for i,t in enumerate(tiles):
        t=t.resize((tw,bh),Image.LANCZOS); x=i*(bw//3)-(40 if i else 0); B.paste(t,(x,0),lin(tw,bh,[(0,0),(80/tw,255),(1,255)]) if i else None)
    sh=back.convert('L').filter(ImageFilter.GaussianBlur(26)); m=sum(sh.get_flattened_data())/(sh.width*sh.height); sh=sh.resize((bw,bh),Image.BICUBIC).point(lambda v:min(255,int(255*(v/m)*.8)))
    B=ImageEnhance.Brightness(ImageChops.multiply(B,Image.merge('RGB',(sh,)*3))).enhance(1.25); o.paste(B,(bx,by0))
    IN=[(0,0),(0,H),(W,H),(W,0)]; BK=[(bx,by0),(bx,H-by1),(W-bx,H-by1),(W-bx,by0)]
    for src,dst in (([(53,50),(51,622),(90,570),(91,89)],[IN[0],IN[1],BK[1],BK[0]]),([(572,88),(572,570),(617,621),(617,49)],[BK[3],BK[2],IN[2],IN[3]]),
                    ([(53,50),(91,89),(572,88),(617,49)],[IN[0],BK[0],BK[3],IN[3]]),([(90,570),(51,621),(617,621),(572,570)],[BK[1],IN[1],IN[2],BK[2]])):
        im,k=warp(c,src,dst,(W,H)); o.paste(im,(0,0),k)
    # the two low dividers: the side that faces the middle, from the front edge back to the panel, and its shade on the panel
    top=H*.38
    for s in(-1,1):
        x=W/2+s*W/6; xb=W/2+s*W/6*(1-d*.62*2); tb=H*.5-(H*.5-top)*(1-d); a,b=(x,xb) if s<0 else (xb,x)
        shade=Image.new('L',(W,H),255); ImageDraw.Draw(shade).polygon([(x,top),(xb+(90 if s<0 else 26),tb+50),(xb+(90 if s<0 else 26),H-by1+10),(x,H)],fill=150 if s<0 else 175); shade=shade.filter(ImageFilter.GaussianBlur(24)); o=ImageChops.multiply(o,Image.merge('RGB',(shade,)*3))
        if s<0: im,k=warp(c,[(53,200),(51,622),(90,570),(91,215)],[(x,top),(x,H),(xb,H-by1),(xb,tb)],(W,H))
        else: im,k=warp(c,[(572,215),(572,570),(617,621),(617,200)],[(xb,tb),(xb,H-by1),(x,H),(x,top)],(W,H))
        o.paste(im,(0,0),k)
    save(o,D+'shelf-inside.webp',80)
    save(c.crop((2,60,51,610)).resize((44,494),Image.LANCZOS),D+'oak-post.webp')
    t=c.crop((58,2,610,50)); b=c.crop((58,623,610,668))
    def board(ims,h):
        o=Image.new('RGB',(1560,h)); w=580; x=0
        for i,im in enumerate(ims): o.paste(im.resize((w,h),Image.LANCZOS),(x,0),lin(w,h,[(0,0),(90/w,255),(1,255)]) if i else None); x+=490
        return o
    save(board([b,t,ImageOps.mirror(b)],56),D+'oak-base.webp'); save(board([t,ImageOps.mirror(t),b],44),D+'oak-top.webp')
    save(c,D+'cubby.webp')
if 'rail' in what:                        # drift-footer food: the riveted steel side of the belt as ticket rail, the lamp's own flex
    b=lib('belt').crop((186,53,1810,134)); save(b.resize((1624*44//81,44),Image.LANCZOS),'drift-footer/assets/rail.webp')
    l=lib('prop-lamp'); r=l.crop((190,2,225,42)); r=r.crop(r.getbbox()); save(r,'drift-footer/assets/flex.webp')
