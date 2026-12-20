# Printable handout (student copy + teacher key)

Build BOTH PDFs from one reportlab script with a `key` flag (A4, Arial from
/System/Library/Fonts/Supplemental): the student copy prints blanks, boxes and
ruled lines; the key prints the answers in blue in the same places and a white
"JAVOBLAR (o'qituvchi uchun)" pill in the header. Free-response items get a
grading hint instead of an answer.

## Item types that worked (grades 7-8)

- Fill-in-the-blank sentences (5-6), taken from textbook wording.
- Matching: names with answer boxes on the left, shuffled lettered
  descriptions on the right (each description wrapped to <= 3 lines).
- True/false with a ruled line under EVERY statement for the correction
  (student cannot tell which are false); 2-3 of 5 should be false.
- Timeline (years in boxes, events shuffled), map task beside the own map,
  picture analysis with 3 short questions, a table with only the first column
  filled, a drawing box for a symbol, a reflection with 4 ruled lines.

## Layout budget

- An A4 page holds about 4 sections of mixed items; estimate section heights
  (rows x line height) before writing and move whole sections to the next page
  instead of squeezing. Two pages is the target; three is acceptable if the
  third carries the writing-heavy items.
- After moving sections, renumber so numbers run 1..N across pages; this is
  the easiest thing to get wrong. Print the section list from the script to
  check it.
- Render each page at 90 dpi and inspect student and key copies separately
  (key answers can overflow cells the blank copy does not).
- Print the final y cursor from the script: a negative value means the last
  section runs off the page. Fix by shrinking line gaps (about 2-4 pt per
  row) and splitting long footer/source lines in two; a source line wider
  than the page runs off the right edge.

## Research-article summary PDF (Uzbek, 3 A4 pages)

For an open-access journal article the teacher uploads (the full text IS
readable, unlike paywalled ones):

1. Extract all pages, read abstract, method, each results section, discussion,
   limitations. Do not summarise from the abstract alone.
2. Page 1: bibliographic box (all authors, journal, volume/article no., DOI,
   licence), "at a glance" box, what was done, how studies were found (counts
   as stated), then a coloured 3-column table when the paper reports three
   levels/groups. Pages 2-3: results per group, authors' recommendations,
   future research, limitations. Optional last box "for a school teacher":
   labelled as your own interpretation, since the paper is about another
   level of education.
3. Numbers: copy percentages and counts exactly as printed and state which
   subgroup each applies to (e.g. "of the 27 student-focused articles", not
   "of all articles"). If a percentage does not fit its denominator, keep it
   and add a one-line caution instead of recalculating silently.
4. Say in a footnote what was left out (figures, appendix tables) and that the
   text is a shortened, simplified retelling.

reportlab platypus layout rules for these multi-box documents:

- Do NOT put `PageBreak()` between sections: a section that overflows leaves
  a half-empty page and the page count doubles (3 planned became 6). Let the
  story flow, wrap each "heading + box" in `KeepTogether` so no box is split
  across pages, and shrink body font (about 10 pt) / margins until the page
  count matches the plan.
- Check `page_count` after every build and view a 2x2 or 1x3 sheet of the
  pages before sending; look for orphaned footnotes and a nearly empty last
  page.

## Two-sided student sheet: easy text + Bloom questions / line-art picture task

When asked for a handout "from this deck" with simple grade-level text, 6
Bloom questions (eslash, tushunish, qo'llash, tahlil, baholash, yaratish) and
"anime" pictures with space to write under each:

- Front: the lesson as numbered short paragraphs (bold lead-in, one per stage
  of the story) taken from the textbook, then the 6 questions with ruled
  lines (2-3 each; evaluate/create get 3). Pick the font by a dry-run loop
  (10.5 down to 9 pt) until the final y cursor clears the bottom margin.
- Back: exactly one picture per numbered paragraph (same numbers), 2 cols x 4
  rows, each at 2.2:1 with 3 ruled lines below. Pictures carry NO caption or
  name labels (the kids write what happens).
- "Minimalist, little printer ink" = black 1 pt outlines on white, white fills,
  no colour, no screens/shading; tell the user to print duplex, long-edge.
- Pillow cannot make real anime art. Draw front-facing chibi figures from
  shapes (big outlined eyes with pupil + highlight, bangs polygon, hats per
  culture, hands as circles on stick arms) plus props (bag, scroll, crown,
  town wall, flames, horse). Say plainly it is simple line art, not
  professional anime. Scale figures to fill the 2:1 frame (head radius ~100 px
  on a 1760x800 canvas); small figures leave the top half empty.
- Horse riders: draw the rider seated (no legs, flat body bottom) and raise
  the weapon hand to the REAR side; a raised arm in front collides with the
  horse head. Check with a contact sheet before building the PDF.
- Keep the name/class line below the title, not on the same baseline (they
  overlapped once the title was long).

## Two-page story handout + 6 Bloom questions (uz / ru / en or B2/B1/A2)

The teacher's standing handout format (style rules in SKILL.md). Build:

- One `L[lang]` dict (title, paragraphs, questions) and one build function;
  reportlab with a serif TTF (Times New Roman from
  /System/Library/Fonts/Supplemental covers Cyrillic), ~12 pt, leading ~15.
- Write the story SHORT first: 12-14 paragraphs of 2-4 sentences is what
  fits page 1 plus the top of page 2 at 12 pt. A full retelling of a
  10-page textbook section forced 9-10 pt and looked cramped; cut to the
  events the 6 questions need instead of shrinking the font.
- Questions follow the text on page 2, numbered 1-6, no Bloom labels, blank
  space (about 5 lines' height) after each, no ruled lines.
- Render both pages and compare the density with the model PDF before
  sending; Russian pages must show real Cyrillic (no Latin letters mixed in).
- Levels (B2/B1/A2) keep the same story and questions; A2 uses the shortest
  sentences and the most common words. Translations are yours: say so.
- Files: "<classes> — <topic> — Tarqatma (o'zbekcha|ruscha|inglizcha|B2…).pdf".

## Region trading-card game (Silk Road / Hansa style)

For "N groups, each a region with 5 goods cards, they trade" (model: a
region × 5-goods picture table with big bold labels):

1. Goods per region from the period (e.g. Silk Road c. 1200-1450: China,
   East Turkestan, Mawarannahr, Iran, India, Arab lands, Byzantium/Europe).
2. Pictures: query Commons API (`generator=search`, `filetype:bitmap`,
   `iiurlwidth=500`) for 4 candidates per good, serially with ~1 s sleeps and
   retries (parallel bursts got empty results), save meta (title, artist,
   licence). Tile candidates per region into contact sheets with index labels
   and pick the best per good with vision; re-query goods whose candidates are
   off-topic with more concrete terms ("shamshir sword", "green olives").
3. Layout (reportlab, A4 landscape): overview pages = up to 4 regions per
   page, region name in its colour + subtitle + cities on the left, 5 square
   pictures with bold labels; crop square from centre, but letterbox images
   whose aspect > 1.35 on white (centre-crop cut a jug in half).
4. Rules page (portrait): groups, 1-for-1 swaps, optional neighbour-only
   trading (goods pass through middlemen), two 7-minute rounds with an
   "event" between, debrief questions. Order sheets on their own page.
5. Orders: give region i the goods (g, j) with (g + j + 1) % N == i — every
   card is wanted by exactly one other group and nobody orders its own.
6. Cards: 3×3 per A4 with dashed cut lines, colour header = region, picture,
   good name, cities.
- Arial has no ☐ glyph: draw checkboxes with `c.rect`.
- Caption honestly in the footer: modern photos of the goods; flag a picture
  from another period (e.g. later ikat for silk cloth). No image generator,
  so say it is photos, not the illustrated look of the model.

## Point-of-view (POV) reading handout (AP, B1 English)

For "four texts about X, each from a different point of view, blank space
after each for the kids to write the author's POV":

- Write four short first-person texts (~90 words, B1: short sentences, concrete
  words) from clearly different positions (e.g. for Genghis Khan: a Mongol
  soldier = positive; a refugee from a sacked city = negative; a scholar
  serving the conquerors = mixed; a Silk Road merchant = positive for trade
  with a worry). Give each a header badge ("TEXT A"), author role and
  context line, a 2-3 word gloss line, the question "What is the author's POV
  about X?", a one-line prompt (who is the author, positive/negative/mixed,
  why, which words show it) and 7 ruled lines. 2 texts per A4 page.
- The texts are fictional: say so in a footer on every page and in the reply
  ("based on real historical views, not original sources"). Do not attribute
  invented quotes to real people; a famous saying may be used if flagged as
  linked to one person in the key.
- Teacher key on one page: verdict per text (positive/negative/mixed), the
  background that explains it, evidence phrases, and the real facts behind
  each text (dates, events) plus 3 follow-up HIPP questions. Offer the harder
  variant with the author hidden.
- Draw header badge, text box (grey fill), gloss line and answer lines from
  one `block()` function that returns the new y; check the last y against the
  footer (7 lines fit; 5 left a gap).

## Shortening / updating an existing deck

When the user sends back a finished deck and says "update it, keep only the
most important": rebuild from the generator script, keep only the named chain
of events, then add team games and a 10-question picture quiz at the end.
Before keeping the "Darslikdan" tag, compare every date and name on the new
slides with the textbook text read this session, and fix wrong counts in
slide titles (e.g. "6 events" over a 7-item list). One extra outside detail
goes in a visibly tagged box.

## 1-page homework handout for teachers (PD session)

Audience is adult teachers, so the tone is reflective and practical, not
quiz-like: an evidence box (what research rates high/medium/low), a self-audit
checklist, a small plan table (today / +3 days / +1 week), a self-test block,
and "what I will try in class this week" plus 2 reflection lines. No answer
key needed. If the session's source file never arrived (size cap) build from
named research read this session (cite it in the footer) and say plainly that
it is not based on the teacher's material; offer to adapt once a smaller copy
or the key points arrive. Mark invented parameters (e.g. review intervals) as
examples.

## Multi-page practitioner homework (diagnose and intervene on N learners)

For "choose 3 students, find their motivation level, act on it; professional,
as a handout" (A4 portrait, reportlab platypus, ink-light grey/navy):

- Page 1: task, 6-step timeline with day ranges, rules (code letters not
  names, pedagogical observation not clinical diagnosis, no punitive or
  shaming interventions, every claim backed by an observed fact), and a
  points rubric (4 criteria x 3 descriptor levels, total 20; the scale is a
  labelled assumption). Page 2: reference tables the teacher needs to fill
  the sheets (types with observable signs + sample student line, needs with
  "what you see if unmet" + a self-question, an intervention menu per type).
- One identical sheet per learner (own page each, `PageBreak` BETWEEN these
  template pages is intended): code, why chosen, 3 dated facts, type
  checkboxes, 1-5 need scores with evidence, cause hypothesis, 2-3-step
  action plan (step / which need / when / indicator), result after 2 weeks
  (improved / same / worse is an acceptable honest answer). Last page: shared
  reflection, self-check list, score box.
- Arial has no ballot-box glyph: register `Arial Unicode.ttf` (same
  Supplemental folder) as a second font and wrap the box character in
  `<font name="AU">`, else the checkboxes render as blanks.
- Writing space comes from fixed `rowHeights` and ruled-line tables, so each
  sheet fits exactly one page only after iteration: enlarging row heights
  once pushed 6 pages to 9. Change heights in small steps and re-count pages
  until the sheet count equals the plan; then view one sheet and the last page.
- Header fields (name / subject / deadline) in a 3-column table need short
  underscore runs, or they wrap.
