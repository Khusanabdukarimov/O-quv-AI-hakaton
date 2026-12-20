#!/usr/bin/env python3
"""Pedagogy articles: collect → fetch → index.  Run with ~/.hermes/cache/scratch/ytenv/bin/python
  collect.py --backfill 100   # first load: newest ~100 per site
  collect.py --daily          # new articles since last run (cap 30/site); writes _work/new_today.json
Output: articles/<site>/<id>.md, articles.jsonl (meta), then 3-library/build.py embeds new pieces."""
import argparse, hashlib, json, pathlib, re, sys, time, datetime as dt
from concurrent.futures import ThreadPoolExecutor
from curl_cffi import requests
import trafilatura

ROOT = pathlib.Path(__file__).resolve().parent
ART = ROOT / "articles"; ART.mkdir(exist_ok=True)
META = ROOT / "articles.jsonl"
WORK = ROOT / "_work"; WORK.mkdir(exist_ok=True)
SOURCES = json.loads((ROOT / "sources.json").read_text())
UA = "chrome"


def get(url, tries=3):
    for i in range(tries):
        try:
            r = requests.get(url, impersonate=UA, timeout=40)
            if r.status_code == 200: return r.text
            if r.status_code in (403, 404, 410): return None
        except Exception:
            pass
        time.sleep(3 * (i + 1))
    return None


def parse_urlset(t):
    out = []
    for blk in re.findall(r"<url>(.*?)</url>", t or "", re.S):
        loc = re.search(r"<loc>([^<]+)</loc>", blk)
        lm = re.search(r"<lastmod>([^<]+)</lastmod>", blk) or re.search(r"<news:publication_date>([^<]+)<", blk)
        if loc: out.append((loc.group(1).strip(), lm.group(1)[:10] if lm else ""))
    return out


def parse_rss(t):
    out = []
    for it in re.findall(r"<(?:item|entry)>(.*?)</(?:item|entry)>", t or "", re.S):
        l = re.search(r"<link>([^<]+)</link>", it) or re.search(r'<link[^>]+href="([^"]+)"', it)
        d = re.search(r"<(?:pubDate|published|updated)>([^<]+)<", it)
        ds = ""
        if d:
            v = d.group(1).strip()
            try: ds = dt.datetime.strptime(v[5:16], "%d %b %Y").strftime("%Y-%m-%d")
            except Exception: ds = v[:10] if re.match(r"\d{4}-", v) else ""
        if l: out.append((l.group(1).strip(), ds))
    return out


def candidates(src, limit):
    c = []
    if src.get("index"):
        t = get(src["index"]) or ""
        kids = [k for k in re.findall(r"<loc>([^<]+)</loc>", t) if re.search(src["child_regex"], k)]
        kids.sort(key=lambda k: int((re.findall(r"(\d+)\.xml$", k) or ["1"])[0]))
        for k in kids[-src.get("take_last", 2):]: c += parse_urlset(get(k))
    for sm in src.get("sitemaps", []): c += parse_urlset(get(sm))
    if src.get("monthly"):
        d = dt.date.today().replace(day=1)
        for _ in range(src.get("months", 2)):
            c += [(u, x or d.isoformat()) for u, x in parse_urlset(get(src["monthly"].format(ym=d.strftime("%Y%m"))))]
            d = (d - dt.timedelta(days=1)).replace(day=1)
    if src.get("wpfeed"):
        for page in range(1, 12):
            items = parse_rss(get(f"{src['wpfeed']}?paged={page}"))
            if not items: break
            c += items
            if len(c) >= limit * 1.3: break
    for f in src.get("rss", []): c += parse_rss(get(f))
    for lp in src.get("listing", []):
        t = get(lp) or ""
        c += [(src["base"] + h, "") for h in re.findall(src["link_regex"], t)]
    pat = re.compile(src["url_pattern"])
    dedup = {}
    for u, d in c:
        u = u.replace("&amp;", "&").split("#")[0]
        if "?" in u and src["id"] != "merlot": u = u.split("?")[0]
        if not pat.search(u): continue
        if src.get("min_date") and d and d < src["min_date"]: continue
        if u not in dedup or d > dedup[u]: dedup[u] = d
    return sorted(dedup.items(), key=lambda x: x[1], reverse=True)


def fetch_site(src, cands, limit, seen):
    got = []
    for u, d in cands:
        if len(got) >= limit: break
        if u in seen: continue
        html = get(u)
        time.sleep(src.get("delay", 1.5))
        if not html: continue
        meta = trafilatura.extract_metadata(html)
        text = trafilatura.extract(html, include_comments=False, include_tables=True, favor_precision=True)
        if not text or len(text.split()) < 150: continue
        title = (meta.title if meta and meta.title else u.rstrip("/").split("/")[-1]).strip()
        date = (meta.date if meta and meta.date else d) or ""
        author = (meta.author if meta and meta.author else "") or ""
        aid = hashlib.sha1(u.encode()).hexdigest()[:12]
        p = ART / src["id"] / f"{aid}.md"; p.parent.mkdir(exist_ok=True)
        p.write_text(f"TITLE: {title}\nSITE: {src['name']}\nURL: {u}\nDATE: {date}\nAUTHOR: {author}\n\n{text}\n", encoding="utf-8")
        got.append({"id": aid, "site": src["id"], "site_name": src["name"], "url": u, "title": title,
                    "date": date, "author": author, "words": len(text.split()), "file": str(p.relative_to(ROOT)),
                    "added": dt.date.today().isoformat()})
    return got


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--backfill", type=int)
    ap.add_argument("--daily", action="store_true")
    ap.add_argument("--only")
    a = ap.parse_args()
    limit = a.backfill or 30
    seen = set()
    if META.exists():
        seen = {json.loads(l)["url"] for l in META.read_text().splitlines() if l.strip()}
    srcs = [s for s in SOURCES if not a.only or s["id"] == a.only]

    def run(src):
        try:
            c = candidates(src, limit)
            if a.daily:  # only items newer than the newest we already have from that site (or unseen in feed top)
                c = c[: limit * 2]
            r = fetch_site(src, c, limit, seen)
            print(f"{src['id']}: {len(c)} candidates → {len(r)} new", flush=True)
            return r
        except Exception as e:
            print(f"{src['id']}: ERROR {e}", flush=True); return []

    with ThreadPoolExecutor(max_workers=5) as ex:
        new = [x for r in ex.map(run, srcs) for x in r]
    with open(META, "a") as f:
        for x in new: f.write(json.dumps(x, ensure_ascii=False) + "\n")
    (WORK / "new_today.json").write_text(json.dumps(new, ensure_ascii=False, indent=1))
    print(f"TOTAL new: {len(new)}")


if __name__ == "__main__":
    main()
