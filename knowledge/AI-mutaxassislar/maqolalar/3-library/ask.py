#!/usr/bin/env python3
"""Ask the library. Hybrid search: dense (context + PERSON vectors) fused with BM25 via reciprocal rank.
Usage: python3 3-library/ask.py "<question>" [-k 6] [--format X] [--series "..."] [--since 2023] [--json]"""
import argparse, json, math, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from lib_common import load_key, embed, tokenize, LIB  # noqa: E402
STORE = LIB / "store"


def cos(a, b):
    s = sum(x * y for x, y in zip(a, b))
    return s / (math.sqrt(sum(x * x for x in a)) * math.sqrt(sum(y * y for y in b)) or 1)


def bm25_scores(q, bm, k1=1.5, b=0.75):
    N, avg = bm["N"], bm["avg_dl"] or 1
    out = []
    for d in bm["docs"]:
        s, dl = 0.0, len(d)
        for t in set(q):
            f = d.count(t)
            if not f: continue
            n = bm["df"].get(t, 0)
            idf = math.log(1 + (N - n + 0.5) / (n + 0.5))
            s += idf * f * (k1 + 1) / (f + k1 * (1 - b + b * dl / avg))
        out.append(s)
    return out


def search(question, k=6, fmt=None, series=None, since=None, book=None):
    pieces = json.loads((STORE / "pieces.json").read_text())
    bm = json.loads((STORE / "bm25.json").read_text())
    qv = embed([question], load_key())[0]
    dense = [max(cos(qv, p["v_person"]), cos(qv, p["v_context"]) if p.get("v_context") else -1) for p in pieces]
    kw = bm25_scores(tokenize(question), bm)
    rank = lambda xs: {i: r for r, i in enumerate(sorted(range(len(xs)), key=lambda i: -xs[i]))}
    rd, rk = rank(dense), rank(kw)
    fused = [(1 / (60 + rd[i]) + (1 / (60 + rk[i]) if kw[i] > 0 else 0), i) for i in range(len(pieces))]
    res = []
    for s, i in sorted(fused, reverse=True):
        p = pieces[i]
        if fmt and p["format"] != fmt: continue
        if series and (p["series"] or "") != series: continue
        if book and p["id"] != book: continue
        if since and str(p["date"])[:4] < str(since): continue
        if any(q["id"] == p["id"] for _, _, q in res): continue  # one piece per article/book part
        res.append((s, dense[i], p))
        if len(res) == k: break
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("question"); ap.add_argument("-k", type=int, default=6)
    ap.add_argument("--format"); ap.add_argument("--series"); ap.add_argument("--since")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--book", help="book id filter, e.g. soloveychik-pedagogika")
    a = ap.parse_args()
    res = search(a.question, a.k, a.format, a.series, a.since, a.book)
    if a.json:
        print(json.dumps([{k: v for k, v in p.items() if not k.startswith("v_")} | {"score": s} for s, _, p in res],
                         ensure_ascii=False, indent=1)); return
    for n, (s, d, p) in enumerate(res, 1):
        print(f"\n[#{n} score={s:.4f} sim={d:.3f}] {p['link']}")
        for c in p["context"]:
            print(f"  CONTEXT ({c['speaker']}, {c['role']}): {c['text']}")
        print(f"  {p['speaker']}: {p['person']}")


if __name__ == "__main__":
    main()
