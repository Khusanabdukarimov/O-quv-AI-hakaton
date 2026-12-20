#!/usr/bin/env python3
"""Step 1 A5-A6 + E + F: meta, txt conversion, quality table, sources.md."""
import json, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
CAP = ROOT / "1-raw" / "captions"
RAW = ROOT / "1-raw"

def mmss(ms):
    s = int(ms // 1000)
    return f"{s//60:02d}:{s%60:02d}"

def pick_track(info, vid):
    subs = info.get("subtitles") or {}
    auto = info.get("automatic_captions") or {}
    for code in ("en", "en-US", "en-GB"):
        if code in subs and (CAP / f"{vid}.{code}.json3").exists():
            return code, "creator-uploaded"
    if (CAP / f"{vid}.en-orig.json3").exists():
        return "en-orig", "auto (original language)"
    if "en" in auto and (CAP / f"{vid}.en.json3").exists():
        return "en", "auto"
    return None, None

def lines_from_json3(p):
    d = json.loads(p.read_text())
    out = []
    for ev in d.get("events", []):
        segs = ev.get("segs")
        if not segs:
            continue
        txt = "".join(s.get("utf8", "") for s in segs).replace("\n", " ").strip()
        if not txt:
            continue
        out.append((ev.get("tStartMs", 0), ev.get("dDurationMs", 0), txt))
    return out

rows = []
for info_p in sorted(CAP.glob("*.info.json")):
    info = json.loads(info_p.read_text())
    vid = info["id"]
    meta = {k: info.get(k) for k in ("id", "title", "upload_date", "duration", "view_count",
                                      "description", "chapters", "tags", "language", "webpage_url",
                                      "channel", "categories")}
    meta["playlists"] = info.get("playlist_title")
    meta["subtitle_langs"] = sorted((info.get("subtitles") or {}).keys())
    (RAW / "meta" / f"{vid}.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2))

    code, kind = pick_track(info, vid)
    if not code:
        rows.append(dict(id=vid, title=info.get("title"), status="no captions"))
        continue
    lines = lines_from_json3(CAP / f"{vid}.{code}.json3")
    chapters = info.get("chapters") or []
    d = info.get("upload_date") or ""
    date = f"{d[:4]}-{d[4:6]}-{d[6:]}" if d else "?"
    dur = info.get("duration") or 0
    head = [
        f"TITLE: {info.get('title')}",
        f"LINK: https://www.youtube.com/watch?v={vid}",
        f"DATE: {date}",
        f"DURATION: {dur//60}:{dur%60:02d}",
        f"CHANNEL: {info.get('channel')}",
        f"PLAYLISTS: {info.get('playlist_title') or '-'}",
        f"TAGS: {', '.join(info.get('tags') or []) or '-'}",
        f"CAPTIONS: {code} ({kind})",
        "CHAPTERS:" + ("" if chapters else " -"),
    ]
    for c in chapters:
        head.append(f"  [{mmss(c['start_time']*1000)}] {c.get('title')}")
    head += ["DESCRIPTION:", info.get("description") or "-", "", "TRANSCRIPT:"]
    body, ci = [], 0
    for t, _, txt in lines:
        while ci < len(chapters) and chapters[ci]["start_time"] * 1000 <= t:
            body.append(f"## [{mmss(chapters[ci]['start_time']*1000)}] {chapters[ci].get('title')}")
            ci += 1
        body.append(f"[{mmss(t)}] {txt}")
    (RAW / f"yt-{vid}.txt").write_text("\n".join(head + body) + "\n", encoding="utf-8")

    words = sum(len(x[2].split()) for x in lines)
    last = (lines[-1][0] + lines[-1][1]) / 1000 if lines else 0
    gaps = [(lines[i+1][0] - (lines[i][0] + lines[i][1])) / 1000 for i in range(len(lines)-1)]
    first_gap = lines[0][0] / 1000 if lines else 0
    gt = max(gaps + [first_gap, max(0, dur - last)]) if lines else dur
    marks = sum(1 for x in lines if x[2].startswith(">>") or " >> " in x[2])
    full = " ".join(x[2] for x in lines).lower()
    tw = [w for w in re.findall(r"[a-z]{5,}", (info.get("title") or "").lower())]
    hit = sum(1 for w in tw if w in full)
    rows.append(dict(id=vid, title=info.get("title"), date=date, dur=dur, track=f"{code} ({kind})",
                     words=words, cov=round(100*last/dur) if dur else 0,
                     wpm=round(words/(dur/60)) if dur else 0, gap=round(gt), marks=marks,
                     title_hit=f"{hit}/{len(tw)}", status="ok"))

json.dump(rows, open(ROOT / "_work" / "quality.json", "w"), indent=2)
md = ["# sources.md", "", "| # | type | date | min | words | status | title | link |", "|---|---|---|---|---|---|---|---|"]
for i, r in enumerate(rows, 1):
    md.append(f"| {i} | youtube | {r.get('date','?')} | {round(r.get('dur',0)/60,1)} | {r.get('words','-')} | {r['status']} | {r['title']} | https://www.youtube.com/watch?v={r['id']} |")
(RAW / "sources.md").write_text("\n".join(md) + "\n")
print("| id | track | min | words | cov% | wpm | max gap s | >> | title words |")
for r in rows:
    print(f"| {r['id']} | {r.get('track')} | {round(r.get('dur',0)/60,1)} | {r.get('words')} | {r.get('cov')} | {r.get('wpm')} | {r.get('gap')} | {r.get('marks')} | {r.get('title_hit')} |")
print("TOTAL words:", sum(r.get("words", 0) for r in rows), "files:", sum(r["status"] == "ok" for r in rows))
