from common import *
# the skewer: the swivel of the grocer's scale, and a straight chrome bar of the clothes rack turned upright
O=M+'press-wheels/assets/'; W,H=60,1500
c=lib('dial-scale').crop((368,1168,462,1236)); c=c.resize((57,41),Image.LANCZOS)
r=lib('round-rack').crop((130,185,620,230)); a=np.asarray(r).astype('f4')/255; col=a[...,3].mean(1); ys=np.nonzero(col>.6)[0]; print(ys.min(),ys.max())
r=r.crop((0,int(ys.min()),490,int(ys.max())+1)).rotate(90,Image.BICUBIC,expand=True).resize((17,1500-30),Image.LANCZOS)
b=arr(r); b[...,:3]=np.clip(b[...,:3]*np.array([.92,.89,.85]),0,1); r=img(b)
o=Image.new('RGBA',(W,H)); o.alpha_composite(r,(22,30)); o.alpha_composite(c,(1,0)); save(o,O+'skewer.webp',86)
