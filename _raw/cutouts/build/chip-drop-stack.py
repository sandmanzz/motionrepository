from PIL import Image, ImageFilter, ImageChops
import sys
L='/Users/chandra/StockMotion/_raw/cutouts/lib/layer-'
# name, width/W, rise = how far the image bottom is above the previous image's bottom (units of W)
def compose(ls,W=900,bg=(242,183,5),shadow=True):
    H=int(W*1.1); S=Image.new('RGBA',(int(W*1.3),H),bg+(255,)); base=H-60; up=0
    for i,(n,wf,rise,dx) in enumerate(ls):
        im=Image.open(L+n+'.webp').convert('RGBA'); w=int(W*wf); h=round(im.height*w/im.width); im=im.resize((w,h),Image.LANCZOS)
        up+=rise; x=int(S.width/2-w/2+dx*W); y=int(base-up*W-h)
        if shadow and i:
            sh=Image.new('RGBA',S.size,(0,0,0,0)); el=Image.new('L',(int(w*.9),int(W*.05)),0)
            from PIL import ImageDraw
            ImageDraw.Draw(el).ellipse([0,0,el.width-1,el.height-1],fill=150)
            m=Image.new('L',S.size,0); m.paste(el,(int(S.width/2-el.width/2),int(base-up*W-W*.02))); m=m.filter(ImageFilter.GaussianBlur(W*.012))
            sh=Image.composite(Image.new('RGBA',S.size,(40,15,5,255)),sh,m); S.alpha_composite(sh)
        S.alpha_composite(im,(x,y))
    return S.convert('RGB')
A=[('bun-bottom',1,0,0),('patty',1.04,.105,0),('cheese',1.0,.075,0),('onion',.92,.085,0),('pickles',.9,.035,0),('bun-top',1,.06,0)]
B=[('bun-bottom',1,0,0),('sauce',.98,.085,0),('patty',1.04,.05,0),('cheese',1.0,.075,0),('patty',1.04,.055,.005),('cheese',.99,.075,0),('pickles',.9,.085,0),('onion',.92,.04,0),('bun-top',1,.06,0)]
C=[('bun-bottom',1,0,0),('patty',1.04,.105,0),('cheese',1.0,.075,0),('patty',1.03,.055,0),('cheese',.99,.075,0),('pickles',.9,.085,0),('tomato',.94,.045,0),('lettuce',1.05,.05,0),('bun-top',1,.09,0)]
S=Image.new('RGB',(3*800,680))
for i,x in enumerate([A,B,C]): S.paste(compose(x,600),(i*800,0))
S.save('stack.jpg')
