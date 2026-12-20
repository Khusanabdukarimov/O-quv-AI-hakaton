import re, pathlib, json, sys, random
norm = lambda s: re.sub(r"[^a-z0-9]+", " ", s.lower()).strip()
PERSON = json.load(open("_work/person_keys.json")) if pathlib.Path("_work/person_keys.json").exists() else None
# PERSON text per item from exchanges
ptext = {}
for f in pathlib.Path("2-speakers").glob("*.exchanges.jsonl"):
    vid = f.name.split(".")[0]
    ptext[vid] = norm(" ".join(json.loads(l)["person"]["text"] for l in f.read_text().splitlines()))
allp = " ".join(ptext.values())
files = sys.argv[1:]
bad, total = [], 0
for fp in files:
    t = pathlib.Path(fp).read_text()
    qs = [q for line in t.splitlines() for q in re.findall(r'[\"“]([^\"”\n]{12,400})[\"”]', line) if "](" not in q and "→" not in q]
    for q in qs:
        parts = [p for p in re.split(r"\.\.\.|…", q) if len(norm(p).split()) >= 3]
        if not parts: continue
        total += 1
        if not all(norm(p) in allp for p in parts):
            bad.append((fp.split("/")[-1], q[:120]))
print("quotes checked:", total, "not found in PERSON lines:", len(bad))
for b in bad[:40]: print("  ", b)
