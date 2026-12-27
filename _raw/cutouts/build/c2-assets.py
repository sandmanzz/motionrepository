from PIL import Image, ImageFilter, ImageDraw
L='/Users/chandra/StockMotion/_raw/cutouts/lib/'; O='/Users/chandra/StockMotion/motions/c2-lenses/assets/'
W=1000
S=Image.new('RGBA',(W,900),(0,0,0,0))
def put(n,w,bottom,dx=0,flip=False):
    i=Image.open(L+f'layer-{n}.webp').convert('RGBA')
    if flip: i=i.transpose(Image.FLIP_LEFT_RIGHT)
    h=round(i.height*w/i.width); i=i.resize((w,h),Image.LANCZOS); y=bottom-h
    # contact shadow onto what is below
    a=i.getchannel('A'); s=Image.new('L',S.size,0); s.paste(a,((W-w)//2+dx,y+9)); s=s.filter(ImageFilter.GaussianBlur(9)).point(lambda v:int(v*.5)); base=S.getchannel('A')
    from PIL import ImageChops
    d=Image.new('RGBA',S.size,(40,14,4,0)); d.putalpha(ImageChops.multiply(s,base)); S.alpha_composite(d); S.alpha_composite(i,((W-w)//2+dx,y)); return y
b=880
put('bun-bottom',900,b); put('sauce',900,b-108); put('lettuce',950,b-98); put('tomato',850,b-160,6); put('patty-cheese',940,b-222,0,True); put('patty-cheese',930,b-322,-8); put('pickles',820,b-436,8); put('onion',850,b-466,-6); put('bun-top',905,b-500)
bb=S.getbbox(); S=S.crop(bb); print(S.size); S.save(O+'burger-tall.webp',quality=88,method=6)
bg=Image.new('RGB',S.size,(200,40,30)); bg.paste(S,(0,0),S); bg.save('c.jpg')
