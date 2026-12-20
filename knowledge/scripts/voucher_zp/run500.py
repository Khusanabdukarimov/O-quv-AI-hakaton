import os, sys
sys.path.insert(0,".")
from voucher2 import make
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from PIL import Image, ImageDraw
D=os.path.expanduser("~/Documents/Vaucherlar_ZP"); VW,VH=190*mm,90*mm; GAP=10*mm
amt,rib,tag="500 000","ruby","500000"
im=make(amt,rib,f"{D}/Vaucher_{tag}_1ta"); jp=f"{D}/_t.jpg"; im.save(jp,quality=94,subsampling=0)
w,h=A4; c=canvas.Canvas(f"{D}/Vaucher_{tag}_A4_3ta.pdf",pagesize=A4); c.setTitle(f"Zamonaviy Pedagog vaucheri {amt} so'm (A4, 3 ta)")
total=3*VH+2*GAP; y0=(h-total)/2; x0=(w-VW)/2
for i in range(3): c.drawImage(jp,x0,y0+(2-i)*(VH+GAP),width=VW,height=VH)
c.setStrokeColorRGB(.6,.6,.6); c.setDash(4,4); c.setLineWidth(.5)
for i in (1,2): yy=y0+(3-i)*(VH+GAP)-GAP/2; c.line(8*mm,yy,w-8*mm,yy)
c.save(); os.remove(jp)
PW,PH=2480,3508; sheet=Image.new("RGB",(PW,PH),(255,255,255)); vw=int(VW/72*300); vh=int(VH/72*300); gp=int(GAP/72*300)
v=im.resize((vw,vh),Image.LANCZOS); ty=(PH-(3*vh+2*gp))//2; tx=(PW-vw)//2
for i in range(3): sheet.paste(v,(tx,ty+i*(vh+gp)))
d=ImageDraw.Draw(sheet)
for i in (1,2):
    yy=ty+i*vh+(i-1)*gp+gp//2
    for x in range(60,PW-60,36): d.line([(x,yy),(x+18,yy)],fill=(160,160,160),width=2)
sheet.save(f"{D}/Vaucher_{tag}_A4_3ta.png",optimize=True)
print("ok",os.path.getsize(f"{D}/Vaucher_{tag}_A4_3ta.pdf")//1024,"KB pdf")
import pypdfium2 as P
P.PdfDocument(f"{D}/Vaucher_{tag}_A4_3ta.pdf")[0].render(scale=0.7).to_pil().convert("RGB").save("out/chk500_a4.png")
Image.open(f"{D}/Vaucher_{tag}_1ta.png").resize((1125,532)).save("out/chk500_1.png")
