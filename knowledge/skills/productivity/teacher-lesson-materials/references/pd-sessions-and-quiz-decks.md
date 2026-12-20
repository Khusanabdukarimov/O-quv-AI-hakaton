# Teacher-PD decks, facilitator session plans and MCQ pre-assessment decks

For decks where the audience is teachers (course sessions) or students who
have NOT studied the topic yet. Same build method as the other decks (direct
reportlab PDF, 960x540, contact-sheet check with vision).

## MCQ deck for students who have not read the topic ("20 MCQ as slides")

- Treat it as a pre-assessment: every question slide carries a short CLUE box
  (1-2 sentences of context) so the answer can be reasoned out; question under
  it; four option cards; route/topic tag top right. Language follows the
  course (AP = English).
- Order: title, "how this works" (no studying needed, use the clue), questions,
  answer key slides (10 per slide, one-line explanation each), score-band slide
  (what to do with each band).
- Spread the correct letters evenly (5 x A-D) from a list in code and print the
  string; keep options of similar length: the correct one tends to be the
  longest and students spot it (review all options for this before sending).
- Facts in clues come from memory unless read from the CED: say so in the
  "bilib qo'y" list and name the dates/numbers to check.
- 3 small pictures (map, caravan, ship) are enough; do not decorate every slide.

## Science-based PD deck for teachers (e.g. motivating students)

- Structure: title, agenda with minutes, game rules/scoring, warm-up pair talk,
  then per theory: one slide with the model (own-drawn triangle, spectrum,
  2x2 table, flow chart), a teal "Sinfda:" strip with the classroom move, and
  after every 2-3 theories one group GAME. Close with common mistakes, a
  toolkit cheat-sheet, exit ticket, references.
- Game slide = orange header + SETUP box + SCORE box + rules list; follow it
  with a card slide (the material groups use) and, when answerable, a teacher
  key slide. Open-ended games (planning, design) need no key.
- Cite authors/years for every claim; if they come from memory, put an explicit
  warning line on the reference slide and in the reply, and name the figures
  to verify (e.g. number of studies in a meta-analysis). State weak evidence
  honestly (mindset interventions: small average effects).
- Cases, rewrite cards and student names in games are invented: say so.

## "N practical tips" PD deck from an AI-specialist library (e.g. Edutopia)

When the teacher names an AI specialist (folder in
`~/Documents/AI-mutaxassislar/<slug>/`, listed in its INDEX.md) and asks for
tips or a deck "on this topic", the sources are that specialist's library,
not memory:

- Read the folder's `CLAUDE.md`, `persona.md`, `uslub.md`, `tafakkur.md`, then
  run `python3 3-library/ask.py "<English query>" -k 6` from the folder; pick
  the tips from the returned moments and keep each one's speaker, video ID and
  `&t=` second. A mangled dictated name ("endotopiya") that matches an INDEX
  entry (Edutopia) is confirmed by the teacher's one-word reply, then used.
- Slide per tip, same frame every time: problem box, steps box (named routine,
  exact minutes/counts), verbatim English quote with an Uzbek translation in
  brackets and "speaker, mm:ss", teal "Tarix darsida:" strip with the history
  adaptation. Before the tips: title, agenda, why-these-five (narrator quote).
  After: one-page summary table, group task (each group takes one tip and
  writes a lesson example), exit ticket, sources + honesty slide.
- Label honestly: the specialist is an AI built from public videos, not the
  channel; the history examples are your adaptation (say so on the last slide
  and in the bilib-qo'y); statistics are the video's claims, unchecked. Source
  tag per slide names the video ("Lug'at videosi"), links only on the last
  slide.
- Reuse the earlier PD deck's palette and helpers (navy/orange/teal on sand,
  `header`, `box`, `strip`, auto-shrinking `text`) by copying that scratch
  script; the documents env has no PIL, so tile contact sheets with the
  imgenv python.
- First-pass sizes that passed review: problem/steps 18-20 pt, quote 21-24 pt
  (translation 16-18 pt), strip 18 pt, group rules 26 pt. In a wide quote box
  leave the translation line room above the bottom strip (shrink the box,
  not the font), or the two collide.

## Facilitator session plan ("make this lesson plan into slides")

- Read the docx fully (python-docx paragraphs + `unzip word/media` for the
  embedded images; open every image with vision before using it).
- Follow the plan's reveal logic: never show the target word/concept before
  the plan reveals it, including in titles, objectives, footers and image
  backgrounds (a carved-letters photo behind the title slide spells the
  secret word: use a drawn neutral background instead). Re-check every
  background image for hidden text.
- Slides = the facilitator's prompts only (question, steps, hint cards marked
  "Optional"), not the facilitator's script. Put objectives, materials and
  "do not explain / do not help / do not rescue" rules on closing slides marked
  "FACILITATOR ONLY: do not project".
- Derived images (rotate/greyscale a supplied photo with PIL): view both
  rotation directions and keep the one where the intended illusion appears.
- When two supplied images could be the "upright" version, state which one went
  where and offer to swap; animations (turning a picture) are not possible in
  PDF: say the turn is done live.
- Do not invent materials the plan only mentions (e.g. a diagram): list them as
  not built and ask for the content.

## Lesson-plan deck for a PD lesson (hook + reveal + content deck)

- A lesson built around a decoy hook (e.g. "today is about <historical
  figure>", real topic revealed at the end) is TWO decks: the hook/activity
  deck (opening rule question with a clock, hook photo, 10 numbered writing
  lines for the board, planning sheet, time-negotiation, reveal, discussion,
  puzzle) and a separate content deck for the theory the essay needs (types,
  models, definition). Build the hook deck first; do not stuff theory into it
  unless asked.
- Hook slides carry the picture only: no biography bullets unless the user
  asks (outside facts on a hook slide were removed on request). When the plan
  says the decoy topic is announced, show a second, different picture
  (adult portrait) on that slide.
- Revision rounds arrive as quoted slide text to delete ("remove these
  lines", "delete the 6-types / SDT / essay slides"). Delete exactly those
  strings/slides, leave neighbouring text alone, then renumber: update every
  slide-range reference on the facilitator-only plan slide and re-render all
  pages (a removed block shifts later slide numbers).
- Timing question ("how long will it take?"): answer with a per-block minutes
  table keyed to slide numbers, a total range, what stretches it (list-merging,
  negotiation, discussion), what is NOT included (break, essay writing) and a
  60-70 minute trim; ask the real slot length.
- Letter puzzle for the next topic ("remove O and N, add T, I, S"): verify
  with a letter multiset in code before building (Counter(source) - removed +
  added == Counter(answer)); show the source word with the removed letters
  in red, then the answer on its own slide.
- Content deck for the essay objectives (6 types, 3 needs, one concept):
  per type one tall card with two labelled zones (what it is / student says),
  one game per block, a "what it is NOT" slide for the abstract concept, a
  controlling-vs-supportive language table, an essay plan slide. The
  "what to do in class" advice goes on ONE separate recommendations slide
  (a card per level, 2 short moves each) placed after the key slide of the
  type game: the teacher asked for the in-card advice to be removed and
  collected there. Tall cards must use 18-23 pt body text; at 14-15 pt half
  the card stays empty (the failure seen on review).
- Evidence slides (e.g. rewards and intrinsic motivation): two studies per
  slide, titled "(1/2)", "(2/2)", numbered "Tadqiqot 1-2"; when asked for more
  studies include one that qualifies or disputes the others (a meta-analysis
  with a different conclusion) so the picture is balanced. Add every new study
  to the reference slide and keep the from-memory warning.
- Games the teacher cuts from a PD deck stay cut: delete all their slides and
  keep only one game unless told otherwise; agenda time estimate follows.

## "Make it original" on an existing deck/image

Ambiguous (redesign? expand? editable file?). Open the file, then ask with a
clarify choice list: redesign keeping the text / extend the topic / editable
PPTX. For an image request, re-draw with a changed composition, not just
recolour, and say what changed.

When the choice is "redesign, text unchanged": a plain Keynote export of a
few white slides becomes title slide with a background image, list items as
colour-coded numbered cards, and the task slide as step cards beside a
faded blank map the students draw on. Copy the wording verbatim (bilingual
lines too), add only decoration, and credit the free base map/background.

## Renaming a translated technical term (e.g. "introjected" regulation)

Give 3-4 Uzbek options with one trade-off each and one recommendation
(prefer the option that cannot be confused with a neighbouring term in the
same scheme). Apply the teacher's pick even when it differs from the
recommendation, mention the clash risk once in the bilib-qo'y, and make the
description spell out the meaning so the new label is not misread.

## "Find what <person> said about X" (quote lookup for a lesson)

- Search in the language the person speaks publicly (Russian for a Kazakh
  businessman), using the Cyrillic name plus the topic words; interview
  transcripts and book excerpts show up as search snippets. Open the
  article page only if the snippet lacks the sentence; a published interview
  text may be an abridged version without the passage, so grep the saved page
  for the key word before claiming it is there.
- Reply with: the verbatim lines in the original language (2-3 sources:
  interview, transcript, book), then the speaker's point in Uzbek, then the
  source list. Say you read transcripts/snippets, not the whole video, and
  that some pages did not open.
- Check any checkable factual claim inside the quote independently (an
  etymology via etymonline/Wiktionary: the speaker said "Greek", the
  dictionaries say Latin *stimulus*, goad for oxen) and flag the mismatch
  without dismissing the speaker's point.
- Note where it fits the course (a hook slide) and how it differs from the
  academic model (his stimulus = escape from pain vs motivation = pursuit of
  meaning is not SDT); offer one slide instead of building it unasked.
- Dictated person/project names arrive mangled ("Marg'ilon SESMB" =
  Margulan Seisembayev). State your reading of the name in the reply, search
  both Latin and Cyrillic forms, and if the named item ("e-zavod") is not
  found, say so plainly and give the closest documented thing with its
  source; do not assert the claim. A later screenshot of the teacher's own
  course slide may identify it (here a "content factory" lesson): then
  connect it to the earlier unresolved question.

## Photo of a course slide on a screen ("what lesson do we teach today?")

Read the title, subtitle, time/size tags and the sidebar section list from the
photo, give them in Uzbek with the original language beside it, mark blurry
labels as guesses, and say you know only the visible title, not the 75 slides
behind it. Offer a summary, quiz or game if the teacher sends the slides as
PDF.

## Resource recommendation lists ("10 best YouTube channels for X")

Run 2-3 searches (English, Russian, Uzbek), keep channels that appear in
several independent lists, group by purpose (pedagogy / ready lesson material /
tech / the teacher's subject), one line each. Items from memory (not in the
search results) go in a separate "bonus" line labelled as such; say that
subscriber counts and current activity were not checked and that no reliable
Uzbek-language channel was found when that is the case, rather than inventing
one.
