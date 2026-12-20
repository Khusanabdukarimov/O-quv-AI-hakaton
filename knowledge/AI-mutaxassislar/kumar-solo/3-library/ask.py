#!/usr/bin/env python3
"""Ask the Kumar & Solo library. Hybrid: dense (OpenRouter) fused with BM25 via reciprocal rank.
Usage: python3 3-library/ask.py "<savol / вопрос>" [-k 6] [--since 2025] [--full]"""
import argparse, json, math, pathlib, sys
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from build import load_key, embed, tokenize, STORE  # noqa: E402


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
            s += math.log(1 + (N - n + 0.5) / (n + 0.5)) * f * (k1 + 1) / (f + k1 * (1 - b + b * dl / avg))
        out.append(s)
    return out


def search(question, k=6, since=None):
    pieces = json.loads((STORE / "pieces.json").read_text())
    bm = json.loads((STORE / "bm25.json").read_text())
    qv = embed([question], load_key())[0]
    dense = [cos(qv, p["v"]) for p in pieces]
    kw = bm25_scores(tokenize(question), bm)
    rank = lambda xs: {i: r for r, i in enumerate(sorted(range(len(xs)), key=lambda i: -xs[i]))}
    rd, rk = rank(dense), rank(kw)
    fused = sorted(((1 / (60 + rd[i]) + (1 / (60 + rk[i]) if kw[i] > 0 else 0), i) for i in range(len(pieces))),
                   reverse=True)
    res = []
    for s, i in fused:
        if since and str(pieces[i]["date"])[:4] < str(since): continue
        res.append((s, dense[i], pieces[i]))
        if len(res) == k: break
    return res


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("question"); ap.add_argument("-k", type=int, default=6)
    ap.add_argument("--since"); ap.add_argument("--full", action="store_true", help="print whole posts")
    a = ap.parse_args()
    for n, (s, d, p) in enumerate(search(a.question, a.k, a.since), 1):
        text = p["text"] if a.full or len(p["text"]) < 2500 else p["text"][:2500] + " …[--full]"
        print(f"\n## [#{n} score={s:.4f} sim={d:.3f}] {p['title']} · {p['date']} · {p['link']}\n{text}")


if __name__ == "__main__":
    main()
