STEP 3 of 5 — Build the library (RAG)

Where to run: Claude Code, or the "Code" tab of the Claude desktop app, opened on the SAME folder as the
previous steps. It needs access to files and a terminal — it will NOT work in a regular claude.ai chat.

PERSON: <same name as before>

Run this in the same folder as steps 1–2. Input: `2-speakers/*.exchanges.jsonl`, `2-speakers/_report.md`,
`1-raw/classification.json`. Output: `3-library/`.
Talk to me in the language I write to you in. Short, plain messages. At every ❓ stop and ask me with
numbered options (your recommendation first). Never guess my answer.

What we are building, in plain words: a library of moments. Each piece is one exchange — what someone
said or asked, and how the PERSON responded. When I later ask a question, the search finds the moments
where someone brought the PERSON a similar situation, and the AI answers the way the PERSON did there —
with links to the exact second.

Rules
- Everything runs locally on this computer: free, no API keys, no paid services, nothing uploaded.
- Install what you need yourself inside `3-library/.venv` (Python) and tell me in one line.
  Warn me BEFORE installing: the search model and libraries download about 1–2 GB once, and the first
  build can take several minutes — that's normal, not frozen. Windows: use `3-library\.venv\Scripts\python`.
  Use: `chromadb`, `sentence-transformers` with the multilingual model
  `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` (works for Uzbek, Russian, English),
  and `rank-bm25` for keyword search.
- Never change `1-raw/` or `2-speakers/`.

STAGE 1 — Check the input
Show: items, exchanges, words of the PERSON, and the items flagged in step 2 (roles swapped, many
uncertain lines, invalid).
❓ Include flagged items? (no / yes / show me first)
❓ Exchanges where the PERSON's own turn is uncertain — leave them out (recommended) or keep them marked?
Teaser exchanges are always left out (the same words appear again later in the video).

STAGE 2 — Cut into pieces
Default (tell me, then ❓ OK / change):
- One piece = one exchange: the `context` (what the others said) + the PERSON's response.
- The PERSON's response is split only when it is very long (~500+ words): split at a topic change,
  and every part keeps the SAME full context.
- Very short responses (under ~15 words: "yes", "right", "go on") are merged into the next exchange
  of the same conversation, so the thread isn't lost.
- Monologue items (no context): ~300 words, cut at paragraph/chapter ends.
- Every piece keeps: id, title, date, format, series, chapter, link to the exact second, and the name
  and role of whoever spoke in the context.

STAGE 3 — Build
Write two small scripts:
- `3-library/build.py` — reads `2-speakers/`, cuts, builds the index. Every piece is searchable TWO
  ways: by what the others said (so a question like mine finds a situation like mine) and by what the
  PERSON said (so a topic finds their views); both point to the same piece. Re-running it only adds
  new/changed items (so more videos can be added later).
- `3-library/ask.py "<question>" -k 6 [--format razbor] [--series "..."] [--since 2023]` — hybrid search
  (meaning + keywords, because people mix languages and borrowed words); returns each piece once,
  printing: score, title, date, format, link, then `CONTEXT (who, role): …` and `PERSON: …` in full.
Run `build.py`. Tell me: "The library is ready: N pieces from M items."

STAGE 4 — Test with my questions (mandatory)
❓ Give me 3 questions you would really ask this person (or pick from 3 I suggest based on the material).
For each, run `ask.py` and show the top 3 pieces: who asked what (one line) → how the PERSON responded
(a short quote) + link.
Tell me honestly if results look off-topic, and why (pieces too long, mixed languages, the topic is
simply not in the material).
❓ Are the results good? — yes / change the cutting / the topic is simply not in the material

Finish with: number of pieces, the command to ask a question, the command to add new items later, and
"Next: paste the Step 4 prompt in this same folder."
