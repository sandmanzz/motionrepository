src=open('plates.py').read().split("def done(")[0]
exec(src)
O=M+'orbit-words/assets/'
save(BASE.resize((680,680),Image.LANCZOS),O+'plate.webp',84)
def put(o,im,w,x=0,y=0,rot=0):          # as on the plates, but the shadow is even all round: the food turns under a light that does not
    w,x,y=w*Z,x*Z,y*Z; im=im.convert('RGBA'); im=im.resize((int(w),int(im.height*w/im.width)),Image.LANCZOS)
    if rot: im=im.rotate(rot,Image.BICUBIC,expand=True)
    p=(int(S/2+x-im.width/2),int(S/2+y-im.height/2))
    for bl,k in ((7,.5),(20,.42)):
        sh=Image.new('L',(S,S)); sh.paste(im.getchannel('A'),p); sh=sh.filter(ImageFilter.GaussianBlur(bl)).point(lambda v:int(v*k)); b=Image.new('RGBA',(S,S),(43,27,16,0)); b.putalpha(sh); o.alpha_composite(b)
    t=Image.new('RGBA',(S,S)); t.paste(im,p); o.alpha_composite(t)
def P(): return Image.new('RGBA',(S,S))
def out(o,n,s=360): save(o.resize((s,s),Image.LANCZOS),O+n+'.webp',84)
o=P(); [put(o,lib('bite-ring'),350,*p) for p in ((-140,-105),(145,-80),(-5,125))]; out(o,'food-rings')
o=P(); [put(o,lib('bite-chicken'),205,*p) for p in ((-165,10,24),(5,-20,-8),(170,20,152))]; out(o,'food-chicken')
o=P(); [put(o,lib('bite-pickle'),124,*p) for p in ((-165,0,-14),(-55,10,8),(62,-5,-5),(172,5,12))]; out(o,'food-pickle')
o=P(); [put(o,lib('bite-fries'),235,*p) for p in ((-160,10,30),(10,-30,-4),(160,20,-38),(0,110,88))]; out(o,'food-fries')
import re; body=open('plates.py').read(); a=body.index("c=Image.open(M+'zoom-field"); exec(body[a:body.index("\n",a)]); a=body.index("import random"); exec(body[a:body.index("o=P(); put(o,c",a)])
o=P(); put(o,c,760/Z*1.02); out(o,'club',680)
