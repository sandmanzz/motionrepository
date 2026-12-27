from lib import *
def re(path,q,w):
    im=mo(path); save(im,path,q,w=min(w,im.width))
re("iso-studio/assets/fashion-stack.webp",74,520)
re("iso-studio/assets/fashion-rail.webp",70,1300)
re("scatter-stats/assets/rail.webp",70,1250)
re("scatter-stats/assets/order-0118.webp",74,900)
re("scatter-stats/assets/order-0412.webp",76,900)
A="scatter-stats/assets/"
for n,w in[("crust",720),("fries",760),("sesame",760),("houndstooth",560),("denim",560)]:
    im=mo(A+f"in-{n}.webp").convert("RGB"); card=(255,243,223) if n in("crust","fries","sesame") else (228,220,205)
    im=fit(im,w=w); im=Image.merge("RGB",[c.point(lambda v,k=k:min(v,k-6)) for c,k in zip(im.split(),card)]); save(im,A+f"in-{n}.webp",54)
im=fit(mo(A+"tex-houndstooth.webp").convert("RGB"),w=1100); save(im,A+"cloth.webp",58)
