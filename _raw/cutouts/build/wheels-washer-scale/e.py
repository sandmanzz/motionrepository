from PIL import Image
W=Image.new('RGB',(1440,1430))
for i,n in enumerate(['e-clean','e-win','e-scr']): W.paste(Image.open(n+'.jpg').resize((1080,471)),(0,i*480))
for i in (0,1): c=Image.open(f'chip{i}.png').resize((272,272)); W.paste(c,(1110,i*300),c)
W.save('e.jpg')
