import json, os, subprocess, urllib.request, html, time, datetime as dt
NOW=dt.datetime.now().strftime('%d.%m.%Y %H:%M')
H=os.path.expanduser("~/.hermes")
T=[l.split("=",1)[1].strip().strip("\"'") for l in open(f"{H}/.env") if l.startswith("TELEGRAM_BOT_TOKEN=")][0]
def api(m,**k):
    for i in range(4):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(f"https://api.telegram.org/bot{T}/{m}",data=json.dumps(k).encode(),headers={"Content-Type":"application/json"}),timeout=40))
        except urllib.error.HTTPError as e: return json.load(e)
        except Exception as e: print("retry",e); time.sleep(5)
    return {"ok":False,"description":"network"}
def edit_photo(chat, mid, path, cap):
    r=subprocess.run(["curl","-s","-m","90","--retry","3","-F",f"chat_id={chat}","-F",f"message_id={mid}","-F","media="+json.dumps({"type":"photo","media":"attach://f","caption":cap}),"-F",f"f=@{path}",f"https://api.telegram.org/bot{T}/editMessageMedia"],capture_output=True,text=True)
    j=json.loads(r.stdout); return j.get("ok"), j.get("description","")
FAIL=[]
G={"std":(3988314928,685,686,687),"prem":(3813025169,698,699,700)}
for key,(g,m1,m2,m3) in G.items():
    chat=int("-100"+str(g)); s=json.load(open(f"out/{key}_summary.json"))
    ok1=edit_photo(chat,m1,f"out/{key}_sent.png",f"📋 Yangilangan uyga vazifalar ro'yxati: topshirganlar ({s['did']} ta)\nYangilandi: {NOW}")
    ok2=edit_photo(chat,m2,f"out/{key}_not.png",f"Topshirmaganlar ({s['notdid']} ta)\nYangilandi: {NOW}")
    print(key,'photos:',ok1,ok2)
    for nm,o in (('sent',ok1),('not',ok2)):
        if not o[0] and 'not modified' not in o[1]: FAIL.append((key,nm,o[1]))
    medals=["🥇","🥈","🥉"]; lines=["🏆 <b>Eng faol 3 ishtirokchi</b>",""]
    for i,t in enumerate(s["top"]):
        who=html.escape(t["name"]); un=f' (@{t["username"]})' if t.get("username") and not t["name"].startswith("@") else ""
        lines.append(f'{medals[i]} {who}{un}: {t["tasks"]} ta topshiriq')
    lines+=["",f"Yangilandi: {NOW}"]
    r=api("editMessageText",chat_id=chat,message_id=m3,text="\n".join(lines),parse_mode="HTML",disable_web_page_preview=True)
    print(key,"top3 text :",r.get("ok"),r.get("description",""))
    if not r.get("ok") and "not modified" not in r.get("description",""): FAIL.append((key,"top3",r.get("description")))
    if r.get("ok"): print(r["result"]["text"])

print('FAILED:',FAIL) if FAIL else print('ALL OK')
raise SystemExit(1 if FAIL else 0)
