# Lesson plan / short summary from a school textbook PDF

Use when the teacher sends a textbook PDF and asks for "the shortest summary
and a lesson plan" on one topic.

## Find and read the topic

1. Check `pdf_read.py --meta` (page count, size). Telegram drops files over
   ~20 MB: say which files did not arrive and ask for a split/compressed copy.
2. Extract text page by page with pdfplumber in ONE short call and save to
   scratch JSON only after it finishes (a long extraction can be interrupted
   and leave nothing behind; check the folder before assuming it exists).
3. Locate the topic: regex the topic words (e.g. the people/religion/state
   names) over all pages, print a per-page hit count, and read the pages with
   the densest hits plus the pages just before and after. The topic opener
   page shows the exact chapter title and page range.
4. Infographic pages (cycle diagrams, labelled boxes) come out of the text
   layer scrambled. Render that page (`pdf_page_image.py --pages N --dpi 110`)
   and read it with vision; take the label-to-box mapping from the image, not
   the text layer. Headings may appear with doubled letters (scan artefact).
5. Textbook "Ijodiy faoliyat" / "Mulohaza uchun" boxes are ready-made group
   tasks and discussion questions: base the group work on them.

## Output shape

- Reply order: very short summary (3-6 sentences + one bullet per concept),
  then the plan as a time table (stage, minutes, content), then group tasks,
  grading criteria, homework (a textbook task), then "bilib qo'y".
- Stages: organisation, recall of the previous topic (questions from the
  textbook), hook question, new material, group work, consolidation,
  grading + homework.
- Match the total minutes to the teacher's real lesson length (their
  timetable shows it; 40 min slots exist) or state the assumed 45 and how
  to trim.
- Before restating a textbook claim in a new deck/handout, re-read the exact
  sentence: a summary written earlier in the session can paraphrase it wrongly
  (e.g. which belief is the state's ideological base). Fix the new material to
  the textbook and tell the user about the earlier slip.
- A vision answer that comes back without text is not a reading of the page:
  re-ask it, or mark the mapping as unverified.
- Cite textbook page numbers for facts. Where the textbook gives only a label
  (a religion named in a diagram with no explanation), say so and do not fill
  it from memory.

## Which topic comes next?

The teacher often asks "after topic X, what is next?". List every `N-mavzu`
opener with its page (regex over all pages; the contents page usually has no
page numbers, the openers do), confirm X's number from the contents, then read
the next opener's "SIZ BILIB OLASIZ" bullets and the end-of-topic questions
and the term box. Answer with the topic number/title/pages, its bullets, key
facts, textbook tasks, and the next two topics so the teacher sees the
sequence; offer a plan/deck rather than building one unasked. Note when the
topic is longer than one 40-min lesson and what to trim.

## Per-class topic tracking across textbooks ("I tell you where I am, you propose next")

When the teacher hands over a folder of textbooks and wants the bot to track each class:
1. Extract every text-layer PDF to `<book>.jsonl` (one `{page, text}` per line) with pypdf in the documents env. Find the contents page by grepping "mundarija" (it is at the front or the back of the book).
2. Build `syllabus.json` by hand from the contents pages: topic number (paired topics such as `3-4` count as 2 lessons), title and start page. The end page is the next topic's start minus 1. Two-column contents pages give titles and page numbers in separate, scrambled lists. Map each title to its page by searching the title words in the page text, not by list position.
3. Verify every start page by checking that 3 long title words appear on pages start±2. The only expected misses are titles that wrap with soft hyphens ("birlash tirish"). Check those by eye.
4. Scanned books have no text layer. First look for a text-layer copy of the same edition the teacher has elsewhere (Downloads, `Downloads/Telegram Desktop`, channel names like `(@TARIX)`): same page count, and the syllabus start pages verify per step 3. Swap it in, because text extraction beats page-by-page vision. Only if none exists: render the contents pages with pypdfium2, read them with vision, render each topic's page range to PNGs when needed, and flag the book `skaner`.
4a. Copy every book the bot depends on into the bot workspace (`kitoblar/pdf/`) and point `books.json` there. The teacher replaces and renames files in Desktop/Downloads, and a moved file silently breaks the pipeline. When the teacher sends a newer file of a book, re-extract it and re-run the page verification.
5. Track progress per class AND per book, because "Tarix" in the timetable can be Uzbek or World history. Store it in `progress.json` (`last lesson done`, date, previous value for undo). Parallel classes of one grade are tracked separately. Ask which subject when the teacher does not say, and whether "keldim" means finished or about to start.
6. The proposal names the topic number, title and textbook pages, plus the topic after it. The deck is built only after an explicit yes, and only from the textbook text of that page range. Never auto-mark a lesson as taught when its deck is sent.
7. Keep the logic in one CLI script in the bot's workspace (`sinflar | mavzular | qidir | holat | belgila | taklif | ertaga | tasdiq | matn | bekor | navbat | izla | bet`). `navbat` forces the next lesson (a topic that runs over into one more lesson, a club that only did the unit intro); it clears itself once that lesson is logged. `izla <source> <words> [--unit N]` and `bet <source> <from> <to>` search and read any extracted jsonl (textbooks, CED, review books), so the agent finds pages through the tool. Point the bot's SOUL.md at it, so the agent reads books through the script and not from memory. The evening reminder imports the same module, writes numbered per-lesson proposals to `oxirgi_taklif.json`, and the bot resolves replies like "hammasi ha" / "1,3 ha; 2 — 11-mavzu" against it.
8. When a class alternates subjects (e.g. World/Uzbek history 2+2, or 3+1), store progress as a per-class LOG of `{course, lesson, date}`. Pick the next course from the trailing run: if the last course already appeared as many times in a row as the pattern allows (1 for J,U; 3 for J,J,J,U), switch, otherwise repeat it. Do not use `len(log) % len(pattern)`: one continuation lesson or a back-filled history entry shifts the count and flips every later subject. A fixed slot-to-subject map breaks the first time a lesson is swapped. If one class meets twice on the same day, simulate the first proposal before computing the second.
8a. When the teacher reports positions ("7-sinf Slavs, next lesson continues it", "started Chig'atoy in only two of four 8th classes"), log every class separately with a past date. Classes the teacher left out of a "only in X and Y" statement are one topic behind; log them that way and say so. Ask for each course whose position is unknown, because the bot will otherwise propose topic 1.
8b. Approval replies often point at another class instead of naming the topic ("Zurich and Columbia get the topic I taught Colorado today"). Resolve them from that class's log entry for the referenced date and log the result for the target date. A pasted copy of the proposal list counts as approval of the items the reply does not correct. Echo the resolved list (class · course · topic) once, then start the materials.
8c. Test the bot end to end with `<profile> chat -q "..."` runs in the background (`--continue -q` for the follow-up turn). CLI runs cannot deliver MEDIA, so check the files on disk. Test runs that write and undo progress race with your own edits to the same classes: wait for them to finish before logging real positions for those classes.
9. Non-textbook courses fit the same tool as pseudo-books with no pages: AP World topics (CED 9 units / 71 topics) and a proposed skills sequence for a skills-only class. Give extra slots (an after-school club) their own timetable line and their own progress track.
10. Material spec per course type belongs in the bot's own skill, not in SOUL.md. Group classes that share (course, topic) into one bundle and send each bundle as soon as it is ready.
11. AP sources: CED, Khan Academy and College Board PDFs always. Review books (Princeton Review, Barron's) when the teacher supplies them: extract to jsonl, build a unit→page index (Princeton: content chapters per unit pair plus drills; Barron's: per period six thematic chapters plus a "Short Cut" table), use them as reference only, paraphrased with page tags ("Princeton p.289"), and tag their drills "Practice", never "real AP". If the copy looks unofficial (z-library in the name) and its copyright page forbids AI use, tell the teacher once and let them decide; do not refuse silently or keep re-raising it.
12. Approvals are logged with the LESSON date (tomorrow). The evening proposal for a date must therefore show entries already logged for that date as "✅ tasdiqlangan" and compute fresh proposals only from entries before it. Otherwise an early approval makes the 20:00 message propose the topic after the approved one, and `tasdiq` logs it twice.
13. Homework reminders to class groups: keep `guruhlar.json` (class → @group), `uy_vazifa.json` keyed by class + `course:lesson` (homework belongs to the last taught lesson), and a workspace tool `vazifa.py` (`yoz`, `yubor`, `kechki`). The 20:00 job runs `kechki`: for each class with a lesson tomorrow, it posts last topic + homework + next lesson time to the group when the homework is known. When it is not known, it posts nothing to the group and prints a question to the teacher, recording the asked classes in `vazifa_kutilmoqda.json`. In the teacher's reply, "hammasiga" means those asked classes only (`kutilgan`), and the next-lesson date is computed per group from the timetable. Wording for a group whose lesson was not today: "oxirgi darsda o'tilgan", not "bugun". Test the unknown-homework path with a `--bilmayman` flag that ignores saved homework.

## Timetable images

- Read the row for the asked day. Run `date` to resolve "today/tomorrow": the
  chat spans several days, so the date at conversation start is stale. The
  first time the timetable photo arrives, transcribe EVERY weekday column to
  a scratch JSON/MD (day, time, class, room, icon cells = no lesson); cached
  uploads are purged after a day or two, and a later "tomorrow's timetable"
  then cannot be read. If the photo and transcription are both gone, ask the
  teacher to resend it or dictate the day; never guess a day you never read.
  List each lesson as `start-end | class | room` (add the subject only
  if mixed), then one closing line with the time the last lesson ends.
  Locked/greyed cells mean no lesson. Ask the teacher to double-check small
  room numbers.
- Timetable as a picture (daily reminder image): draw a 1080-px-wide PNG with Pillow.
  - Layout: a coloured header with the day, date and lesson count, then one rounded card per slot. Each card shows the slot number in a circle, time, class in bold, the room on the right and the subject below it.
  - Colours: AP lessons in a distinct colour; empty slots greyed out with "Bo'sh"; a different palette for "today" and "tomorrow" cards.
  - Use the Arial TTFs from /System/Library/Fonts/Supplemental. Do not draw emoji with them, because they have no emoji glyphs; put emoji in the caption text instead.
  - Check the rendered PNG with vision before scheduling it.
  - Delivery: in a no-agent cron (`--script ... --no-agent`), print the caption text and then a `MEDIA:/abs/path.png` line. The scheduler sends that file as an attachment.
  - Pillow lives only in the documents env. Make the script re-exec itself under `~/.hermes/environments/documents/*/venv/bin/python` when the PIL import fails, and fall back to a text list if no env is found.
  - Pick today vs. tomorrow with a flag (`--ertangi`), passed by a tiny wrapper script that `runpy`s the main one. Do not detect the mode from a symlink's file name: the cron runner resolves the path, so the flag is lost and the job silently prints nothing.
  - Test with `env -i HOME=$HOME PATH=/usr/bin:/bin <bundled python> script.py`, then `cron run <id>`, and confirm "delivered to telegram" in the profile's `logs/agent.log`. An empty stdout is logged as a silent run.
- The teacher may name a class in a form the timetable does not use ("8-A"
  where the sheet lists 8 Colorado / 8 CALTECH / 8 Zurich / 8 Columbia). List
  every lesson of that grade on the asked day with time and room, say you do
  not know which one is "8-A", and ask once; save the answer. If the teacher
  says the last topic taught, give the next topic from the textbook order and
  offer a deck rather than building it.
