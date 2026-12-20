import json, collections, datetime as dt, re, sys
from PIL import Image, ImageDraw, ImageFont
FONT="/System/Library/Fonts/Supplemental/Arial.ttf"; FONTB="/System/Library/Fonts/Supplemental/Arial Bold.ttf"
P=lambda s:dt.datetime.strptime(s,"%Y-%m-%d %H:%M")
# Assignments (same 7 in both groups), start times in local time (UTC+5)
A=[("2026-10-20 19:00","Qo'llanma"),("2026-10-23 21:24","Hook"),("2026-10-27 22:15","Zamonaviy dars"),("2026-10-30 20:42","Munosabatlar"),("2026-11-04 21:22","Sinfxona"),("2026-11-10 21:50","Eyzenhauer/AI"),("2026-11-15 22:00","O'rganishni o'rg.")]
starts=[P(a) for a,_ in A]
def win(t):
    t=P(t); k=None
    for i,s in enumerate(starts):
        if t>=s: k=i
    return k
TITLES={"std":"Zamonaviy Pedagog 14 (Standart)","prem":"Zamonaviy Pedagog 14 (Premium)"}
def run(key):
    base=json.load(open(f"{key}_members.json")); mem=base["members"]; EX=set(base["admins"])|{"8766155382","8160195449"}   # staff: Malika (kurs), Arofat Mentor
    subs=json.load(open(f"{key}_subs.json")); tasks=json.load(open(f"{key}_tasks.json"))
    extra=[r for r in tasks if str(r["uid"]) not in EX and (r["kind"]!="matn" or len(r["text"])>150)]
    rows=[r for r in subs+extra if r["uid"] and str(r["uid"]) not in EX]
    sent=collections.defaultdict(lambda: collections.defaultdict(list)); pre=collections.Counter()
    for r in rows:
        w=win(r["date"]); u=str(r["uid"])
        if w is None: pre[u]+=1; continue
        sent[u][w].append(r["date"])
    people=[u for u,v in mem.items() if u not in EX and not v["bot"]]
    left=sorted({str(r["uid"]) for r in rows if str(r["uid"]) not in mem})
    def clean(n,u):
        n=re.sub(r"[^\u0020-\u024F\u0400-\u04FF\u2019\u02bb\u02bc.\-']","",n or "").strip(); n=re.sub(r"\s+"," ",n)
        if len(n)<2:
            un=(mem.get(u) or {}).get("username"); n=("@"+un) if un else f"ID {u}"
        return n
    nm=lambda u: clean((mem.get(u) or {}).get("name") or next((r["name"] for r in rows if str(r["uid"])==u),""),u)
    ntask=lambda u: len([w for w in sent[u] if sent[u][w]])
    nmsg=lambda u: sum(len(v) for v in sent[u].values())+pre[u]
    did=[u for u in people+left if nmsg(u)>0]
    did.sort(key=lambda u:(-ntask(u),-nmsg(u),nm(u).lower()))
    notdid=sorted([u for u in people if u not in did],key=lambda u:nm(u).lower())
    top=did[:3]
    S=2; f=lambda s,b=False: ImageFont.truetype(FONTB if b else FONT,s*S)
    def header(d,W,title,sub):
        for y in range(0,150*S):
            t=y/(150*S); d.line([(0,y),(W*S,y)],fill=(int(106+134*t),int(40+12*t),int(230-100*t)))
        d.text((30*S,18*S),title,font=f(40,True),fill="white"); d.text((30*S,84*S),sub,font=f(25),fill=(255,240,200))
    W=1560; rh=52; top_y=200; Hh=top_y+rh*(len(did)+1)+110
    img=Image.new("RGB",(W*S,Hh*S),(252,250,255)); d=ImageDraw.Draw(img)
    header(d,W,f"{TITLES[key].upper()} | UYGA VAZIFA",f"Topshirganlar: {len(did)} ta   ·   Topshirmaganlar: {len(notdid)} ta   ·   Jami ishtirokchi: {len(people)}")
    x0=20; cw=150; nameW=360
    d.rounded_rectangle((x0*S,(top_y-8)*S,(W-20)*S,(top_y+rh-14)*S),12*S,fill=(58,36,120))
    d.text(((x0+14)*S,(top_y+4)*S),"Ishtirokchi",font=f(22,True),fill="white")
    for i,(_,lab) in enumerate(A): d.text(((x0+nameW+i*cw+cw//2)*S,(top_y+4)*S),lab[:16],font=f(18,True),fill="white",anchor="ma")
    d.text(((x0+nameW+7*cw+60)*S,(top_y+4)*S),"Jami",font=f(22,True),fill="white",anchor="ma")
    medal=[(255,201,60),(200,205,215),(205,140,80)]
    for ri,u in enumerate(did):
        y=top_y+rh*(ri+1)
        if ri%2==0: d.rectangle((x0*S,(y-8)*S,(W-20)*S,(y+rh-14)*S),fill=(244,240,252))
        if ri<3: d.rounded_rectangle(((x0-4)*S,(y-8)*S,(W-16)*S,(y+rh-14)*S),12*S,outline=medal[ri],width=4*S)
        n=nm(u); tag=" (chiqqan)" if u in left else ""; ft=f(22,True)
        while d.textlength(n+tag,font=ft)>(nameW-60)*S and len(n)>3: n=n[:-2]
        d.text(((x0+14)*S,(y-2)*S),("%d. "%(ri+1) if ri<3 else "")+n+("" if n==nm(u) else "…")+tag,font=ft,fill=(40,28,80))
        for i in range(7):
            cx=x0+nameW+i*cw
            if sent[u].get(i):
                dd=min(sent[u][i]); d.rounded_rectangle(((cx+10)*S,(y-5)*S,(cx+cw-10)*S,(y+rh-19)*S),9*S,fill=(46,180,99)); d.text(((cx+cw//2)*S,(y-2)*S),f"{dd[8:10]}.{dd[5:7]}",font=f(20,True),fill="white",anchor="ma")
            else: d.rounded_rectangle(((cx+10)*S,(y-5)*S,(cx+cw-10)*S,(y+rh-19)*S),9*S,fill=(236,232,245))
        t=ntask(u); d.text(((x0+nameW+7*cw+60)*S,(y-2)*S),f"{t}/7" if t else "·",font=f(24,True),fill=(40,28,80),anchor="ma")
    yb=top_y+rh*(len(did)+1)+18
    d.rounded_rectangle((x0*S,yb*S,(x0+26)*S,(yb+26)*S),6*S,fill=(46,180,99)); d.text(((x0+36)*S,yb*S),"yuborgan (sana: shu topshiriq e'lon qilinganidan keyin birinchi yuborilgan kun)",font=f(20),fill=(60,50,90))
    d.rounded_rectangle((x0*S,(yb+36)*S,(x0+26)*S,(yb+62)*S),6*S,fill=(236,232,245)); d.text(((x0+36)*S,(yb+36)*S),"shu topshiriq oralig'ida yubormagan. Kechikib yuborilgan topshiriq keyingi topshiriq ustuniga tushishi mumkin.",font=f(20),fill=(60,50,90))
    img.resize((W,Hh),Image.LANCZOS).save(f"out/{key}_sent.png",optimize=True)
    cols=3; per=max(1,(len(notdid)+cols-1)//cols); rh2=44; W2=1560; Hh2=200+rh2*per+60
    img=Image.new("RGB",(W2*S,Hh2*S),(255,250,250)); d=ImageDraw.Draw(img)
    header(d,W2,"HECH QACHON UYGA VAZIFA YUBORMAGANLAR",f"{len(notdid)} ta ishtirokchi  ·  {TITLES[key]}")
    cwid=(W2-60)//cols
    for i,u in enumerate(notdid):
        cc,r=divmod(i,per); x=30+cc*cwid; y=190+r*rh2
        d.ellipse((x*S,(y+12)*S,(x+14)*S,(y+26)*S),fill=(231,76,60))
        n=nm(u); ft=f(23); full=n
        while d.textlength(f"{i+1}. {n}…",font=ft)>(cwid-50)*S and len(n)>3 and d.textlength(f"{i+1}. {full}",font=ft)>(cwid-50)*S: n=n[:-1]
        n=(n+"…") if n!=full else n
        d.text(((x+26)*S,(y+4)*S),f"{i+1}. {n}",font=ft,fill=(50,30,60))
    img.resize((W2,Hh2),Image.LANCZOS).save(f"out/{key}_not.png",optimize=True)
    topinfo=[dict(uid=u,name=nm(u),username=(mem.get(u) or {}).get("username"),tasks=ntask(u),msgs=nmsg(u)) for u in top]
    json.dump(dict(top=topinfo,did=len(did),notdid=len(notdid),people=len(people),left=len(left)),open(f"out/{key}_summary.json","w"),ensure_ascii=False,indent=1)
    print(key,"participants",len(people),"| sent",len(did),"(left",len(left),") | not sent",len(notdid)); print("  top3:",[(t['name'],t['tasks'],t['msgs'],t['username']) for t in topinfo])
    print("  next:",[(nm(u),ntask(u),nmsg(u)) for u in did[3:7]])
for k in ("std","prem"): run(k)
