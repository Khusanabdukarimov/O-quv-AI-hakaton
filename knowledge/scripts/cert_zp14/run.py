import os, sys
sys.path.insert(0,".")
from build import make
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4, landscape
D=os.path.expanduser("~/Documents/Sertifikatlar_ZP14"); os.makedirs(D,exist_ok=True)
for name in ("Tojiyeva Mahina","Muxiddinova Munira","Isroilova Farzona"):
    base=name.replace(" ","_"); im=make(name,f"{D}/Sertifikat_{base}")
    jp=f"{D}/_tmp_{base}.jpg"; im.save(jp,quality=95,subsampling=0)
    w,h=landscape(A4); c=canvas.Canvas(f"{D}/Sertifikat_{base}.pdf",pagesize=(w,h)); c.setTitle(f"Sertifikat: {name}"); c.drawImage(jp,0,0,width=w,height=h); c.save(); os.remove(jp)
print(sorted(os.listdir(D)))
