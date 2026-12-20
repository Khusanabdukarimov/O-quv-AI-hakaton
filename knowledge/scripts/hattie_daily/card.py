"""Kunlik rasm (infografika): python3 card.py spec.json out.png. Spec: kicker,title,idea,facts[[big,label]],bars[{label,d,page}],points[],terms[{t,m}],footer"""
import json, sys, os
from PIL import Image, ImageDraw, ImageFont
FD="/System/Library/Fonts/Supplemental/"
def F(sz,b=False,i=False): return ImageFont.truetype(FD+("Arial Bold.ttf" if b else "Arial Italic.ttf" if i else "Arial.ttf"),sz)
def FG(sz): return ImageFont.truetype(FD+"Georgia Bold.ttf",sz)
BG=(251,247,240); INK=(31,41,55); MUT=(107,114,128); TEAL=(15,118,110); ROSE=(225,29,72); GOLD=(217,154,30); PLUM=(76,29,149); LINE=(229,222,210); CARD=(255,255,255)
W=1600; PAD=70
def wrap(d,t,font,mw):
    out=[];cur=""
    for w in t.split():
        x=(cur+" "+w).strip()
        if d.textlength(x,font=font)<=mw: cur=x
        else:
            if cur: out.append(cur)
            cur=w
    if cur: out.append(cur)
    return out or [""]
def build(spec,out):
    probe=ImageDraw.Draw(Image.new("RGB",(10,10)))
    items=[]   # (height, draw_fn)
    def add(h,fn): items.append((h,fn))
    inner=W-2*PAD
    # --- sarlavha
    kick=spec.get("kicker",""); title=spec["title"]; idea=spec.get("idea","")
    tl=wrap(probe,title,FG(54),inner); il=wrap(probe,idea,F(28,i=True),inner-60)
    hh=40+34+len(tl)*66+20; 
    add(hh+len(il)*40+50,lambda d,y:(d.rectangle([0,0,W,12],fill=PLUM),d.text((PAD,y+30),kick,font=F(24,True),fill=ROSE),[d.text((PAD,y+68+i*66),l,font=FG(54),fill=INK) for i,l in enumerate(tl)],d.rounded_rectangle([PAD,y+hh,W-PAD,y+hh+len(il)*40+30],radius=18,fill=(239,233,250)),[d.text((PAD+30,y+hh+14+i*40),l,font=F(28,i=True),fill=PLUM) for i,l in enumerate(il)]))
    # --- katta raqamlar
    facts=spec.get("facts") or []
    if facts:
        n=len(facts); bw=(inner-(n-1)*24)//n
        def fact_fn(d,y,bw=bw,facts=facts):
            for k,(big,lab) in enumerate(facts):
                x=PAD+k*(bw+24); d.rounded_rectangle([x,y,x+bw,y+190],radius=22,fill=CARD,outline=LINE,width=2)
                f=FG(76)
                while d.textlength(big,font=f)>bw-30 and f.size>34: f=FG(f.size-6)
                d.text((x+bw/2,y+26),big,font=f,fill=[TEAL,ROSE,GOLD,PLUM][k%4],anchor="mt")
                for j,l in enumerate(wrap(d,lab,F(23),bw-40)[:3]): d.text((x+bw/2,y+118+j*28),l,font=F(23),fill=MUT,anchor="mt")
        add(190+36,fact_fn)
    # --- ustunlar (d)
    bars=spec.get("bars") or []
    if bars:
        rowh=70; mx=max(1.0,max(b["d"] for b in bars)); H=70+len(bars)*rowh+30
        def bars_fn(d,y,H=H,mx=mx):
            d.rounded_rectangle([PAD,y,W-PAD,y+H],radius=22,fill=CARD,outline=LINE,width=2); d.text((PAD+30,y+20),spec.get("bars_title","Ta'sir kuchi (d)"),font=F(28,True),fill=INK)
            x0=PAD+560; wmax=W-PAD-30-x0-230; hx=x0+wmax*0.40/mx
            for k,b in enumerate(bars):
                yy=y+70+k*rowh; lab=b["label"]; f=F(24)
                while d.textlength(lab,font=f)>510 and f.size>16: f=F(f.size-1)
                d.text((PAD+30,yy+14),lab,font=f,fill=INK); w=wmax*max(b["d"],0.0)/mx; col=TEAL if b["d"]>=0.40 else (GOLD if b["d"]>=0.15 else ROSE)
                d.rounded_rectangle([x0,yy+8,x0+max(w,4),yy+50],radius=10,fill=col); d.text((x0+wmax+30,yy+12),f"{b['d']:.2f}".replace(".",",")+(f"  ({b['page']})" if b.get("page") else ""),font=F(24,True),fill=INK)
            d.line([hx,y+62,hx,y+H-14],fill=INK,width=3); d.text((hx+8,y+H-34),"0,40",font=F(20,True),fill=INK)
        add(H+36,bars_fn)
    # --- asosiy fikrlar
    pts=spec.get("points") or []
    if pts:
        f=F(27); lines=[wrap(probe,p,f,inner-130) for p in pts]; H=70+sum(len(l)*36+16 for l in lines)+14
        def pts_fn(d,y,H=H,lines=lines,f=f):
            d.rounded_rectangle([PAD,y,W-PAD,y+H],radius=22,fill=CARD,outline=LINE,width=2); d.text((PAD+30,y+20),"Asosiy fikrlar",font=F(28,True),fill=INK); yy=y+70
            for k,l in enumerate(lines):
                d.ellipse([PAD+30,yy,PAD+74,yy+44],fill=TEAL); d.text((PAD+52,yy+22),str(k+1),font=F(26,True),fill=(255,255,255),anchor="mm")
                for j,t in enumerate(l): d.text((PAD+96,yy+4+j*36),t,font=f,fill=INK)
                yy+=len(l)*36+16
        add(H+36,pts_fn)
    # --- qiyin atamalar
    terms=spec.get("terms") or []
    if terms:
        tf=F(25,True); mf=F(24); blocks=[(wrap(probe,t["t"],tf,360),wrap(probe,t["m"],mf,inner-480)) for t in terms]
        hs=[max(len(a)*32,len(b)*32)+28 for a,b in blocks]; H=70+sum(hs)+10
        def terms_fn(d,y,H=H,blocks=blocks,hs=hs,tf=tf,mf=mf):
            d.rounded_rectangle([PAD,y,W-PAD,y+H],radius=22,fill=(255,250,235),outline=GOLD,width=3); d.text((PAD+30,y+20),"Qiyin atamalar izohi",font=F(28,True),fill=INK); yy=y+66
            for (a,b),h in zip(blocks,hs):
                for j,t in enumerate(a): d.text((PAD+30,yy+6+j*32),t,font=tf,fill=ROSE)
                for j,t in enumerate(b): d.text((PAD+420,yy+6+j*32),t,font=mf,fill=INK)
                yy+=h; d.line([PAD+30,yy-10,W-PAD-30,yy-10],fill=LINE,width=1)
        add(H+36,terms_fn)
    foot=spec.get("footer","")
    add(70,lambda d,y:d.text((PAD,y+10),foot,font=F(20),fill=MUT))
    Ht=sum(h for h,_ in items)+20
    im=Image.new("RGB",(W,Ht),BG); d=ImageDraw.Draw(im); y=0
    for h,fn in items: fn(d,y); y+=h
    im.save(out,optimize=True); return im.size
if __name__=="__main__":
    spec=json.load(open(sys.argv[1],encoding="utf-8")); print(build(spec,sys.argv[2]))
