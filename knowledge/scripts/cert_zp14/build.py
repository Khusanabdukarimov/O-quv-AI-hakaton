import math, os
from PIL import Image, ImageDraw, ImageFont
FD="/System/Library/Fonts/Supplemental/"
tpl=Image.open("tpl.jpg").convert("RGB"); W,H=tpl.size
EMER=(10,66,56); NAVY=(10,52,46); px=tpl.load()
# stamp blue from template
bl=[px[x,y] for y in range(1244,1690,3) for x in range(1712,2158,3) if px[x,y][2]>150 and px[x,y][0]<90 and px[x,y][1]<90]
BLUE0=tuple(sorted(c[i] for c in bl)[len(bl)//2] if False else int(sum(c[i] for c in bl)/len(bl)) for i in range(3)); BLUE=(11,24,209); print("stamp ink",BLUE)
NAMEF=ImageFont.truetype(FD+"SnellRoundhand.ttc",210,index=0)
def font(sz,style="Georgia Italic.ttf"): return ImageFont.truetype(FD+style,sz)
PAR_I=font(50,"Georgia Italic.ttf"); PAR_B=font(50,"Georgia Bold Italic.ttf")
RUN=[("Mazkur sertifikat ",0),("“Zamonaviy Pedagog”",1),(" 14-guruh dasturini muvaffaqiyatli tamomlagani uchun taqdim etiladi. Dastur davomida ishtirokchi 22 ta mashg‘ulotda o‘qituvchilik mahoratini oshirish, darsni samarali rejalashtirish hamda interaktiv va kreativ metodlardan foydalanish ko‘nikmalarini rivojlantirdi.",0)]
def layout(d,maxw):
    words=[]
    for t,b in RUN:
        parts=t.split(" ")
        for i,p in enumerate(parts):
            if p=="" : continue
            words.append((p,b,(i>0 or t.startswith(" ")) ))
    lines=[];cur=[];w=0
    for p,b,sp in words:
        f=PAR_B if b else PAR_I; ww=d.textlength(p,font=f); sw=d.textlength(" ",font=PAR_I)
        add=ww+(sw if cur else 0)
        if cur and w+add>maxw: lines.append(cur);cur=[(p,b)];w=ww
        else: cur.append((p,b));w+=add
    lines.append(cur); return lines
def stamp(img):
    S=4; R=225; box=2*R+70
    L=Image.new("RGBA",(box*S//1,box*S//1),(0,0,0,0)); d=ImageDraw.Draw(L); c=box*S//2
    def ring(r,wd): d.ellipse([c-r*S,c-r*S,c+r*S,c+r*S],outline=BLUE+(255,),width=wd*S)
    ring(R,7); ring(R-62,5)
    ring(R+14,2)                                              # tashqi nozik halqa
    for k in range(72):                                       # tashqi halqadagi nuqtalar
        ang=math.radians(k*5); rr=(R+7)*S; x=c+math.sin(ang)*rr; y=c-math.cos(ang)*rr; d.ellipse([x-2.2*S,y-2.2*S,x+2.2*S,y+2.2*S],fill=BLUE+(255,))
    ring(R-72,2)                                              # ichki ingichka halqa
    def arc(txt,r,fs,top=True,span=None):
        f=ImageFont.truetype(FD+"Arial Bold.ttf",fs*S); n=len(txt)
        ws=[d.textlength(ch,font=f) for ch in txt]; tot=sum(ws); ang_tot=tot/(r*S)   # radians
        a=-ang_tot/2
        for ch,w in zip(txt,ws):
            da=w/(r*S); mid=a+da/2
            g=Image.new("RGBA",(int(w+fs*S),int(fs*S*1.6)),(0,0,0,0)); ImageDraw.Draw(g).text((fs*S//2,fs*S*0.15),ch,font=f,fill=BLUE+(255,))
            if top:
                rot=-math.degrees(mid); px_=c+math.sin(mid)*r*S; py_=c-math.cos(mid)*r*S
            else:
                rot=math.degrees(mid); px_=c+math.sin(mid)*r*S; py_=c+math.cos(mid)*r*S
            g=g.rotate(rot,expand=True,resample=Image.BICUBIC)
            L.alpha_composite(g,(int(px_-g.width/2),int(py_-g.height/2)))
            a=a+da
    arc("ZAMONAVIY PEDAGOG",R-36,34,True)
    arc("14-GURUH",R-38,34,False)
    # stars on both sides between arcs
    def star(x,y,r):
        pts=[]
        for i in range(10):
            ang=math.radians(-90+i*36); rr=r if i%2==0 else r*0.45; pts.append((x+rr*math.cos(ang),y+rr*math.sin(ang)))
        d.polygon(pts,fill=BLUE+(255,))
    for sgn in (-1,1):
        for k,dy in enumerate((-40,0,40)):
            star(c+sgn*(R-31)*S, c+dy*S, 10*S)
    f1=ImageFont.truetype(FD+"Arial Bold.ttf",40*S)
    for t,y,f in (("“ZAMONAVIY",-40,f1),("PEDAGOG”",14,f1)):
        w=d.textlength(t,font=f); d.text((c-w/2,c+y*S-18*S),t,font=f,fill=BLUE+(255,))
    L=L.resize((box,box),Image.LANCZOS); cx,cy=1935,1440
    img.paste(L,(cx-box//2,cy-box//2),L)
GOLD=(196,140,64); GOLD_L=(70,140,118)
def retouch_header(im):
    """Yangi sarlavha: banner to'q zumradga bo'yaladi, eski naqsh o'rniga sakkiz qirrali yulduzli (girih) naqsh."""
    Y=548; S=3; T=150
    old=im.copy(); op=old.load()
    banner=old.crop((0,96,1485,441)); bp=banner.load()
    for yy in range(banner.height):                      # to'q ko'k -> zumrad, oq yozuv saqlanadi
        for xx in range(banner.width):
            r,g,b=bp[xx,yy]; t=max(0.0,min(1.0,((r+g+b)/3-38)/(255-38)))
            bp[xx,yy]=tuple(int(EMER[k]*(1-t)+255*t) for k in range(3))
    bpx=banner.load(); wx=[];wy=[]
    for yy in range(banner.height):
        for xx in range(banner.width):
            if min(bpx[xx,yy])>200: wx.append(xx); wy.append(yy)
    x0,y0,x1,y1=min(wx),min(wy),max(wx),max(wy); title=banner.crop((x0,y0,x1+1,y1+1))
    ImageDraw.Draw(banner).rectangle([x0-6,y0-6,x1+6,y1+6],fill=EMER)
    banner.paste(title,((banner.width-title.width)//2,y0))               # sarlavha banner o'rtasida
    L=Image.new("RGB",(W*S,Y*S),(254,254,254)); d=ImageDraw.Draw(L)
    import math as m
    def line(p,q,c,w): d.line([(p[0]*S,p[1]*S),(q[0]*S,q[1]*S)],fill=c,width=int(w*S))
    def poly(pts,**k): d.polygon([(x*S,y*S) for x,y in pts],**k)
    for ty in range(-1,Y//T+2):
        for tx in range(-1,W//T+2):
            cx=tx*T+T/2; cy=ty*T+T/2
            alt=((tx+ty)%2==0)
            R=58
            sq1=[(cx+R*m.cos(m.radians(a)),cy+R*m.sin(m.radians(a))) for a in (45,135,225,315)]
            sq2=[(cx+R*m.cos(m.radians(a)),cy+R*m.sin(m.radians(a))) for a in (0,90,180,270)]
            if alt: poly(sq1,fill=(248,238,216)); poly(sq2,fill=(248,238,216))
            else:   poly(sq1,fill=(226,240,234)); poly(sq2,fill=(226,240,234))
            poly(sq1,outline=GOLD,width=3*S) if False else None
            for sq in (sq1,sq2):
                for a in range(4): line(sq[a],sq[(a+1)%4],GOLD if alt else (60,128,108),3)
            d.ellipse([(cx-9)*S,(cy-9)*S,(cx+9)*S,(cy+9)*S],fill=GOLD if alt else (60,128,108))
            # tutashtiruvchi to'r chiziqlari (kataklar chegarasi) va burchak romblari
            line((cx-T/2,cy-T/2),(cx+T/2,cy-T/2),(226,198,150),2); line((cx-T/2,cy-T/2),(cx-T/2,cy+T/2),(226,198,150),2)
            rx,ry=cx-T/2,cy-T/2
            poly([(rx,ry-12),(rx+12,ry),(rx,ry+12),(rx-12,ry)],fill=GOLD)
    L=L.resize((W,Y),Image.LANCZOS)
    for y in range(Y-80,Y):                               # pastga yumshoq so'nish
        t=(y-(Y-80))/80.0; row=L.load()
        for x in range(W):
            r,g,b=row[x,y]; row[x,y]=(int(r+(255-r)*t*0.9),int(g+(255-g)*t*0.9),int(b+(255-b)*t*0.9))
    im.paste(L,(0,0)); im.paste(banner,(0,96))
    dd=ImageDraw.Draw(im)
    for x in range(40,W-30,34): dd.ellipse([x-5,Y-17,x+5,Y-7],fill=GOLD)
    return im
def decor(im):
    """Orqa fon: ingichka oltin ramka (burchak bezaklari bilan) va ism ostida bezak chizig'i."""
    S=3; L=Image.new("RGBA",(W*S,H*S),(0,0,0,0)); d=ImageDraw.Draw(L)
    m=58; top=545                                   # ramka chetga 58 px, yuqorida naqshdan keyin
    def seg(x0,y0,x1,y1,w=3,c=GOLD): d.line([(x0*S,y0*S),(x1*S,y1*S)],fill=c+(255,),width=w*S)
    seg(m,top,W-m,top); seg(m,H-m,W-m,H-m); seg(m,top,m,H-m); seg(W-m,top,W-m,H-m)          # tashqi ramka
    i2=m+16; seg(i2,top+16,W-i2,top+16,2,GOLD_L); seg(i2,H-i2,W-i2,H-i2,2,GOLD_L); seg(i2,top+16,i2,H-i2,2,GOLD_L); seg(W-i2,top+16,W-i2,H-i2,2,GOLD_L)  # ichki ramka
    for (cx,cy,sx,sy) in ((m,top,1,1),(W-m,top,-1,1),(m,H-m,1,-1),(W-m,H-m,-1,-1)):             # burchak bezagi
        d.polygon([((cx+sx*0)*S,(cy+sy*0)*S),((cx+sx*34)*S,(cy+sy*0)*S),((cx+sx*0)*S,(cy+sy*34)*S)],fill=GOLD+(255,))
        d.ellipse([(cx+sx*46-6)*S,(cy+sy*14-6)*S,(cx+sx*46+6)*S,(cy+sy*14+6)*S],fill=GOLD+(255,))
        d.ellipse([(cx+sx*14-6)*S,(cy+sy*46-6)*S,(cx+sx*14+6)*S,(cy+sy*46+6)*S],fill=GOLD+(255,))
    # ism chizig'i ostida kichik bezak: chiziq + o'rtada romb
    cx,cy=1042,852
    seg(177,cy,cx-30,cy,2,GOLD); seg(cx+30,cy,1907,cy,2,GOLD)
    d.polygon([(cx*S,(cy-14)*S),((cx+22)*S,cy*S),(cx*S,(cy+14)*S),((cx-22)*S,cy*S)],fill=GOLD+(255,))
    L=L.resize((W,H),Image.LANCZOS); base=im.convert("RGBA"); base.alpha_composite(L); return base.convert("RGB")
def recolor_ink(im,box):
    """To'q ko'k matn (ism, chiziq) -> yashil; ko'k imzolar (b-r katta) saqlanadi."""
    px=im.load(); x0,y0,x1,y1=box
    for y in range(y0,y1):
        for x in range(x0,x1):
            r,g,b=px[x,y]
            if b-r<=55 and (r+g+b)<740:
                t=max(0.0,min(1.0,((r+g+b)/3-38)/(255-38)))
                px[x,y]=tuple(int(NAVY[k]*(1-t)+255*t) for k in range(3))
def make(name,out):
    im=decor(retouch_header(tpl.copy())); recolor_ink(im,(140,1300,1560,1640)); d=ImageDraw.Draw(im)
    d.rectangle([130,640,2000,846],fill=(254,254,254))      # old name incl. descenders (bezak ostida qoladi)
    d.rectangle([177,815,1907,816],fill=NAVY)                # underline redrawn
    d.rectangle([120,915,2430,1195],fill=(254,254,254))      # old paragraph
    d.rectangle([1690,1222,2190,1700],fill=(254,254,254))    # old stamp
    # name
    def runs_of(nm):
        """ [(matn, 'S'|'Q', gapdan keyin)] : 'Q' Savoye LET shriftida (Snell'da Q '2' ga o'xshaydi), 'ji' orasida oraliq."""
        out=[]; buf=""
        def flush():
            nonlocal buf
            rest=buf
            while "ji" in rest:
                k=rest.index("ji")+1; out.append([rest[:k],"S",20]); rest=rest[k:]
            if rest: out.append([rest,"S",0])
            buf=""
        for ch in nm:
            if ch=="Q": flush(); out.append(["Q","Q",0])
            else: buf+=ch
        flush(); return out
    def fonts_for(sz):
        ref=ImageFont.truetype(FD+"SnellRoundhand.ttc",sz,index=0); sv=ImageFont.truetype(FD+"Savoye LET.ttc",int(sz*1.18),index=0)
        return ref,sv
    sz=210
    while True:
        fS,fQ=fonts_for(sz); R=runs_of(name)
        tot=sum(d.textlength(t,font=(fQ if k=="Q" else fS))+g for t,k,g in R)
        if tot<=1650 or sz<=80: break
        sz-=6
    x=160
    for t,k,g in R:
        ff=fQ if k=="Q" else fS
        d.text((x,790),t,font=ff,fill=NAVY,anchor="ls"); x+=d.textlength(t,font=ff)+g
    # paragraph
    lines=layout(d,2200); y=930; sp=d.textlength(" ",font=PAR_I)
    for ln in lines:
        x=152
        for i,(p,b) in enumerate(ln):
            ff=PAR_B if b else PAR_I; d.text((x,y),p,font=ff,fill=NAVY); x+=d.textlength(p,font=ff)+sp
        y+=72
    OPT=ImageFont.truetype("/System/Library/Fonts/Optima.ttc",38,index=0)
    d.rectangle([195,1308,420,1362],fill=(254,254,254)); d.rectangle([960,1312,1330,1366],fill=(254,254,254))   # ikkala yorliq bir xil shriftda
    d.text((210,1347),"Mentorlar:",font=OPT,fill=NAVY,anchor="ls")
    d.text((975,1347),"Modul ustozlari:",font=OPT,fill=NAVY,anchor="ls")
    stamp(im)
    im.save(out+".png",optimize=True)
    return im
if __name__=="__main__":
    os.makedirs("out",exist_ok=True)
    im=make("Tojiyeva Mahina","out/test"); print(len(layout(ImageDraw.Draw(tpl.copy()),2200)),"lines")
