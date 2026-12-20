# Archive kit (build-artificial-specialist)

Turn any folder of files into a queryable RAG you can chat with. Ambient once activated: every ordinary question in that folder is answered from the corpus with `[source · location]` citations, in a warm human voice, until an exit signal or coding task.

Built to feel like sitting next to someone who's read every meeting note in the folder and remembers everything.

## Install

The skill lives at `~/.claude/skills/build-artificial-specialist/archive/`. If you're reading this you already have it. Nothing else to install — the per-corpus venv + deps are bootstrapped the first time you use it in a folder.

## Use

1. `cd` into any folder that has content — meeting transcripts, notes, images, PDFs.
2. In Claude Code, ask a question. The skill decides what to do based on the folder:
   - Already indexed → answers straight away from the corpus.
   - Has content but no index → offers to set one up.
   - Sparse folder or a code project → stays silent.
3. To re-index after adding files, say `yangila` (or `reindex`).
4. To leave chat mode, say `stop` — or just ask Claude to edit a file. Any coding task drops chat mode automatically.

## What lands in the corpus

Phase 1 formats built now:

- Meeting-transcript `.txt` (`[mm:ss] Spiker N: …` format) — 50/10 line sliding windows
- Plain `.txt` — paragraph chunks
- `.md` — whole file if small, otherwise paragraph chunks
- `.ocr.md` — handwritten-note sidecars, one chunk each
- Text-based `.pdf` — per-page paragraph chunks
- Handwritten images (`.jpg .png .webp .heic …`) — Uzbek OCR sub-agents write `<basename>.ocr.md` sidecars, then the sidecar is indexed

Phase 2 (not shipped — install extractors on demand): `.docx`, `.pptx`, `.xlsx`, `.html`, `.epub`, `.rtf`, scanned PDFs, audio/video.

**Audio is deliberately excluded from defaults.** Whisper's Uzbek transcription is unreliable enough to silently poison the corpus with wrong words. If you need audio, install `openai-whisper` yourself and add `«?»` markers to low-confidence segments.

## How it works

- One package per corpus: `<folder>/_rag/` holds `config.py`, `embedder.py`, `ingest.py`, `retrieve.py`, `ask.py`, its own `.venv/`, and a `store/` with the vectors and BM25 sidecar.
- `ingest.py` walks the folder incrementally (SHA1 per file), embeds new/changed chunks, and rebuilds `store/bm25.json` from every chunk's text.
- `retrieve.py` runs **hybrid dense + BM25 fusion** by default. This is the fix for the Uzbek↔Russian loanword problem — dense embeddings can't bridge `dasturiy ta'minot` ↔ `obespecheniya` (different scripts, different tokens), but BM25 catches the Russian form at the token level.
- Answers come from Claude Code reading `retrieve.py --json` output and rendering per the answer-style rules in `SKILL.md` — inline citations, direct answer first, honest when the corpus doesn't have it.

## Backends

Default = **OpenRouter** proxying Google `gemini-embedding-001`. Switch anytime:

```bash
export EMBED_BACKEND=openai        # OpenAI text-embedding-3-small
export EMBED_BACKEND=gemini        # direct AI Studio
export EMBED_BACKEND=local         # BGE-M3 offline (needs sentence-transformers + torch)
```

The store records which backend built it. On mismatch, `ingest.py` re-embeds everything automatically.

If OpenRouter returns a 404 with a privacy/guardrail message, toggle "Enable free/paid model training" at <https://openrouter.ai/settings/privacy>, or switch backends.

## Tuning hybrid retrieval

`config.py` knobs (edit per corpus in `<folder>/_rag/config.py`):

- `HYBRID_ENABLED = True` — turn off to fall back to pure dense.
- `BM25_WEIGHT = 0.5` — dense weight is `1 - BM25_WEIGHT`. Raise for token-heavy corpora (lots of loanwords, proper nouns); lower for semantic-heavy corpora.
- `FUSION = "weighted"` — set to `"rrf"` for reciprocal rank fusion (parameter-free, more robust when the two score scales are hard to compare).

If you find pure-Uzbek queries getting drowned out by BM25 noise, drop `BM25_WEIGHT` to 0.3–0.4.

## The `_rag/` invariants (don't rename)

- Directory MUST stay named `_rag/`. Both scripts import as `from _rag import config`.
- `store/bm25.json` shape is a contract between `ingest.py` and `retrieve.py`:
  `{"tokens_per_doc": [[str]], "doc_freqs": {str:int}, "N": int, "avg_dl": float}` with tokenizer = lowercased Unicode `\w+`.
- Never modify the sidecar `.ocr.md` files by hand while ingest is running — atomic writes protect the store, not your edits.
