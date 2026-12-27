from PIL import Image
src=open('/private/tmp/claude-501/s/476582661314/scratchpad/qa/a4/assets.py').read()
exec(src[:src.index("p=Image.open(R+'_raw/cutouts/pass.png')")])
C='chevron-lock'
ln=Image.open(R+'_raw/cutouts/shirt-pressed.png').convert('RGB').crop((232,420,412,980)); ln=mirror(flat(flat(ln,24),9)); out(ln,C,'linen',86)
def crop(f,box,w,n,q=78):
    i=Image.open(R+f).convert('RGB'); W,H=i.size; i=i.crop((int(box[0]*W),int(box[1]*H),int(box[2]*W),int(box[3]*H))); out(i.resize((w,round(i.height*w/i.width)),Image.LANCZOS),C,n,q)
crop('_raw/akaru-projects/5-valley.png',(.2,0,1,1),1100,'b1'); crop('_raw/akaru-projects/0-villa.png',(.3,.02,.92,.98),1100,'b2'); crop('_raw/c2-lenses/keynote.png',(.2,.02,.86,.98),1000,'b3')
crop('_raw/akaru-projects/1-ceramics.png',(0,0,1,1),1500,'makers',76)
H='hop-block'
hk=Image.open(L+'shirt-pressed.webp').convert('RGBA').crop((364,0,499,146)); hk=hk.crop((0,hk.getbbox()[1],hk.width,146)); out(hk,H,'hook',90)
out(hang(lib('g-striped-dress',322)),H,'dress',82)
out(Image.open(R+'_raw/cutouts/pass.png').convert('RGB').resize((2000,1131),Image.LANCZOS),H,'pass',72)
os.system(f'cp {M}bracket-scroll/assets/film-tailor.webp {M}{H}/assets/tailor.webp; rm {M}{H}/assets/slip.webp')
