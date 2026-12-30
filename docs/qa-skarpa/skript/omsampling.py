# Omsamplingsspår: en linjärt förstorad bild har en andraderivata vars styrka svänger med faktorn som frekvens.
# Toppen ligger vid 1 minus skalan (0,435 = ritad i 0,565). python3 omsampling.py <bild> x0,y0,x1,y1, helst utan HTML-text
import sys,math,cmath
from PIL import Image
def spektrum(im,box,lodratt):
    im=im.crop(box).convert('RGB')
    if lodratt: im=im.transpose(Image.TRANSPOSE)
    w,h=im.size; g=im.split()[1].tobytes(); r=im.split()[0].tobytes()
    v=[0.0]*(w-2)
    for y in range(h):
        o=y*w
        for ch in (g,r):
            row=ch[o:o+w]
            for x in range(w-2):
                d=abs(row[x]-2*row[x+1]+row[x+2])
                v[x]+=min(d,40)
    # ta bort det långsamma
    n=len(v); k=8
    v=[v[i]-sum(v[max(0,i-k):i+k+1])/len(v[max(0,i-k):i+k+1]) for i in range(n)]
    N=1000; out=[]
    for q in range(100,501):
        f=q/N; out.append((abs(sum(v[i]*(0.5-0.5*math.cos(2*math.pi*i/n))*cmath.exp(-2j*math.pi*f*i) for i in range(n))),f))
    med=sorted(a for a,_ in out)[len(out)//2]
    topp=[]
    for a,f in sorted(out,reverse=True):
        if all(abs(f-g)>0.006 for _,g in topp): topp.append((a/med,f))
        if len(topp)==5: break
    return [(round(a,1),f) for a,f in topp]
im=Image.open(sys.argv[1]); box=tuple(map(int,sys.argv[2].split(',')))
print('bredd',spektrum(im,box,False)); print('hojd ',spektrum(im,box,True))
