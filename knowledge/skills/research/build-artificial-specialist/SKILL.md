---
name: build-artificial-specialist
description: "Use when turning a channel or folder into a persona/RAG."
---

# build-artificial-specialist (Hermes version)

Builds an AI "specialist" from material; it does NOT chat as the persona itself during the build.
Adapted from Bunyod's Claude Code skill (original: `reference/SKILL.original.md`). Two jobs:

| Job | When (example requests) | Result in the folder |
|---|---|---|
| **PERSON** | "X ni mutaxassis qil", "kanaldan persona yasa", "boardga qo'sh", YouTube channel/playlist, public Telegram channel, website, PDFs/books | `1-raw/ 2-speakers/ 3-library/ persona.md uslub.md tafakkur.md CLAUDE.md AGENTS.md` |
| **ARCHIVE** | "shu papkani RAG qil", "index this folder", meetings, konspekt, handwritten photos, PDFs; "yangila" / "reindex" | `_rag/` with `store/` |

`SKILL_DIR=~/.hermes/skills/research/build-artificial-specialist` — every path below is relative to it.

**Language:** reply to Mohir in Uzbek (Latin script), short messages, numbered options, recommendation
first. (The original said "reply in Russian" — that was Bunyod's rule, not Mohir's.) Quotes stay verbatim
in the source language.

---

## PERSON — five steps, run continuously

The step instructions live in `steps/` (Uzbek/Russian copies in `steps/i18n/`). Read the English file and
follow it exactly as if the user had pasted it. They say "Where to run: Claude Code" — ignore that, Hermes
has files + terminal, which is all they need.

| Step | File | Writes | Done when |
|---|---|---|---|
| 1 Collect + classify | `steps/1-extract.md` | `1-raw/*.txt`, `1-raw/meta/`, `sources.md`, `classification.json`, `catalog.md` | `1-raw/classification.json` exists |
| 2 Who speaks | `steps/2-speakers.md` | `2-speakers/<id>.md`, `<id>.exchanges.jsonl`, `_report.md` | `_report.md` exists, every chosen item labelled |
| 3 Library | `steps/3-library.md` | `3-library/` (`build.py`, `ask.py`, index) | `ask.py "test"` returns pieces |
| 4 Persona | `steps/4-persona.md` | `persona.md`, `uslub.md`, `tafakkur.md`, `4-analysis/` | all three exist |
| 5 Talk setup | `steps/5-talk.md` | `CLAUDE.md` + identical `AGENTS.md` (+ board file one level up) | file exists, its test passed |

**START**
1. **Folder.** One person = one folder. Default: `~/Documents/AI-mutaxassislar/<person-slug>/` (ask once
   if the user prefers another place). Always quote paths.
2. **State.** `_work/STATE.md` exists → read it and resume exactly there. Otherwise find the first
   unfinished step from the "Done when" column and create `_work/STATE.md`.
3. **Header.** PERSON, SOURCE, LANGUAGE from the message or the folder; ask only what's missing (clarify tool).
4. **Mode** — ask once per run: a) Continuous (recommended) — steps 1→5 back to back, stop only at
   must-stop points; b) Autopilot — also take the recommended option at every other question and log it.

5. **Organization channel (Edutopia-style: narrator + many featured teachers, no single person):** the
   PERSON can be a group voice. Ask once whose words count (recommend: narrator + all educators as one
   "<Channel> voice"; students/others stay OTHER). Expect PERSON share 89–99% in classroom videos —
   students mostly echo words; that is not a role swap.
6. **"N ta videoni ol" / "take N videos"** = the N latest from the `/videos` tab (no Shorts). Take it as the
   rubric choice, list them with titles + durations, log the decision, don't re-ask.

**RUN** — for each step from the first unfinished one to step 5:
1. Read the step file, follow it.
2. At a ❓: **Must-stop** (both modes): which items/rubrics go in; who the PERSON is and whose words count;
   the step-2 pilot; anything that costs money, needs a new key, STT, or a big download — EXCEPT the
   OpenRouter embeddings in step 3 (announce words + estimated cost in one line, then build).
   Everything else: Continuous → ask; Autopilot → take the recommendation, log under "Decisions" in STATE.md.
   Batch a step's ❓s into ONE `clarify` call (e.g. step 4: topics + answer language + plan). A bare "ha", a
   skipped question or a timed-out clarify = the recommended option — log it in STATE.md, say it in one line,
   continue; don't re-ask. The user answers tersely and wants the build to keep moving.
3. After every stage update `_work/STATE.md` (step, stage, decisions, counts, next, open issues) so the run
   survives context compression or a new session.
4. Finished step → summary in ≤5 lines → next step at once ("Next: paste the Step N prompt" = continue yourself).
5. **Step 3 = real hybrid RAG via OpenRouter by default.** Model `google/gemini-embedding-2`, key
   `OPENROUTER_API_KEY` — stored in `~/.hermes/.env` (validated; `STT_OPENROUTER_API_KEY` is the fallback,
   `archive/_rag_template/config.py` loads both). Never print the key. Keep BM25 alongside dense.
   Fall back to the free local model from `steps/3-library.md` only if the key fails or the user asks — say so.
   Log the backend in STATE.md.
6. **Step 5:** write `CLAUDE.md` as the step says and copy it to `AGENTS.md` (Hermes reads AGENTS.md as a
   project context file). Top line: "Talk mode: answer as <PERSON> using persona.md, uslub.md, tafakkur.md and
   `3-library/ask.py`." Defaults (the user chats from Telegram with cwd = home, so "always on in this folder"
   never fires): switch-on = prefix triggers («<Name>: …», «<Name> bilan gaplash», «ask <Name>»);
   `my-context.md` = yes, pre-filled with 1–2 dated lines from the user profile (grades, courses); board =
   yes — the parent `CLAUDE.md`/`AGENTS.md` lists members and defers to each member's own `CLAUDE.md`.
   Search command in `CLAUDE.md`: `python3 3-library/ask.py "<question in English>" -k 6` (translate first).
   **Test as a fresh session with a sub-agent** given ONLY the folder's `CLAUDE.md`: real question with
   links, follow-up keeping context, "are you really X?", an off-library topic (must not invent) → pass/fail
   table; verify its links came from `ask.py` output.

**END** — append the person to `~/Documents/AI-mutaxassislar/INDEX.md` (name, folder, source, date), add the
expert's trigger to the memory line listing ready experts (see Routing pitfall), then
report in ≤8 lines: items used/skipped and why, exchanges, library pieces, strongest/weakest persona areas,
and how to talk: "«<ism> bilan gaplash: …» deb yozing". Only claim what was actually run.

**Talking later (from Telegram, cwd = home):** when Mohir says "<name> bilan gaplash" / "<name>: savol",
read that folder's `CLAUDE.md`, then follow it (retrieve with `3-library/ask.py`, answer in the persona's
voice with citations/links). "stop" / "o'zing bo'l" → back to normal.

**Consulting an expert for a design decision** ("X bilan gaplashib maslahatlash, menga ayt"):
1. Run 4–5 `ask.py` queries in the corpus language, one per facet of the problem (method, metrics, tools,
   automation, latest view with `--since`). Titles only first (`| grep '^## '`).
2. Read the 5–8 recurring top posts IN FULL (post files: `tail -n +8 posts/<id>.md` skips the frontmatter) —
   snippets miss the concrete numbers and checklists the advice depends on.
3. Reply in two parts: (a) the expert's answer as a quote block, labelled as AI-on-their-posts, in their voice
   and thinking order, with inline post links; (b) "Mening xulosam" — a concrete spec/plan derived from it,
   then ≤3 numbered decision questions (recommended option stated). The user answers them tersely
   ("1. hammasi 2. xop 3. bepul") — treat that as go-ahead and build.

---

## ARCHIVE — prepare a folder of documents for Q&A

1. **Not a code project** (`.git/`, `package.json`, `pyproject.toml`, `Cargo.toml`, `go.mod` at root) unless
   forced. Count supported files (`.txt .md .pdf .jpg .png .heic .ocr.md`).
2. **Setup (once):** `bash "$SKILL_DIR/archive/scripts/setup_corpus.sh" "<folder>"` — copies
   `archive/_rag_template/` to `<folder>/_rag/`, creates `.venv`, installs requirements.
3. **OCR images without a sidecar:** `python3 "$SKILL_DIR/archive/scripts/ocr_images.py" "<folder>"` prints
   one prompt per image → `delegate_task` with one task per prompt (batches ≤6, never two on one output path),
   or do them yourself with `vision_analyze` for a few images. Then `grep -c '«?»' <sidecar>` — never trust a
   sub-agent's self-report.
4. **Ingest:** `source "<folder>/_rag/.venv/bin/activate" && python "<folder>/_rag/ingest.py"` — incremental,
   writes `store/bm25.json`. OpenRouter 404 with a privacy message → https://openrouter.ai/settings/privacy.
5. **Ask:** `python "<folder>/_rag/retrieve.py" "savol" --k 5` (or `ask.py`). Answer with `[source · location]`.
6. **Reindex** ("yangila"): run ingest again; only new/changed files are embedded.

Details: `archive/README.md`; full original spec: `reference/archive-folder-original.md` (its "Russian
default" rule is Bunyod's — ignore it here).

---

## Standing rules (from the original author — still apply)

Sources and cost
- YouTube = its own captions via `yt-dlp` only — never download video/audio, no paid scrapers.
- yt-dlp 429: never parallel calls; one throttled pass writing `.info.json` + captions together (command in
  step 1); install `curl_cffi` into yt-dlp's Python; on 429 stop, wait 15–30 min, resume.
- Items without captions are skipped and reported with the reason.
- Playlists are unreliable for rubrics — classify from title, description, chapters, opening.
- Anything with a cost (paid API, STT, big download) → warn and ask first.

Who speaks
- **Creator-uploaded captions often already carry `Name:` speaker tags** (no `>>`). Then label
  deterministically instead of sub-agents — recipe in `references/tagged-captions.md`.
- NEVER "clean" or delete text. Label who says every line from context, keep everything.
- Unit of learning = the exchange: what others said since the PERSON's previous turn → the PERSON's reply.
- Multi-voice shows: the PERSON is one specific voice; others stay separate.
- Pilot on 2–3 items and show the user before scaling.

Depth and quality
- Persona = `uslub.md` (voice) + `tafakkur.md` (thinking algorithm + response map). Thinking matters more.
- Deep analysis by parallel sub-agents (MAP cards per item, REDUCE per layer), never from web-search
  results. Evidence only: verbatim quote + link from the PERSON's own lines, pattern in ≥2 items.
- Never trust sub-agent self-reports — open files, check quotes and label shares.
- Never claim a step was tested unless it was run on real data.

## Hermes mapping (replaces Claude Code specifics)

- Sub-agents: `delegate_task` (≤6 tasks per wave; children inherit the model — no haiku/sonnet/opus
  split). Pass each child the step's instructions file path, its exact input files and its ONE output path.
- Questions to the user: `clarify` tool (numbered choices, recommended first).
- Deliverables: send files with `MEDIA:/abs/path`; large persona files → summarize, don't paste.
- `ask-artificial-specialist` and `youtube-caption-extraction` skills from the original don't exist here —
  talk mode is the "Talking later" rule above; caption details are in `steps/1-extract.md`.

## Pitfalls

- **Announce every long wait BEFORE starting it** (venv/pip install 1–2 min, yt-dlp binary download,
  sub-agent waves 3–6 min): one line with what runs and how long — a silent wait reads as "stuck". Put
  anything that may exceed ~2 min in the background (`notify`) and keep working on what doesn't depend on it.
  `setup_corpus.sh` reruns reuse `_rag/.venv` and are fast.
- The ARCHIVE pipeline (setup → ingest → retrieve, openrouter backend, 3072-dim vectors + BM25) is verified
  working on system Python 3.9; don't hunt for a newer Python.
- **yt-dlp = the standalone macOS binary** at `~/.local/bin/yt-dlp` (bundles its own Python + curl_cffi;
  check `~/.local/bin/yt-dlp --version`). Do NOT pip-install it into system Python 3.9: pip stops at an old
  release that YouTube rejects ("The page needs to be reloaded"). Missing binary → download
  `https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos` (~37 MB) with
  `curl -sL -C - --retry 3` in the background (GitHub can be very slow; `-C -` resumes), `chmod +x`, and
  tell the user it is downloading — meanwhile list the videos with the browser (`/videos` tab DOM).
- Updating yt-dlp: `~/.local/bin/yt-dlp -U`.
- PERSON step 3 = pure stdlib (urllib embeddings + BM25 + RRF; context and PERSON vectors per piece) — copy
  `templates/person/build.py` + `ask.py` into `3-library/`; no venv/chromadb/torch, ~10 short videos < 1 cent.
- **Ready-made expert zip (Claude Code package: posts/ + persona.md + chromadb/torch `ingest.py`/`query.py`)**:
  don't install torch (~1 GB). Copy to `~/Documents/AI-mutaxassislar/<slug>/`, move the original scripts to
  `_original/`, write a stdlib `3-library/build.py`+`ask.py` (one piece per post, OpenRouter + BM25) — working
  copy in `kumar-solo/3-library/`; write CLAUDE.md=AGENTS.md with Uzbek triggers; add to INDEX.md.
- **Russian/English corpus + Uzbek question:** translate the query into the corpus language before `ask.py` —
  Uzbek queries pull promo posts instead of the on-topic ones (seen on @solokumi).
- Experts are listed in `~/Documents/AI-mutaxassislar/INDEX.md`; for "<name> bilan gaplash" look there first.
- **Voice-dictated names are often garbled** (e.g. an English name transcribed as an unrelated Uzbek phrase). When a request names an expert you do not recognise, list the `AI-mutaxassislar/` folders and `INDEX.md` and match by sound before asking; then state the match in one line and, if the user confirms with just the name, enter talk mode per that folder's `CLAUDE.md`.
- **Leaving talk mode for a file task:** when the user asks the persona for a deliverable (deck, handout, document), step out of character as the folder's `CLAUDE.md` says, but build the content from the persona's own earlier answers and the verified `1-raw/` passages. If the request's topic is not a technique in the source (e.g. "breaks" in a book about lesson start/end), say so in one line, pick the closest covered topic, and proceed. Do not stall on a `clarify` call: a cancelled or unanswered clarify means "use your best reading"; the user usually replies in chat.
- Public Telegram channels are read via `https://t.me/s/<channel>?before=<id>` (Mohir's own @Ustoz_kundaligi
  is a natural first source).
- Supporting docs: original package docs in `reference/` (singular); Hermes-side recipes in `references/`
  (`tagged-captions.md`, `openrouter-key.md`, `persona-analysis.md` — step 4 MAP/REDUCE waves + quote check).
- **API key from the user:** follow `references/openrouter-key.md` (plain `.txt` on the Desktop → validate →
  `~/.hermes/.env` → user deletes the file). Never echo the key or ask for it in chat.
- **Reusable PERSON scripts** in `templates/person/` (from the Edutopia build): `convert.py` (→ `_work/`),
  `make_label_input.py` + `assemble_speakers.py` (→ `_scripts/`, label from creator `Name:` caption tags —
  edit the tag whitelists), `build.py` + `ask.py` (→ `3-library/`), `check_quotes.py`. Copy, then adjust.
- **Book / long PDF source** (chapters from the PDF outline, monologue step 2, page citations, word-sized MAP
  batches): follow `references/book-sources.md`.
- **Citations must carry the full URL** from `ask.py` output (`[Name, 00:25](https://…&t=25)`), never a bare
  "(Name, 00:25)" — put this rule in every expert's `CLAUDE.md`.
- **Checking an expert through the Telegram bot**: the default-profile bot shares skills, memory and folders
  with the desktop session, so no wiring is needed. Test from home with `hermes chat -q "<Name>: …"`; the CLI
  renders markdown and hides link URLs, so confirm the links in `~/.hermes/state.db` (`messages` table,
  latest assistant row) before claiming they're missing. Then tell the user to send `/new` to the bot.
- **Cross-expert advice / "top N insights" from a ready expert (Telegram, no trigger prefix):** read each expert's `CLAUDE.md`, then run its `ask.py` (one query per expert, English for Edutopia/Lemov/Hattie, Russian for Kumar) and use only the experts whose corpus fits; say which were left out and why. For a book expert, pick the N from the chapter cards (`4-analysis/cards/`: argument chapter, synthesis chapter, ranked appendix), not from top-k snippets: cards carry page numbers and flag text-vs-table mismatches in d values; show both numbers in the deliverable. Re-check every page reference against a card or `ask.py` output before writing it (a phrase can sit on a different PDF page than the one remembered), and count the items in the generated file against N.
- **Classroom-problem question across libraries ("shu manbalarga tayangan holda ayting", e.g. a disruptive student):** query pedagogik-kitoblar twice (English + Russian), Lemov and Hattie once each (read each `CLAUDE.md` first; Lemov is persona-mode, so answer in plain voice unless the user used the trigger). Run `ask.py` via `subprocess` in `execute_code` and save raw output to scratch; don't slice stdout by `[-N:]`, it cuts the first hit's header so its page is lost. Take each cited page from the `[#n … PDF p.N]` header of the block containing the quoted phrase (re-query narrowly with the exact phrase and `-k 3` to confirm). Answer: cause diagnosis → calm/private correction → choice/relationship → Hattie d values with pages, then a short plan; label your own additions (e.g. giving the student a role) as not from the books, and say which d values were read from snippet text only.
- **"Mening bazamdan qidir: <mavzu> bo'yicha nima bor?" (topic sweep over every base):** `ask.py` must run from inside each folder (`cd <folder> && python3 3-library/ask.py "<English query>" -k 5`), so loop over `pedagogik-kitoblar maqolalar edutopia john-hattie kumar-solo doug-lemov` and `cut -c1-700` the output. Then do one narrow follow-up per promising hit (exact phrase, `-k 2-3`) before quoting. Report in this order: closest source first, then the rest with page/date, then a one-line list of bases that had nothing (kumar-solo/edutopia usually return noise). If the exact term (e.g. a named theory) is absent, say so first and present the near matches as near matches. When the user then asks for an essay or article from the hits, use only facts read in the retrieved text (page cited), mark the bridge between sources as your own interpretation, and say what the authors do not use as a term.
- **"Kitobdan ustoz-o'quvchi suhbatini keltir" (verbatim classroom dialogue from TLAC):** query with transcript cues (`Teacher: ... Student: ...`, a technique name plus a known example) rather than "dialogue"; the book's real exchanges sit in technique chapters (Stretch It, Format Matters, Right Is Right). A dialogue can span two pages/chunks (question at the end of one, answer at the start of the next): cite both pages, give English verbatim + Uzbek translation, and label partly paraphrased passages as not a full transcript.
- **"Baza/kutubxonangda qanday kitoblar bor?"**: answer from `AI-mutaxassislar/INDEX.md` (one row per expert) plus the
  `pedagogik-kitoblar/CLAUDE.md` book table; list `1-raw/` filenames before claiming a title is or isn't present
  (the INDEX count can differ from the files, say so).
- **Fresh-session test sub-agents may append test facts to `my-context.md`** — remove those lines afterwards;
  only real facts about the user belong there.
- **Several sessions may build experts at once:** never overwrite `~/Documents/AI-mutaxassislar/INDEX.md`
  or the board `CLAUDE.md`/`AGENTS.md` wholesale — read and append/patch rows.
- **User may not want a persona** — for books, ask before step 4 (see `references/book-sources.md` step 2b).
  If the user says mid-run that persona files aren't needed: stop the running agents at once
  (`delegate_task action=stop` per id), keep the library, write a plain Q&A `CLAUDE.md`, register it.
- **"Tugadimi?" / status questions mid-build:** check the disk (`ls 4-analysis/cards`, STATE.md, store
  piece count) and answer in 3 lines: done / missing / next + time. Never reply with a generic error or
  silence; an async batch with interrupted children must be reported and the gaps re-dispatched in the same turn.
- **Routing from Telegram (cwd = ~):** a new expert is only picked up reliably once memory names its
  trigger ("Hattie: …") and says "run its ask.py, never from memory" — otherwise the bot answers from
  model memory with no citations. Update that memory line for every new expert, then test with
  `hermes chat -q "<Name>: …"` from `~` and confirm an `ask.py` call appears.
- **Many books, Q&A only** (no persona, no MAP/REDUCE): one shared folder `pedagogik-kitoblar/`; its
  `3-library/build.py` has a `BOOKS` list (id, name, author, lang, path), extracts + cuts + embeds in one
  go (7 books / 470k words / 1558 pieces ≈ 10 min, ~10 cents). Mixed en/ru/uz → CLAUDE.md says run ask.py
  twice (English + Russian query; add a third Cyrillic-Uzbek query when uz books are in the base: the uz PDFs are Cyrillic, a Latin query matches them weakly). Run with `~/Documents/AI-mutaxassislar/.venv/bin/python` (has pypdf; the scratch `ytenv` is pruned).
  **Adding books later** (e.g. a batch from a Telegram group): triage first, don't ingest everything. Per PDF check pages and chars/page on 3 mid pages (`pypdf`): ~0 chars = scan (needs OCR, list it, skip), mojibake letters = bad OCR (skip), `DependencyError` = encrypted. Drop books already in `BOOKS`, keep one copy of a text published in 3 languages, skip fiction/self-help and say so. Copy kept PDFs to `pedagogik-kitoblar/pdf/<prefix>-<id>.pdf`, append rows to `BOOKS`, back up `build.py` and `store/pieces.json`, run `build.py` as a background process (a 25-book batch is ~3000 pages, ~10 min), then run a real `ask.py` query per language.
  **Failed build leaves the store inconsistent**: `build.py` rewrites `store/pieces.json` after EACH book but writes `bm25.json` and `hashes.json` only at the very end, so a mid-run crash (e.g. OpenRouter HTTP 402 when credits run out) makes `ask.py` crash with the stale bm25. Do not re-embed: the books finished before the crash already carry `v_person` vectors in `pieces.json`. Rebuild `bm25.json` (tokenize each piece's section+text, df, N, avg_dl) and `hashes.json` (size-mtime of each finished book's file) from `pieces.json`, leave unfinished books out of `hashes` so the next `build.py` run embeds only them, then re-test `ask.py`. After a top-up, re-run `build.py`. Say which books are in and which are pending.
- **Websites → library + daily digest** (`maqolalar/`): `collect.py` + `sources.json` per site type —
  WordPress `/feed/?paged=N` (cultofpedagogy, teachthought, facultyfocus), Yoast index → newest
  `post-sitemapN` (edutopia), monthly `sitemap-YYYYMM.xml` (edweek), news sitemaps (EEF; its /news page is
  JS-only), squarespace sitemap (learningscientists), listing HTML (ascd, only ~12). curl_cffi
  `impersonate="chrome"` gets past 403s (cultofpedagogy, EEF); trafilatura extracts text. MERLOT RSS is
  stale (2008–2012) → min_date filter → 0. Cron `edde592b8376` 07:00 Asia/Tashkent runs
  `~/.hermes/scripts/maqolalar_daily.sh` (script output → agent writes Uzbek digest → telegram:<user id>).
  Keep long-lived python deps in `~/Documents/AI-mutaxassislar/.venv`, NOT in the scratch dir (pruned after 24h).
- MAP agents on 7 parallel chapters can hit model timeouts: after a wave, `ls 4-analysis/cards` and
  re-dispatch only the missing ids (interrupted agents often still wrote complete cards).
- **Filter base / source curation for a value-and-conditions filter** ("xorijiy maqolalarni O'zbek qadriyati va maktab sharoitiga qarab filtrlaydigan baza"): follow `references/context-filter-base.md` (layers, verdict format, source lists, religious-source caveat, time-boxed collection, storage destination). Propose sources in layered tables and save them to the folder before any ingest.
- **User gives a hard time limit ("20 daqiqam bor", "time is tight"):** act, don't explore — collect/finish the highest-value subset in one or two batched calls, write a status file, and report what is in, what is missing and why. Don't start reading templates or a long build mid-limit without saying how long it takes.
- **Copying templates:** copy into the expert's folder under the target names; never copy a new expert's
  scripts back over `templates/person/` files with the same name (book vs video `build.py` differ).
