from PIL import Image, ImageFilter, ImageChops, ImageEnhance, ImageDraw
import os
R='/Users/chandra/StockMotion/'; O=R+'motions/chip-drop/assets/'
b=Image.open(R+'_raw/cutouts/lib/prop-box.webp').convert('RGBA'); W,H=b.size; b=b.resize((W*2,H*2),Image.LANCZOS); W*=2; H*=2; s=W/900; f=lambda x:int(round(x*s))
tray=b.crop((0,f(491),W,H)); h=tray.height
src=tray.crop((f(120),0,f(345),h-6)); mk=Image.new('L',src.size,0); ImageDraw.Draw(mk).rectangle([14,0,src.width-14,h],fill=255); mk=mk.filter(ImageFilter.GaussianBlur(5)); tray.paste(src.convert('RGB'),(f(346),0),mk)
# clean slanted ends, paper lip on the top edge
al=tray.getchannel('A'); q=Image.new('L',tray.size,0); ImageDraw.Draw(q).polygon([(f(34),0),(f(866),0),(f(824),h),(f(76),h)],fill=255); q=q.filter(ImageFilter.GaussianBlur(.8)); tray.putalpha(ImageChops.multiply(al,q))
lip=Image.new('RGBA',tray.size,(0,0,0,0)); d=ImageDraw.Draw(lip); d.rectangle([f(35),0,f(865),4],fill=(236,200,152,255)); d.rectangle([f(35),5,f(865),8],fill=(90,55,25,70)); lip.putalpha(ImageChops.multiply(lip.getchannel('A'),tray.getchannel('A'))); tray.alpha_composite(lip)
tray.save(O+'box-tray.webp',quality=82,alpha_quality=94,method=6)
lid=b.crop((0,0,W,f(478))); g=Image.linear_gradient('L').resize(lid.size).point(lambda v:int(225-v*.42)); rgb=ImageChops.multiply(lid.convert('RGB'),Image.merge('RGB',(g,g.point(lambda v:int(v*.97)),g.point(lambda v:int(v*.93))))); rgb=rgb.convert('RGBA'); rgb.putalpha(lid.getchannel('A')); rgb.save(O+'box-lid.webp',quality=80,alpha_quality=92,method=6)
print(tray.size,lid.size,os.path.getsize(O+'box-tray.webp')//1024,os.path.getsize(O+'box-lid.webp')//1024)
S=Image.new('RGB',(1000,900),(255,243,223)); S.paste(rgb,(20,20),rgb); S.paste(tray,(20,560),tray); S.save('mix2.jpg')
