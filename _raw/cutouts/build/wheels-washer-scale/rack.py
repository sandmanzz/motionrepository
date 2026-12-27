from common import *
import scipy.ndimage as nd
O=M+'press-wheels/assets/'; a=arr(lib('round-rack')); H,W=a.shape[:2]; y,x=np.mgrid[0:H,0:W].astype('f4')
a[...,:3]=np.clip(a[...,:3]*np.array([1.03,1.0,.955]),0,1)          # the room is warm linen, not grey
e=np.hypot((x-679.5)/656,(y-239)/216); m=((e>.855)|((np.abs(x-681)<22)&(y<60)&(e>.86)))*np.clip((184-y)/4,0,1)
top=a[:560].copy(); save(img(top),O+'rack-ring.webp',86)
f=top.copy(); f[...,3]*=1-m[:560]; save(img(f),O+'rack-front.webp',86)
save(img(a[560:900,600:760]),O+'rack-pole.webp',86); save(img(a[900:,240:1110]),O+'rack-base.webp',86)
s=Image.new('RGB',(1400,560),(228,220,205)); s.paste(img(f),(0,0),img(f)); s.save('rk.jpg')
