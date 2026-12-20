STEP 2 of 5 — Who speaks: label every line, keep everything

Where to run: Claude Code, or the "Code" tab of the Claude desktop app, opened on the SAME folder as the
previous steps. It needs access to files and a terminal — it will NOT work in a regular claude.ai chat.

PERSON: <same name as in step 1>

Run this in the same folder as step 1. Input: `1-raw/*.txt`, `1-raw/meta/`, `1-raw/classification.json`.
Output: `2-speakers/`. Never change or delete anything in `1-raw/`.
Talk to me in the language I write to you in. Short, plain messages. At every ❓ stop and ask me with
numbered options (your recommendation first). Never guess my answer, never skip a ❓.

What this step does, in plain words: we do NOT cut anything out. We decide, from context alone, WHO says
every line, and attach a name to it. Then for every answer of the PERSON we keep exactly what the other
side said or asked just before it. That pair — "what they were told → how they responded" — is what
teaches the AI to respond like the PERSON. A line credited to the wrong person teaches the wrong logic,
so be most careful with lines you credit to the PERSON.

What you must know about YouTube captions
- They never say WHO is speaking.
- A line starting with `>>` means YouTube detected a speaker change there — but not who.
  Many videos (usually older ones) have no `>>` at all, and often no punctuation or capital letters.
- Recognition errors are common, names get mangled. Read for meaning. Never "fix" or invent words.
- Many videos open with a TEASER: 20–90 seconds of quotes pulled from later in the video, before the
  real start (usually a greeting). Those lines are heard twice.

STAGE 1 — Scope
1. Show a table from `classification.json`: format · items · hours · how many have `>>` marks.
   - Monologue-type items (solo_talk, speech, post, article, book): every line is the PERSON — no
     labelling needed, just mark them as the PERSON. Reposts/quotes of other people are marked OTHER.
   - Dialogue-type items (interviews, razbor, panels, pitches, Q&A, vlogs): need labelling.
   ❓ Which items go into the portrait? (several allowed; "all" is an option)

STAGE 2 — Prepare numbered lines (write a small script, e.g. `_scripts/make_label_input.py`)
For every dialogue item write `_work/label/in/<id>.txt` and `_work/label/in/<id>.lines.json`:
- Top of the .txt: the item's classification (format, PERSON's role, people with roles, speaker_setup —
  "from step 1, may contain mistakes") and its full metadata header (title, description, chapters).
- Then the transcript as numbered lines `L0001 [mm:ss] text`. Start a new line at EVERY `>>` (keep the
  `>>` at the line start) and at sentence ends, so a speaker switch never falls in the middle of a line.
- No punctuation (older captions): start a new line at every pause of ~1.5 s or more, and at least every
  ~12 s — speaker changes usually sit on pauses. Cap any line at ~40 s.
- Chapter titles as `## CHAPTER [mm:ss] title` — they are not speech and get no label.

STAGE 3 — Labeller instructions (write ONCE to `_work/label/INSTRUCTIONS.md`, every sub-agent reads it)
Include:
- Who the PERSON is (from the descriptions: what they do, their companies, their typical role on the channel).
- How to tell who speaks, text only: who opens and closes the show; who introduces the guest; who asks
  and who answers; who pushes back with follow-ups; who tells first-person stories about their own
  business ("in my company…") — match those stories to what the description says about each person;
  forms of address ("<name>, tell me…" means the NEXT line is probably <name>); grammatical gender;
  who reacts to whom. Pitch/panel shows: tell investors apart by name, company and positions; if you
  cannot tell which one, use `unknown_investor` rather than guessing. Label a line PERSON only when the
  evidence points to them.
- The classification can be wrong: if the transcript clearly shows otherwise, trust the transcript and
  say so in `notes`.
- Output: ONE JSON file per item, nothing else in it:
  ```
  {
    "id": "…",
    "people": [
      {"key": "person", "name": "<PERSON>", "role": "host"},
      {"key": "p1", "name": "Guest name", "role": "guest", "about": "one line"},
      {"key": "unknown", "name": "Unknown", "role": "other", "about": ""}
    ],
    "teaser": {"from": "L0001", "to": "L0004"},
    "runs": [["L0001","L0002","p1"], ["L0003","L0003","person"], ["L0004","L0011","p1"]],
    "splits": [{"line": "L0012", "parts": [["person", ""], ["p1", "first 3-8 words of p1 exactly"]]}],
    "uncertain": [["L0040","L0043"]],
    "notes": "anything the next reader must know"
  }
  ```
  Rules: `runs` cover EVERY line exactly once, in order, no gaps, no overlaps (merge neighbours with
  the same speaker). `splits` = a line holding two or more speakers: the first part's phrase is "",
  each later part gives the first 3–8 words where that speaker starts, copied EXACTLY; the line also
  sits in a run (with the first part's speaker). Keys: `person`, `p1`, `p2`… (from the list, plus new
  people found), `unknown`, `unknown_investor`, `audience` — every key used must be in `people`.
  `uncertain` = ranges less than ~80% sure. `teaser` = null if none.
- Before finishing: read the whole transcript start to end (in chunks if long — never skim), check the
  runs are contiguous from L0001 to the last line and every key exists, fix if not. Final reply, 6
  lines max: id, share of lines labelled PERSON, number of uncertain lines, the hardest spots.

STAGE 4 — Assemble (write a small script, e.g. `_scripts/assemble_speakers.py`)
It merges each labeller JSON with its numbered lines. Nothing is removed or shortened. It first
VALIDATES: no gaps/overlaps, all keys known, split phrases found (a split whose phrase isn't found →
keep the line whole and mark it uncertain). An invalid file → report it and re-run that item's labeller.
Per item it writes:
- `2-speakers/<id>.md` — the full transcript, every turn with its speaker name, a clickable timestamp
  (`…watch?v=ID&t=SECONDS`), chapters as headings, the teaser marked as "teaser — heard again below",
  and a "(?)" on uncertain turns. A table of people and roles at the top.
- `2-speakers/<id>.exchanges.jsonl` (+ a readable `.exchanges.md`) — one unit per PERSON turn:
  `{id, title, date, format, series, chapter, teaser, context: [EVERYTHING the others said since the
  PERSON's previous turn — speaker, role, time, full text, uncertain], person: {time, full text,
  uncertain}, link}`. Full text, no truncation.
  Monologue items: one unit per paragraph/chapter/post with an empty `context`.
- `2-speakers/_report.md` — per item: format, lines, turns, PERSON's share of words, number of
  exchanges, % uncertain, splits (not found), title.

STAGE 5 — Pilot on 2–3 items (mandatory)
Pick one WITH `>>` marks, one WITHOUT, and (if there are any) one with many voices (a panel or pitch
show). Run the labeller on them (sub-agents in parallel), assemble, and show me for each: ~20 labelled
turns, 3 exchanges, PERSON's share, % uncertain, and the labeller's notes.
❓ Is the pilot right? — yes, run everything / fix these rules: … (I update INSTRUCTIONS.md and redo the pilot)

STAGE 6 — Full run
Sub-agents in parallel waves (one item per agent, up to 6 at a time; a capable mid-tier model — this is
judgment work). Without sub-agents, go item by item. Each writes `_work/label/out/<id>.json`; items that
already have one are skipped, so an interrupted run can simply be restarted. Assemble after each wave.

STAGE 7 — Check yourself (don't trust sub-agent reports — open the files)
From `_report.md` flag: invalid files; PERSON share below ~10% or above ~90% in a dialogue (a sign the
roles were swapped); uncertain above ~20%; items where the PERSON is absent. Re-run the flagged ones
once with a note on what looked wrong. Open 3 random `.exchanges.md` files and read a few exchanges
to confirm the context really leads to the PERSON's answer.

Finish with: items labelled, exchanges collected, the flagged items, and
"Next: paste the Step 3 prompt in this same folder."
