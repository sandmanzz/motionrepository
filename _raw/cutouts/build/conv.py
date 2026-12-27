# conv.py <motion> name:width[:q] ...
import sys,os
from PIL import Image
L='/Users/chandra/StockMotion/_raw/cutouts/lib/'; O='/Users/chandra/StockMotion/motions/%s/assets/'%sys.argv[1]; os.makedirs(O,exist_ok=True)
for a in sys.argv[2:]:
  p=a.split(':'); im=Image.open(L+p[0]+'.webp'); w=min(int(p[1]),im.width)
  if w<im.width: im=im.resize((w,round(im.height*w/im.width)),Image.LANCZOS)
  im.save(O+p[0]+'.webp',quality=int(p[2]) if len(p)>2 else 82,alpha_quality=95,method=6); print(p[0],im.size,os.path.getsize(O+p[0]+'.webp')//1024,'KB')
