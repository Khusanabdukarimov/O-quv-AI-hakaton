import os, sys, re
sys.path.insert(0,".")
from build import make, NAMEF, FD
from PIL import ImageDraw
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4, landscape
D=os.path.expanduser("~/Documents/Sertifikatlar_ZP14"); os.makedirs(D,exist_ok=True)
names=[l.strip() for l in open("names.txt",encoding="utf-8") if l.strip()]
def fname(n):
    n=n.replace("ʻ","").replace("‘","").replace("’","").replace("'","")
    return "Sertifikat_"+re.sub(r"[^A-Za-z0-9]+","_",n).strip("_")
done=[]
for i,name in enumerate(names,1):
    base=fname(name); im=make(name,f"{D}/{base}")
    jp=f"{D}/_tmp.jpg"; im.save(jp,quality=92,subsampling=0)
    w,h=landscape(A4); c=canvas.Canvas(f"{D}/{base}.pdf",pagesize=(w,h)); c.setTitle(f"Sertifikat: {name}"); c.drawImage(jp,0,0,width=w,height=h); c.save(); os.remove(jp)
    done.append((i,name,base)); print(i,name,"->",base,flush=True)
open("done.txt","w",encoding="utf-8").write("\n".join(f"{i}|{n}|{b}" for i,n,b in done))
