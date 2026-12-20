import math, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter
FD="/System/Library/Fonts/Supplemental/"
W,H=2250,1065                       # 190 x 90 mm @ ~300 dpi (namuna kabi 2:1)
EMER=(10,66,56); EMER_D=(6,44,38); GOLD=(196,140,64); GREEN_L=(60,128,108); CREAM=(252,249,242)
RIB={"gold":((255,238,170),(214,168,64),(120,80,18)),"silver":((255,255,255),(184,192,205),(96,104,118)),"bronze":((246,200,152),(190,122,66),(100,56,22)),"ruby":((255,176,182),(206,32,66),(92,8,30))}
def F(sz,fn="Georgia Bold.ttf"): return ImageFont.truetype(FD+fn,sz)
def spaced(d,xy,text,font,fill,sp=0,anchor="l"):
    x,y=xy; ws=[d.textlength(c,font=font) for c in text]; tot=sum(ws)+sp*(len(text)-1)
    if anchor=="m": x-=tot/2
    elif anchor=="r": x-=tot
    for c,w in zip(text,ws): d.text((x,y),c,font=font,fill=fill,anchor="ls"); x+=w+sp
    return tot
def wrap(d,t,font,mw):
    out=[];cur=""
    for w in t.split():
        x=(cur+" "+w).strip()
        if d.textlength(x,font=font)<=mw: cur=x
        else: out.append(cur);cur=w
    if cur: out.append(cur)
    return out
# ---------- lenta: RGBA qatlamda, qirra, yorug'lik, soya ----------
def sat(base,mask,box,cols,angle):
    """3 to'xtamli atlas gradienti + qorong'i qirra"""
    x0,y0,x1,y1=box; w=max(x1-x0,2); h=max(y1-y0,2)
    edge=mask.filter(ImageFilter.MaxFilter(9)); dark=Image.new("RGB",base.size,tuple(int(c*0.55) for c in cols[2]))
    base.paste(dark,(0,0),edge)
    g=Image.linear_gradient("L").rotate(angle-90).resize((w,h)); tri=g.point(lambda v:255-abs(2*v-255))
    a=Image.composite(Image.new("RGB",(w,h),cols[0]),Image.new("RGB",(w,h),cols[1]),tri.point(lambda v:max(0,v-110)*3))
    b=Image.composite(a,Image.new("RGB",(w,h),cols[2]),tri.point(lambda v:min(255,int(v*1.6))))
    patch=Image.new("RGB",base.size); patch.paste(b,(x0,y0)); base.paste(patch,(0,0),mask)
def mpoly(pts,S=2):
    m=Image.new("L",(W*S,H*S),0); ImageDraw.Draw(m).polygon([(x*S,y*S) for x,y in pts],fill=255); return m.resize((W,H),Image.LANCZOS)
def poly(base,pts,cols,angle):
    xs=[p[0] for p in pts]; ys=[p[1] for p in pts]; sat(base,mpoly(pts),(int(min(xs)),int(min(ys)),int(max(xs))+1,int(max(ys))+1),cols,angle)
def ring(base,cx,cy,a,b,ia,ib,rot,cols,hl=True):
    P=int(max(a,b)*2.4); S=2; c=P*S//2
    m=Image.new("L",(P*S,P*S),0); d=ImageDraw.Draw(m); d.ellipse([c-a*S,c-b*S,c+a*S,c+b*S],fill=255); d.ellipse([c-ia*S,c-ib*S,c+ia*S,c+ib*S],fill=0)
    m=m.rotate(rot,resample=Image.BICUBIC).resize((P,P),Image.LANCZOS)
    full=Image.new("L",base.size,0); full.paste(m,(int(cx-P/2),int(cy-P/2)))
    sat(base,full,(int(cx-P/2),int(cy-P/2),int(cx+P/2),int(cy+P/2)),cols,rot+70)
    if hl:   # yorug'lik chizig'i (ustki qirra bo'ylab) va ichki soya
        h=Image.new("L",(P*S,P*S),0); hd=ImageDraw.Draw(h)
        hd.arc([c-(a-26)*S,c-(b-22)*S,c+(a-26)*S,c+(b-22)*S],200,285,fill=170,width=11*S)
        hd.arc([c-(ia+18)*S,c-(ib+16)*S,c+(ia+18)*S,c+(ib+16)*S],20,110,fill=110,width=7*S)
        h=h.rotate(rot,resample=Image.BICUBIC).resize((P,P),Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.5))
        fh=Image.new("L",base.size,0); fh.paste(h,(int(cx-P/2),int(cy-P/2))); base.paste(Image.new("RGB",base.size,(255,255,255)),(0,0),fh)
def sparkle(im,x,y,r,a=220):
    L=Image.new("RGBA",im.size,(0,0,0,0)); d=ImageDraw.Draw(L)
    d.polygon([(x,y-r),(x+r*0.16,y-r*0.16),(x+r,y),(x+r*0.16,y+r*0.16),(x,y+r),(x-r*0.16,y+r*0.16),(x-r,y),(x-r*0.16,y-r*0.16)],fill=(255,255,255,a)); im.alpha_composite(L)
def ribbon_bow(im,cx,cy,cols):
    layer=Image.new("RGB",im.size,(0,0,0)); alpha=Image.new("L",im.size,0)
    # 1) vertikal lenta
    poly(layer,[(cx-80,0),(cx+80,0),(cx+80,H),(cx-80,H)],cols,0)
    # lenta chetida tikuv chizig'i
    ld=ImageDraw.Draw(layer)
    for off in (-62,62): 
        for y in range(0,H,22): ld.line([(cx+off,y),(cx+off,y+11)],fill=tuple(int(c*0.7) for c in cols[2]),width=3)
    # yorug'lik tasmasi
    hl=Image.new("L",im.size,0); ImageDraw.Draw(hl).rectangle([cx-32,0,cx-12,H],fill=120); hl=hl.filter(ImageFilter.GaussianBlur(7)); layer.paste(Image.new("RGB",im.size,(255,255,255)),(0,0),hl)
    # 2) dumlar
    k=0.74
    P_=lambda sx,sy:(cx+sx*k,cy+sy*k)
    poly(layer,[P_(-82,40),P_(-6,40),P_(-120,330),P_(-190,410),P_(-200,280)],cols,105)
    poly(layer,[P_(82,40),P_(6,40),P_(120,330),P_(190,410),P_(200,280)],cols,75)
    # 3) halqalar
    ring(layer,cx-215*k,cy-62*k,235*k,122*k,148*k,56*k,-22,cols); ring(layer,cx+215*k,cy-62*k,235*k,122*k,148*k,56*k,22,cols)
    ring(layer,cx-165*k,cy+6*k,170*k,84*k,100*k,30*k,-46,(cols[1],cols[0],cols[2])); ring(layer,cx+165*k,cy+6*k,170*k,84*k,100*k,30*k,46,(cols[1],cols[0],cols[2]))
    # 4) tugun
    S=2; m=Image.new("L",(W*S,H*S),0); ImageDraw.Draw(m).rounded_rectangle([(cx-52)*S,(cy-70)*S,(cx+52)*S,(cy+74)*S],radius=34*S,fill=255); m=m.resize((W,H),Image.LANCZOS)
    sat(layer,m,(cx-52,cy-70,cx+52,cy+74),cols,0)
    kh=Image.new("L",im.size,0); ImageDraw.Draw(kh).ellipse([cx-34,cy-58,cx-6,cy-14],fill=150); kh=kh.filter(ImageFilter.GaussianBlur(8)); layer.paste(Image.new("RGB",im.size,(255,255,255)),(0,0),kh)
    # alfa: lenta qayerda bo'lsa (qora fon emas); soyani hosil qilamiz
    # soya (bantning orqasida)
    sh=Image.new("L",im.size,0); sd=ImageDraw.Draw(sh)
    sd.rectangle([cx-80,0,cx+80,H],fill=255)
    sd.ellipse([cx-340,cy-150,cx+340,cy+100],fill=255); sd.polygon([(cx-150,cy+30),(cx-140,cy+310),(cx+140,cy+310),(cx+150,cy+30)],fill=255)
    sh=sh.filter(ImageFilter.GaussianBlur(14)); shd=Image.new("RGB",im.size,(0,0,0)); sh2=Image.new("L",im.size,0); sh2.paste(sh.point(lambda v:int(v*0.35)),(12,16))
    im.paste(shd,(0,0),sh2)
    # lentani qo'yamiz: faqat panel/ lenta maskasi ichida
    full=Image.new("L",im.size,0); fd=ImageDraw.Draw(full)
    fd.rectangle([cx-83,0,cx+83,H],fill=255); fd.ellipse([cx-345,cy-155,cx+345,cy+105],fill=255); fd.polygon([(cx-155,cy+25),(cx-145,cy+315),(cx+145,cy+315),(cx+155,cy+25)],fill=255)
    # halqa/dum tashqarisidagi (qora) piksellarni ajratish: qora (0,0,0) = bo'sh
    gray=layer.convert("L").point(lambda v:255 if v>8 else 0)
    im.paste(layer,(0,0),ImageChops_multiply(full,gray))
    for (x,y,r) in ((cx-330,cy-180,26),(cx+300,cy-150,20),(cx+120,cy+210,18),(cx-120,cy-210,16)):
        pass
def ImageChops_multiply(a,b):
    from PIL import ImageChops; return ImageChops.multiply(a,b)
def star_pattern(im,box,T=120,line=(22,96,82),w=2):
    S=2; x0,y0,x1,y1=box; L=Image.new("RGBA",((x1-x0)*S,(y1-y0)*S),(0,0,0,0)); d=ImageDraw.Draw(L)
    for ty in range(-1,(y1-y0)//T+2):
        for tx in range(-1,(x1-x0)//T+2):
            cx=tx*T+T/2; cy=ty*T+T/2; R=46
            for off in (45,0):
                pts=[(cx+R*math.cos(math.radians(a+off)),cy+R*math.sin(math.radians(a+off))) for a in (0,90,180,270)]
                d.polygon([(x*S,y*S) for x,y in pts],outline=line+(255,),width=w*S)
            d.ellipse([(cx-6)*S,(cy-6)*S,(cx+6)*S,(cy+6)*S],fill=line+(255,))
    L=L.resize((x1-x0,y1-y0),Image.LANCZOS); im.paste(L,(x0,y0),L)
def seal(base,cx,cy,amount):
    S=3; R=140; box=2*R+30; L=Image.new("RGBA",(box*S,box*S),(0,0,0,0)); d=ImageDraw.Draw(L); c=box*S//2
    d.ellipse([c-R*S,c-R*S,c+R*S,c+R*S],fill=EMER+(255,))
    for r,wd in ((R-6,5),(R-18,2),(R-58,3)): d.ellipse([c-r*S,c-r*S,c+r*S,c+r*S],outline=GOLD+(255,),width=wd*S)
    for k in range(48):
        a=math.radians(k*7.5); x=c+math.sin(a)*(R-12)*S; y=c-math.cos(a)*(R-12)*S; d.ellipse([x-2*S,y-2*S,x+2*S,y+2*S],fill=GOLD+(255,))
    def arc(txt,r,fs,top=True):
        f=ImageFont.truetype(FD+"Arial Bold.ttf",fs*S); ws=[d.textlength(ch,font=f) for ch in txt]; tot=sum(ws)/(r*S); a=-tot/2
        for ch,w in zip(txt,ws):
            da=w/(r*S); mid=a+da/2; g=Image.new("RGBA",(int(w+fs*S),int(fs*S*1.6)),(0,0,0,0)); ImageDraw.Draw(g).text((fs*S//2,fs*S*0.15),ch,font=f,fill=(255,236,190,255))
            if top: rot=-math.degrees(mid); px=c+math.sin(mid)*r*S; py=c-math.cos(mid)*r*S
            else: rot=math.degrees(mid); px=c+math.sin(mid)*r*S; py=c+math.cos(mid)*r*S
            g=g.rotate(rot,expand=True,resample=Image.BICUBIC); L.alpha_composite(g,(int(px-g.width/2),int(py-g.height/2))); a+=da
    arc("ZAMONAVIY PEDAGOG",R-36,20,True); arc("VAUCHER",R-38,21,False)
    f1=ImageFont.truetype(FD+"Georgia Bold.ttf",40*S); w=d.textlength(amount,font=f1); d.text((c-w/2,c+14*S),amount,font=f1,fill=(255,255,255,255),anchor="ls")
    f2=ImageFont.truetype(FD+"Georgia Italic.ttf",24*S); w=d.textlength("so‘m",font=f2); d.text((c-w/2,c+46*S),"so‘m",font=f2,fill=(255,236,190,255),anchor="ls")
    L=L.resize((box,box),Image.LANCZOS); base.paste(L,(cx-box//2,cy-box//2),L)
def make(amount,ribbon,out):
    cols=RIB[ribbon]; im=Image.new("RGB",(W,H),CREAM)
    # chap panel (egri o'ng chekka)
    S=2; pm=Image.new("L",(W*S,H*S),0); pts=[(0,0)]+[(640+120*math.sin(math.pi*y/H),y) for y in range(0,H+1,4)]+[(0,H)]
    ImageDraw.Draw(pm).polygon([(x*S,y*S) for x,y in pts],fill=255); pm=pm.resize((W,H),Image.LANCZOS)
    pc=Image.new("RGB",(W,H),EMER); pi=pc.copy(); star_pattern(pi,(0,0,860,H)); pc.paste(pi,(0,0)); im.paste(pc,(0,0),pm)
    d=ImageDraw.Draw(im); d.line([(640+120*math.sin(math.pi*y/H)+8,y) for y in range(0,H+1,4)],fill=GOLD,width=6)
    # lenta va bant
    im=im.convert("RGB"); ribbon_bow(im,350,H//2-20,cols); im=im.convert("RGBA")
    for (x,y,r) in ((130,190,30),(540,260,22),(230,880,26),(500,800,18)): sparkle(im,x,y,r)
    im=im.convert("RGB"); d=ImageDraw.Draw(im)
    # o'ng qism
    spaced(d,(1340,150),"ZAMONAVIY PEDAGOG",F(58),EMER,10,"m")
    spaced(d,(1340,420),"VAUCHER",F(180),EMER,14,"m")
    d.line([(900,490),(1280,490)],fill=GOLD,width=4); d.line([(1400,490),(1780,490)],fill=GOLD,width=4); d.polygon([(1340,472),(1362,490),(1340,508),(1318,490)],fill=GOLD)
    d.text((1090,720),amount,font=F(150),fill=EMER,anchor="ms")
    d.text((1090,830),"so‘mlik",font=ImageFont.truetype(FD+"SnellRoundhand.ttc",110,index=0),fill=GOLD,anchor="ms")
    d.line([(1450,590),(1450,820)],fill=GOLD,width=3)
    fi=F(40,"Georgia Italic.ttf"); y=640
    for ln in wrap(d,"Zamonaviy Pedagog kursida namunali qatnashgani uchun beriladi.",fi,680)+[""]+wrap(d,"Kursning keyingi guruhiga, istalgan guruhiga amal qiladi.",fi,680):
        if ln: d.text((1490,y),ln,font=fi,fill=EMER_D,anchor="ls"); y+=54
        else: y+=16
    fl=ImageFont.truetype("/System/Library/Fonts/Optima.ttc",36,index=0)
    d.text((880,960),"Ism-familiya:",font=fl,fill=EMER_D,anchor="ls"); d.line([(1140,964),(1680,964)],fill=EMER_D,width=2)
    d.text((1740,960),"Sana:",font=fl,fill=EMER_D,anchor="ls"); d.line([(1840,964),(2170,964)],fill=EMER_D,width=2)
    seal(im,2050,235,amount)
    d=ImageDraw.Draw(im); d.rectangle([12,12,W-12,H-12],outline=GOLD,width=5); d.rectangle([26,26,W-26,H-26],outline=GREEN_L,width=2)
    im.save(out+".png",optimize=True); return im
if __name__=="__main__":
    os.makedirs("out",exist_ok=True); make("300 000","gold","out/t2_300")
