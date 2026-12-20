import os, sys
sys.path.insert(0,".")
from voucher import make
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
D=os.path.expanduser("~/Documents/Vaucherlar_ZP"); os.makedirs(D,exist_ok=True)
for amt,rib,fn in (("300 000","gold","Vaucher_300000"),("200 000","silver","Vaucher_200000"),("100 000","bronze","Vaucher_100000")):
    im=make(amt,rib,f"{D}/{fn}"); jp=f"{D}/_t.jpg"; im.save(jp,quality=94,subsampling=0)
    w,h=A4; c=canvas.Canvas(f"{D}/{fn}.pdf",pagesize=A4); c.setTitle(f"Zamonaviy Pedagog vaucheri {amt} so'm"); c.drawImage(jp,0,0,width=w,height=h); c.save(); os.remove(jp)
    print(fn,os.path.getsize(f"{D}/{fn}.png")//1024,"KB png",os.path.getsize(f"{D}/{fn}.pdf")//1024,"KB pdf")
