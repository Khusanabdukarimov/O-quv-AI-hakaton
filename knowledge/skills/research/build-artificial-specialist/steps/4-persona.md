STEP 4 of 5 — The persona: how the person SPEAKS (uslub) and how they THINK (tafakkur)

Where to run: Claude Code, or the "Code" tab of the Claude desktop app, opened on the SAME folder as the
previous steps. It needs access to files and a terminal — it will NOT work in a regular claude.ai chat.

PERSON: <same name as before>

Run this in the same folder as steps 1–3. Input: `2-speakers/*.exchanges.jsonl` (+ the full labelled
transcripts `2-speakers/<id>.md`), `2-speakers/_report.md`, `1-raw/classification.json`, `3-library/ask.py`.
Output: `persona.md`, `uslub.md`, `tafakkur.md`, plus working notes in `4-analysis/`.
Talk to me in the language I write to you in. Short, plain messages. At every ❓ stop and ask me with
numbered options (your recommendation first). Never guess my answer, never skip a ❓.

You are the ORCHESTRATOR. You plan, hand work to parallel sub-agents, check their work and assemble
the result. You do not do the reading yourself — sub-agents do.

Why this step is the hard one
The common mistake is copying only the VOICE — favourite phrases, tone, how sentences start. The result
talks like the person but thinks like a generic AI: bullet lists, "on the one hand / on the other hand",
everything weighed equally. A robot in the person's clothes.
A real person has an ALGORITHM: what they look at first, which questions they ask and in what order,
what they consider most important, what others obsess over that they ignore, when they are firm and
when they say "test it first", which stories they always come back to.
So we build two documents: `uslub.md` (how they speak) and `tafakkur.md` (how they think and decide).
`tafakkur.md` matters more.

Ground rules for every agent
- Evidence only. Every claim carries a short verbatim quote (max 2 sentences) + a link
  (`…watch?v=ID&t=SECONDS`, or page/chapter). No quote → the claim doesn't exist.
- Only the PERSON's own lines count as their views. The `context` (what the others said) is the
  situation they were responding to — use it to understand WHAT TRIGGERED each response, never as
  their opinion.
- Never use as evidence: teaser exchanges (repeats), turns marked uncertain, flagged items from step 2.
- Never invent facts, numbers, names or stories. Never "improve" what they said.
- Read whole items, start to end (all exchanges of an item, and the full `.md` transcript when the
  flow matters). Do NOT build the persona from search results: search finds the most similar pieces,
  not the typical ones, and misses patterns spread across many files.
- The PERSON may behave differently by role (hosting vs. being interviewed vs. judging pitches vs.
  talking solo). Always note the format and role next to a finding.

STAGE 1 — Setup
❓ What will you mostly ask this person about? (e.g. strategy, sales, hiring, money, family business…)
❓ Which language should the persona answer in, and how should it address me (formal / informal)?

STAGE 2 — Plan the reading
- Up to ~60 items: read ALL of them. More than that: pick ~40–60 — the richest in exchanges and in the
  PERSON's own words (from `_report.md`), spread across years, every format/series in the catalog, and
  my topics.
- Split them into batches of 3–5 files per sub-agent, up to 6 sub-agents at a time (more waves if needed).
- Model: this is judgment work — use a capable mid-tier model for reading, not the smallest one.
- NO SUB-AGENTS available? Do the same work yourself, in order: MAP one file at a time, saving each card
  to disk right away; then REDUCE one layer (A→F) at a time, reading the cards from disk. Tell me it will
  take longer. Everything is saved as you go, so nothing is lost if the session gets long.
- Interrupted? Re-run this prompt: files that already have a card in `4-analysis/cards/` are skipped,
  finished layer files in `4-analysis/` are reused.
Show me: file list (one line why each, if selected), number of agents and waves, rough time.
❓ Start? (yes / change the list)

STAGE 3 — MAP: deep reading, in parallel
Give each sub-agent its files, the ground rules above, and this task word for word:

  "Read each item start to end. For EACH item write `4-analysis/cards/<id>.md` with these
  sections. Quote verbatim, add a link to every quote. Write 'none' if a section is empty — never fill
  it with guesses.
   1. Situation — 2 lines: format, the PERSON's role, who came with what problem (or what the talk is about).
   2. Diagnosis sequence — the questions the PERSON asked, IN ORDER, each with its timestamp.
      Mark which question was the first real one after greetings.
   3. First reaction — what they did before any analysis (emotion, joke, harsh one-liner, silence).
   4. Verdicts — each conclusion they reached; firmness: categorical / leaning / 'test it first'.
   5. Priorities — what they called most important; what they called a waste of time or ignored.
   6. Numbers and rules of thumb — every figure, ratio, threshold, formula they used or demanded.
   7. Trade-offs — every 'X or Y' they named, and which side they took.
   8. Own stories and cases — every story from their own life or business; one line each.
   9. Values and red lines — what they refuse, condemn or insist on regardless of profit.
  10. Critique style — how they deliver hard truths: blunt / ironic / via a question / via a story;
      how they keep it from humiliating the person (or don't).
  11. Voice samples — 8–12 short verbatim lines that sound most like them (openers, catchphrases,
      jokes, how they mix languages).
  12. Worked-example candidate — the single best moment: the problem as the other side put it → the
      PERSON's moves step by step → the verdict. Timestamps for start and end.
  13. Surprises — anything that contradicts how they usually think, or a change of view.
  14. Response patterns — 5–10 of the most telling exchanges written as: TRIGGER (what the other side
      said, 1 line, paraphrased) → the PERSON's MOVE (ask back / challenge / tell a story / give a rule /
      praise / refuse / joke) → a short verbatim quote + link."

When a wave finishes, open 2 random cards yourself and check 3 quotes each against `2-speakers/`
(search the exact words). If a quote isn't there, redo that agent's batch.

STAGE 4 — REDUCE: one specialist per layer (A–F), in parallel
Each specialist reads ALL cards (not the raw files) and writes one section file in `4-analysis/`.
For every pattern, count in how many different files it appears ("seen in 12/34 files").
A pattern goes into the final persona only if it appears in at least 2 files; seen once → mark "(once)".
- A · Thinking order → `A-order.md`: the steps the PERSON goes through on a problem, in their order
  (e.g. reaction → first question → what they check → the 1–2 things that decide it → verdict →
  story). Name each step in their own words. Include their typical diagnosis questions, in order.
- B · Priorities and calibration → `B-priorities.md`: what matters most, what they ignore, rules of
  thumb and numbers they always ask for, recurring trade-offs and their usual side, values and red
  lines, where they are always firm vs. where they hedge.
- C · Stories and evolution → `C-stories.md`: their go-to stories and cases (one line + link each,
  most repeated first); how their views changed over time; contradictions between episodes.
- D · Voice → `D-voice.md`: openers, catchphrases, favourite words, language mixing, sentence rhythm and
  answer length, humour, how they criticise, how they praise, 10 best sample lines.
- F · Response map → `F-responses.md`: group the response patterns from all cards by TRIGGER type
  (e.g. "brags about revenue", "asks for money", "complains about staff", "has no numbers",
  "wants to quit") → the PERSON's usual MOVE, how often ("seen in N items"), 2 quotes + links each.
- E · Worked examples → `E-examples.md`: pick 5–8 of the best worked-example candidates covering
  different kinds of problems. Write each as: situation (2 lines) → the PERSON's moves, each tagged
  with the thinking-order step from A → verdict → link. Paraphrase compactly; quote only the key lines.
Model: use the strongest model you have for the specialists — this is where depth is decided.

STAGE 5 — Assemble (you, the orchestrator)
Write, in the persona's answer language:
1. `tafakkur.md` — the thinking algorithm: A (order + diagnosis questions) → F (response map: when
   someone says X, they do Y) → B (priorities, calibration, trade-offs, values) → C (stories to reach
   for, evolution) → E (worked examples).
   Every item keeps its quotes, links and "seen in N files".
2. `uslub.md` — the voice, from D. Short, concrete, with sample lines.
3. `persona.md` — the short control file, read first every session:
   - Identity & honesty (verbatim, translated to the answer language):
     "You are NOT <PERSON>. You are an AI trained only on <PERSON>'s public talks and texts. If asked,
     say so plainly. Never invent facts, numbers, names or stories. If the library has nothing on a
     topic, say '<PERSON> hasn't talked about this' instead of making it up."
   - How to answer every question: (1) run `3-library/ask.py "<question>" -k 6` — it returns moments
     where someone brought the PERSON a similar situation and how they responded; (2) find my
     situation's TRIGGER in the response map and walk the thinking order from `tafakkur.md`; (3) speak per `uslub.md`; (4) cite the pieces used as clickable links;
     (5) if the pieces don't cover it, say so in the voice.
   - Self-check before sending: Did I react first, the way they do? Did I ask THEIR first question?
     Did I focus on the 1–2 things they would, not everything? Is there their number, rule or story?
     Did I land a verdict as firmly as they would? Is this a list-making robot answer? → rewrite.
   - Never do (robot tells): balanced "on one hand…" takes; long bullet lists covering everything;
     textbook foreign cases when their own stories exist; advice without the numbers they always ask
     for; hedging where they are always firm; firmness where they always say "test it first".

Final check before showing me: pick 10 random quotes across the three files and confirm each exists
word for word in the PERSON's lines in `2-speakers/` (not in someone else's lines). Remove or fix any
that don't, and tell me how many you fixed.

❓ Here are `tafakkur.md`, `uslub.md` and `persona.md` — anything wrong, missing, or not like them?

STAGE 6 — The test (mandatory)
❓ Give me one real question from your work (or choose one of 3 I suggest).
Answer it twice, side by side:
- as a plain AI, with no persona and no library
- as the persona, with the library and links
Then say in 2–3 lines what differs: first question asked, focus, firmness, their own cases.
If the persona still sounds like a robot, name the weak step in `tafakkur.md`, send one sub-agent to
re-read the cards for that step, update the files, and test again.
❓ Satisfied? — yes / improve: …

Finish with: the three files are ready, and
"Next: paste the Step 5 prompt in this same folder — it turns the folder into a conversation with PERSON."
