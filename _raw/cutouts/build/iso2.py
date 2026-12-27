from lib import *
# --- hanger, cut out of the photographed shirt
sp=lib("shirt-pressed"); c=sp.crop((300,0,547,215)); K=8
m=Image.new("L",(c.width*K,c.height*K),0); d=ImageDraw.Draw(m); P=[(188,668),(262,580),(300,505),(352,440),(410,408),(470,392),(525,386),(590,392),(645,415),(690,455),(728,505),(775,585),(862,650),(852,797),(520,611),(203,792)]
d.polygon([(x*K/4,y*K/4) for x,y in P],fill=255); d.rectangle((0,0,c.width*K,396*K/4),fill=255); m=m.resize(c.size,Image.LANCZOS)
c.putalpha(ImageChops.multiply(c.getchannel("A"),m)); hg=trim(c); hg.save(S+"hanger.png"); view(fit(hg,w=800),"hanger")
AP=hg.width  # apex x fraction
# --- steel rod from the photographed steel strip
steel=mo("chevron-lock/assets/steel.webp").convert("RGB"); 
def interp(y,X,Y):
    for i in range(len(X)-1):
        if y<=X[i+1]: return Y[i]+(Y[i+1]-Y[i])*(y-X[i])/(X[i+1]-X[i])
    return Y[-1]
def rod(w,h):
    r=ImageEnhance.Brightness(steel.resize((w,h))).enhance(1.25); g=Image.new("L",(1,h)); [g.putpixel((0,y),int(255*interp((y+.5)/h,[0,.12,.3,.55,.85,1],[.28,.75,1,.56,.22,.34]))) for y in range(h)]
    return ImageChops.multiply(r,Image.merge("RGB",[g.resize((w,h))]*3)).convert("RGBA")
W,H=1800,1000; c=Image.new("RGBA",(W,H),(0,0,0,0)); ry=96
G=[("camel-coat",770,212),("oxford",520,530),("houndstooth-coat",800,860),("rust-shirt",520,1200),("jumper",480,1570)]
def hang(c,g,x,h,ry,hs=.62,drop=None):
    im=fit(g,h=h); hh=fit(hg,w=int(hg.width*hs*1.35)); 
    # hook apex of the hanger sits on the rod; the garment's collar covers the ends of the wood
    hx=x-int(hh.width*.5); put(c,hh,hx,ry-14,(6,10,8,.35))
    put(c,im,x-im.width//2,ry-14+int(hh.height*(drop or .56)),(18,26,26,.42))
paste(c,rod(W,22),0,ry-6)
for n,h,x in G: hang(c,lib("g-"+n),x,h,ry)
view(c,"rail",mx=1600); c.save(S+"rail.png")
