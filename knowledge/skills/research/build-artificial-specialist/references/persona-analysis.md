# Step 4 (persona) on Hermes — MAP/REDUCE waves and quote verification

## Setup
- Extract the agent instructions once instead of pasting them into every task:
  `sed -n '27,40p;62,84p' $SKILL_DIR/steps/4-persona.md > _work/map_task.md` (ground rules + 14-section card task)
  `sed -n '27,40p;89,109p' $SKILL_DIR/steps/4-persona.md > _work/reduce_task.md` (ground rules + layers A–F).
  Re-check the line ranges if `steps/4-persona.md` changes.
- Each child's context must restate: folder, who the PERSON is (for a composite channel voice: "narrator +
  educators, name the individual behind every quote; students are not the PERSON"), input files per item,
  known non-evidence lines (uncertain/student lines), link format `watch?v=ID&t=SECONDS`, its exact items and
  its ONE output path per item. Ask for `output_schema` `{files, notes}` so results are compact.

## Waves
- MAP: ≤10 items → 3 children with 3–4 items each (~3 min wall-clock). Writes `4-analysis/cards/<id>.md`.
- REDUCE: 4 children in parallel — A (order), B (priorities), C+D (stories + voice), F+E (response map +
  worked examples). Tell the F+E child to use plain step names because A is written in parallel.
- Dispatch is background: end the turn with a one-line status; results arrive as a new message.
- ASSEMBLE: one child writes `tafakkur.md` + `uslub.md` from the six layer files (give target word counts,
  the section order from step 4, "re-tag E's moves with A's step names", and a quote self-check). While it
  runs, write `persona.md` and `CLAUDE.md`/`AGENTS.md` yourself — they don't depend on its output.
- Stage 6 test (plain AI vs persona side by side) can be shown together with the persona summary in one
  message; pick a question from the user's real work (their subject/grade) instead of asking for one.

## Verify quotes yourself (never trust child self-reports)
Script idea (`_scripts/check_quotes.py <files>`): normalise text (lowercase, non-alnum → space), build the
PERSON-only corpus from `2-speakers/*.exchanges.jsonl` `person.text`, extract quotes PER LINE with
`["“]([^"”\n]{12,400})["”]`, skip strings containing `](` or `→`, split on `...`/`…`, and require every
part (≥3 words) to be in the PERSON corpus.
- Extracting quotes across the whole file mis-pairs quote marks and reports hundreds of false misses — go
  line by line.
- Remaining misses are usually fine: series labels, student lines quoted as TRIGGER context, paraphrased
  trigger names. Grep each miss and fix only those presented as the PERSON's words.
- Run it after MAP (cards) and again on `persona.md`/`uslub.md`/`tafakkur.md` before showing the user
  (the step requires 10 random quotes verified; the script checks all of them).
