#!/usr/bin/env python3
"""Step 2 stages 4-7: final labels (auto tags + manual overrides) -> 2-speakers/*.md, exchanges, _report.md.
PERSON = Edutopia voice = narrator + every educator on screen (user decision). Students etc. = others."""
import json, re, pathlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW, IN, AUTO = ROOT / "1-raw", ROOT / "_work/label/in", ROOT / "_work/label/auto"
OUT = ROOT / "_work/label/out"; OUT.mkdir(parents=True, exist_ok=True)
SP = ROOT / "2-speakers"; SP.mkdir(exist_ok=True)
cls = json.loads((RAW / "classification.json").read_text())

PERSON = {"Narrator", "George", "Steve", "Salman", "Kristin", "Cathleen", "Teacher", "Samantha DiCicco",
          "Elisa Galvan", "Nick Rhoades", "Sheri Murphy", "Maggie Arnold", "Michele Cramer", "Becky Pfeil",
          "Jane Tech", "JoAnna Milke"}
ROLE = {"Narrator": "Edutopia narrator", "George": "George Lucas (founder, inferred from context)",
        "Steve": "foundation speaker", "Salman": "speaker", "Kristin": "speaker", "Cathleen": "educator",
        "Teacher": "unnamed teacher", "DiCicco and Students": "teacher + class reading in chorus"}
# manual corrections after reading every transcript: (id, line) -> (speaker, uncertain)
OVERRIDE = {("WZVafP_3t00", "L0003"): ("Student", True)}
MONO = {"solo_talk"}

def secs(ts): m, s = ts.split(":"); return int(m) * 60 + int(s)

report = []
for vid, c in cls.items():
    lines = json.loads((IN / f"{vid}.lines.json").read_text())
    auto = json.loads((AUTO / f"{vid}.json").read_text())
    spk = {}
    for a, b, k in auto["runs"]:
        for i in range(int(a[1:]), int(b[1:]) + 1): spk[f"L{i:04d}"] = k
    unc = set()
    for (v, L), (k, u) in OVERRIDE.items():
        if v == vid:
            spk[L] = k
            if u: unc.add(L)
    # validate: every line labelled, every key known
    speech = [x for x in lines if "L" in x]
    assert all(x["L"] in spk for x in speech), vid
    assert "unknown" not in spk.values(), (vid, [l for l, k in spk.items() if k == "unknown"])
    strip = lambda t, k: re.sub(r"^" + re.escape(k) + r":\s*", "", t)
    # turns
    turns, chap = [], None
    for x in lines:
        if "chapter" in x: chap = x["chapter"]; turns.append({"chapter": chap}); continue
        k = spk[x["L"]]; t = strip(x["text"], k)
        last = next((y for y in reversed(turns) if "speaker" in y), None)
        if last and last["speaker"] == k and turns[-1] is last:
            last["text"] += " " + t; last["to"] = x["L"]; last["unc"] |= x["L"] in unc
        else:
            turns.append({"speaker": k, "time": x["ts"], "from": x["L"], "to": x["L"], "text": t,
                          "unc": x["L"] in unc, "chap": chap, "person": k in PERSON})
    T = [t for t in turns if "speaker" in t]
    out = {"id": vid, "people": sorted({t["speaker"] for t in T}),
           "person_keys": sorted({t["speaker"] for t in T if t["person"]}),
           "runs": [[t["from"], t["to"], t["speaker"]] for t in T], "splits": [], "uncertain": sorted(unc),
           "teaser": None, "notes": "labels from creator-uploaded caption tags; overrides: " +
           str([L for (v, L) in OVERRIDE if v == vid])}
    (OUT / f"{vid}.json").write_text(json.dumps(out, ensure_ascii=False, indent=1))

    link = lambda ts: f"https://www.youtube.com/watch?v={vid}&t={secs(ts)}"
    md = [f"# {c['title']}", "", f"Link: https://www.youtube.com/watch?v={vid} · {c['format']} · {c['series']}", "",
          "| speaker | counts as | about |", "|---|---|---|"]
    for p in out["people"]:
        md.append(f"| {p} | {'PERSON (Edutopia voice)' if p in PERSON else 'other'} | {ROLE.get(p, '')} |")
    md.append("")
    for t in turns:
        if "speaker" not in t: md += ["", f"## {t['chapter']}", ""]; continue
        md.append(f"**{t['speaker']}**{' (?)' if t['unc'] else ''} [{t['time']}]({link(t['time'])}): {t['text']}")
    (SP / f"{vid}.md").write_text("\n".join(md) + "\n")

    # exchanges
    ex = []
    if c["format"] in MONO:
        buf, start = [], None
        sents = re.split(r"(?<=[.!?])\s+", T[0]["text"]) if len(T) == 1 else [t["text"] for t in T]
        for s_ in sents:
            buf.append(s_)
            if sum(len(b.split()) for b in buf) >= 90:
                ex.append(" ".join(buf)); buf = []
        if buf: ex.append(" ".join(buf))
        units = [{"id": vid, "title": c["title"], "date": c["date"], "format": c["format"], "series": c["series"],
                  "chapter": None, "teaser": False, "context": [],
                  "person": {"speaker": "Narrator", "time": T[0]["time"], "text": e, "uncertain": False},
                  "link": link(T[0]["time"])} for e in ex]
    else:
        units, ctx = [], []
        for t in T:
            if t["person"]:
                units.append({"id": vid, "title": c["title"], "date": c["date"], "format": c["format"],
                              "series": c["series"], "chapter": t["chap"], "teaser": False,
                              "context": ctx, "person": {"speaker": t["speaker"], "time": t["time"],
                                                         "text": t["text"], "uncertain": t["unc"]},
                              "link": link(t["time"])})
                ctx = []
            else:
                ctx.append({"speaker": t["speaker"], "role": ROLE.get(t["speaker"], "student/other"),
                            "time": t["time"], "text": t["text"], "uncertain": t["unc"]})
    with open(SP / f"{vid}.exchanges.jsonl", "w") as f:
        for u in units: f.write(json.dumps(u, ensure_ascii=False) + "\n")
    emd = [f"# Exchanges — {c['title']}", ""]
    for i, u in enumerate(units, 1):
        emd.append(f"### {i}. [{u['person']['time']}]({u['link']})")
        for x in u["context"]: emd.append(f"> **{x['speaker']}**: {x['text']}")
        emd += [f"**{u['person']['speaker']}** → {u['person']['text']}", ""]
    (SP / f"{vid}.exchanges.md").write_text("\n".join(emd))

    pw = sum(len(t["text"].split()) for t in T if t["person"]); aw = sum(len(t["text"].split()) for t in T)
    report.append(dict(id=vid, title=c["title"], format=c["format"], lines=len(speech), turns=len(T),
                       share=round(100 * pw / aw) if aw else 0, ex=len(units),
                       unc=round(100 * len(unc) / len(speech), 1)))

rep = ["# Step 2 report — Edutopia", "", "| id | format | lines | turns | PERSON words % | exchanges | uncertain % | title |",
       "|---|---|---|---|---|---|---|---|"]
for r in report:
    rep.append(f"| {r['id']} | {r['format']} | {r['lines']} | {r['turns']} | {r['share']} | {r['ex']} | {r['unc']} | {r['title']} |")
rep.append(f"\nTotal exchanges: {sum(r['ex'] for r in report)}; splits not found: 0")
(SP / "_report.md").write_text("\n".join(rep) + "\n")
print("\n".join(rep))
