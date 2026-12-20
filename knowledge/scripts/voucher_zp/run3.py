import os, sys, shutil
sys.path.insert(0,".")
from voucher3 import make3
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from PIL import Image, ImageDraw
D=os.path.expanduser("~/Documents/Vaucherlar_ZP"); old=f"{D}/oldingi_zumrad_variant"; os.makedirs(old,exist_ok=True)
for f in os.listdir(D):
    if f.startswith("Vaucher_") and os.path.isfile(f"{D}/{f}"): shutil.move(f"{D}/{f}",f"{old}/{f}")
VW,VH=190*mm,90*mm; GAP=10*mm
for amt,rib,tag in (("300 000","gold","300000"),("200 000","silver","200000"),("100 000","bronze","100000"),("500 000","ruby","500000")):
    im=make3(amt,rib,f"{D}/Vaucher_{tag}_1ta"); jp=f"{D}/_t.jpg"; im.save(jp,quality=94,subsampling=0)
    w,h=A4; c=canvas.Canvas(f"{D}/Vaucher_{tag}_A4_3ta.pdf",pagesize=A4); c.setTitle(f"Zamonaviy Pedagog sovg'a vaucheri {amt} so'm (A4, 3 ta)")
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
    print(tag,os.path.getsize(f"{D}/Vaucher_{tag}_1ta.png")//1024,"KB 1ta |",os.path.getsize(f"{D}/Vaucher_{tag}_A4_3ta.pdf")//1024,"KB pdf |",os.path.getsize(f"{D}/Vaucher_{tag}_A4_3ta.png")//1024,"KB a4 png")
import pypdfium2 as P
ims=[]
for tag in ("300000","200000","100000","500000"):
    pdf=P.PdfDocument(f"{D}/Vaucher_{tag}_A4_3ta.pdf"); assert len(pdf)==1
    ims.append(pdf[0].render(scale=0.6).to_pil().convert("RGB"))
w,h=ims[0].size; sh=Image.new("RGB",(w*4+60,h),(200,200,200))
for i,x in enumerate(ims): sh.paste(x,(i*(w+20),0))
sh.save("out/sheet_a4_v3.png"); print(sh.size)
