from PIL import Image
A="/Users/chandra/StockMotion/motions/"
s=Image.new("RGB",(1700,1080));c=Image.open(A+"akaru-projects/assets/at-sauces.webp").convert("RGB")
l=Image.open(A+"scribble-path/assets/liner.webp").convert("RGB").resize((1680,3388));k=Image.open(A+"scribble-path/assets/ketchup.webp");l.paste(k,(0,0),k)
s.paste(l.crop((0,80,850,1160)),(0,0));s.paste(l.crop((830,80,1680,605)),(850,0));s.paste(c.crop((0,0,850,525)),(850,540));s.save("/private/tmp/claude-501/s/476582661314/scratchpad/qa/a5/src.jpg",quality=90)
