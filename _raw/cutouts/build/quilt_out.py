from quilt import *
W,Md=build(); order=list(W)
for k in order:
    for D,t in ((W,'worn'),(Md,'mended')): save(D[k].resize((OUT,OUT),Image.LANCZOS),OUTD+f'{t}-{k}.webp',66)
# the coat: the nine mended squares laid on the photo of a real chore coat (its folds, seams, buttons, elbow patches)
Q=960; q=Image.new('RGB',(Q,Q))
for i,k in enumerate(order): q.paste(Md[k].resize((Q//3,Q//3),Image.LANCZOS),(i%3*Q//3,i//3*Q//3))
c=lib('coat-5-remade'); h=int(Q*.985); w=int(c.width*h/c.height); c=c.resize((w,h),Image.LANCZOS)
C=Image.new('RGBA',(Q,Q),(0,0,0,0)); C.paste(c,((Q-w)//2,(Q-h)//2)); a=arr(C); al=a[...,3]; rgb=a[...,:3]; g=rgb@np.array([.3,.59,.11],'f4')
ref=np.median(g[al>.9]); f=np.clip(g/ref,0,2.2); 
qa=arr(q); y,x=np.mgrid[0:Q,0:Q]
seam=np.zeros((Q,Q))
for v in (320,640):
    for d in (np.abs(x-v),np.abs(y-v)): seam=np.maximum(seam,np.exp(-(d/2.2)**2)*.42+np.exp(-(d/9.)**2)*.26)
out=qa*(.12+.88*f[...,None]**1.15)*(1-seam[...,None])
keep=np.clip((rgb[...,1]/np.maximum(rgb[...,0],.05)-.52)/.12,0,1)*np.clip((g-.2)/.1,0,1); keep=blur(keep,1)
out=out*(1-keep[...,None])+rgb*keep[...,None]
res=np.dstack([np.clip(out,0,1),al]); save(img(res).resize((860,860),Image.LANCZOS),OUTD+"coat.webp",72)
# outline: from every point of the square's edge towards the middle until the coat is met
pts=[]; N=72
for i in range(N):
    s=i/N*4; e=int(s); t=s-e; px,py=[(t,0),(1,t),(1-t,1),(0,1-t)][e]
    for k in range(0,1000):
        u=k/1000; X=px+(.5-px)*u; Y=py+(.5-py)*u
        if al[min(Q-1,int(Y*Q)),min(Q-1,int(X*Q))]>.5: break
    pts.append((px,py,X,Y))
f1=lambda i,j:', '.join(f'{p[i]*100:.1f}% {p[j]*100:.1f}%' for p in pts).replace('.0%','%')
open('poly.txt','w').write(f1(0,1)+'\n'+f1(2,3))
bg=Image.new('RGB',(Q,Q),(228,220,205)); r=img(res); bg.paste(r,(0,0),r); bg.save('coat.jpg')
