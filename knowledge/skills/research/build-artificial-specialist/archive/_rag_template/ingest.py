"""Walks the corpus rooted at config.BASE_DIR, chunks supported files,
incrementally embeds changed chunks, builds a BM25 lexical index alongside
the dense vectors, and saves the store to disk.

Run with: python ingest.py   (from anywhere; paths absolute via config.BASE_DIR)

Phase-1 formats supported:
  transcript (.txt with [mm:ss] first line)   sliding 50/10 line window
  plain .txt                                  sliding paragraph chunks (~800 chars)
  .md (not .ocr.md)                           whole file if <=800 chars, else paragraph chunks
  .ocr.md                                     one chunk per file (konspekt sidecar)
  .pdf (text-based)                           per-page paragraph chunks (skip if <200 chars total)

BM25 sidecar shape (contract shared with retrieve.py):
  store/bm25.json = {
    "tokens_per_doc": [[str], ...],   # tokenized text for each chunk, same order as chunks.jsonl
    "doc_freqs":      {str: int},     # DF per term across all docs
    "N":              int,            # number of docs
    "avg_dl":         float           # average doc length in tokens
  }
Tokenizer: lowercased Unicode \\w+ (see _tokenize below).
"""

import hashlib
import json
import os
import re
import sys
import tempfile
from collections import Counter
from pathlib import Path

import numpy as np

# Make `from _rag import ...` work when this file is executed directly
# (python ingest.py), since BASE_DIR (the corpus folder) is the parent
# of this file's directory and needs to be on sys.path for the package
# import used by embedder.py to resolve.
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from _rag import config
from _rag import embedder

# A line's leading timestamp, e.g. "[00:00] " or "[0:00] "
TS_PREFIX_RE = re.compile(r"^\[(\d{1,2}:\d{2})\]\s?(.*)$")
FIRST_LINE_RE = re.compile(r"^\[\d{1,2}:\d{2}\] ")
TOKEN_RE = re.compile(r"\w+", re.UNICODE)


def sha1_hex(data: bytes) -> str:
    return hashlib.sha1(data).hexdigest()


def _tokenize(text: str) -> list:
    """Canonical tokenizer for BM25. Shared with retrieve.py — do not fork."""
    return [t.lower() for t in TOKEN_RE.findall(text)]


def _looks_like_transcript(path: Path) -> bool:
    try:
        with open(path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line:
                    continue
                return bool(FIRST_LINE_RE.match(line))
    except (OSError, UnicodeDecodeError):
        return False
    return False


def discover_files():
    """Walk config.BASE_DIR, skipping IGNORE_DIRS. Return classified paths."""
    transcripts = []
    konspekts = []
    plain_texts = []
    markdowns = []
    pdfs = []
    for root, dirs, files in os.walk(config.BASE_DIR):
        dirs[:] = sorted(d for d in dirs if d not in config.IGNORE_DIRS)
        for fname in sorted(files):
            path = Path(root) / fname
            lower = fname.lower()
            if lower.endswith(".ocr.md"):
                konspekts.append(path)
            elif lower.endswith(".md"):
                markdowns.append(path)
            elif lower.endswith(".txt"):
                if _looks_like_transcript(path):
                    transcripts.append(path)
                else:
                    plain_texts.append(path)
            elif lower.endswith(".pdf"):
                pdfs.append(path)
    return transcripts, konspekts, plain_texts, markdowns, pdfs


def _parse_lines(text: str):
    """Non-empty lines with a forward-filled timestamp per line."""
    raw_lines = [line.strip() for line in text.splitlines() if line.strip()]
    parsed = []
    running_ts = None
    for line in raw_lines:
        m = TS_PREFIX_RE.match(line)
        ts = m.group(1) if m else None
        if ts is not None:
            running_ts = ts
        parsed.append({"line": line, "ts_forward_filled": running_ts})
    return parsed


def chunk_transcript(path: Path, text: str, src_hash8: str):
    day = path.parent.name
    source = str(path)
    source_rel = str(path.relative_to(config.BASE_DIR))

    parsed = _parse_lines(text)
    n = len(parsed)
    if n == 0:
        return []

    window = config.TRANSCRIPT_WINDOW
    overlap = config.TRANSCRIPT_OVERLAP
    stride = window - overlap
    if stride <= 0:
        raise ValueError(
            f"config.TRANSCRIPT_OVERLAP ({overlap}) must be less than "
            f"config.TRANSCRIPT_WINDOW ({window})"
        )

    chunks = []
    start = 0
    window_index = 0
    while start < n:
        end = min(start + window, n)
        window_lines = parsed[start:end]

        ts_start = window_lines[0]["ts_forward_filled"]
        ts_end = window_lines[-1]["ts_forward_filled"]
        text_block = "\n".join(wl["line"] for wl in window_lines)

        chunks.append(
            {
                "id": f"c_{src_hash8}_{window_index:03d}",
                "day": day,
                "source": source,
                "source_rel": source_rel,
                "type": "transcript",
                "ts_start": ts_start,
                "ts_end": ts_end,
                "text": text_block,
            }
        )

        window_index += 1
        if end == n:
            break
        start += stride

    return chunks


def chunk_konspekt(path: Path, text: str, src_hash8: str):
    day = path.parent.name
    source = str(path)
    source_rel = str(path.relative_to(config.BASE_DIR))
    return [
        {
            "id": f"c_{src_hash8}_ocr",
            "day": day,
            "source": source,
            "source_rel": source_rel,
            "type": "konspekt",
            "ts_start": None,
            "ts_end": None,
            "text": text,
        }
    ]


def _sliding_paragraph_chunks(text: str) -> list:
    """Sliding-window chunks by paragraphs, ~PARAGRAPH_CHUNK_CHARS each."""
    paragraphs = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
    if not paragraphs:
        return []

    max_chars = config.PARAGRAPH_CHUNK_CHARS
    overlap_chars = config.PARAGRAPH_CHUNK_OVERLAP

    chunks = []
    buf = []
    buf_len = 0
    for para in paragraphs:
        if buf and buf_len + len(para) + 2 > max_chars:
            chunks.append("\n\n".join(buf))
            # start next window with tail of previous for overlap
            tail = []
            tail_len = 0
            for p in reversed(buf):
                if tail_len + len(p) + 2 > overlap_chars:
                    break
                tail.insert(0, p)
                tail_len += len(p) + 2
            buf = tail
            buf_len = tail_len
        buf.append(para)
        buf_len += len(para) + 2

    if buf:
        chunks.append("\n\n".join(buf))
    return chunks


def chunk_plain_text(path: Path, text: str, src_hash8: str, ctype: str = "text"):
    day = path.parent.name
    source = str(path)
    source_rel = str(path.relative_to(config.BASE_DIR))

    pieces = _sliding_paragraph_chunks(text)
    if not pieces:
        return []
    if ctype == "markdown" and len(text) <= config.PARAGRAPH_CHUNK_CHARS:
        pieces = [text.strip()]

    out = []
    for i, piece in enumerate(pieces):
        out.append(
            {
                "id": f"c_{src_hash8}_{ctype[:2]}{i:03d}",
                "day": day,
                "source": source,
                "source_rel": source_rel,
                "type": ctype,
                "ts_start": None,
                "ts_end": None,
                "text": piece,
            }
        )
    return out


def _extract_pdf_text(path: Path) -> str:
    """Extract text from a PDF; return "" if unreadable or scanned (no text layer)."""
    try:
        from pypdf import PdfReader
    except ImportError:
        print(
            "pypdf topilmadi — PDF fayllar tashlab ketildi. `pip install pypdf` qiling.",
            file=sys.stderr,
        )
        return ""
    try:
        reader = PdfReader(str(path))
        pages = []
        for page in reader.pages:
            try:
                pages.append(page.extract_text() or "")
            except Exception:
                continue
        return "\n\n".join(p.strip() for p in pages if p.strip())
    except Exception as e:
        print(f"PDF o'qib bo'lmadi ({path.name}): {e}", file=sys.stderr)
        return ""


def chunk_pdf(path: Path, src_hash8: str):
    text = _extract_pdf_text(path)
    if len(text) < 200:
        print(
            f"[Phase 2] Scanned/empty PDF — tashlab ketildi: {path.relative_to(config.BASE_DIR)}",
            file=sys.stderr,
        )
        return []
    return chunk_plain_text(path, text, src_hash8, ctype="pdf")


def load_manifest():
    manifest_path = config.STORE_DIR / "manifest.json"
    if not manifest_path.exists():
        return {"files": {}, "backend": None}
    with open(manifest_path, "r", encoding="utf-8") as f:
        return json.load(f)


def load_existing_store():
    """Return (chunks_by_id, vectors_by_id) from the current store, or empty dicts."""
    chunks_path = config.STORE_DIR / "chunks.jsonl"
    vectors_path = config.STORE_DIR / "vectors.npy"
    chunks_by_id = {}
    vectors_by_id = {}
    if chunks_path.exists() and vectors_path.exists():
        vectors = np.load(vectors_path)
        with open(chunks_path, "r", encoding="utf-8") as f:
            for i, line in enumerate(f):
                line = line.strip()
                if not line:
                    continue
                rec = json.loads(line)
                chunks_by_id[rec["id"]] = rec
                vectors_by_id[rec["id"]] = vectors[i]
    return chunks_by_id, vectors_by_id


def atomic_write_jsonl(final_path: Path, records: list):
    fd, tmp_name = tempfile.mkstemp(
        dir=str(final_path.parent), prefix=final_path.name + ".", suffix=".tmp"
    )
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        for rec in records:
            f.write(json.dumps(rec, ensure_ascii=False))
            f.write("\n")
    os.replace(tmp_name, final_path)


def atomic_save_npy(final_path: Path, array: np.ndarray):
    fd, tmp_name = tempfile.mkstemp(
        dir=str(final_path.parent), prefix=final_path.name + ".", suffix=".tmp"
    )
    with os.fdopen(fd, "wb") as f:
        np.save(f, array)
    os.replace(tmp_name, final_path)


def atomic_write_json(final_path: Path, obj):
    fd, tmp_name = tempfile.mkstemp(
        dir=str(final_path.parent), prefix=final_path.name + ".", suffix=".tmp"
    )
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(obj, f, ensure_ascii=False)
    os.replace(tmp_name, final_path)


def build_bm25(all_chunks: list) -> dict:
    """Compute the BM25 sidecar shape defined in this file's docstring."""
    tokens_per_doc = [_tokenize(c["text"]) for c in all_chunks]
    doc_freqs = Counter()
    for toks in tokens_per_doc:
        for term in set(toks):
            doc_freqs[term] += 1
    N = len(tokens_per_doc)
    avg_dl = float(sum(len(t) for t in tokens_per_doc) / N) if N else 0.0
    return {
        "tokens_per_doc": tokens_per_doc,
        "doc_freqs": dict(doc_freqs),
        "N": N,
        "avg_dl": avg_dl,
    }


def _explain_openrouter_404(err: Exception) -> str:
    msg = str(err)
    if "404" in msg and ("privacy" in msg.lower() or "guardrail" in msg.lower() or "moderation" in msg.lower()):
        return (
            "\n[OpenRouter 404] Modelga privacy/guardrail sozlamalari to'sqinlik qilyapti. "
            "https://openrouter.ai/settings/privacy ga kirib, `Enable free/paid model training` ni yoqing, "
            "yoki boshqa backend'ga o'ting: `export EMBED_BACKEND=openai` va `python ingest.py` qayta.\n"
        )
    return ""


def main():
    config.STORE_DIR.mkdir(parents=True, exist_ok=True)

    manifest = load_manifest()
    old_files_manifest = manifest.get("files", {})
    stored_backend = manifest.get("backend")
    backend_changed = stored_backend is not None and stored_backend != config.EMBED_BACKEND

    transcripts, konspekts, plain_texts, markdowns, pdfs = discover_files()
    current_paths = (
        {str(p) for p in transcripts}
        | {str(p) for p in konspekts}
        | {str(p) for p in plain_texts}
        | {str(p) for p in markdowns}
        | {str(p) for p in pdfs}
    )

    deleted_paths = [p for p in old_files_manifest if p not in current_paths]
    removed_chunk_count = sum(
        len(old_files_manifest[p].get("chunk_ids", [])) for p in deleted_paths
    )

    existing_chunks_by_id, existing_vectors_by_id = load_existing_store()

    new_files_manifest = {}
    all_chunks = []
    embed_texts = []
    embed_targets = []
    vectors_by_id = {}
    unchanged_chunk_count = 0

    def process(path: Path, kind: str):
        nonlocal unchanged_chunk_count
        raw = path.read_bytes()
        file_sha1 = sha1_hex(raw)
        mtime = path.stat().st_mtime
        path_str = str(path)

        old_entry = old_files_manifest.get(path_str)
        reusable = (
            not backend_changed
            and old_entry is not None
            and old_entry.get("sha1") == file_sha1
            and old_entry.get("chunk_ids")
            and all(
                cid in existing_chunks_by_id and cid in existing_vectors_by_id
                for cid in old_entry["chunk_ids"]
            )
        )

        if reusable:
            chunks = [existing_chunks_by_id[cid] for cid in old_entry["chunk_ids"]]
            for cid in old_entry["chunk_ids"]:
                vectors_by_id[cid] = existing_vectors_by_id[cid]
            unchanged_chunk_count += len(chunks)
        else:
            src_hash8 = file_sha1[:8]
            if kind == "transcript":
                text = raw.decode("utf-8")
                chunks = chunk_transcript(path, text, src_hash8)
            elif kind == "konspekt":
                text = raw.decode("utf-8")
                chunks = chunk_konspekt(path, text, src_hash8)
            elif kind == "text":
                text = raw.decode("utf-8", errors="replace")
                chunks = chunk_plain_text(path, text, src_hash8, ctype="text")
            elif kind == "markdown":
                text = raw.decode("utf-8", errors="replace")
                chunks = chunk_plain_text(path, text, src_hash8, ctype="markdown")
            elif kind == "pdf":
                chunks = chunk_pdf(path, src_hash8)
            else:
                chunks = []
            embed_texts.extend(c["text"] for c in chunks)
            embed_targets.extend(chunks)

        all_chunks.extend(chunks)
        if chunks:
            new_files_manifest[path_str] = {
                "sha1": file_sha1,
                "mtime": mtime,
                "chunk_ids": [c["id"] for c in chunks],
            }

    for path in transcripts:
        process(path, "transcript")
    for path in konspekts:
        process(path, "konspekt")
    for path in plain_texts:
        process(path, "text")
    for path in markdowns:
        process(path, "markdown")
    for path in pdfs:
        process(path, "pdf")

    newly_embedded_count = len(embed_texts)
    if embed_texts:
        try:
            vectors = embedder.embed(embed_texts)
        except Exception as e:
            hint = _explain_openrouter_404(e)
            if hint:
                print(hint, file=sys.stderr)
            raise
        for chunk, vec in zip(embed_targets, vectors):
            vectors_by_id[chunk["id"]] = vec

    all_chunks.sort(key=lambda c: (c["day"], c["source_rel"], c["id"]))

    if all_chunks:
        vector_dim = next(iter(vectors_by_id.values())).shape[0]
        vector_matrix = np.zeros((len(all_chunks), vector_dim), dtype=np.float32)
        for i, chunk in enumerate(all_chunks):
            vector_matrix[i] = vectors_by_id[chunk["id"]]
    else:
        vector_matrix = np.zeros((0, 0), dtype=np.float32)

    bm25 = build_bm25(all_chunks)

    chunks_path = config.STORE_DIR / "chunks.jsonl"
    vectors_path = config.STORE_DIR / "vectors.npy"
    manifest_path = config.STORE_DIR / "manifest.json"
    bm25_path = config.STORE_DIR / "bm25.json"

    atomic_write_jsonl(chunks_path, all_chunks)
    atomic_save_npy(vectors_path, vector_matrix)
    atomic_write_json(bm25_path, bm25)

    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(
            {"files": new_files_manifest, "backend": config.EMBED_BACKEND},
            f,
            ensure_ascii=False,
            indent=2,
        )

    total = (
        len(transcripts) + len(konspekts) + len(plain_texts) + len(markdowns) + len(pdfs)
    )
    print(
        f"Sources: {total} files "
        f"({len(transcripts)} transcripts, {len(konspekts)} konspekts, "
        f"{len(plain_texts)} text, {len(markdowns)} md, {len(pdfs)} pdf)"
    )
    print(
        f"Chunks:  {len(all_chunks)} total "
        f"({newly_embedded_count} newly embedded, {unchanged_chunk_count} unchanged, "
        f"{removed_chunk_count} removed from deleted files)"
    )
    print(f"Backend: {config.EMBED_BACKEND}" + (" (changed since last run — full re-embed)" if backend_changed else ""))
    print(f"BM25:    built (N={bm25['N']} docs, avg_dl={bm25['avg_dl']:.1f} tokens)")
    print(
        f"Store:   {config.STORE_DIR}  "
        f"(vectors.npy: {vector_matrix.shape[0]}x{vector_matrix.shape[1]} float32, "
        f"chunks.jsonl: {len(all_chunks)} lines, bm25.json: {bm25['N']} docs)"
    )


if __name__ == "__main__":
    main()
