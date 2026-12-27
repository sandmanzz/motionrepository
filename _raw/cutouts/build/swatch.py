from common import *
import math,sys
S=960; OUT=480
def crop(im,box,size=S):
    return im.convert('RGB').crop(box).resize((size,size),Image.LANCZOS).filter(ImageFilter.UnsharpMask(3,70,1))
st='scatter-stats/assets/tex-'
def compo(n,box):   # crop out of a cut-out, no transparent pixels expected inside
    im=lib(n); a=im.getchannel('A').crop(box).getextrema(); assert a[0]>195,(n,a); return crop(im,box)
FAB={
 'denim':lambda:crop(src('tex-denim.webp'),(144,0,1008,864)),
 'tartan':lambda:crop(src('tex-tartan.webp'),(330,150,950,770)),
 'corduroy':lambda:compo('fold-cords',(150,102,310,262)),
 'linen':lambda:crop(lib('shirt-pressed'),(180,560,390,770)),
 'houndstooth':lambda:crop(src('tex-houndstooth.webp'),(200,100,760,660)),
 'lambswool':lambda:compo('fold-cardigan',(60,110,240,290)),
 'breton':lambda:compo('g-breton',(150,215,330,395)),
 'satin':lambda:crop(src('fab-satin.webp'),(0,40,320,360)),
 'cable':lambda:compo('fold-jumper',(66,95,276,305)),
}
if __name__=='__main__' and len(sys.argv)==1:
    s=Image.new('RGB',(1440,1440))
    for i,k in enumerate(FAB): s.paste(FAB[k]().resize((480,480)),(i%3*480,i//3*480))
    s.save('sw0.jpg')
