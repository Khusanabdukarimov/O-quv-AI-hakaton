# Labelling speakers when captions already have `Name:` tags

Creator-uploaded YouTube captions (`subtitles` key in `.info.json`, not `automatic_captions`) often write
`JoAnna Milke: …`, `Students: …`, `Narrator: …` at each speaker change. Check in step 1:

```bash
sed -n '/^TRANSCRIPT:/,$p' 1-raw/yt-ID.txt | grep -oE "^\[[0-9:]+\] [A-Z][A-Za-z.' -]{1,40}:" \
  | sed 's/^\[[0-9:]*\] //' | sort | uniq -c | sort -rn
```

If every dialogue item has tags, do step 2 with two scripts instead of labeller sub-agents:

1. `_scripts/make_label_input.py` — numbered lines + auto labels:
   - **Whitelist the real tags** (PERSON set + OTHER set). A regex for `Word:` also catches speech like
     `And there's a bonus:` / `We have a weekly vocabulary routine:` — those are text, not speakers.
   - **Split each caption event at every inline tag** (one event often holds `Students: Four. Jane Tech: Four,
     reset.`). Split regex: `(?:(?<=^)|(?<=\s))(?<!and )(?=(?:TAG1|TAG2|…):\s)` with tags sorted longest
     first; the `(?<!and )` keeps combined tags like `DiCicco and Students:` whole.
   - Tag at line start may lack the space (`George:Saying`) — strip with `^TAG:\s*`.
   - Untagged lines inherit the last tag (carry forward).
2. **Read every transcript as turns** (speaker: joined text) and fix by hand what carry-forward gets wrong —
   typically a short untagged student reply inside the teacher's run ("I think I already..."). Keep fixes in
   an `OVERRIDE = {(id, line): (speaker, uncertain)}` dict and mark them `(?)`.
   Also add any tag you find on reading (e.g. a student `Alyssa:` mid-line) to the whitelist and re-run.
3. `_scripts/assemble_speakers.py` — validate (every line labelled, no `unknown`), merge consecutive lines of
   the same speaker into turns, write `2-speakers/<id>.md`, `.exchanges.jsonl/.md`, `_report.md`.
   Monologue items (solo narrator): exchanges = ~90-word groups with empty context — build them from the
   numbered LINES (each keeps its own timestamp), not from the merged turn text; otherwise every monologue
   piece and every quote link points to the video start (`&t=5`).
   Pitfall: don't store the turn's chapter under the same key you use to detect chapter rows — merging
   silently stops and every caption line becomes its own exchange (sanity check: exchanges ≪ lines).
4. Pilot = show the `_report.md` table + one real exchange + the overrides; must-stop for approval.

Known limit to report: teacher turns mix classroom talk and to-camera explanation; text alone cannot
separate them, so both stay in one turn.
