import asyncio, os, json, sys
from telethon import TelegramClient
from telethon.sessions import StringSession
from telethon.tl.types import ChannelParticipantsAdmins
H=os.path.expanduser("~/.hermes")
GROUPS={"std":dict(id=3988314928,tasks=145,subs=77),"prem":dict(id=3813025169,tasks=70,subs=63)}
async def main():
    c=TelegramClient(StringSession(open(f"{H}/credentials/telegram-session-mohir.txt").read().strip()),int(open(f"{H}/credentials/telegram-api-id.txt").read().strip()),open(f"{H}/credentials/telegram-api-hash.txt").read().strip())
    await c.connect()
    async for _ in c.iter_dialogs(): pass
    for key,g in GROUPS.items():
        e=await c.get_entity(g["id"]) if False else None
        async for d in c.iter_dialogs():
            if d.entity.id==g["id"]: e=d.entity; break
        mem={}; adm=[]
        async for u in c.iter_participants(e):
            mem[str(u.id)]=dict(name=" ".join(x for x in (u.first_name,u.last_name) if x).strip(),username=u.username,bot=u.bot)
        async for u in c.iter_participants(e,filter=ChannelParticipantsAdmins): adm.append(str(u.id))
        json.dump(dict(members=mem,admins=adm),open(f"{key}_members.json","w"),ensure_ascii=False,indent=1)
        for nm,tid in (("tasks",g["tasks"]),("subs",g["subs"])):
            rows=[]
            async for m in c.iter_messages(e,reply_to=tid,limit=5000):
                if m.action: continue
                s=m.sender
                k="video" if (m.video or m.video_note) else "audio" if (m.voice or m.audio) else "rasm" if m.photo else "fayl" if m.document else "matn"
                rows.append(dict(id=m.id,date=(m.date.replace(tzinfo=None)+__import__('datetime').timedelta(hours=5)).strftime("%Y-%m-%d %H:%M"),uid=m.sender_id,name=" ".join(x for x in (getattr(s,'first_name',None),getattr(s,'last_name',None)) if x),kind=k,text=m.message or ""))
            rows.sort(key=lambda r:r["id"]); json.dump(rows,open(f"{key}_{nm}.json","w"),ensure_ascii=False,indent=1)
        print(key,"members",len(mem),"admins",adm,"| tasks",len(json.load(open(f"{key}_tasks.json"))),"subs",len(json.load(open(f"{key}_subs.json"))))
    await c.disconnect()
asyncio.run(main())
