"""Retrieve the top-k most relevant chunks for a query.

Uses hybrid dense + BM25 fusion by default (config.HYBRID_ENABLED). Falls back
to pure dense cosine if store/bm25.json is absent or HYBRID_ENABLED=False.

Usage:
    python retrieve.py "sizning savolingiz"
    python retrieve.py "sizning savolingiz" --json --k 5

BM25 sidecar shape (contract shared with ingest.py):
  store/bm25.json = {"tokens_per_doc": [[str]], "doc_freqs": {str:int}, "N": int, "avg_dl": float}
Tokenizer: lowercased Unicode \\w+ (see _tokenize below).
"""

import argparse
import json
import math
import re
import sys
from pathlib import Path

import numpy as np

_PARENT = Path(__file__).resolve().parent.parent
if str(_PARENT) not in sys.path:
    sys.path.insert(0, str(_PARENT))

from _rag import config, embedder

TOKEN_RE = re.compile(r"\w+", re.UNICODE)

# BM25 hyperparameters (Okapi defaults)
BM25_K1 = 1.5
BM25_B = 0.75

_STORE_CHUNKS = None
_STORE_VECTORS = None
_STORE_BM25 = None


def _tokenize(text: str) -> list:
    """Canonical tokenizer for BM25. Shared with ingest.py — do not fork."""
    return [t.lower() for t in TOKEN_RE.findall(text)]


def _load_store():
    global _STORE_CHUNKS, _STORE_VECTORS, _STORE_BM25

    if _STORE_CHUNKS is not None:
        return _STORE_CHUNKS, _STORE_VECTORS, _STORE_BM25

    chunks_path = config.STORE_DIR / "chunks.jsonl"
    vectors_path = config.STORE_DIR / "vectors.npy"
    manifest_path = config.STORE_DIR / "manifest.json"
    bm25_path = config.STORE_DIR / "bm25.json"

    if not chunks_path.exists() or not vectors_path.exists():
        print(
            f"Store topilmadi ({config.STORE_DIR}). Avval `python ingest.py` ni ishga tushiring.",
            file=sys.stderr,
        )
        sys.exit(1)

    if manifest_path.exists():
        with open(manifest_path, "r", encoding="utf-8") as f:
            manifest = json.load(f)
        stored_backend = manifest.get("backend")
        if stored_backend is not None and stored_backend != config.EMBED_BACKEND:
            print(
                f"Ogohlantirish: Store {stored_backend} bilan yaratilgan, lekin config {config.EMBED_BACKEND} deydi. "
                f"Qayta qurilish uchun `python ingest.py` ni ishga tushiring.",
                file=sys.stderr,
            )
            sys.exit(1)

    chunks = []
    with open(chunks_path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if line:
                chunks.append(json.loads(line))

    vectors = np.load(vectors_path)

    bm25 = None
    if config.HYBRID_ENABLED and bm25_path.exists():
        with open(bm25_path, "r", encoding="utf-8") as f:
            bm25 = json.load(f)
        # Basic sanity: if BM25 doc count disagrees with chunk count, disable hybrid.
        if bm25.get("N") != len(chunks):
            print(
                f"Ogohlantirish: bm25.json ({bm25.get('N')} docs) chunks.jsonl ({len(chunks)}) bilan mos emas. "
                f"Faqat dense retrieval ishlatiladi.",
                file=sys.stderr,
            )
            bm25 = None

    _STORE_CHUNKS = chunks
    _STORE_VECTORS = vectors
    _STORE_BM25 = bm25
    return chunks, vectors, bm25


def _bm25_scores(query_tokens: list, bm25: dict) -> np.ndarray:
    """Compute Okapi BM25 score per doc for `query_tokens`. Returns length-N array."""
    N = bm25["N"]
    if N == 0:
        return np.zeros(0, dtype=np.float32)

    avg_dl = bm25["avg_dl"] or 1.0
    doc_freqs = bm25["doc_freqs"]
    tokens_per_doc = bm25["tokens_per_doc"]

    # Pre-compute IDF for query terms present in doc_freqs
    idfs = {}
    for term in set(query_tokens):
        df = doc_freqs.get(term, 0)
        if df == 0:
            continue
        # Okapi BM25 IDF: log((N - df + 0.5) / (df + 0.5) + 1)   (Robertson-Sparck-Jones smoothed)
        idfs[term] = math.log((N - df + 0.5) / (df + 0.5) + 1.0)

    scores = np.zeros(N, dtype=np.float32)
    if not idfs:
        return scores

    for i, doc_tokens in enumerate(tokens_per_doc):
        if not doc_tokens:
            continue
        dl = len(doc_tokens)
        # count only query terms
        tf_local = {}
        for t in doc_tokens:
            if t in idfs:
                tf_local[t] = tf_local.get(t, 0) + 1
        if not tf_local:
            continue
        denom_norm = 1.0 - BM25_B + BM25_B * (dl / avg_dl)
        s = 0.0
        for term, tf in tf_local.items():
            s += idfs[term] * (tf * (BM25_K1 + 1.0)) / (tf + BM25_K1 * denom_norm)
        scores[i] = s
    return scores


def _minmax(x: np.ndarray) -> np.ndarray:
    if x.size == 0:
        return x
    lo, hi = float(x.min()), float(x.max())
    if hi - lo < 1e-12:
        return np.zeros_like(x)
    return (x - lo) / (hi - lo)


def _rrf(rank_arrays: list, k: int = None) -> np.ndarray:
    """Reciprocal Rank Fusion. rank_arrays: list of length-N score arrays (higher=better)."""
    if k is None:
        k = config.RRF_K
    N = rank_arrays[0].shape[0]
    fused = np.zeros(N, dtype=np.float32)
    for arr in rank_arrays:
        order = np.argsort(-arr)
        rank_of = np.empty(N, dtype=np.int64)
        rank_of[order] = np.arange(N)  # 0-based rank
        fused += 1.0 / (k + rank_of + 1)
    return fused


def citation(hit: dict) -> str:
    """Format a hit's citation."""
    day = hit["day"]
    source_name = Path(hit["source"]).name
    parts = [day, source_name]
    if hit["type"] == "transcript" and hit.get("ts_start") and hit.get("ts_end"):
        parts.append(f"{hit['ts_start']}–{hit['ts_end']}")
    return " · ".join(parts)


def search(query: str, k: int) -> list:
    """Return the top-k chunk records most relevant to `query`.

    Each record has: score, day, source (=source_rel), type, ts_start, ts_end, text.
    Fields are BYTE-IDENTICAL to the pure-dense implementation so downstream
    consumers (ask.py, the SKILL) don't break.
    """
    chunks, vectors, bm25 = _load_store()

    query_vec = embedder.embed_one(query)
    dense_scores = vectors @ query_vec

    use_hybrid = config.HYBRID_ENABLED and bm25 is not None
    if use_hybrid:
        bm25_scores = _bm25_scores(_tokenize(query), bm25)
        if config.FUSION == "rrf":
            fused = _rrf([dense_scores.astype(np.float32), bm25_scores])
        else:  # "weighted" (default)
            w = float(config.BM25_WEIGHT)
            fused = (1.0 - w) * _minmax(dense_scores.astype(np.float32)) + w * _minmax(bm25_scores)
        final_scores = fused
    else:
        final_scores = dense_scores.astype(np.float32)

    k = min(k, len(chunks))
    top_idx = np.argsort(-final_scores)[:k]

    hits = []
    for i in top_idx:
        chunk = chunks[i]
        hit = {
            "score": float(final_scores[i]),
            "day": chunk["day"],
            "source": chunk["source_rel"],
            "type": chunk["type"],
            "ts_start": chunk["ts_start"],
            "ts_end": chunk["ts_end"],
            "text": chunk["text"],
        }
        hits.append(hit)
    return hits


def main():
    parser = argparse.ArgumentParser(description="Retrieve top-k chunks for a query.")
    parser.add_argument("query", help="Savolingiz")
    parser.add_argument("--k", type=int, default=config.TOP_K, help="Nechta chunk qaytarish")
    parser.add_argument("--json", action="store_true", help="JSON formatida chiqarish")
    args = parser.parse_args()

    hits = search(args.query, args.k)

    if args.json:
        print(json.dumps(hits, ensure_ascii=False, indent=2))
        return

    for idx, hit in enumerate(hits, 1):
        score_str = f"{hit['score']:.3f}"
        cit = citation(hit)
        print(f"[#{idx}  score={score_str}  {cit}]")
        print(hit["text"])
        print()


if __name__ == "__main__":
    main()
