#!/usr/bin/env python3
"""Steps 2-3 for a BOOK: every line is the author's (monologue; embedded classroom transcripts are
summaries of other researchers' meta-analyses stay in). Cut 1-raw/file-*.txt into ~300-word
pieces that never cross a technique/section boundary, keep the PDF page, embed via OpenRouter, BM25.
Writes 2-speakers/<id>.exchanges.jsonl + _report.md (monologue units) and 3-library/store/.
Usage: python3 3-library/build.py   (incremental by file hash)"""
import hashlib, json, pathlib, re, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from lib_common import load_key, embed, tokenize  # noqa: E402

LIB = pathlib.Path(__file__).resolve().parent
ROOT = LIB.parent
RAW, SP = ROOT / "1-raw", ROOT / "2-speakers"
STORE = LIB / "store"; STORE.mkdir(exist_ok=True); SP.mkdir(exist_ok=True)
TARGET = 300
BOOK = "Visible Learning"


def units_for(path):
    cls = json.loads((RAW / "classification.json").read_text())
    vid = path.stem.replace("file-", "")
    c = cls[vid]
    text = path.read_text().split("TEXT:\n", 1)[1]
    section, page, buf, start, out = c["title"], None, [], None, []

    def flush():
        nonlocal buf, start
        t = " ".join(buf).strip()
        if len(t.split()) >= 25:
            out.append({"id": vid, "title": c["title"], "date": "2009", "format": "book", "series": BOOK,
                        "chapter": section, "teaser": False, "context": [],
                        "person": {"speaker": "John Hattie", "time": f"p.{start}", "text": t, "uncertain": False},
                        "link": f"{BOOK}, PDF p.{start} — {section}"})
        buf, start = [], None

    for line in text.splitlines():
        m = re.match(r"^## \[p\.(\d+)\]$", line)
        if m: page = int(m[1]); continue
        if line.startswith("### "):
            flush(); section = line[4:].strip(); continue
        line = line.strip()
        if not line: continue
        if start is None: start = page
        buf.append(line)
        n = len(" ".join(buf).split())
        if (n >= TARGET and re.search(r"[.!?”\"]$", line)) or n >= TARGET * 1.5:  # tables have no sentence ends
            flush()
    flush()
    # in-section notes (endnotes) are references, not the author's argument
    return [u for u in out if u["chapter"] != "Notes"]


def main():
    key = load_key()
    if not key: sys.exit("No OPENROUTER_API_KEY")
    old = {}
    if (STORE / "pieces.json").exists():
        for p in json.loads((STORE / "pieces.json").read_text()): old.setdefault(p["id"], []).append(p)
    hashes_old = json.loads((STORE / "hashes.json").read_text()) if (STORE / "hashes.json").exists() else {}
    pieces, hashes, new, rep = [], {}, [], []
    for f in sorted(RAW.glob("file-*.txt")):
        vid = f.stem.replace("file-", "")
        h = hashlib.sha1(f.read_bytes()).hexdigest(); hashes[vid] = h
        units = units_for(f)
        with open(SP / f"{vid}.exchanges.jsonl", "w") as o:
            for u in units: o.write(json.dumps(u, ensure_ascii=False) + "\n")
        rep.append((vid, units[0]["title"] if units else vid, len(units), sum(len(u["person"]["text"].split()) for u in units)))
        if hashes_old.get(vid) == h and vid in old:
            pieces += old[vid]; continue
        for i, u in enumerate(units):
            rec = {"pid": f"{vid}#{i:03d}", "id": vid, "title": u["title"], "date": "2009", "format": "book",
                   "series": BOOK, "chapter": u["chapter"], "link": u["link"], "speaker": "John Hattie",
                   "context": [], "person": u["person"]["text"], "page": u["person"]["time"]}
            pieces.append(rec); new.append(rec)
    (SP / "_report.md").write_text("# Step 2 report — book (monologue: all text is the author's)\n\n| id | title | pieces | words |\n|---|---|---|---|\n"
                                   + "\n".join(f"| {a} | {b} | {c} | {d} |" for a, b, c, d in rep) + "\n")
    if new:
        words = sum(len(p["person"].split()) for p in new)
        print(f"Embedding {len(new)} pieces (~{words} words, ~{int(words * 1.35)} tokens)…")
        vecs = embed([f"{p['chapter']}: {p['person']}" for p in new], key)
        for p, v in zip(new, vecs): p["v_person"] = v
    docs = [tokenize(p["chapter"] + " " + p["person"]) for p in pieces]
    from collections import Counter
    df = Counter(t for d in docs for t in set(d))
    (STORE / "pieces.json").write_text(json.dumps(pieces, ensure_ascii=False))
    (STORE / "bm25.json").write_text(json.dumps({"docs": docs, "df": df, "N": len(docs),
                                                 "avg_dl": sum(map(len, docs)) / max(1, len(docs))}))
    (STORE / "hashes.json").write_text(json.dumps(hashes, indent=1))
    print(f"The library is ready: {len(pieces)} pieces from {len(hashes)} items ({len(new)} new).")


if __name__ == "__main__":
    main()
