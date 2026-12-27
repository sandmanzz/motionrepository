from tray import *
O=M+'press-wheels/assets/'; S=1600
save(img(tray(S,(1,.735,.06),gain=.97)),O+'tray-mustard.webp',80); save(img(tray(S)),O+'tray-ketchup.webp',80)
# what turns: scratches and chips
s=scratches(S,extra=NT//3); m=np.dstack([np.ones((S,S,3))*np.array([1,.93,.86]),np.clip(s*.34,0,1)])
for i,(ang,r,k,which,tw) in enumerate([(12,.985,1.0,0,0),(47,.955,.8,1,5),(98,.986,.75,1,-6),(131,.98,1.1,0,4),(176,.958,.7,0,0),(222,.985,1.15,1,0),(263,.957,.9,0,-5),(301,.986,.8,1,3),(338,.984,.65,0,0)]):
    t=np.radians(ang); base=[135.7,311.3][which]   # where the chip sat on the photo
    m=stamp(m,chip(which),S/2+np.cos(t)*r*S/2,S/2+np.sin(t)*r*S/2,k*S/1256*1.0,-(ang-base)+tw)
save(img(m),O+'tray-marks.webp',80)
a=arr(Image.open('old-letters.webp').resize((S,S),Image.LANCZOS)); t=a[...,3]*np.clip((a[...,:3].mean(2)-.35)/.3,0,1)
n=fnoise(S,S,5,3,2); t=np.clip((nd.gaussian_filter(t,.6)-.5+(n-.5)*.16)*2.6+.5,0,1)      # silk-screen edge
wear=np.clip((fnoise(S,S,70,8,4)*.55+fnoise(S,S,4,9,2)*.45-.645)/.05,0,1); t=t*(1-np.clip(s*.8,0,.6))*(1-wear*.75)*.96
save(img(np.dstack([np.ones((S,S,3))*np.array([.985,.93,.83])*(1+(fnoise(S,S,6,4,2)-.5)*.05)[...,None],t])),O+'tray-letters.webp',80)
save(img(window(1200,rot=16,k=.8)),O+'tray-window.webp',80)
save(img(tray(180,(.98,.94,.86),rmap=([0,.84,.95,1],[0,.795,.948,1]),win=.5,gain=.98)),O+'tray-slot.webp',86)
# hook of the scale: the swivel and the lower hook
W0=Image.new('RGB',(1900,1000),(255,243,223)); 
for f,b,p in (('tray-mustard',(100,900,1500,1600),(0,0)),('tray-marks',(100,900,1500,1600),(0,0)),('tray-ketchup',(100,0,1500,700),(0,480)),('tray-marks',(100,0,1500,700),(0,480)),('tray-letters',(100,0,1500,700),(0,480)),('skewer',(0,0,90,640),(1500,20)),('tray-slot',(0,0,180,180),(1720,20))):
    c=Image.open(O+f+'.webp').convert('RGBA').crop(b); W0.paste(c,p,c)
c=Image.open(O+'tray-window.webp').convert('RGBA').resize((S,S)).crop((100,0,1500,700)); W0.paste(c,(0,480),c); W0.save('pw.jpg',quality=92)
