"""Visible Learning (PDF) -> kunlik qismlar (units.json). Bo'linish sahifa chegarasida, har qism <= ~45 000 belgi."""
import re, json, math, os
RAW=os.path.expanduser("~/Documents/AI-mutaxassislar/john-hattie/1-raw")
ORDER=["ch03","ch04","ch05","ch06","ch07","ch08","ch09","ch10","ch11","appb"]   # preface, ch01, ch02 allaqachon yuborilgan; appa = ilova (reyting jadvali bor)
LIMIT=45000
units=[]
for key in ORDER:
    raw=open(f"{RAW}/file-{key}.txt",encoding="utf-8").read()
    title=re.search(r"TITLE: (.+)",raw).group(1).strip()
    body=raw.split("TEXT:\n",1)[1]
    pages=re.split(r"(?m)^## \[p\.(\d+)\]\n",body)            # ['', '33', text, '34', text...]
    pg=[(int(pages[i]),pages[i+1]) for i in range(1,len(pages)-1,2)]
    total=sum(len(t) for _,t in pg); n=max(1,math.ceil(total/LIMIT)); target=total/n
    parts=[[]]; acc=0
    for p,t in pg:
        if acc>=target and len(parts)<n: parts.append([]); acc=0
        parts[-1].append((p,t)); acc+=len(t)
    for k,part in enumerate(parts,1):
        units.append(dict(key=key,title=title,part=k,parts=len(parts),p_from=part[0][0],p_to=part[-1][0],chars=sum(len(t) for _,t in part)))
json.dump(units,open("units.json","w",encoding="utf-8"),ensure_ascii=False,indent=1)
for i,u in enumerate(units): print(i,u["title"][:60],f"{u['part']}/{u['parts']}","pp.",u["p_from"],"-",u["p_to"],u["chars"])
print("jami kun:",len(units))
