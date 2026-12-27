exec(open('op-assets.py').read().split('# ---- coat front')[0])
A=R+'motions/akaru-projects/assets/'
def studio(c0,c1,N=900):   # a lit sweep: light from the upper left, floor a little deeper
    p=Image.new('RGB',(90,90)); q=p.load()
    for y in range(90):
        for x in range(90):
            t=min(1,math.hypot(x-34,y-26)/88); f=1 if y<62 else 1-.10*(1-abs((y-62)/28-.0)*.6)
            q[x,y]=tuple(int((a*(1-t)+b*t)*f) for a,b in zip(c0,c1))
    return G(p,2.6).resize((N,N),Image.BICUBIC)
def shake(w):   # the glass photo, trimmed of its paper fringe
    i=Image.open(A+'cut-shake.webp').convert('RGBA'); i.putalpha(G(i.getchannel('A').filter(ImageFilter.MinFilter(5)),.7)); return i.resize((w,round(i.height*w/i.width)),Image.LANCZOS)
def ground(size,boxes,k):   # soft shadows: [x, y, width] each
    s=Image.new('L',size,0)
    for x,y,w in boxes:
        a=Image.new('L',size,0); ImageDraw.Draw(a).ellipse((x,y-w*.10,x+w*1.08,y+w*.08),fill=int(255*k*.75)); s=ImageChops.lighter(s,G(a,w*.05))
        a=Image.new('L',size,0); ImageDraw.Draw(a).ellipse((x+w*.08,y-w*.04,x+w*.94,y+w*.025),fill=int(255*k)); s=ImageChops.lighter(s,G(a,w*.014))
    return s
def stand(bg,i,cx,base,w,k=.55):
    i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS); x,y=int(cx-w/2),base-i.height
    s=Image.new('L',bg.size,0); ImageDraw.Draw(s).ellipse((x+w*.04,base-w*.09,x+w*1.02,base+w*.07),fill=255); s=G(s,w*.045); c=Image.new('L',bg.size,0); ImageDraw.Draw(c).ellipse((x+w*.10,base-w*.035,x+w*.92,base+w*.02),fill=255); c=G(c,w*.012)
    bg.paste((50,18,8),(0,0),s.point(lambda v:int(v*k*.8))); bg.paste((36,12,6),(0,0),c.point(lambda v:int(v*k))); bg.paste(i,(x,y),i); return bg
b=studio((255,214,84),(226,160,4)); stand(b,Image.open(L+'burger-double.webp').convert('RGBA'),455,700,640); b.save(O+'menu-double.webp',quality=84,method=6)
Image.open(R+'motions/scatter-stats/assets/tex-fries.webp').convert('RGB').crop((150,0,1014,864)).save(O+'menu-fries.webp',quality=80,method=6)
s=studio((255,228,234),(246,186,200)); i=shake(400); x,y=262,72; gb=y+round(i.height*.925); s.paste((90,30,40),(0,0),ground(s.size,[(x+34,gb,212),(x+205,y+i.height-6,185)],.5)); s.paste(i,(x,y),i); s.save(O+'menu-shake.webp',quality=84,method=6)
# the three together, for the opening screen
t=Image.new('RGBA',(1300,1120),(0,0,0,0))
def put(i,cx,base,w):
    i=i.resize((w,round(i.height*w/i.width)),Image.LANCZOS); x=int(cx-w/2)
    s=Image.new('L',t.size,0); ImageDraw.Draw(s).ellipse((x+w*.03,base-w*.08,x+w*1.04,base+w*.06),fill=255); s=G(s,w*.04); c=Image.new('RGBA',t.size,(70,28,10,0)); c.putalpha(s.point(lambda v:int(v*.5))); t.alpha_composite(c); t.alpha_composite(i,(x,base-i.height))
def sit(i,x,y,boxes):
    c=Image.new('RGBA',t.size,(70,28,10,0)); c.putalpha(ground(t.size,boxes,.55)); t.alpha_composite(c); t.alpha_composite(i,(x,y))
i=shake(440); x,y=735,95; sit(i,x,y,[(x+36,y+int(i.height*.925),236),(x+225,y+i.height-6,205)])
i=Image.open(R+'motions/outfit-loader/assets/dish-fries.webp').convert('RGBA'); i=i.resize((500,round(i.height*500/i.width)),Image.LANCZOS); sit(i,60,862-i.height,[(130,856,360)])
i=Image.open(L+'burger-double.webp').convert('RGBA'); i=i.resize((640,round(i.height*640/i.width)),Image.LANCZOS); sit(i,310,975-i.height,[(360,968,550)])
t.crop(t.getbbox()).save(O+'combo.webp',quality=84,method=6); print(t.getbbox())
S=Image.new('RGB',(2000,600),(255,243,223)); 
for k,n in enumerate(['double','fries','shake']): S.paste(Image.open(O+f'menu-{n}.webp').convert('RGB').resize((400,400)),(k*410,0))
i=Image.open(O+'combo.webp').convert('RGBA'); i.thumbnail((700,600)); S.paste(i,(1260,0),i); S.save('d.jpg')
