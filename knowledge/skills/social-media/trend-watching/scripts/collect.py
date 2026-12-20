#!/usr/bin/env python3
"""Trend watching collector (Kontent-zavod, step 1). Pure stdlib, free sources only.

Reads <workspace>/0-fundament/sources.txt, collects recent posts from Telegram (t.me/s), YouTube (channel RSS)
and sites (RSS/Atom), computes Kumar & Solo metrics and writes <workspace>/1-trendlar/<date>/:
  raw.json   every collected post with metrics
  hits.json  posts that "flew" (outliers vs. the channel's own median), not reported before
  hits.csv   same, for a spreadsheet
  status.md  per-source result (ok / error), counts
Seen hits are remembered in <workspace>/1-trendlar/seen.json so they are not reported twice.

Usage: python3 collect.py [--workspace ~/Documents/Kontent-zavod] [--days-tg 14] [--days-yt 30]
                          [--days-site 14] [--min-outlier 1.5] [--only telegram,youtube,site] [--dry]
"""
import argparse, csv, datetime as dt, html, json, pathlib, re, statistics, sys, time, urllib.request
import xml.etree.ElementTree as ET

UA = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36 Chrome/124 Safari/537.36",
      "Accept-Language": "en-US,en;q=0.9"}
NOW = dt.datetime.now(dt.timezone.utc)


def get(url, timeout=30):
    for attempt in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=timeout).read().decode(
                "utf-8", "replace")
        except Exception:
            if attempt == 2: raise
            time.sleep(2 + attempt * 3)


def num(s):
    s = (s or "").strip().replace(",", "").replace("\u00a0", "").replace(" ", "")
    m = re.match(r"([\d.]+)([KMB]?)", s, re.I)
    if not m: return 0
    return int(float(m.group(1)) * {"": 1, "K": 1e3, "M": 1e6, "B": 1e9}[m.group(2).upper()])


def clean(h):
    h = re.sub(r"<br\s*/?>", "\n", h or "")
    return html.unescape(re.sub(r"<[^>]+>", "", h)).strip()


def hook_of(text):
    t = (text or "").strip()
    first = t.split("\n", 1)[0].strip()
    m = re.match(r"(.{20,200}?[.!?…])(\s|$)", first)
    return (m.group(1) if m else first[:200]).strip()


# ---------------- sources ----------------
def load_sources(path):
    out = []
    for ln in path.read_text(encoding="utf-8").splitlines():
        ln = ln.split("#", 1)[0].strip()
        if not ln: continue
        parts = [p.strip() for p in ln.split("|")]
        if len(parts) < 2: continue
        while len(parts) < 5: parts.append("")
        out.append({"platform": parts[0].lower(), "id": parts[1], "role": parts[2] or "qoshni", "project": parts[3],
                    "keywords": [k.strip().lower() for k in parts[4].split(",") if k.strip()]})
    return out


# ---------------- telegram ----------------
TG_FORMATS = [("roundvideo", "dumaloq video"), ("tgme_widget_message_video_player", "video"),
              ("tgme_widget_message_voice", "ovozli"), ("tgme_widget_message_poll", "so'rovnoma"),
              ("tgme_widget_message_document", "fayl"), ("tgme_widget_message_photo_wrap", "rasm")]


def telegram(src, days):
    ch = src["id"].lstrip("@").replace("https://t.me/", "")
    since = NOW - dt.timedelta(days=days)
    posts, subs, title, before = [], None, ch, None
    for _ in range(6):  # ≈20 posts per page
        h = get(f"https://t.me/s/{ch}" + (f"?before={before}" if before else ""))
        if subs is None:
            m = re.search(r'counter_value">([^<]+)</span>\s*<span class="counter_type">(subscribers|members)', h)
            subs = num(m.group(1)) if m else None
            m = re.search(r'<meta property="og:title" content="([^"]*)"', h)
            title = html.unescape(m.group(1)) if m else ch
            if "tgme_channel_info" not in h: raise RuntimeError("not a public channel / no web preview")
        blocks = h.split('class="tgme_widget_message_wrap')[1:]
        if not blocks: break
        ids, oldest = [], NOW
        for b in blocks:
            m = re.search(r'data-post="[^/]+/(\d+)"', b)
            if not m: continue
            pid = int(m.group(1)); ids.append(pid)
            tm = re.search(r'<time datetime="([^"]+)"', b)
            when = dt.datetime.fromisoformat(tm.group(1)) if tm else NOW
            oldest = min(oldest, when)
            if when < since or "service_message" in b: continue
            vm = re.search(r'tgme_widget_message_views">([^<]+)', b)
            tx = re.search(r'tgme_widget_message_text[^"]*"[^>]*>(.*?)</div>', b, re.S)
            text = clean(tx.group(1)) if tx else ""
            reacts = sum(num(x) for x in re.findall(r'class="tgme_reaction[^"]*">.*?</i>([\d.,KM]+)</span>', b))
            fmt = next((name for key, name in TG_FORMATS if key in b), "matn")
            if "tgme_widget_message_grouped" in b: fmt = "albom"
            posts.append({"platform": "telegram", "source": "@" + ch, "source_title": title, "role": src["role"],
                          "project": src["project"], "id": f"tg:{ch}/{pid}", "url": f"https://t.me/{ch}/{pid}",
                          "date": when.isoformat(), "format": fmt, "views": num(vm.group(1)) if vm else 0,
                          "likes": reacts, "comments": None, "subs": subs, "title": hook_of(text),
                          "hook": hook_of(text), "text": text[:3000],
                          "forwarded": "tgme_widget_message_forwarded_from" in b})
        if oldest < since or not ids: break
        before = min(ids)
        time.sleep(1)
    return posts


# ---------------- youtube ----------------
def yt_channel(handle):
    h = handle if handle.startswith("http") else "https://www.youtube.com/" + (handle if handle.startswith("@") else "@" + handle)
    page = get(h)
    m = re.search(r'"externalId":"(UC[\w-]{22})"', page) or re.search(r'channel/(UC[\w-]{22})', page)
    if not m: raise RuntimeError("channel id not found")
    sm = (re.search(r'"content":"([\d.,]+[KMB]?) subscribers"', page)  # channel header (new layout)
          or re.search(r'"subscriberCountText":\{"accessibility":\{"accessibilityData":\{"label":"[^"]*"\}\},"simpleText":"([\d.,]+[KMB]?) subscribers"', page))
    return m.group(1), (num(sm.group(1)) if sm else None)


def youtube(src, days):
    cid, subs = yt_channel(src["id"])
    x = get(f"https://www.youtube.com/feeds/videos.xml?channel_id={cid}")
    ns = {"a": "http://www.w3.org/2005/Atom", "m": "http://search.yahoo.com/mrss/",
          "yt": "http://www.youtube.com/xml/schemas/2015"}
    root = ET.fromstring(x)
    title = root.findtext("a:title", "", ns)
    out = []
    for e in root.findall("a:entry", ns):
        vid = e.findtext("yt:videoId", "", ns)
        when = dt.datetime.fromisoformat(e.findtext("a:published", "", ns))
        g = e.find("m:group", ns)
        st = g.find("m:community/m:statistics", ns) if g is not None else None
        rt = g.find("m:community/m:starRating", ns) if g is not None else None
        link = e.find("a:link", ns).get("href")
        desc = g.findtext("m:description", "", ns) if g is not None else ""
        vt = e.findtext("a:title", "", ns)
        out.append({"platform": "youtube", "source": src["id"], "source_title": title, "role": src["role"],
                    "project": src["project"], "id": f"yt:{vid}", "url": link, "date": when.isoformat(),
                    "format": "shorts" if "/shorts/" in link else "video",
                    "views": int(st.get("views")) if st is not None else 0,
                    "likes": int(rt.get("count")) if rt is not None else 0, "comments": None, "subs": subs,
                    "title": vt, "hook": vt, "text": desc[:1500], "forwarded": False,
                    "_in_window": when >= NOW - dt.timedelta(days=days)})
    return out


# ---------------- sites ----------------
def site(src, days):
    x = get(src["id"])
    root = ET.fromstring(x.encode("utf-8") if isinstance(x, str) else x)
    out, since = [], NOW - dt.timedelta(days=days)
    items = root.findall(".//item") or root.findall(".//{http://www.w3.org/2005/Atom}entry")
    for it in items:
        def f(*tags):
            for t in tags:
                v = it.findtext(t)
                if v: return v
            return ""
        a = "{http://www.w3.org/2005/Atom}"
        link = f("link")
        if not link:
            le = it.find(a + "link"); link = le.get("href") if le is not None else ""
        raw_date = f("pubDate", a + "published", a + "updated", "{http://purl.org/dc/elements/1.1/}date")
        try:
            from email.utils import parsedate_to_datetime
            when = parsedate_to_datetime(raw_date) if "," in raw_date else dt.datetime.fromisoformat(raw_date.replace("Z", "+00:00"))
            if when.tzinfo is None: when = when.replace(tzinfo=dt.timezone.utc)
        except Exception:
            when = NOW
        if when < since: continue
        ttl = clean(f("title", a + "title"))
        body = clean(f("description", a + "summary", a + "content"))
        norm = lambda t: re.sub(r"[‘’ʻʼ`´]", "'", t.lower())
        if src.get("keywords") and not any(norm(k) in norm(ttl + " " + body) for k in src["keywords"]): continue
        out.append({"platform": "site", "source": re.sub(r"^https?://(www\.)?", "", src["id"]).split("/")[0],
                    "source_title": "", "role": src["role"], "project": src["project"], "id": "site:" + link,
                    "url": link, "date": when.isoformat(), "format": "maqola", "views": None, "likes": None,
                    "comments": None, "subs": None, "title": ttl, "hook": ttl,
                    "text": body[:1500], "forwarded": False})
    return out


# ---------------- metrics ----------------
def score(posts, min_outlier):
    """Kumar & Solo: success = views vs. the channel's normal (outlier), views/subscribers, ER, not absolute views."""
    by = {}
    for p in posts:
        if p["views"] is not None and not p.get("forwarded"): by.setdefault(p["source"], []).append(p)
    for src, ps in by.items():
        med = statistics.median([p["views"] for p in ps]) or 1
        for p in ps:
            p["outlier"] = round(p["views"] / med, 2)
            p["reach"] = round(p["views"] / p["subs"], 3) if p.get("subs") else None
            p["er"] = round(100 * (p["likes"] or 0) / p["views"], 2) if p["views"] else None
            p["hit"] = len(ps) >= 4 and p["outlier"] >= min_outlier and p.get("_in_window", True)
    for p in posts:
        if p["platform"] == "site": p["hit"] = True  # no public metrics: every new article is a candidate
        p.pop("_in_window", None)
    return posts


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--workspace", default=str(pathlib.Path.home() / "Documents" / "Kontent-zavod"))
    ap.add_argument("--days-tg", type=int, default=14); ap.add_argument("--days-yt", type=int, default=30)
    ap.add_argument("--days-site", type=int, default=14); ap.add_argument("--min-outlier", type=float, default=1.5)
    ap.add_argument("--only", default=""); ap.add_argument("--dry", action="store_true", help="don't update seen.json")
    a = ap.parse_args()
    ws = pathlib.Path(a.workspace).expanduser()
    sources = load_sources(ws / "0-fundament" / "sources.txt")
    if a.only: sources = [s for s in sources if s["platform"] in a.only.split(",")]
    outdir = ws / "1-trendlar" / NOW.astimezone().strftime("%Y-%m-%d"); outdir.mkdir(parents=True, exist_ok=True)
    seen_p = ws / "1-trendlar" / "seen.json"
    seen = set(json.loads(seen_p.read_text())) if seen_p.exists() else set()
    posts, status = [], []
    fn = {"telegram": lambda s: telegram(s, a.days_tg), "youtube": lambda s: youtube(s, a.days_yt),
          "site": lambda s: site(s, a.days_site)}
    for s in sources:
        if s["platform"] not in fn:
            status.append((s, "error", "unknown platform")); continue
        try:
            got = fn[s["platform"]](s); posts += got
            status.append((s, "ok", f"{len(got)} posts"))
        except Exception as e:
            status.append((s, "error", str(e)[:120]))
        print(f"{s['platform']:8} {s['id']:40} {status[-1][1]} {status[-1][2]}", flush=True)
        time.sleep(0.5)
    score(posts, a.min_outlier)
    hits = [p for p in posts if p.get("hit") and p["id"] not in seen]
    hits.sort(key=lambda p: (p["platform"] == "site", -(p.get("outlier") or 0)))
    (outdir / "raw.json").write_text(json.dumps(posts, ensure_ascii=False, indent=1))
    (outdir / "hits.json").write_text(json.dumps(hits, ensure_ascii=False, indent=1))
    cols = ["platform", "project", "role", "source", "date", "format", "views", "subs", "outlier", "reach", "er",
            "likes", "url", "hook"]
    with open(outdir / "hits.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f); w.writerow(cols)
        for p in hits: w.writerow([p.get(c) if p.get(c) is not None else "" for c in cols])
    ok = sum(1 for _, st, _ in status if st == "ok")
    lines = [f"# Trend watching — {outdir.name}", "",
             f"Manbalar: {ok}/{len(status)} ok · postlar: {len(posts)} · yangi hitlar: {len(hits)} "
             f"(min outlier {a.min_outlier}, TG {a.days_tg}d, YT {a.days_yt}d, sayt {a.days_site}d)", "",
             "| platforma | manba | holat | izoh |", "|---|---|---|---|"]
    lines += [f"| {s['platform']} | {s['id']} | {st} | {msg} |" for s, st, msg in status]
    (outdir / "status.md").write_text("\n".join(lines) + "\n")
    if not a.dry:
        seen_p.write_text(json.dumps(sorted(seen | {p["id"] for p in hits})))
    print(f"\nDONE {outdir} · sources ok {ok}/{len(status)} · posts {len(posts)} · new hits {len(hits)}")


if __name__ == "__main__":
    sys.exit(main())
