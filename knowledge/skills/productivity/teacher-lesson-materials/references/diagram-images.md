# Diagram, roadmap and schedule images (Pillow PNG)

Run with the PIL venv (`env -u PYTHONPATH -u VIRTUAL_ENV PYTHONNOUSERSITE=1
./imgenv/bin/python script.py`), Arial from /System/Library/Fonts/Supplemental,
then look at the PNG with vision and fix before sending.

## Timetable image ("minimalism", easy to read)

- Off-white background, thin grey row dividers, big time (start bold, end
  grey), class + room, topic in one accent colour with the subject under it,
  "lessons end HH:MM" at the bottom.
- Derive the canvas height from the content (rows x row height + summary line
  + footer) instead of reusing a fixed size: a 5-row day cut off its summary
  and the footer overprinted it. Look at the bottom of the render with vision.
- Extra column (e.g. "Taqdimot bor / Tarqatma yo'q"): widen the canvas, wrap
  the topic by measured text width, green check circle = ready, grey hollow
  circle with a dash = not ready. Mark topics the teacher named but you did not
  build as the teacher's claim, not as verified.

## Ad-hoc creative PNG (poster, warning label, product mock-up)

Draw at 2x and downsample (LANCZOS) for smooth edges; keep text inside
banners by measuring it, and check the render with vision. Verify a defect
you think you see (e.g. a "misspelt" title) against the source string before
editing. Say honestly it is a simple graphic, not photo/professional art.

## Hand-drawn route map on a free base map (trade routes, campaigns)

- Base: Commons `BlankMap-World-Flattened` (public domain, equirectangular):
  crop lon/lat window with PIL, draw in reportlab with a `P(lon, lat)` helper,
  routes as Catmull-Rom curves (white under-stroke, colour stroke, arrowhead),
  numbered badges, city dots with white-halo labels, legend cards beside it.
  Keep sea routes over water by adding waypoints; put sea labels on water and
  badges away from city labels. Output PDF, render PNG at ~190 dpi, check each
  region with vision, say routes are schematic.

## Scene illustration (people + object) in Pillow

- Compose so both figures look at the same object (seated player in profile
  facing the monitor, second figure standing behind, leaning in); two figures
  facing each other with the object between them read wrong. Arms as
  3-point limbs with circles at the joints, hands resting on the keyboard or
  shoulder, not crossing faces. Render 2x, view, fix overlaps, repeat.

## "4 pics 1 word" puzzle slide

- Ask for the answer word if the user gave none (clarify with 2-3 candidate
  topics); each picture must hint a different facet of it (map, place, trace,
  object). Use real Commons photos, not own drawings: 2x2 tiles on a dark
  1920x1080 canvas, gold number badges, answer boxes grouped by word length
  (e.g. 4 + 7), one-line prompt, licence footer.
- Check every picture for visible text/labels that give the answer away (a
  map label, a sign); pick another file or crop. Use `fit` on a plain
  background for maps and satellite pairs (cover-cropping loses the subject),
  `cover` for photos. Offer an answer-reveal slide instead of building it.
- Abstract-concept answers (autonomy, freedom): searching the concept word on
  Commons returns junk, so search concrete visual metaphors ("fork in the
  road", "Wegweiser" hiking signpost, ship/yacht helm, birds flying) and
  fetch 8 candidates into a contact sheet before choosing. Geograph results
  are only ~640-1024 px: the 1100 px thumb with `cover` crop is enough for a
  930x380 tile. Tell the teacher the puzzle is harder than a concrete one
  and to announce the letter count and "a concept" as a hint.

## Hook image for an abstract concept (autonomy, motivation)

- Use a visual metaphor and a question title that does not name the concept
  (e.g. a student driving, the teacher a smiling back-seat passenger with a
  map, a signpost with three "?" arrows: "Who is steering?"). The concept word
  appears only later in the lesson. Keep faces simple, check mouths read as
  smiles (a flat line reads as a moustache) and that bodies sit inside the
  vehicle, not float.

## Roadmap / strategy diagram

- 8 steps = two rows of 4 in a snake (row 2 right-to-left), numbered circle +
  bold title + 2-3 line body + colour tag per card, arrows between cards, a
  START pill and a goal box under the last card WITH its own arrow, legend and
  footnote below the goal box (add canvas height rather than let them touch).
- Keep the user's step order and wording; do not add dates the user did not
  give. Group/colour steps by the course concept they illustrate (for AP
  legitimacy: traditional, religious, charismatic, propaganda/us-vs-them) and
  say the grouping is your reading.
- Hypothetical or satirical class assignments (a real politician cast as head
  of another state, invented lineage, paid influencers) are fine as case-study
  analysis: draw it, tag steps by concept, and put one honest footnote on the
  image that the invented-history and paid-influence steps are manipulation
  and the diagram is for analysis. Do not lecture beyond that.
