"""Kitobxonlar 30 | Marafon: daily reading results.
  collect              read topic 3 reports, save snapshot (cron 23:55)
  publish              render results image from snapshot (re-collects if stale), post to topic 57 and pin (cron 23:59)
  preview [--demo]     render to a file only, send nothing (--demo = clearly labelled fictional sample)
"""
import asyncio, os, sys, re, json, datetime as dt, urllib.request, uuid
from telethon import TelegramClient
from telethon.sessions import StringSession
from telethon.tl.functions.messages import CheckChatInviteRequest
from PIL import Image, ImageDraw, ImageFont

H = os.path.expanduser("~/.hermes"); SD = f"{H}/scripts"
SNAP = f"{SD}/marafon_snapshot.json"; STATE = f"{SD}/marafon_state.json"; OUTDIR = f"{H}/cache/scratch/marafon"
INVITE = "0bhET7EoPDhiOTVi"; CHAT_ID = -1005787455328; T_REPORT = 3; T_RESULTS = 57
EXCLUDE = {9226863848, 8355302769}          # @Jigariston_bot, Community menejer (Mohir endi ishtirokchi)
HIDE_MISSED = 3        # hisobot umuman yubormagan kunlari shuncha va undan ko'p bo'lsa, jadvalda ko'rinmaydi
START = dt.date(2026, 12, 1); DAYS = 30; DEADLINE = dt.time(23, 50); MIN_PAGES = 10
TZ = dt.timedelta(hours=5)
FONT = "/System/Library/Fonts/Supplemental/Arial.ttf"; FONTB = "/System/Library/Fonts/Supplemental/Arial Bold.ttf"
NAME_OVERRIDE = {1317967431: "@Ummu_Atfaluha"}
# Bitta odam ikki profildan yozgan: eski profil hisobotlari yangi profilga qo'shiladi (eski id -> yangi id)
ALIAS = {805233838: 7010033558}   # Sevinch Alimova (eski profil 1-5-dekabr, yangisi 6-dekabrdan)
MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"]

def token(): return [l.split("=", 1)[1].strip().strip("\"'") for l in open(f"{H}/.env") if l.startswith("TELEGRAM_BOT_TOKEN=")][0]
def bot(method, **kw):
    req = urllib.request.Request(f"https://api.telegram.org/bot{token()}/{method}", data=json.dumps(kw).encode(), headers={"Content-Type": "application/json"})
    try: return json.load(urllib.request.urlopen(req, timeout=30))
    except urllib.error.HTTPError as e: return json.load(e)

def parse_pages(text):
    """Asosiy kitob betlari + '+ Boshqa kitob 3+ bet' qatorlaridagi qo'shimcha betlar."""
    base = _parse_pages(text)
    extra = 0
    for ln in (text or "").replace("\u2019", "'").split("\n"):
        if ln.strip().startswith("+"):
            m = re.search(r"(\d+)\s*\+?\s*(?:ta\s*)?(?:bet|sahifa)", ln.lower())
            if m: extra += int(m.group(1))
    return (base or 0) + extra if (base or extra) else None

def _parse_pages(text):
    t = (text or "").lower()
    for ch in "´’ʻʼ`‘": t = t.replace(ch, "'")
    t = t.replace("ö", "o'")      # "Öqidim" (ö bilan yozilgan) -> o'qidim
    rng = r"(\d+)\s*[-–—]\s*(\d+)"
    m = (re.search(rng + r"\s*(?:-?\s*)?(?:bet|sahifa|b\.|стр|page|p\b)", t)
         or re.search(r"(?:o'?qidim|o'?qildi|sahifalar|betlar|bet)\s*:?\s*" + rng, t))
    if m:
        a, b = int(m.group(1)), int(m.group(2))
        if b >= a: return b - a + 1
    m = re.search(r"(\d+)\s*(?:ta\s*)?(?:bet|sahifa|стр|page)", t)
    if m: return int(m.group(1))
    # "O'qidim: 50+" -> 50 bet (foydalanuvchi: "50 plyus deganman, 50 bet yozib qo'y")
    m = re.search(r"(?:o'?qidim|o'?qildi)\s*:?\s*(\d+)\s*\+", t)
    if m: return int(m.group(1))
    # so'zsiz, faqat diapazon: "1-20 ✅", "32-48 ✅", "48-62✅"
    m = re.search(r"(?m)^\s*(\d+)\s*[-–—]\s*(\d+)\s*(?:✅|✔️?|☑️?)?\s*$", t)
    if m and int(m.group(2)) >= int(m.group(1)): return int(m.group(2)) - int(m.group(1)) + 1
    return None

def parse_book(text):
    t = (text or "").replace("´", "'").replace("’", "'")
    m = re.search(r"kitob\s*:\s*([^\n]+)", t, re.I) or re.search(r"[\"“«]([^\"”»\n]{3,60})[\"”»]\s*kitob", t, re.I)
    if not m: return ""
    return m.group(1).strip().strip("\"“”«».,_ ")[:70]

async def collect():
    c = TelegramClient(StringSession(open(f"{H}/credentials/telegram-session-mohir.txt").read().strip()), int(open(f"{H}/credentials/telegram-api-id.txt").read().strip()),
                       open(f"{H}/credentials/telegram-api-hash.txt").read().strip(), connection_retries=2, timeout=20)
    await c.connect()
    try:
        chat = (await c(CheckChatInviteRequest(INVITE))).chat
        people = {}
        async for u in c.iter_participants(chat):
            if u.id in EXCLUDE or u.bot: continue
            nm = " ".join(x for x in (u.first_name, u.last_name) if x).strip()
            nm = re.sub(r"[^\u0020-\u024F\u0400-\u04FF\u0600-\u06FF\u2019\u02bb\u02bc.\-']", "", nm).strip()
            if len(nm) < 2 or re.search(r"[\u0600-\u06FF]", nm): nm = ("@" + u.username) if u.username else f"ID {u.id}"
            nm = NAME_OVERRIDE.get(u.id, nm)
            people[u.id] = nm
        reports = []
        async for m in c.iter_messages(chat, reply_to=T_REPORT, limit=3000):
            if m.action or m.sender_id in EXCLUDE: continue
            local = m.date.replace(tzinfo=None) + TZ
            if local.date() < START: continue
            if m.sender_id not in people:
                s = m.sender; nm = " ".join(x for x in (getattr(s, "first_name", None), getattr(s, "last_name", None)) if x) or f"ID {m.sender_id}"
                people[m.sender_id] = NAME_OVERRIDE.get(m.sender_id, nm)
            audio = bool(m.voice or m.audio or m.video_note)
            reports.append(dict(uid=ALIAS.get(m.sender_id, m.sender_id), at=local.isoformat(), pages=parse_pages(m.message), audio=audio, book=parse_book(m.message), id=m.id, text=(m.message or "")[:300]))
        for old in ALIAS: people.pop(old, None)
        snap = dict(taken=(dt.datetime.utcnow() + TZ).isoformat(timespec="seconds"), people={str(k): v for k, v in people.items()}, reports=reports)
        json.dump(snap, open(SNAP, "w"), ensure_ascii=False, indent=1)
        print(f"collected: {len(people)} people, {len(reports)} reports since {START}")
        return snap
    finally:
        await c.disconnect()

def eff_day(r):
    """(day, shifted): a report sent 00:00-05:59 whose text is dated yesterday counts for yesterday (as a late report)."""
    at = dt.datetime.fromisoformat(r["at"])
    m = re.search(r"(\d{1,2})\.(\d{1,2})\.(\d{2,4})", r.get("text") or "")
    if m and at.hour < 6:
        try:
            y = int(m.group(3)); y = y + 2000 if y < 100 else y
            d = dt.date(y, int(m.group(2)), int(m.group(1)))
            if d == at.date() - dt.timedelta(days=1): return d, True
        except ValueError: pass
    return at.date(), False

def table(snap, upto):
    """-> rows: dict(name, cells[day]=(state,pages), total, ok_days, minus)"""
    days = [START + dt.timedelta(days=i) for i in range(DAYS)]
    by = {}
    for r in snap["reports"]:
        at = dt.datetime.fromisoformat(r["at"]); dd, shifted = eff_day(r); by.setdefault((str(r["uid"]), dd), []).append((at, r, shifted))
    rows = []
    for uid, name in snap["people"].items():
        cells = []; total = 0; ok = 0; minus = 0; plus = 0
        books = sorted([(dt.datetime.fromisoformat(r["at"]), r["book"]) for r in snap["reports"] if str(r["uid"]) == uid and r["book"]])
        book = books[-1][1] if books else ""
        for d in days:
            rs = by.get((uid, d), [])
            if d > upto: cells.append(("future", None)); continue
            if not rs: cells.append(("miss", None)); minus += 1; continue
            pg = sum(r["pages"] or 0 for _, r, _s in rs); has_pg = any(r["pages"] for _, r, _s in rs); audio = any(r["audio"] for _, r, _s in rs)
            first = min(a for a, _, _s in rs); ontime = first.time() <= DEADLINE and not all(sh for _, _, sh in rs)
            total += pg
            if not has_pg and audio and ontime: st = "okaudio"; ok += 1; plus += 1
            elif not has_pg and audio: st = "late"; plus += 1
            elif not has_pg: st = "nopg"
            elif not ontime:
                st = "late"
                if pg >= MIN_PAGES: plus += 1
            elif pg < MIN_PAGES:
                st = "low"
                if d > START: minus += 1          # 1-kun (1-dekabr) uchun kechirildi
            else: st = "ok"; ok += 1; plus += 1
            cells.append((st, pg if has_pg else None))
        if sum(1 for st, _ in cells if st == "miss") >= HIDE_MISSED: continue
        rows.append(dict(name=name, book=book, cells=cells, total=total, ok=ok, minus=minus, plus=plus))
    # Tartib (Mohir, 2026-12-17): 1) bir kun ham tashlamaganlar (miss yo'q) tepada; 2) ball (plus-minus); 3) jami bet
    rows.sort(key=lambda r: (any(st == "miss" for st, _ in r["cells"]), -(r["plus"] - r["minus"]), -r["total"], r["name"].lower()))
    return days, rows

def render(snap, upto, path, demo=False):
    days, rows = table(snap, upto)
    COL = {"ok": (46, 180, 99), "late": (255, 152, 0), "low": (255, 213, 79), "miss": (231, 76, 60), "okaudio": (46, 180, 99), "audio": (66, 165, 245), "nopg": (66, 165, 245), "future": (236, 232, 245)}
    S = 2; f = lambda s, b=False: ImageFont.truetype(FONTB if b else FONT, s * S)
    nameW, bookW, cw, rh, totW = 280, 300, 44, 46, 96
    W = (nameW + bookW + cw * DAYS + totW * 3 + 40) * S; top = 190
    Hh = (top + rh * (len(rows) + 1) + 130) * S
    img = Image.new("RGB", (W, Hh), (252, 250, 255)); d = ImageDraw.Draw(img)
    for y in range(0, 150 * S):                       # header gradient
        t = y / (150 * S); d.line([(0, y), (W, y)], fill=(int(106 + 134 * t), int(40 + 12 * t), int(230 - 100 * t)))
    d.text((30 * S, 22 * S), "KITOBXONLAR 30 KUN  |  NATIJALAR", font=f(46, True), fill="white")
    dd = upto if upto >= START else START
    n = (min(upto, START + dt.timedelta(days=DAYS - 1)) - START).days + 1
    sub = f"{dd.day}-{MONTHS[dd.month - 1]}  ·  marafonning {max(n, 0)}-kuni" if upto >= START else "Marafon 1-dekabrdan boshlanadi"
    d.text((30 * S, 88 * S), sub, font=f(28), fill=(255, 240, 200))
    if demo: d.text((W - 640 * S, 40 * S), "NAMUNA: ma'lumotlar to'qilgan", font=f(30, True), fill=(255, 235, 59))
    x0 = 20 * S; y = top * S
    d.rounded_rectangle((x0, y - 6 * S, W - 20 * S, y + rh * S - 6 * S), 10 * S, fill=(58, 36, 120))
    d.text((x0 + 14 * S, y + 8 * S), "Ishtirokchi", font=f(22, True), fill="white")
    d.text((x0 + (nameW + 6) * S, y + 8 * S), "Kitob", font=f(22, True), fill="white")
    for i, day in enumerate(days):
        cx = x0 + (nameW + bookW + i * cw) * S; d.text((cx + cw * S // 2, y + 8 * S), str(day.day), font=f(21, True), fill="white", anchor="ma")
    for j, h in enumerate(("Bet", "Kun", "Ball")):
        cx = x0 + (nameW + bookW + cw * DAYS + j * totW) * S; d.text((cx + totW * S // 2, y + 8 * S), h, font=f(22, True), fill="white", anchor="ma")
    for r_i, r in enumerate(rows):
        y = (top + rh * (r_i + 1)) * S
        if r_i % 2 == 0: d.rectangle((x0, y - 6 * S, W - 20 * S, y + rh * S - 6 * S), fill=(244, 240, 252))
        nm = r["name"]; ft = f(22, True)
        while d.textlength(nm, font=ft) > (nameW - 24) * S and len(nm) > 3: nm = nm[:-2]
        d.text((x0 + 14 * S, y + 6 * S), (nm + "…") if nm != r["name"] else nm, font=ft, fill=(40, 28, 80))
        bk = r["book"]; fb = f(20)
        while d.textlength(bk, font=fb) > (bookW - 16) * S and len(bk) > 3: bk = bk[:-2]
        d.text((x0 + (nameW + 6) * S, y + 8 * S), (bk + "…") if bk != r["book"] else bk, font=fb, fill=(80, 70, 120))
        for i, (st, pg) in enumerate(r["cells"]):
            cx = x0 + (nameW + bookW + i * cw) * S
            d.rounded_rectangle((cx + 3 * S, y - 1 * S, cx + (cw - 3) * S, y + (rh - 12) * S), 7 * S, fill=COL[st])
            lab = {"ok": str(pg), "okaudio": "A", "late": str(pg) if pg else "A", "low": str(pg), "audio": "A", "nopg": "?", "miss": "", "future": ""}[st]
            if lab: d.text((cx + cw * S // 2, y + 5 * S), lab, font=f(17, True), fill="white" if st in ("ok", "okaudio", "late", "miss", "audio", "nopg") else (60, 40, 0), anchor="ma")
        for j, v in enumerate((r["total"], r["ok"], r["plus"] - r["minus"])):
            cx = x0 + (nameW + bookW + cw * DAYS + j * totW) * S
            colr = (180, 30, 30) if (j == 2 and v < 0) else (30, 140, 70) if (j == 2 and v > 0) else (40, 28, 80)
            d.text((cx + totW * S // 2, y + 5 * S), (f"+{v}" if (j == 2 and v > 0) else str(v)), font=f(24, True), fill=colr, anchor="ma")
    y = (top + rh * (len(rows) + 1) + 20) * S; x = x0
    for st, txt in (("ok", f"o'z vaqtida, {MIN_PAGES}+ bet (A — audio hisobot, bet sanalmaydi)"), ("low", f"{MIN_PAGES} betdan kam"), ("late", "kech yuborilgan (23:50 dan keyin)"), ("miss", "yuborilmagan"), ("nopg", "bet soni topilmadi")):
        d.rounded_rectangle((x, y, x + 26 * S, y + 26 * S), 6 * S, fill=COL[st]); d.text((x + 36 * S, y + 1 * S), txt, font=f(21), fill=(60, 50, 90))
        x += (36 + d.textlength(txt, font=f(21)) / S + 34) * S
    d.text((x0, y + 44 * S), "Katak ichidagi son — o'sha kuni o'qilgan betlar. Ball: har bajarilgan kun +1, yuborilmagan yoki 10 betdan kam kun −1 (1-kun kechirildi). Kech yuborilganda ball ayrilmaydi.", font=f(19), fill=(100, 90, 130))
    img = img.resize((W // S, Hh // S), Image.LANCZOS); os.makedirs(os.path.dirname(path), exist_ok=True); img.save(path, optimize=True)
    return rows

def demo_snapshot():
    import random; random.seed(7)
    names = ["Ishtirokchi 1", "Ishtirokchi 2", "Ishtirokchi 3", "Ishtirokchi 4", "Ishtirokchi 5", "Ishtirokchi 6", "Ishtirokchi 7", "Ishtirokchi 8"]
    people = {str(i + 1): n for i, n in enumerate(names)}; reps = []
    for uid in people:
        reliab = random.choice([0.95, 0.8, 0.6])
        for k in range(9):
            if random.random() < reliab:
                day = START + dt.timedelta(days=k); hh, mm = (23, random.choice([20, 40, 58])) if random.random() < 0.85 else (21, 5)
                reps.append(dict(uid=int(uid), at=dt.datetime.combine(day, dt.time(hh, mm)).isoformat(), pages=random.choice([8, 12, 14, 20, 25, 31]), audio=False, book="Namuna kitob", id=0, text=""))
    return dict(taken="demo", people=people, reports=reps)

def today():
    """Results day: the job fires at 23:59 but may start late (sleep/restart). Before 12:00 it still belongs to yesterday."""
    n = dt.datetime.utcnow() + TZ
    return n.date() - dt.timedelta(days=1) if n.hour < 12 else n.date()

async def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "preview"
    if mode == "collect": await collect(); return
    if mode == "preview":
        demo = "--demo" in sys.argv
        snap = demo_snapshot() if demo else await collect()
        upto = START + dt.timedelta(days=8) if demo else today()
        out = f"{OUTDIR}/preview_{'demo' if demo else 'real'}.png"; render(snap, upto, out, demo); print(out); return
    if mode == "publish":
        d = dt.date.fromisoformat(sys.argv[2]) if len(sys.argv) > 2 else today()
        if d < START: print("marathon not started, nothing to publish"); return
        snap = await collect()
        out = f"{OUTDIR}/natijalar_{d.isoformat()}.png"; rows = render(snap, d, out)
        cap = f"📊 Natijalar — {d.day}-{MONTHS[d.month - 1]}"
        import subprocess
        r = subprocess.run(["curl", "-s", "-m", "90", "--retry", "4", "--retry-delay", "5", "--retry-all-errors", "-F", f"chat_id={CHAT_ID}", "-F", f"message_thread_id={T_RESULTS}", "-F", f"caption={cap}", "-F", f"photo=@{out}",
                            f"https://api.telegram.org/bot{token()}/sendPhoto"], capture_output=True, text=True)
        res = json.loads(r.stdout)
        if not res.get("ok"): print("SEND FAILED", res); raise SystemExit(1)
        mid = res["result"]["message_id"]
        st = json.load(open(STATE)) if os.path.exists(STATE) else {}
        if st.get("pinned"): bot("unpinChatMessage", chat_id=CHAT_ID, message_id=st["pinned"])
        p = bot("pinChatMessage", chat_id=CHAT_ID, message_id=mid, disable_notification=True)
        print("posted", mid, "| pinned:", p.get("ok"), p.get("description", ""))
        st["pinned"] = mid if p.get("ok") else None; json.dump(st, open(STATE, "w"))
asyncio.run(main())
