"""Kitobxonlar 30 | Marafon: greet every new member (bot @Jigariston_bot posts into the 'Tanishuv' topic).
Run: kitobxon_welcome.py            -> greet new joiners since the last run
     kitobxon_welcome.py --dry      -> print what WOULD be sent for ALL joins ever (sends nothing, changes no state)
"""
import asyncio, os, sys, json, fcntl, html, urllib.request
from telethon import TelegramClient
from telethon.sessions import StringSession
from telethon.tl.functions.messages import CheckChatInviteRequest
from telethon.tl.types import MessageActionChatJoinedByLink, MessageActionChatAddUser, MessageActionChatJoinedByRequest

H = os.path.expanduser("~/.hermes")
STATE = f"{H}/scripts/kitobxon_welcome_state.json"
LOCK = f"{H}/scripts/kitobxon_welcome.lock"
INVITE = "0bhET7EoPDhiOTVi"; CHAT_ID = -1005787455328; THREAD = 5
SKIP = {1205071052, 9226863848, 8355302769}          # Mohir, @Jigariston_bot, Community menejer
TOKEN = [l.split("=", 1)[1].strip().strip("\"'") for l in open(f"{H}/.env") if l.startswith("TELEGRAM_BOT_TOKEN=")][0]
DRY = "--dry" in sys.argv

def bot(method, **kw):
    req = urllib.request.Request(f"https://api.telegram.org/bot{TOKEN}/{method}", data=json.dumps(kw).encode(), headers={"Content-Type": "application/json"})
    return json.load(urllib.request.urlopen(req, timeout=30))

def mention(uid, username, name):
    if username: return f"@{username}"
    return f'<a href="tg://user?id={uid}">{html.escape(name or "do‘stim")}</a>'

def greeting(m):
    return (f"Assalomu alaykum, {m}! 📚\n\n"
            "<b>Kitobxonlar klubiga xush kelibsiz!</b>\n\n"
            "Sizni ko'rib turganimizdan xursandmiz. In shaa Alloh, shu 30 kun davomida marafonimiz sizga manfaatli bo'ladi.")

async def main():
    lk = open(LOCK, "w")
    try: fcntl.flock(lk, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError: print("another run is active, skipping"); return
    st = json.load(open(STATE)) if os.path.exists(STATE) else {"last_id": 0, "greeted": []}
    if DRY: st = {"last_id": 0, "greeted": []}
    c = TelegramClient(StringSession(open(f"{H}/credentials/telegram-session-mohir.txt").read().strip()),
                       int(open(f"{H}/credentials/telegram-api-id.txt").read().strip()), open(f"{H}/credentials/telegram-api-hash.txt").read().strip(), connection_retries=2, timeout=15)
    await c.connect()
    try:
        chat = (await c(CheckChatInviteRequest(INVITE))).chat
        msgs = [m async for m in c.iter_messages(chat, min_id=st["last_id"], limit=100) if m.action is not None]
        msgs.sort(key=lambda m: m.id)
        sent = 0
        for m in msgs:
            a = m.action; uids = []
            if isinstance(a, (MessageActionChatJoinedByLink, MessageActionChatJoinedByRequest)): uids = [m.sender_id]
            elif isinstance(a, MessageActionChatAddUser): uids = list(a.users)
            for uid in uids:
                if uid in SKIP or uid in st["greeted"]: continue
                try: u = await c.get_entity(uid)
                except Exception: u = None
                if u is not None and getattr(u, "bot", False): continue
                text = greeting(mention(uid, getattr(u, "username", None), getattr(u, "first_name", None)))
                if DRY: print(f"[DRY] join msg {m.id} -> user {uid} @{getattr(u,'username',None)}: {text[:60]!r}"); continue
                r = bot("sendMessage", chat_id=CHAT_ID, message_thread_id=THREAD, text=text, parse_mode="HTML", disable_web_page_preview=True)
                if not r.get("ok"): print("SEND FAILED for", uid, r); raise SystemExit(1)
                st["greeted"].append(uid); sent += 1
                print(f"greeted {uid} @{getattr(u,'username',None)} (join msg {m.id})")
                json.dump(st, open(STATE, "w"))
                await asyncio.sleep(2)
            if not DRY: st["last_id"] = max(st["last_id"], m.id)
        if not DRY:
            top = (await c.get_messages(chat, limit=1))
            if top: st["last_id"] = max(st["last_id"], top[0].id)
            json.dump(st, open(STATE, "w"))
    finally:
        await c.disconnect()
asyncio.run(main())
