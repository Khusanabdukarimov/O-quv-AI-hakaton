#!/usr/bin/env python3
"""Index articles/*.md (from collect.py) into ~350-word pieces; embed only new articles. Stdlib only."""
import json, pathlib, re, sys
from collections import Counter
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from lib_common import load_key, embed, tokenize  # noqa: E402
LIB = pathlib.Path(__file__).resolve().parent; ROOT = LIB.parent
STORE = LIB / "store"; STORE.mkdir(exist_ok=True)
TARGET = 350

def main():
    key = load_key() or sys.exit("No OPENROUTER_API_KEY")
    meta = [json.loads(l) for l in (ROOT / "articles.jsonl").read_text().splitlines() if l.strip()]
    pieces = json.loads((STORE / "pieces.json").read_text()) if (STORE / "pieces.json").exists() else []
    done = {p["id"] for p in pieces}
    new = []
    for m in meta:
        if m["id"] in done: continue
        body = (ROOT / m["file"]).read_text().split("\n\n", 1)[1]
        paras, buf = [x.strip() for x in body.split("\n") if x.strip()], []
        chunks = []
        for para in paras:
            buf.append(para)
            if len(" ".join(buf).split()) >= TARGET: chunks.append(" ".join(buf)); buf = []
        if buf:
            if chunks and len(" ".join(buf).split()) < 80: chunks[-1] += " " + " ".join(buf)
            else: chunks.append(" ".join(buf))
        for i, ch in enumerate(chunks):
            new.append({"pid": f"{m['id']}#{i}", "id": m["id"], "title": m["title"], "date": (m["date"] or "").replace("-", ""),
                        "format": "article", "series": m["site"], "chapter": None, "speaker": m["site_name"],
                        "link": f"{m['site_name']} — “{m['title']}” ({m['date'] or 'n.d.'}) {m['url']}",
                        "context": [], "person": ch})
    if new:
        print(f"Embedding {len(new)} pieces from {len({p['id'] for p in new})} new articles…", flush=True)
        vecs = embed([f"{p['title']}: {p['person']}" for p in new], key)
        for p, v in zip(new, vecs): p["v_person"] = v
        pieces += new
    docs = [tokenize(p["title"] + " " + p["person"]) for p in pieces]
    df = Counter(t for d in docs for t in set(d))
    (STORE / "pieces.json").write_text(json.dumps(pieces, ensure_ascii=False))
    (STORE / "bm25.json").write_text(json.dumps({"docs": docs, "df": df, "N": len(docs), "avg_dl": sum(map(len, docs)) / max(1, len(docs))}))
    print(f"The library is ready: {len(pieces)} pieces from {len({p['id'] for p in pieces})} articles.")

if __name__ == "__main__":
    main()
