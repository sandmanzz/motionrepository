from lib import *
import colorsys
A="pixel-paint/assets/"
t=mo("iso-studio/assets/food-hero.webp").convert("RGB").crop((1024,700,1240,832)).transpose(Image.ROTATE_90); t=fit(t,w=360)
t=ImageEnhance.Contrast(ImageEnhance.Color(t).enhance(.3)).enhance(1.25); g=Image.linear_gradient("L").rotate(118).crop((40,40,216,216)).resize(t.size)
t=Image.composite(ImageEnhance.Brightness(t).enhance(.75),ImageEnhance.Brightness(t).enhance(2.1),g); view(t,"g1"); save(t,A+"griddle.webp",80)
q=mo("scatter-stats/assets/tex-crust.webp").convert("RGB"); p=Image.new("RGB",(420,400)); p.paste(q.crop((170,20,790,330)).resize((420,210),1),(0,0)); p.paste(q.crop((480,660,1040,860)).resize((420,190),1).transpose(Image.FLIP_LEFT_RIGHT),(0,210))
p=ImageEnhance.Contrast(ImageEnhance.Color(p).enhance(.8)).enhance(1.12); view(p,"g2"); save(p,A+"crust.webp",72)
save(lib("g-jumper"),A+"jumper.webp",86)
a=lib("g-jumper"); s,_=shadow(fit(a,w=260),12,1.0,(70,48,24)); save(s,A+"jumper-shadow.webp",60); print("pad",_)
save(Image.open("hanger.png").convert("RGBA"),A+"hanger.webp",86)
save(lib("burger-double"),A+"burger-double.webp",80,w=420)
sp=fit(lib("spool"),h=150)
def tint(im,hexc):
    r,g,b=[int(hexc[i:i+2],16) for i in(1,3,5)]; out=im.copy(); px=out.load()
    for y in range(im.height):
        for x in range(im.width):
            R,G,B,Al=px[x,y]
            if not Al: continue
            h_,s_,v_=colorsys.rgb_to_hsv(R/255,G/255,B/255)
            k=max(0,min(1,(s_-.52)/.08)) if (h_<.045 or h_>.95) else 0
            L=(.3*R+.59*G+.11*B)/112
            px[x,y]=tuple(int(c*(1-k)+min(255,q*L)*k) for c,q in zip((R,G,B),(r,g,b)))+(Al,)
    return out
C=["#b5532f","#33507f","#c8922c","#5c7350","#a85a63"]; sh=Image.new("RGBA",(560,170),(0,0,0,0))
for i,c in enumerate(C):
    im=tint(sp,c); save(im,A+f"spool-{i+1}.webp",84); paste(sh,im,i*110,8)
view(sh,"g2")
