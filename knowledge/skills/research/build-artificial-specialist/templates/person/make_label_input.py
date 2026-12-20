#!/usr/bin/env python3
"""Step 2 stage 2: numbered lines + automatic first-pass labels from the creator's 'Name:' tags.
Nothing in 1-raw/ is changed. Output: _work/label/in/<id>.txt|.lines.json, _work/label/auto/<id>.json"""
import json, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = ROOT / "1-raw"
IN = ROOT / "_work/label/in"; IN.mkdir(parents=True, exist_ok=True)
AUTO = ROOT / "_work/label/auto"; AUTO.mkdir(parents=True, exist_ok=True)
cls = json.loads((RAW / "classification.json").read_text())

# Real speaker tags used by the captioner (anything else ending in ':' is speech).
PERSON_TAGS = {"Narrator", "George", "Steve", "Salman", "Kristin", "Teacher", "Samantha DiCicco",
               "Elisa Galvan", "Nick Rhoades", "Sheri Murphy", "Maggie Arnold", "Michele Cramer",
               "Becky Pfeil", "Jane Tech", "JoAnna Milke", "Cathleen"}
OTHER_TAGS = {"Student", "Students", "All", "Connor", "Makayla", "Olivia", "Izzy", "Alyssa"}
MIXED_TAGS = {"DiCicco and Students": "mixed"}
ALL_TAGS = sorted(PERSON_TAGS | OTHER_TAGS | set(MIXED_TAGS), key=len, reverse=True)
SPLIT_RE = re.compile(r"(?:(?<=^)|(?<=\s))(?<!and )(?=(?:" + "|".join(re.escape(t) for t in ALL_TAGS) + r"):\s)")
TAG_RE = re.compile(r"^(?:(?P<pre>[A-Z][a-z]+\.)\s+)?(?P<tag>[A-Z][A-Za-z.' ]{1,30}?):\s*(?P<rest>.*)$")

for vid, c in cls.items():
    txt = (RAW / f"yt-{vid}.txt").read_text().split("TRANSCRIPT:\n", 1)[1]
    lines, n = [], 0
    for raw in txt.splitlines():
        if raw.startswith("## "):
            lines.append({"chapter": raw[3:]}); continue
        m = re.match(r"^\[(\d\d):(\d\d)\] (.*)$", raw)
        if not m: continue
        # split a caption event wherever a known speaker tag starts, so a switch never sits inside a line
        parts = [q.strip() for q in SPLIT_RE.split(m[3]) if q.strip()]
        for q in parts:
            n += 1
            lines.append({"L": f"L{n:04d}", "t": int(m[1]) * 60 + int(m[2]), "ts": f"{m[1]}:{m[2]}", "text": q})
    (IN / f"{vid}.lines.json").write_text(json.dumps(lines, ensure_ascii=False, indent=1))
    hdr = json.dumps({k: c[k] for k in ("format", "series", "person_role", "people", "speaker_setup")}, ensure_ascii=False)
    body = [f"## CHAPTER {x['chapter']}" if "chapter" in x else f"{x['L']} [{x['ts']}] {x['text']}" for x in lines]
    (IN / f"{vid}.txt").write_text("CLASSIFICATION (from step 1, may contain mistakes): " + hdr + "\n\n" + "\n".join(body) + "\n")

    # first pass: carry the last real tag forward; tag inside a line (e.g. 'Band. Students: Band.') = split
    cur, runs, splits, uncertain = "unknown", [], [], []
    for x in lines:
        if "L" not in x: continue
        m = TAG_RE.match(x["text"])
        tag = m and m["tag"]
        if tag in PERSON_TAGS | OTHER_TAGS | set(MIXED_TAGS):
            if m["pre"]:  # previous speaker finishes, then the tagged one starts
                splits.append({"line": x["L"], "parts": [[cur, ""], [tag, m["rest"].split()[0] if m["rest"] else tag]]})
                runs.append([x["L"], x["L"], cur])
            cur = tag
        if not (m and m["pre"]):
            runs.append([x["L"], x["L"], cur])
    merged = []
    for a, b, k in runs:
        if merged and merged[-1][2] == k: merged[-1][1] = b
        else: merged.append([a, b, k])
    (AUTO / f"{vid}.json").write_text(json.dumps({"id": vid, "runs": merged, "splits": splits,
                                                  "uncertain": uncertain, "teaser": None, "notes": "auto first pass"}, indent=1))
    print(vid, n, "lines,", len(merged), "turns")
