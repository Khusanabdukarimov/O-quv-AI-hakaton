#!/usr/bin/env python3
"""Library for Kumar & Solo (@solokumi): one piece per post.
Pure stdlib. Dense embeddings via OpenRouter (google/gemini-embedding-2) + BM25 keywords.
Incremental: posts whose file hash is unchanged keep their vectors.
Usage: python3 3-library/build.py"""
import hashlib, json, os, pathlib, re, sys, time, urllib.request
from collections import Counter

LIB = pathlib.Path(__file__).resolve().parent
ROOT = LIB.parent
POSTS = ROOT / "solokumi" / "posts"
STORE = LIB / "store"; STORE.mkdir(exist_ok=True)
MODEL = os.environ.get("OPENROUTER_EMBED_MODEL", "google/gemini-embedding-2")


def load_key():
    for p in (LIB / ".env", pathlib.Path.home() / ".hermes" / ".env"):
        if p.exists():
            for l in p.read_text().splitlines():
                k, _, v = l.strip().partition("=")
                if k in ("OPENROUTER_API_KEY", "STT_OPENROUTER_API_KEY") and v.strip():
                    os.environ.setdefault(k, v.strip().strip('"\''))
    return os.environ.get("OPENROUTER_API_KEY") or os.environ.get("STT_OPENROUTER_API_KEY")


def embed(texts, key):
    out = []
    for i in range(0, len(texts), 16):
        body = json.dumps({"model": MODEL, "input": texts[i:i + 16]}).encode()
        for attempt in range(4):
            try:
                req = urllib.request.Request("https://openrouter.ai/api/v1/embeddings", data=body, headers={
                    "Authorization": "Bearer " + key, "Content-Type": "application/json",
                    "X-Title": "build-artificial-specialist"})
                d = json.load(urllib.request.urlopen(req, timeout=120))
                out += [x["embedding"] for x in sorted(d["data"], key=lambda x: x["index"])]
                break
            except Exception:
                if attempt == 3: raise
                time.sleep(2 ** attempt)
        print(f"  {min(i + 16, len(texts))}/{len(texts)}", flush=True)
    return out


def tokenize(t):  # shared with ask.py
    return re.findall(r"\w+", t.lower())


def parse(path):
    raw = path.read_text(encoding="utf-8")
    meta, body = {}, raw
    if raw.startswith("---\n"):
        end = raw.find("\n---\n", 4)
        if end != -1:
            for line in raw[4:end].splitlines():
                k, _, v = line.partition(":")
                meta[k.strip()] = v.strip().strip('"')
            body = raw[end + 5:]
    return meta, body.strip()


def main():
    key = load_key()
    if not key: sys.exit("No OPENROUTER_API_KEY (looked in 3-library/.env and ~/.hermes/.env)")
    old = {}
    if (STORE / "pieces.json").exists():
        old = {p["id"]: p for p in json.loads((STORE / "pieces.json").read_text())}
    pieces, todo = [], []
    for f in sorted(POSTS.glob("*.md")):
        meta, body = parse(f)
        if not body: continue
        h = hashlib.sha1(body.encode()).hexdigest()
        pid = str(meta.get("id", f.stem))
        if pid in old and old[pid].get("hash") == h:
            pieces.append(old[pid]); continue
        rec = {"id": pid, "title": meta.get("title", ""), "date": meta.get("date", ""),
               "link": meta.get("url", f"https://t.me/solokumi/{pid}"), "file": f.name, "hash": h, "text": body}
        pieces.append(rec); todo.append(rec)
    if todo:
        words = sum(len(r["text"].split()) for r in todo)
        print(f"Embedding {len(todo)} posts (~{words} words) via OpenRouter {MODEL}…")
        for rec, vec in zip(todo, embed([r["text"] for r in todo], key)):
            rec["v"] = vec
    docs = [tokenize(p["title"] + " " + p["text"]) for p in pieces]
    df = Counter(t for d in docs for t in set(d))
    bm25 = {"docs": docs, "df": df, "N": len(docs), "avg_dl": sum(map(len, docs)) / max(1, len(docs))}
    (STORE / "pieces.json").write_text(json.dumps(pieces, ensure_ascii=False))
    (STORE / "bm25.json").write_text(json.dumps(bm25, ensure_ascii=False))
    (STORE / "backend.txt").write_text(f"openrouter {MODEL}\n")
    print(f"The library is ready: {len(pieces)} posts ({len(todo)} new embeddings).")


if __name__ == "__main__":
    main()
