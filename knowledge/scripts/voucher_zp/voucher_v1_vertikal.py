import math, os
from PIL import Image, ImageDraw, ImageFont, ImageChops, ImageFilter
FD="/System/Library/Fonts/Supplemental/"
W,H=2480,3508                       # A4 vertikal, 300 dpi
EMER=(10,66,56); EMER_D=(6,44,38); GOLD=(196,140,64); GREEN_L=(60,128,108); CREAM=(252,249,242)
RIB={"gold":((246,222,140),(203,160,60),(140,96,26)),"silver":((246,248,251),(176,184,196),(104,112,126)),"bronze":((236,184,136),(184,118,64),(112,66,28))}
def F(sz,fn="Georgia Bold.ttf",idx=0): return ImageFont.truetype(FD+fn,sz,index=idx) if not fn.endswith(".ttc") else ImageFont.truetype(FD+fn,sz,index=idx)
def spaced(d,xy,text,font,fill,sp=0,anchor="l"):
    x,y=xy; ws=[d.textlength(c,font=font) for c in text]; tot=sum(ws)+sp*(len(text)-1)
    if anchor=="m": x-=tot/2
    elif anchor=="r": x-=tot
    for c,w in zip(text,ws): d.text((x,y),c,font=font,fill=fill,anchor="ls"); x+=w+sp
    return tot
def grad_fill(base,mask,box,cols,angle=90):
    """mask (L, tam hajm) ichini 3 rangli yorug'lik gradienti bilan to'ldiradi"""
    x0,y0,x1,y1=box; w=x1-x0; h=y1-y0
    g=Image.linear_gradient("L").rotate(angle-90).resize((max(w,2),max(h,2)))
    tri=g.point(lambda v:255-abs(2*v-255))
    light=Image.new("RGB",tri.size,cols[0]); mid=Image.new("RGB",tri.size,cols[1]); dark=Image.new("RGB",tri.size,cols[2])
    a=Image.composite(light,mid,tri.point(lambda v:max(0,v-90)*2)); b=Image.composite(a,dark,tri.point(lambda v:min(255,v*2)))
    patch=Image.new("RGB",base.size); patch.paste(b,(x0,y0)); base.paste(patch,(0,0),mask)
def ring_mask(cx,cy,a,b,ia,ib,rot):
    S=2; m=Image.new("L",(W*S//2,H*S//2),0)    # yarim kenglikdagi vaqtinchalik kanvas emas: lokal yamoq ishlatamiz
    return None
def ellipse_ring(base,cx,cy,a,b,ia,ib,rot,cols):
    P=int(max(a,b)*2.4); S=2
    m=Image.new("L",(P*S,P*S),0); d=ImageDraw.Draw(m)
    c=P*S//2; d.ellipse([c-a*S,c-b*S,c+a*S,c+b*S],fill=255); d.ellipse([c-ia*S,c-ib*S,c+ia*S,c+ib*S],fill=0)
    m=m.rotate(rot,resample=Image.BICUBIC).resize((P,P),Image.LANCZOS)
    full=Image.new("L",base.size,0); full.paste(m,(int(cx-P/2),int(cy-P/2)))
    grad_fill(base,full,(int(cx-P/2),int(cy-P/2),int(cx+P/2),int(cy+P/2)),cols,angle=rot+60)
def poly_fill(base,pts,cols,angle=90):
    S=2; xs=[p[0] for p in pts]; ys=[p[1] for p in pts]; box=(int(min(xs)),int(min(ys)),int(max(xs))+1,int(max(ys))+1)
    m=Image.new("L",(W*S,H*S),0); ImageDraw.Draw(m).polygon([(x*S,y*S) for x,y in pts],fill=255); m=m.resize((W,H),Image.LANCZOS)
    grad_fill(base,m,box,cols,angle)
def bow(base,cx,cy,cols):
    d=ImageDraw.Draw(base)
    # dumlar (pastga, ikki yoqlama, V-kesim)
    poly_fill(base,[(cx-95,cy+40),(cx-10,cy+40),(cx-150,cy+470),(cx-235,cy+530),(cx-250,cy+400)],cols,100)
    poly_fill(base,[(cx+95,cy+40),(cx+10,cy+40),(cx+150,cy+470),(cx+235,cy+530),(cx+250,cy+400)],cols,80)
    # halqalar (bant loop)
    ellipse_ring(base,cx-330,cy-80,340,175,220,85,-24,cols)
    ellipse_ring(base,cx+330,cy-80,340,175,220,85,24,cols)
    ellipse_ring(base,cx-250,cy+10,250,120,150,45,-48,(cols[1],cols[0],cols[2]))
    ellipse_ring(base,cx+250,cy+10,250,120,150,45,48,(cols[1],cols[0],cols[2]))
    # tugun
    S=2; m=Image.new("L",(W*S,H*S),0); ImageDraw.Draw(m).rounded_rectangle([(cx-92)*S,(cy-110)*S,(cx+92)*S,(cy+120)*S],radius=60*S,fill=255); m=m.resize((W,H),Image.LANCZOS)
    grad_fill(base,m,(cx-92,cy-110,cx+92,cy+120),cols,0)
def star_pattern(im,box,T=150,line=(22,92,78),w=2):
    S=2; x0,y0,x1,y1=box; L=Image.new("RGBA",((x1-x0)*S,(y1-y0)*S),(0,0,0,0)); d=ImageDraw.Draw(L)
    for ty in range(-1,(y1-y0)//T+2):
        for tx in range(-1,(x1-x0)//T+2):
            cx=tx*T+T/2; cy=ty*T+T/2; R=58
            for off in (45,0):
                pts=[(cx+R*math.cos(math.radians(a+off)),cy+R*math.sin(math.radians(a+off))) for a in (0,90,180,270)]
                d.polygon([(x*S,y*S) for x,y in pts],outline=line+(255,),width=w*S)
            d.ellipse([(cx-7)*S,(cy-7)*S,(cx+7)*S,(cy+7)*S],fill=line+(255,))
    L=L.resize((x1-x0,y1-y0),Image.LANCZOS); im.paste(L,(x0,y0),L)
def seal(base,cx,cy,amount):
    S=3; R=235; box=2*R+40; L=Image.new("RGBA",(box*S,box*S),(0,0,0,0)); d=ImageDraw.Draw(L); c=box*S//2
    d.ellipse([c-R*S,c-R*S,c+R*S,c+R*S],fill=EMER+(255,)); 
    for r,wd,col in ((R-8,6,GOLD),(R-26,3,GOLD),(R-96,4,GOLD)): d.ellipse([c-r*S,c-r*S,c+r*S,c+r*S],outline=col+(255,),width=wd*S)
    for k in range(60):
        a=math.radians(k*6); x=c+math.sin(a)*(R-17)*S; y=c-math.cos(a)*(R-17)*S; d.ellipse([x-3*S,y-3*S,x+3*S,y+3*S],fill=GOLD+(255,))
    def arc(txt,r,fs,top=True):
        f=ImageFont.truetype(FD+"Arial Bold.ttf",fs*S); ws=[d.textlength(ch,font=f) for ch in txt]; tot=sum(ws)/(r*S); a=-tot/2
        for ch,w in zip(txt,ws):
            da=w/(r*S); mid=a+da/2; g=Image.new("RGBA",(int(w+fs*S),int(fs*S*1.6)),(0,0,0,0)); ImageDraw.Draw(g).text((fs*S//2,fs*S*0.15),ch,font=f,fill=(255,236,190,255))
            if top: rot=-math.degrees(mid); px=c+math.sin(mid)*r*S; py=c-math.cos(mid)*r*S
            else: rot=math.degrees(mid); px=c+math.sin(mid)*r*S; py=c+math.cos(mid)*r*S
            g=g.rotate(rot,expand=True,resample=Image.BICUBIC); L.alpha_composite(g,(int(px-g.width/2),int(py-g.height/2))); a+=da
    arc("ZAMONAVIY PEDAGOG",R-60,32,True); arc("VAUCHER",R-62,34,False)
    f1=ImageFont.truetype(FD+"Georgia Bold.ttf",70*S); f2=ImageFont.truetype(FD+"Georgia Italic.ttf",40*S)
    t=amount; w=d.textlength(t,font=f1); d.text((c-w/2,c+10*S),t,font=f1,fill=(255,255,255,255),anchor="ls")
    w=d.textlength("so‘m",font=f2); d.text((c-w/2,c+62*S),"so‘m",font=f2,fill=(255,236,190,255),anchor="ls")
    L=L.resize((box,box),Image.LANCZOS); base.paste(L,(cx-box//2,cy-box//2),L)
def make(amount,ribbon,out):
    cols=RIB[ribbon]; im=Image.new("RGB",(W,H),CREAM); d=ImageDraw.Draw(im)
    # tepa panel: zumrad, pastki chekka yoy
    panel=Image.new("L",(W*2,H*2),0); pd=ImageDraw.Draw(panel)
    pts=[(0,0),(W,0)]+[(W-x,1120+130*math.sin(math.pi*(W-x)/W)) for x in range(0,W+1,8)]
    pd.polygon([(x*2,y*2) for x,y in pts],fill=255); panel=panel.resize((W,H),Image.LANCZOS)
    pc=Image.new("RGB",(W,H),EMER); pat=Image.new("RGB",(W,1300),EMER); pat_im=pat.convert("RGB"); star_pattern(pat_im,(0,0,W,1300),150,(22,96,82),2); pc.paste(pat_im,(0,0))
    im.paste(pc,(0,0),panel)
    d=ImageDraw.Draw(im)
    # yoy bo'ylab oltin chiziq
    d.line([(x,1130+130*math.sin(math.pi*x/W)+20) for x in range(0,W+1,6)],fill=GOLD,width=8)
    # vertikal bant (orqada)
    poly_fill(im,[(W//2-118,0),(W//2+118,0),(W//2+118,1260),(W//2-118,1260)],cols,0)
    bow(im,W//2,720,cols); d=ImageDraw.Draw(im)
    # ZAMONAVIY | PEDAGOG bant ikki yonida
    ft=F(112,"Georgia Bold.ttf"); spaced(d,(W//2-190,300),"ZAMONAVIY",ft,(255,255,255),6,"r"); spaced(d,(W//2+190,300),"PEDAGOG",ft,(255,255,255),6,"l")
    # sarlavha
    spaced(d,(W//2,1640),"VAUCHER",F(330,"Georgia Bold.ttf"),EMER,28,"m")
    d.line([(520,1730),(W//2-70,1730)],fill=GOLD,width=5); d.line([(W//2+70,1730),(W-520,1730)],fill=GOLD,width=5)
    d.polygon([(W//2,1706),(W//2+34,1730),(W//2,1754),(W//2-34,1730)],fill=GOLD)
    # summa
    fa=F(470,"Georgia Bold.ttf"); ta=amount; w=d.textlength(ta,font=fa); d.text((W//2,2230),ta,font=fa,fill=EMER,anchor="ms")
    fs=ImageFont.truetype(FD+"SnellRoundhand.ttc",230,index=0); d.text((W//2,2450),"so‘mlik",font=fs,fill=GOLD,anchor="ms")
    # matn (faqat siz aytgan so'zlar)
    fi=F(66,"Georgia Italic.ttf"); 
    d.text((W//2,2650),"Zamonaviy Pedagog kursida namunali qatnashgani uchun beriladi.",font=fi,fill=EMER_D,anchor="ms")
    d.text((W//2,2750),"Kursning keyingi guruhiga, istalgan guruhiga amal qiladi.",font=fi,fill=EMER_D,anchor="ms")
    # to'ldiriladigan joylar
    fl=ImageFont.truetype("/System/Library/Fonts/Optima.ttc",58,index=0)
    d.text((220,3030),"Ism-familiya:",font=fl,fill=EMER_D,anchor="ls"); d.line([(660,3036),(1500,3036)],fill=EMER_D,width=3)
    d.text((220,3200),"Sana:",font=fl,fill=EMER_D,anchor="ls"); d.line([(380,3206),(1500,3206)],fill=EMER_D,width=3)
    seal(im,2020,3050,amount)
    # ramka
    d=ImageDraw.Draw(im); d.rectangle([48,48,W-48,H-48],outline=GOLD,width=6); d.rectangle([68,68,W-68,H-68],outline=GREEN_L,width=3)
    im.save(out+".png",optimize=True); return im
if __name__=="__main__":
    os.makedirs("out",exist_ok=True); make("300 000","gold","out/test_300")
