---
name: build-artificial-specialist
description: "Collects material from any source and fully prepares a folder for conversation; it does not chat (the ask-artificial-specialist skill does). Two jobs: PERSON: turn a real person's public material (YouTube channel, playlist or rubric via native captions, public Telegram channel, website, PDFs, books) into an AI specialist in 5 continuous resumable steps: collect and classify, label who speaks in every line with nothing deleted, RAG library via OpenRouter embeddings with timestamped links, parallel-agent persona (persona.md, uslub.md voice, tafakkur.md thinking), talk setup. ARCHIVE: index a folder of meeting transcripts, notes, handwritten photos (Uzbek OCR), PDFs for Q&A. Use for: make a specialist or persona from a channel, add X to my board, index this folder, shu papkani RAG qil, yangila, reindex, сделай персону из канала, сделай RAG из Telegram или PDF."
---

# build-artificial-specialist

Builds. Never chats. Just captions of a video or channel, without building anything → that's the
separate `youtube-caption-extraction` skill. When a folder is ready, hand over to **`ask-artificial-specialist`**, which turns
on the conversation mode. Pick the job from the request:

| Job | When | Result in the folder |
|---|---|---|
| **PERSON** | "make X a specialist / add X to my board", a channel, Telegram, site or someone's books | `1-raw/ 2-speakers/ 3-library/ persona.md uslub.md tafakkur.md CLAUDE.md` |
| **ARCHIVE** | "index this folder", a folder of meetings, notes, photos of notes, PDFs | `_rag/` with `store/` |

Reply in Russian (never Uzbek unless explicitly asked). Short messages, numbered options, recommendation first.

---

## PERSON — five steps, run continuously

The step instructions live in `steps/` — they are also the public prompts shared with the
"Direktorlar kengashi" YouTube video, so they stay self-contained and free of anything private.

| Step | File | Writes | Done when |
|---|---|---|---|
| 1 Collect + classify | `steps/1-extract.md` | `1-raw/*.txt`, `1-raw/meta/`, `sources.md`, `classification.json`, `catalog.md` | `1-raw/classification.json` exists |
| 2 Who speaks | `steps/2-speakers.md` | `2-speakers/<id>.md`, `<id>.exchanges.jsonl`, `_report.md` | `_report.md` exists, every chosen item labelled |
| 3 Library | `steps/3-library.md` | `3-library/` (`build.py`, `ask.py`, index) | `ask.py "test"` returns pieces |
| 4 Persona | `steps/4-persona.md` | `persona.md`, `uslub.md`, `tafakkur.md`, `4-analysis/` | all three exist |
| 5 Talk setup | `steps/5-talk.md` | `CLAUDE.md` (+ board file one level up) | `CLAUDE.md` exists, its test passed |

**START**
1. **Folder.** One person = one folder. For Bunyod's brains the default is
   `~/secondbrain/3.  personal/Bunyod/AI-assistants/<person-slug>/` (two spaces after "3." — always quote).
2. **State.** `_work/STATE.md` exists → read it and resume exactly there. Otherwise find the first
   unfinished step from the "Done when" column and create `_work/STATE.md`.
3. **Header.** PERSON, SOURCE, LANGUAGE from the user's message or the folder; ask only what's missing.
4. **Mode** — ask once per run:
   ❓ a) Continuous (recommended): steps 1→5 back to back; I stop only at the must-stop points.
      b) Autopilot: also take the recommended option at every other question, log it, keep going.

**RUN** — for each step from the first unfinished one to step 5:
1. Read the step file and follow it exactly as if the user had pasted it.
2. At a ❓ in the step file:
   - **Must-stop** (both modes): which items/rubrics go in; who the PERSON is and whose words count;
     the step-2 pilot; anything that costs money, needs a key, STT, or a big download — EXCEPT the
     OpenRouter embeddings in step 3, which are pre-approved (announce the cost, don't ask).
   - **Everything else:** Continuous → ask. Autopilot → take the recommended option, log it in
     `_work/STATE.md` under "Decisions", say it in one line.
3. After every stage update `_work/STATE.md` (step, stage, decisions, counts, next, open issues) so the
   run survives `/compact` or a new session.
4. A finished step → summary in ≤5 lines → next step at once. "Next: paste the Step N prompt" in the
   step files means: continue to step N yourself.
5. **Step 3 in this skill — the library is a real RAG via OpenRouter by default** (Bunyod's decision:
   persona builds always use it; plain caption downloads never build a library at all).
   Embeddings: OpenRouter, model `google/gemini-embedding-2`, key from `archive/.env` (never print it).
   Before building, say in ONE line how many words go in and the estimated cost (cents), then build —
   no question needed; he pre-approved this cost. Keep BM25 keyword search alongside (hybrid).
   Fall back to the free local model from `steps/3-library.md` only if the key is missing or fails, or
   he asks for local — and say so. `ask.py` keeps the same interface either way, so steps 4–5 and
   `ask-artificial-specialist` don't change. Log the backend in STATE.md.
6. Step 5 in this skill: write `CLAUDE.md` as the step says, and add at its top one line:
   "Talk mode is handled by the `ask-artificial-specialist` skill — activate it here." Run step 5's
   test through that skill's rules.

**CONTEXT** — after steps 2 and 4 (or whenever heavy), make STATE.md current and suggest `/compact`
in the session-management format from the global CLAUDE.md; resume from STATE.md.

**END** — add the person to the list in `AI-assistants/CLAUDE.md` (Bunyod's brains), then report in
≤8 lines: items used/skipped and why, exchanges, library pieces, strongest/weakest areas of the
persona, and "Activate `ask-artificial-specialist` in this folder to talk." Only claim what was run.

---

## ARCHIVE — prepare a folder of documents for Q&A

For the user's own material: meeting transcripts, konspekts, handwritten note photos, markdown, text-PDFs.

1. **Check it's not a code project** (`.git/`, `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod`
   at the root) unless the user forces it. Count supported files (`.txt .md .pdf .jpg .png .heic .ocr.md`).
2. **Setup (once):** `bash "$HOME/.claude/skills/build-artificial-specialist/archive/scripts/setup_corpus.sh" "$PWD"`
   — copies `archive/_rag_template/` to `<folder>/_rag/`, creates `.venv`, installs requirements.
3. **OCR images without a sidecar:** `python3 "$HOME/.claude/skills/build-artificial-specialist/archive/scripts/ocr_images.py" "$PWD"`
   prints one prompt per image → spawn ONE opus vision sub-agent per prompt, batches of 6, never two on
   the same output path. Afterwards check uncertainty markers with `grep -c '«?»' <sidecar>` — never
   trust a sub-agent's self-report.
4. **Ingest:** `source "$PWD/_rag/.venv/bin/activate" && python "$PWD/_rag/ingest.py"` — incremental,
   also writes `store/bm25.json` for hybrid search. OpenRouter 404 with a privacy message → point to
   <https://openrouter.ai/settings/privacy> or `export EMBED_BACKEND=openai`.
5. **Reindex** ("yangila" / "reindex"): run ingest again; it only embeds new/changed files.
6. Done → "Activate `ask-artificial-specialist` in this folder to ask questions."

The shared API key for archives lives in `archive/.env` (never print it). Details: `archive/README.md`;
the original full spec: `reference/archive-folder-original.md`.

---

## Bunyod's standing feedback — apply to every job

Sources and cost
- YouTube = its own captions via `yt-dlp` (details and quirks: `youtube-caption-extraction`) — never video/audio, no Apify, no paid
  scrapers, no API keys in the public flow.
- YouTube may be blocked on this Mac on purpose (`/etc/hosts`, `social-media-blocker`). Unreachable →
  say so and ask him to unblock; never bypass silently.
- Rate limit (HTTP 429): never parallel yt-dlp calls; ONE throttled pass that writes `.info.json` + captions
  together; `curl_cffi` installed for impersonation (re-check after `brew upgrade yt-dlp`); on 429 stop,
  wait 15–30 min, resume in the background. Full recipe: `youtube-caption-extraction` → "Rate limits".
- Items without captions are skipped and reported with the reason (usually the video language is unset).
- Playlists are unreliable for rubrics — classify from title, description, chapters, opening.
- Anything with a cost (paid API, STT, big download) → warn and ask first.

Who speaks (PERSON)
- NEVER "clean" or delete text. Label who says every line, from context only (text, no audio), keep all.
- The unit of learning is the exchange: everything the others said since the PERSON's previous turn →
  the PERSON's response. That is how the persona learns HOW the person responds.
- In multi-person shows (a host couple, guests) the PERSON is one specific voice; others stay separate.
- Pilot on 2–3 items (with `>>`, without `>>`, many voices) and show him before scaling.

Depth and quality
- Persona = `uslub.md` (voice) + `tafakkur.md` (thinking algorithm + response map). Thinking matters more.
- Deep analysis by parallel sub-agents (MAP cards per item, REDUCE specialists per layer), never from
  search results. Evidence only: verbatim quote + link from the PERSON's own lines, pattern in ≥2 items.
- Never trust sub-agent self-reports — open files, check quotes and label shares.
- Never claim a step was tested unless it was actually run on real data.

Agents and models
- Sub-agents via the Agent tool (headless `claude -p` may have a revoked token), up to 6 at a time.
- Classification → haiku; speaker labelling and MAP cards → sonnet; REDUCE and final assembly → opus;
  OCR → opus vision. State the model per wave in one line.

Deliverables
- Files he should look at: open in the preview pane when possible, otherwise on the Desktop. Pages to
  share: publish as an artifact with Copy buttons, minimal.
- `steps/` and the public page never contain private extras (Apify, STT, paid APIs, his paths). After
  editing a step, rebuild and republish the "Direktorlar kengashi" page so it never drifts.
- Final wording of the public steps waits for the edited video transcript.

## Private extras (Bunyod only — never copy into `steps/`)

- **No captions:** `~/.claude/skills/youtube-caption-extraction/scripts/transcribe_local.sh "<url>" --lang auto --out <dir>`
  (whisper, free, slow, weak on Uzbek), then run step 2 on those items. Paid STT with speaker labels
  only on request, with a cost estimate first.
- **Search quality check:** before trusting a backend, test it on ~20 questions whose answer location is known.
