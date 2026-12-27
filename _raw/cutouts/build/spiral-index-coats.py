from PIL import Image, ImageFilter, ImageChops, ImageStat, ImageEnhance
import os
R='/Users/chandra/StockMotion/'; L=R+'_raw/cutouts/lib/'; O=R+'motions/spiral-index/assets/'
N=['1-new','2-patched','3-short','4-dyed','5-remade']; H=700; W=560; TOP=10
def load(n): im=Image.open(L+'coat-%s.webp'%n).convert('RGBA'); return im.resize((round(im.width*H/im.height),H),Image.LANCZOS)
def place(im,dx): o=Image.new('RGBA',(W,H+20),(0,0,0,0)); o.paste(im,((W-im.width)//2+dx,TOP)); return o
def edges(o): g=Image.new('RGB',o.size,(128,)*3); g.paste(o,(0,0),o); e=g.convert('L').filter(ImageFilter.FIND_EDGES).filter(ImageFilter.GaussianBlur(2)); return e.crop((190,20,430,640)).point(lambda v:min(255,v*4))
ref=edges(place(load(N[1]),0)); outs=[]
for n in N:
    im=load(n); best=min(range(-16,17),key=lambda d:ImageStat.Stat(ImageChops.difference(ref,edges(place(im,d)))).mean[0]); print(n,im.size,best)
    o=place(im,best); outs.append(o); o.save(O+'coat-%s.webp'%n,quality=80,alpha_quality=94,method=6); print(os.path.getsize(O+'coat-%s.webp'%n)//1024)
# the empty place: the coat pressed blind into the paper (alpha = shade / light only)
a=outs[4].getchannel('A'); lum=Image.new('RGB',a.size,(150,80,55)); lum.paste(outs[4],(0,0),outs[4]); lum=lum.convert('L')
hp=ImageChops.subtract(lum,lum.filter(ImageFilter.GaussianBlur(5)),1,128).filter(ImageFilter.GaussianBlur(.6))
soft=a.filter(ImageFilter.GaussianBlur(4)); big=a.filter(ImageFilter.GaussianBlur(10))
inn=ImageChops.multiply(a,ImageChops.invert(ImageChops.offset(big,7,9)))       # inner shadow from the upper left
rim=ImageChops.multiply(ImageChops.invert(a),ImageChops.offset(soft,3,4))        # light on the lower right lip
dk=ImageChops.multiply(a,hp.point(lambda v:max(0,min(255,int((128-v)*3.2))))); lt=ImageChops.multiply(a,hp.point(lambda v:max(0,min(255,int((v-128)*3)))))
dark=ImageChops.lighter(ImageChops.add(inn.point(lambda v:int(v*.5)),dk.point(lambda v:int(v*.75))),a.point(lambda v:int(v*.05)))
light=ImageChops.lighter(rim.point(lambda v:int(v*.6)),lt.point(lambda v:int(v*.7)))
e=Image.new('RGBA',a.size,(70,52,34,0)); e.putalpha(dark); l=Image.new('RGBA',a.size,(255,252,244,0)); l.putalpha(light); e.alpha_composite(l)
a2=e.getchannel('A').filter(ImageFilter.GaussianBlur(.5)).point(lambda v:v//6*6); e.putalpha(a2); e.save(O+'coat-next.webp',quality=60,alpha_quality=40,method=6); print('next',os.path.getsize(O+'coat-next.webp')//1024)
S=Image.new('RGB',(W*3,720*2),(228,220,205))
for i,o in enumerate(outs+[e]): S.paste(o,((i%3)*W,(i//3)*720),o)
S.save('coats.jpg')
