from PIL import Image, ImageFilter, ImageChops, ImageEnhance, ImageStat, ImageDraw
import random, os
random.seed(7)
R='/Users/chandra/StockMotion/'; L=R+'_raw/cutouts/lib/'; O=R+'motions/chip-drop/assets/'
b=Image.open(L+'obj-bin.webp').convert('RGB')
xs=[(65,90),(98,123),(131,157),(165,191),(198,224),(230,254)]
def slat(i,w,h,flip=False):
    a,c=xs[i%6]; s=b.crop((a+4,122,c-4,466)); 
    if flip: s=s.transpose(Image.ROTATE_180)
    s=s.resize((w,h),Image.LANCZOS).filter(ImageFilter.UnsharpMask(3,40,0))
    y,cb,cr=s.convert('YCbCr').split(); s=Image.merge('YCbCr',(y,cb.filter(ImageFilter.GaussianBlur(9)),cr.filter(ImageFilter.GaussianBlur(9)))).convert('RGB')
    # flatten the side to side shading of the round bin
    k=s.resize((1,1),Image.BOX).resize(s.size); lo=s.resize((max(2,w//30),2),Image.BOX).resize(s.size,Image.BICUBIC)
    s=ImageChops.add(ImageChops.subtract(s,lo,1,128),k,1,-128)
    # fine pores: noise stretched along the grain
    n=Image.effect_noise((w,max(2,h//26)),46).resize((w,h),Image.BICUBIC); n2=Image.effect_noise((max(2,w//3),max(2,h//60)),40).resize((w,h),Image.BICUBIC)
    for q,am in ((n,.15),(n2,.15)):
        q=q.point(lambda v:int(128+(v-128)*am*2)); s=ImageChops.overlay(s,Image.merge('RGB',(q,q,q)))
    return s
def tone(im,sat=.72,br=1.08): return ImageEnhance.Brightness(ImageEnhance.Color(im).enhance(sat)).enhance(br)
def edge(im,hi=.28,lo=.3,px=2):       # eased edges: light on the top/left arris, dark on the other
    w,h=im.size; o=im.convert('RGBA'); l=Image.new('RGBA',im.size,(0,0,0,0)); d=ImageDraw.Draw(l)
    for k in range(px):
        d.line([(0,k),(w,k)],fill=(255,240,215,int(255*hi*(1-k/px)))); d.line([(k,0),(k,h)],fill=(255,240,215,int(255*hi*(1-k/px))))
        d.line([(0,h-1-k),(w,h-1-k)],fill=(40,22,8,int(255*lo*(1-k/px)))); d.line([(w-1-k,0),(w-1-k,h)],fill=(40,22,8,int(255*lo*(1-k/px))))
    o.alpha_composite(l); return o.convert('RGB')
base=edge(tone(slat(2,64,1500)).transpose(Image.ROTATE_90),px=3); base.save(O+'oak-base.webp',quality=78,method=6)
post=edge(tone(slat(4,40,640)),px=3); post.save(O+'oak-post.webp',quality=80,method=6)
back=Image.new('RGB',(1320,520)); x=0; i=0
while x<1320:
    w=88; s=tone(slat([3,1,2,4,1,3,2,1,4,3,2,1,4,2,3][i%15],w,520,i%2),.62,.9); s=ImageEnhance.Brightness(s).enhance(random.uniform(.94,1.04)); s=edge(s,.16,.6,2); back.paste(s,(x,0)); x+=w; i+=1
back.save(O+'oak-back.webp',quality=70,method=6)
for f in ('oak-base','oak-post','oak-back'): print(f,Image.open(O+f+'.webp').size,os.path.getsize(O+f+'.webp')//1024)
S=Image.new('RGB',(1500,700),(233,226,212)); S.paste(back,(90,20)); S.paste(base,(0,540)); S.paste(post,(500,20)); S.save('wood.jpg')
