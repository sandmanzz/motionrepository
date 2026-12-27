from PIL import Image
import math
b=Image.open('/Users/chandra/StockMotion/_raw/cutouts/lib/fold-blanket.webp').convert('RGBA')
out=Image.new('RGB',(1300,900),(90,120,160)); y=0
for A,B in [((195,585),(690,692)),((210,472),(690,690)),((180,368),(690,600)),((60,45),(540,150)),((200,230),(640,250)),((190,292),(660,345)),((230,722),(740,890))]:
    ax,ay=780+A[0]/4,A[1]/4; bx,by=780+B[0]/4,B[1]/4; L=math.hypot(bx-ax,by-ay); ca,sa=(bx-ax)/L,(by-ay)/L
    w,h=int(L*8),int(28*4)
    # output(u,v) at 8x/4y? keep 8x both
    h=22*8
    im=b.convert('RGB').transform((w,h//1),Image.AFFINE,(ca/8,-sa/8,ax+sa*11,sa/8,ca/8,ay-ca*11),Image.BICUBIC)
    im=im.resize((w,h)); out.paste(im.resize((w,h*2//3)),(0,y)); y+=h*2//3+8
out.save('rope.jpg',quality=90)
