import os
from PIL import Image,ImageFilter
L='/Users/chandra/StockMotion/_raw/cutouts/lib/';O='/Users/chandra/StockMotion/motions/mist-veil/assets/'
S=Image.new('RGB',(1720,1160),(217,207,189)); T=(166,80,53)
BT=[[(428,360),(426,475),(427,588),(426,698),(426,809),(424,925),(30,1069),(820,1069)],[(430,360),(429,475),(429,588),(429,698),(429,809),(428,925),(29,1069),(821,1069)]]
for i,n in enumerate(['shirt-creased','shirt-pressed']):
  im=Image.open(L+n+'.webp').convert('RGBA'); w,h=im.size; px=list(im.getdata()); m=Image.new('L',(w,h)); mk=[0]*(w*h)
  for j,(r,g,b,a) in enumerate(px):
    y,x=divmod(j,w)
    hang=y<98 or (y<205 and 335<x<520 and r-b>54)
    btn=any((x-u)**2+(y-v)**2<86 for u,v in BT[i])
    if hang or btn: mk[j]=255
  m.putdata(mk); m=m.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8)); mk=list(m.getdata()); out=[]
  for (r,g,b,a),k in zip(px,mk):
    k/=255; l=(r*.3+g*.59+b*.11)/196; l=max(0,min(1.5,1+(l-1)*1.45)); e=max(0,l-1)*70
    out.append(tuple(int(min(255,(c*l+e)*(1-k)+q*k)) for c,q in zip(T,(r,g,b)))+(a,))
  o=Image.new('RGBA',(w,h)); o.putdata(out)
  S.paste(o,(i*860,8),o); s=o.resize((760,1025),Image.LANCZOS); s.save(O+n+'.webp',quality=80,alpha_quality=95,method=6); print(os.path.getsize(O+n+'.webp')//1024)
S.save('shirts.jpg')
