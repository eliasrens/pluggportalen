# Samma utsnitt ur flera bilder bredvid varandra. python3 jamfor.py ut.webp <skala> x0,y0,x1,y1 bild bild …
import sys
from PIL import Image, ImageDraw
ut,skala,box,*filer=sys.argv[1:]; skala=int(skala); b=tuple(map(int,box.split(',')))
d=[Image.open(f).convert('RGB').crop(b).resize(((b[2]-b[0])*skala,(b[3]-b[1])*skala),0) for f in filer]
w=sum(i.width+6 for i in d); u=Image.new('RGB',(w,d[0].height),'white'); x=0
for i in d: u.paste(i,(x,0)); x+=i.width+6
u.save(ut,lossless=True) if ut.endswith('.webp') else u.save(ut)
