from tray import *
O=M+'pack-rings/assets/'; S=1500
RM=([0,.925,.980,1],[0,.795,.948,1])
save(img(tray(S,rmap=RM)),O+'tray.webp',80)
s=scratches(S,RM,extra=NT//3); m=np.dstack([np.ones((S,S,3))*np.array([1,.93,.86]),np.clip(s*.36,0,1)])
for (ang,r,k,which,tw) in [(12,.985,1.0,0,0),(58,.965,.8,1,5),(108,.988,.8,1,-6),(151,.985,1.1,0,4),(199,.966,.7,0,0),(243,.987,1.05,1,0),(290,.985,.9,0,-5),(331,.966,.8,1,3)]:
    t=np.radians(ang); base=[135.7,311.3][which]; m=stamp(m,chip(which),S/2+np.cos(t)*r*S/2,S/2+np.sin(t)*r*S/2,k*S/1256*.8,-(ang-base)+tw)
save(img(m),O+'tray-marks.webp',80)
o=arr(Image.open(O+'tray.webp').convert('RGBA')); W0=Image.new('RGB',(S,800),(242,183,5)); W0.paste(img(o).crop((0,700,S,1500)),(0,0),img(o).crop((0,700,S,1500))); mm=img(m).crop((0,700,S,1500)); W0.paste(mm,(0,0),mm); W0.save('pt.jpg')
