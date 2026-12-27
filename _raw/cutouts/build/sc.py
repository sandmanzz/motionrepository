from lib import *
A="scatter-stats/assets/"
def fries(h):
    f=trim(mo("akaru-projects/assets/cut-fries.webp").crop((0,0,300,476))); return fit(f,h=h)
def shake(n,h):
    return fit(mo("akaru-projects/assets/"+n),h=h)
SH=(10,14,14,.42)
def scene(items,W,H,floor):
    c=Image.new("RGBA",(W,H),(0,0,0,0))
    for im,x,base,op in items:
        w=im.width; ground(c,x+14,base-6,w*.92,w*.10,op,16,(60,28,8)); put(c,im,x-w//2,base-im.height,(8,6,12,.22))
    return trim(c,6)
B=lambda n,h:fit(lib(n),h=h)
o=scene([(fries(640),430,800,.0),(B("burger-double",520),640,870,.75),(B("side-pickles",330),1050,905,.7)],1300,960,0); view(o,"order"); save(o,A+"order-0412.webp",82,w=1000)
cone=fries(540); van=mo("akaru-projects/assets/cut-vanilla.webp"); ImageDraw.Draw(van).rectangle((0,370,112,545),fill=(0,0,0,0)); van=fit(trim(van),h=560)
club=scene([(van,250,640,.4),(cone,540,690,0),(cone.transpose(Image.FLIP_LEFT_RIGHT),880,690,0),(B("drink-choc",600),1190,650,.4),
  (B("burger-chicken",330),310,810,.6),(B("burger-bacon",390),890,820,.6),(B("burger-double",360),600,900,.7),(B("burger-single",330),1190,890,.7)],1420,960,0)
view(club,"club"); save(club,A+"order-0118.webp",80,w=1050)
save(lib("burger-single"),A+"order-0207.webp",84); save(lib("burger-double"),A+"burger-double.webp",84); save(lib("prop-bag"),A+"bag.webp",84)
for n in["houndstooth-coat","jeans","tartan-shirt"]: save(lib("g-"+n),A+n+".webp",86)
# inside the digits: no channel lighter than the card, so `lighten` leaves the card flat
def clamp(im,card,name):
    im=im.convert("RGB"); ch=im.split(); im=Image.merge("RGB",[c.point(lambda v,k=k:min(v,k-3)) for c,k in zip(ch,card)]); save(im,A+name,76)
cr=(255,243,223); li=(228,220,205); tx=lambda n:mo(f"scatter-stats/assets/tex-{n}.webp") if os.path.exists(M+f"scatter-stats/assets/tex-{n}.webp") else None
for n in["crust","fries","sesame"]: clamp(fit(tx(n),w=900),cr,f"in-{n}.webp")
for n in["houndstooth","denim"]: clamp(fit(tx(n),w=800),li,f"in-{n}.webp")
t=lib("g-tartan-shirt"); print(t.size); q=t.crop((118,190,322,350)); view(q,"tq"); clamp(ImageEnhance.Contrast(fit(q,w=700)).enhance(1.08),li,"in-tartan.webp")
# hero rail
exec(open("iso2.py").read().split("W,H=1800")[0].replace("view(","(lambda *a,**k:0)("))
W,H=1700,1150; c=Image.new("RGBA",(W,H),(0,0,0,0)); ry=70
def hang(c,g,x,h):
    im=fit(g,h=h); hh=fit(hg,w=int(hg.width*1.02)); put(c,hh,x-hh.width//2,ry-16,(6,10,8,.35)); put(c,im,x-im.width//2,ry-16+int(hh.height*.56),(22,32,30,.4))
paste(c,rod(W,26),0,ry-6)
for n,h,x in[("camel-coat",930,240),("tartan-shirt",650,640),("houndstooth-coat",960,1040),("cardigan",560,1440)]: hang(c,lib("g-"+n),x,h)
view(c,"rail3"); save(c,A+"rail.webp",80,w=1500)
