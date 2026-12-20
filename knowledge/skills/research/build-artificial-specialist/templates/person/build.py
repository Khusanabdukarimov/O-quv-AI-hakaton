#!/usr/bin/env python3
"""Step 3: build the library of moments from 2-speakers/*.exchanges.jsonl.
Pure stdlib. Dense embeddings via OpenRouter (google/gemini-embedding-2) + BM25 keywords.
Each piece is embedded twice: by its CONTEXT (what others said) and by the PERSON's words.
Incremental: items whose exchanges file hash is unchanged are reused.
Usage: python3 3-library/build.py"""
import hashlib, json, os, pathlib, re, sys, time, urllib.request, math
from collections import Counter

LIB = pathlib.Path(__file__).resolve().parent
ROOT = LIB.parent
SP = ROOT / "2-speakers"
STORE = LIB / "store"; STORE.mkdir(exist_ok=True)
MODEL = os.environ.get("OPENROUTER_EMBED_MODEL", "google/gemini-embedding-2")
SHORT, LONG, MONO = 15, 500, 300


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
    for i in range(0, len(texts), 32):
        body = json.dumps({"model": MODEL, "input": texts[i:i + 32]}).encode()
        for attempt in range(4):
            try:
                req = urllib.request.Request("https://openrouter.ai/api/v1/embeddings", data=body, headers={
                    "Authorization": "Bearer " + key, "Content-Type": "application/json",
                    "X-Title": "build-artificial-specialist"})
                d = json.load(urllib.request.urlopen(req, timeout=90))
                out += [x["embedding"] for x in sorted(d["data"], key=lambda x: x["index"])]
                break
            except Exception as e:
                if attempt == 3: raise
                time.sleep(2 ** attempt)
    return out


def tokenize(t):  # shared with ask.py
    return re.findall(r"\w+", t.lower())


def ctx_text(ctx):
    return " ".join(f"{c['speaker']} ({c['role']}): {c['text']}" for c in ctx)


def cut(units):
    """exchanges -> pieces (merge very short PERSON turns forward, split very long ones, monologue ~300w)"""
    pieces, carry = [], None
    for u in units:
        if u.get("teaser") or u["person"].get("uncertain"):
            continue
        if not u["context"] and u["format"] == "solo_talk":
            pieces.append(dict(u, ctx=[], words=u["person"]["text"])); continue
        if carry:  # previous short turn + its context go in front of this one
            u = dict(u, context=carry["context"] + [{"speaker": carry["person"]["speaker"], "role": "PERSON (earlier)",
                     "time": carry["person"]["time"], "text": carry["person"]["text"], "uncertain": False}] + u["context"],
                     link=carry["link"], person=dict(u["person"]))
            carry = None
        if len(u["person"]["text"].split()) < SHORT:
            carry = u; continue
        words = u["person"]["text"].split()
        if len(words) > LONG:
            sents, buf = re.split(r"(?<=[.!?])\s+", u["person"]["text"]), []
            for s in sents:
                buf.append(s)
                if len(" ".join(buf).split()) >= LONG // 2:
                    pieces.append(dict(u, ctx=u["context"], words=" ".join(buf))); buf = []
            if buf: pieces.append(dict(u, ctx=u["context"], words=" ".join(buf)))
        else:
            pieces.append(dict(u, ctx=u["context"], words=u["person"]["text"]))
    if carry:
        pieces.append(dict(carry, ctx=carry["context"], words=carry["person"]["text"]))
    # merge monologue units to ~300 words
    out, buf = [], None
    for p in pieces:
        if p["format"] == "solo_talk" and not p["ctx"]:
            if buf and buf["id"] == p["id"] and len((buf["words"] + " " + p["words"]).split()) <= MONO + 60:
                buf["words"] += " " + p["words"]; continue
            if buf: out.append(buf)
            buf = dict(p); continue
        if buf: out.append(buf); buf = None
        out.append(p)
    if buf: out.append(buf)
    return out


def main():
    key = load_key()
    if not key: sys.exit("No OPENROUTER_API_KEY (looked in 3-library/.env and ~/.hermes/.env)")
    old = {}
    if (STORE / "pieces.json").exists():
        for p in json.loads((STORE / "pieces.json").read_text()):
            old.setdefault(p["id"], []).append(p)
    hashes_old = json.loads((STORE / "hashes.json").read_text()) if (STORE / "hashes.json").exists() else {}
    pieces, hashes, new_texts, new_refs = [], {}, [], []
    for f in sorted(SP.glob("*.exchanges.jsonl")):
        vid = f.name.split(".")[0]
        h = hashlib.sha1(f.read_bytes()).hexdigest(); hashes[vid] = h
        if hashes_old.get(vid) == h and vid in old:
            pieces += old[vid]; continue
        units = [json.loads(l) for l in f.read_text().splitlines() if l.strip()]
        for i, p in enumerate(cut(units)):
            rec = {"pid": f"{vid}#{i:03d}", "id": vid, "title": p["title"], "date": p["date"], "format": p["format"],
                   "series": p["series"], "chapter": p.get("chapter"), "link": p["link"],
                   "speaker": p["person"]["speaker"], "context": p["ctx"], "person": p["words"]}
            pieces.append(rec)
            new_refs.append((rec, "v_person")); new_texts.append(rec["person"])
            if rec["context"]:
                new_refs.append((rec, "v_context")); new_texts.append(ctx_text(rec["context"]))
    words = sum(len(t.split()) for t in new_texts)
    if new_texts:
        print(f"Embedding {len(new_texts)} texts (~{words} words, ~{int(words*1.4)} tokens) via OpenRouter {MODEL}…")
        for (rec, field), vec in zip(new_refs, embed(new_texts, key)):
            rec[field] = vec
    # BM25 over context + person text
    docs = [tokenize(ctx_text(p["context"]) + " " + p["person"]) for p in pieces]
    df = Counter(t for d in docs for t in set(d))
    bm25 = {"docs": docs, "df": df, "N": len(docs), "avg_dl": sum(map(len, docs)) / max(1, len(docs))}
    (STORE / "pieces.json").write_text(json.dumps(pieces, ensure_ascii=False))
    (STORE / "bm25.json").write_text(json.dumps(bm25, ensure_ascii=False))
    (STORE / "hashes.json").write_text(json.dumps(hashes, indent=1))
    (STORE / "backend.txt").write_text(f"openrouter {MODEL}\n")
    print(f"The library is ready: {len(pieces)} pieces from {len(hashes)} items "
          f"({len(new_texts)} new embeddings).")


if __name__ == "__main__":
    main()
