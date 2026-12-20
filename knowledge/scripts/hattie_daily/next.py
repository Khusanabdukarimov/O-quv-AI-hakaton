"""Navbatdagi qismni chiqaradi: sarlavha, sahifalar va matn. `next.py --advance` holatni bir qadam oldinga suradi. `--status` holatni ko'rsatadi."""
import json, os, re, sys, datetime as dt
D=os.path.dirname(os.path.abspath(__file__)); RAW=os.path.expanduser("~/Documents/AI-mutaxassislar/john-hattie/1-raw")
units=json.load(open(f"{D}/units.json",encoding="utf-8")); SP=f"{D}/state.json"
st=json.load(open(SP)) if os.path.exists(SP) else {"next":0,"sent":[]}
def save(): json.dump(st,open(SP,"w"),ensure_ascii=False,indent=1)
if "--status" in sys.argv:
    print("next",st["next"],"of",len(units),"| sent",len(st["sent"]));
    if st["next"]<len(units): u=units[st["next"]]; print("->",u["title"],f"{u['part']}/{u['parts']}","pp.",u["p_from"],"-",u["p_to"])
    sys.exit(0)
if "--advance" in sys.argv:
    if st["next"]<len(units):
        u=units[st["next"]]; st["sent"].append(dict(idx=st["next"],title=u["title"],part=u["part"],pp=[u["p_from"],u["p_to"]],date=dt.date.today().isoformat())); st["next"]+=1; save(); print("advanced to",st["next"])
    sys.exit(0)
if st["next"]>=len(units): print("DONE: kitob tugadi"); sys.exit(0)
i=st["next"]; u=units[i]
raw=open(f"{RAW}/file-{u['key']}.txt",encoding="utf-8").read(); body=raw.split("TEXT:\n",1)[1]
pages=re.split(r"(?m)^## \[p\.(\d+)\]\n",body); pg=[(int(pages[k]),pages[k+1]) for k in range(1,len(pages)-1,2)]
text="".join(f"\n## [p.{p}]\n{t}" for p,t in pg if u["p_from"]<=p<=u["p_to"])
print(f"UNIT {i+1}/{len(units)} | {u['title']} | qism {u['part']}/{u['parts']} | PDF pp.{u['p_from']}-{u['p_to']} | {len(text)} belgi")
prev=st["sent"][-1] if st["sent"] else None
print("OLDINGI YUBORILGAN:",json.dumps(prev,ensure_ascii=False) if prev else "yo'q (1-2 bob oldin yuborilgan)")
print("=====TEXT=====");print(text)
