import math, os
import voucher2 as V
from voucher2 import *
from PIL import Image, ImageDraw, ImageFont, ImageFilter
NAVY=(20,29,74); NAVY_L=(40,56,118); NAVY_D=(14,20,54); GOLD=(201,158,76); CREAM=(251,249,243)
V.EMER=NAVY; V.GOLD=GOLD                       # muhr va naqsh shu ranglarni ishlatadi
def flower(d,cx,cy,r,col):
    for k in range(8):
        a=math.radians(k*45); px=cx+math.cos(a)*r*0.55; py=cy+math.sin(a)*r*0.55
        d.ellipse([px-r*0.34,py-r*0.34,px+r*0.34,py+r*0.34],outline=col,width=3)
    d.ellipse([cx-r*0.22,cy-r*0.22,cx+r*0.22,cy+r*0.22],fill=col)
def make3(amount,ribbon,out):
    cols=RIB[ribbon]; im=Image.new("RGB",(W,H),CREAM); S=2
    pm=Image.new("L",(W*S,H*S),0); pts=[(0,0)]+[(640+120*math.sin(math.pi*y/H),y) for y in range(0,H+1,4)]+[(0,H)]
    ImageDraw.Draw(pm).polygon([(x*S,y*S) for x,y in pts],fill=255); pm=pm.resize((W,H),Image.LANCZOS)
    pc=Image.new("RGB",(W,H),NAVY); pi=pc.copy(); V.star_pattern(pi,(0,0,860,H),120,NAVY_L,2); pc.paste(pi,(0,0)); im.paste(pc,(0,0),pm)
    d=ImageDraw.Draw(im); d.line([(640+120*math.sin(math.pi*y/H)+8,y) for y in range(0,H+1,4)],fill=GOLD,width=6)
    V.ribbon_bow(im,350,H//2-20,cols); im=im.convert("RGBA")
    for (x,y,r) in ((130,190,30),(540,260,22),(230,880,26),(500,800,18)): V.sparkle(im,x,y,r)
    im=im.convert("RGB"); d=ImageDraw.Draw(im); cx=1400
    # brend
    flower(d,cx,92,34,GOLD); V.spaced(d,(cx,185),"ZAMONAVIY PEDAGOG",F(50),NAVY,12,"m")
    # sarlavha: SOVG‘A + qo'lyozma Vaucher
    V.spaced(d,(cx,375),"SOVG‘A",F(180),NAVY,26,"m")
    sf=ImageFont.truetype(FD+"SnellRoundhand.ttc",220,index=0); d.text((cx+60,500),"Vaucher",font=sf,fill=GOLD,anchor="ms")
    # ajratgich
    d.line([(cx-420,560),(cx-40,560)],fill=GOLD,width=3); d.line([(cx+40,560),(cx+420,560)],fill=GOLD,width=3); d.polygon([(cx,546),(cx+14,560),(cx,574),(cx-14,560)],fill=GOLD)
    # pul mukofoti
    V.spaced(d,(cx,625),"PUL MUKOFOTI",ImageFont.truetype("/System/Library/Fonts/Optima.ttc",36,index=1),NAVY_L,10,"m")
    fa=F(170); f2=ImageFont.truetype(FD+"Georgia Italic.ttf",78)
    wa=d.textlength(amount,font=fa); ws=d.textlength("so‘m",font=f2); x0=cx-(wa+30+ws)/2
    d.text((x0,790),amount,font=fa,fill=NAVY,anchor="ls"); d.text((x0+wa+30,790),"so‘m",font=f2,fill=GOLD,anchor="ls")
    fi=F(38,"Georgia Italic.ttf"); y=875
    for ln in wrap(d,"Zamonaviy Pedagog kursini muvaffaqiyatli tamomlagani va namunaviy o‘qishlari uchun taqdim etiladi.",fi,1280): d.text((cx,y),ln,font=fi,fill=NAVY_D,anchor="ms"); y+=50
    fl=ImageFont.truetype("/System/Library/Fonts/Optima.ttc",34,index=0)
    d.text((880,1008),"Ism-familiya:",font=fl,fill=NAVY_D,anchor="ls"); d.line([(1130,1012),(1680,1012)],fill=NAVY_D,width=2)
    d.text((1740,1008),"Sana:",font=fl,fill=NAVY_D,anchor="ls"); d.line([(1840,1012),(2170,1012)],fill=NAVY_D,width=2)
    V.seal(im,2060,215,amount)
    d=ImageDraw.Draw(im); d.rectangle([12,12,W-12,H-12],outline=GOLD,width=5); d.rectangle([26,26,W-26,H-26],outline=NAVY_L,width=2)
    im.save(out+".png",optimize=True); return im
if __name__=="__main__":
    os.makedirs("out",exist_ok=True); make3("300 000","gold","out/t3_300")
