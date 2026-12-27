from common import *
O=M+'press-wheels/assets/'; N=72; W0=Image.new('RGB',(1320,260),(250,238,214)); k=0
for n in ('bbq','club','garlic','honey','ketchup','mustard'):
    a=arr(lib('pot-'+n)); h,w=a.shape[:2]; sheet=np.zeros((N,N*3,4),'f4')
    for i,(fx,fy,seed) in enumerate(((.36,.33,3),(.62,.41,8),(.47,.22,5))):
        r=33 if n!='honey' else 20; cx,cy=int(w*fx),int(h*fy); c=np.asarray(img(a[cy-r:cy+r,cx-r:cx+r,:3]).resize((N,N),Image.LANCZOS)).astype('f4')/255
        y,x=(np.mgrid[0:N,0:N]-N/2+.5)/(N/2); t=np.arctan2(y,x); R=.80+.07*np.sin(t*2+seed)+.05*np.sin(t*3+seed*2)
        d=np.hypot(x*(1.12+.16*np.clip(-y,0,1)),y*.98)/R; al=np.clip((1-d)*N/2*.8+.5,0,1)
        nx,ny=x/R,y/R; z=np.sqrt(np.clip(1-d**2,0,1)); lit=.86+.42*np.clip(-.45*nx-.6*ny+.66*z,0,1); hi=np.clip(((-.38*nx-.55*ny+.74*z)-.955)/.04,0,1)*.38
        sheet[:,i*N:(i+1)*N]=np.dstack([np.clip(c*lit[...,None]+hi[...,None],0,1),al])
    im=img(sheet); save(im,O+'drop-'+n+'.webp',86); W0.paste(im,(k%3*440,k//3*130),im); k+=1
W0.save('dr.jpg',quality=92)
