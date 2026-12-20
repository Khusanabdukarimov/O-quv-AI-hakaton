# AP World History decks: official sources and "real exam question" slides

Use when the teacher wants an AP World History: Modern topic deck, asks for
"questions that really appeared on the exam", or says "only the creamy parts".

## Where the official text is (curl works with a browser User-Agent)

- Course and Exam Description (CED), ~7 MB, 260 pages:
  `https://apcentral.collegeboard.org/media/pdf/ap-world-history-modern-course-and-exam-description.pdf`.
  Extract with pdfplumber, save text JSON, find the topic page by regex
  (`TOPIC 1.5`, `State Building`). It gives: topic title, skill, thematic
  focus, learning objective, key-concept code (KC-...), and the ILLUSTRATIVE
  EXAMPLES. The CED also lists activity sources (e.g. Leo Africanus) usable on
  a sourcing slide. Its sample exam questions come from other units; do not
  present them as questions on the topic.
- Real free-response questions: the scoring-guideline PDFs, e.g.
  `https://apcentral.collegeboard.org/media/pdf/ap23-sg-world-history-modern-set-1.pdf`
  (also `-set-2`; works for 23, 24, 25; older years and the `-frq-` URL
  pattern return an HTML page, so check the content type, not just HTTP 200).
  Each file holds the exact SAQ parts / LEQ prompt text, the rubric and
  accepted example answers. Split on `Question N:` headers; the prompt sits
  right after "General Scoring Notes" and the SAQ parts as `(A) ...`.

## Rules for the "real exam" block

- Know what each College Board file is before citing it. The CED practice exam has real-format items, but many stimuli come from outside the topic's era (e.g. a Xunzi passage), so label them "nearest", not "on this topic". `ap18-*` scoring guidelines belong to the pre-2019 AP World course: use them as a format example only, never as a question on a Modern topic. The Unit Guides PDF gives truncated topic titles in text extraction; take the full titles from the CED topic pages.
- Quote only prompts read from those PDFs, name the year and Set, and say they
  are College Board items. Never write a question from memory as "real".
- grep all files for the topic words (Africa, Mali, Swahili, Timbuktu, trans-
  Saharan, Zimbabwe, Ethiopia, Hausa, Islam) and show which hits are prompts
  and which are only rubric examples. When no recent prompt asks the topic
  directly, say so on the slide and in the reply; show the nearest real
  prompts (the teacher wants confidence, not a false claim) plus the rubric
  examples that earn points with the topic's facts.
- Practice MCQs/picture quiz you write are labelled original. Vary the correct
  letter (do not let most answers be B) and re-check the answers slide against
  the shuffled options after reordering.

## Questions deck + answer-key deck (teacher: "put the questions first, kids
write, answers in the next presentation")

Build TWO PDFs from one shared deck helper (class with tag/box/card/img
methods; import it in the second script):

1. Topic deck ending with a "Real AP Exam Questions" divider, a how-to-work
   slide (SAQ 3 parts x 1 pt, ~10 min; LEQ 6 pts = thesis 1 + context 1 +
   evidence 2 + reasoning 2, ~40 min), each prompt verbatim in a yellow box with
   source line (year, Set, Q number, time), an essay-planning slide. NO answers
   in this deck.
2. Answer-key deck (~18 slides): scoring explainer; per SAQ part the official
   "examples that earn the point"; per LEQ row (thesis, context, evidence,
   analysis) the official earn / do-not-earn examples; then a model answer and
   model essay plan that YOU wrote; common mistakes taken from the rubrics'
   "do not earn" columns; self-score table; sources. Tag official slides
   "Real exam" and own answers "Model answer" (purple) and say on the last
   slide that model answers are not official. Never put the "Real exam" tag on
   a slide that only reuses a rubric fact.
- Pull rubric text from the scoring PDFs (cached text JSON in scratch, e.g.
  `apfrq/sg_all.json`; 2023-2025 Sets 1-2 exist); the rubric lists the
  accepted evidence by name (e.g. Luther, Jesuits, Akbar, Ottoman-Safavid in a
  legitimacy LEQ), which tells you which topic facts the exam rewards.
- Search every key term across all cached SG text first; list the hits that
  are prompts versus rubric mentions. A prompt whose stimulus (secondary
  source passage) is not in the scoring PDF cannot be reproduced: leave it out.
- Older exam PDFs and chief-reader reports often answer with a bot-wall HTML
  page (tiny `web_extract` result, `%PDF` check fails). Do not bypass it;
  use the years that load and say which years could not be read.
- When the topic title matches an OER Project article (e.g. "Transformations
  in Eurasian Belief Systems, 1450-1750" = CED 3.3), fetch it with
  `web_extract` as the fact base (CC BY 4.0), tag those slides "OER", and tag
  anything you add from memory (Gutenberg, Calvinism, Augsburg 1555, a battle
  year) "Extra" so the teacher can check it. CED lookup: pdfplumber over the
  260-page PDF, search `Reformation`/topic number; the topic page gives the
  verbatim learning objective and KC-codes, usable as a "what the course says"
  slide.
- 36 slides is too long for one lesson: say which block to split (content vs
  real questions).

## Deck shape that worked (38 slides, 16:9 PDF, English)

1. Title; "what the official course says" (CED fields above); top-5 summary;
   own locator map with the states and trade arrows (Natural Earth, labels in
   English, keep the region label clear of city labels).
2. One content slide per state/example with 1-3 images, tag each slide
   "CED" / "Wikipedia"; trade/religion slides before the states; a flow
   diagram for linked trade (drawn in reportlab); comparison table;
   legitimacy tools; continuity-innovation-diversity; sourcing (HIPP);
   vocabulary.
3. Divider "Real AP questions": LEQ prompt, what the rubric rewards, SAQ,
   a short confidence slide.
4. Divider "Picture quiz": 8 image items + answers; exit ticket; sources.
- The user's example topics may belong to other CED topics (Mali sits in
  2.4, Swahili in 2.3): include them as asked and say where the CED places
  them.
- Facts: pull each state from Wikipedia plain-text extracts, read the key
  paragraphs, and use the numbers/dates as printed (when two spots in one
  article differ, e.g. a traveller's visit year, give one with "in one
  account"). Verify a landmark's building date before captioning (the Great
  Mosque of Djenne's present building is 20th century).
- Check that contact-sheet pictures really show the subject: a "Great
  Enclosure" file can be a hillside landscape; drop it.
