from lib import *
A="iso-studio/assets/"
st=Image.open(S+"stack.png"); save(st,A+"fashion-stack.webp",82,w=620)
rl=Image.open(S+"rail.png").convert("RGBA"); save(rl,A+"fashion-rail.webp",80,w=1500)
save(mo("c2-lenses/assets/fashion-host.webp").convert("RGB"),A+"fashion-table.webp",80,w=1200)
save(lib("g-trench"),A+"fashion-trench.webp",84)
save(lib("pincushion"),A+"fashion-pins.webp",84,w=260)
save(lib("burger-double"),A+"food-double.webp",84)
save(cover(Image.open(L+"pass.webp").convert("RGB"),1500,900,.5,.55),A+"food-pass.webp",74)
save(mo("c2-lenses/assets/food-host.webp").convert("RGB"),A+"food-host.webp",80)
save(cover(mo("zoom-field/assets/p07.webp").convert("RGB"),720,540),A+"x.webp",80)
# one square crop per box face and panel
for i,(n,ax) in enumerate([("p01",.5),("p04",.45),("p02",.6),("p06",.5),("p07",.5),("p09",.5),("p10",.5),("p03",.6),("p05",.5)]):
    save(cover(mo(f"zoom-field/assets/{n}.webp").convert("RGB"),440,440,ax,.25 if n in("p09","p10") else .5),A+f"work-{i+1}.webp",78)
os.remove(M+A+"x.webp")
