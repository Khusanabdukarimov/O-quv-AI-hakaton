# Exam papers (final/term exam for a textbook topic range)

Use when the teacher asks for exam advice or for a ready exam paper covering
many textbook topics, a fixed time (e.g. 40 min), a 100-point rubric and
several languages.

## Order of work

1. Advice first if asked ("give me recommendations"): answer in text with a
   time/points plan, mapping of the teacher's named skills to sections, and
   admin tips. Ask only what changes the build: grading scale, answer
   language, one or two variants. Confirm topic numbers the pasted list lost
   (a copied contents list drops lines).
2. Read the textbook JSON/PDF for EVERY topic before writing items: regex the
   key fact per topic (date, name, term) and note the printed page for the
   key. Take distractors from other topics of the same book so each is
   plausible but clearly wrong.
3. Build student papers + one teacher key, render pages, look at each.

## Structure that fit 40 min = 100 points

- A Knowledge: one 4-option MCQ per topic (15 topics x 2 = 30 pts, 12 min).
- B Source + POV: one short invented source (60-70 words, labelled as written
  for the exam from textbook facts) with 3 parts: who/when (4), author's
  attitude with 2 pieces of evidence and why (10), how the opposite side would
  write it (10) = 24 pts, 8 min.
- C Cause/effect on one textbook topic: 2 causes (8), 2 effects (8), one
  linking sentence with "because ... so" (4) = 20 pts, 6 min.
- D Problem solving + own opinion: a cross-topic scenario (adviser to a ruler)
  where the textbook shows the contrast (e.g. weak centre in Germany vs
  strong kings in France/England): define problem (6), two solutions each
  with a precedent from another topic (10), choose + risk + how to reduce it
  (10) = 26 pts, 10 min. Check 4 min unscored.
- Put correct MCQ letters in a fixed index list so they are spread over
  A-D; keep the answer in the key from the same list.

## Layout notes (reportlab, A4, 3 pages per language)

- Page 1 = header + part A; page 2 = B + C; page 3 = D + self-check boxes.
  One script, one data dict per language, one `build(lang)`.
- Part A in two columns: flow items into column 1 by MEASURED height and
  switch to column 2 when the next item would cross the bottom margin (a
  fixed 8/7 split overflowed). Do not print the topic label on the student
  copy: it frees ~170 pt and lets the font stay at 10 pt.
- Header: title, subtitle, name line and rule text each on its own baseline;
  a long right-aligned rule text collided with the subtitle.
- Fit loops: try font sizes / writing-line gaps from large to small with a
  dry-run canvas and keep the first that clears the margin; leave D's lines
  generous (8 lines for the long answers).
- Teacher key (Uzbek, 2 pages): answers with textbook page numbers, per-part
  point split and accepted answers, open-answer rule (full = answer +
  evidence, half = answer without evidence, 0), no points for length, error
  penalised once, announce the answer language, grade conversion (user's
  scale; 86/71/55 as a labelled assumption), diagnostics (low A = reteach
  topic, low B-D = skill gap) and minute signals.
- Same facts in all languages; spelling of a name may differ by tradition
  (Tarak/Terek): harmless in a distractor, mention it. Translations are yours:
  say so.
- Offer the second variant (swap order/data) for anti-cheating instead of
  building it unasked.

## Criterion-referenced rubric ("exam criteria and rubrics, criterion-referenced")

- One 4-page landscape A4 PDF (reportlab platypus tables, Arial): principle
  (graded against published criteria, no curve); criteria table (criterion,
  points, "student can ..." outcome, task, skill); one shared 5-level scale
  (4-0) with per-criterion point bands at about 85/70/50/25% of the
  criterion's points; per-item descriptors (full / partial / beginner / 0)
  that quote what the key accepts; grade bands that need BOTH a total and
  minimum levels per criterion (so a student with full marks only on the
  recall part cannot get the top grade); a per-student profile table; QA
  notes (moderate 3 papers, anonymous marking, same criteria in every
  language, retake only the failed criterion).
- Item points must sum exactly to the criterion and the paper (check in code);
  grade cut scores are the user's scale, labelled as an assumption.
- When the user re-sends the exam file, compare text/hash with the saved
  paper before doing anything else; if identical, say so and offer the next
  step.

## Bloom mapping and activities

- Map each item to ONE primary Bloom level (split a multi-part item by its
  rubric points), total points per level, and state the finding (e.g. lower
  levels 50, higher 46, Apply nearly absent) plus a one-line fix. Say the
  level depends on how the student answers.
- "Activities for each level" answer: 4-5 classroom activities per level,
  tagged with the exam part they train (recall games, retell/sort cards,
  case studies and new-source application, POV games, trial/debate and
  decision matrix, role writing/adviser/what-if), a 3-week order, and an offer
  to build cards or worksheets for a named topic; say the activities are
  general suggestions with no materials built yet.
- A short game deck ("Bir voqea, to'rt ko'z"): 4 role cards, 3-sentence
  worksheet (who I am / how I judge / because), guess-the-role round with
  evidence word, 5-point score. Textbook topic as the event; any role not in
  the textbook (e.g. a Venetian merchant) is tagged as an addition.
