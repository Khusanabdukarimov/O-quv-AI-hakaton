---
name: teacher-youtube-script-and-deck
description: Use when Mohir wants a YouTube script plus slide deck.
---
# YouTube script + deck for teacher audiences (Uzbek)

## Procedure
1. Source material: his own PDF/deck text first, then his book bases (`~/Documents/AI-mutaxassislar/*`, Hattie appendix B etc.), then the web for studies he names. Quote only numbers you verified (author, year, n, effect size); state open debates honestly.
2. Keep content in one data file (`yt_content.py`: SCENES with title, slides range, visual note, text paragraphs; SOURCES; VERIFY). Script PDF and deck both read slide numbers from it, so edits stay consistent.
3. Script PDF: reportlab, cover with time table (words / 135 wpm), one block per scene with a "Ko'rinish" line, sources and a verification section.
4. Deck: 1920x1080 reportlab PDF, minimal on-slide text, then a PPTX of slide images with the scene text in speaker notes (PPTX text is not editable; say so). Copy outputs to ~/Documents with a new suffix (`_qisqa`, `_v2`) and keep older versions.
5. Shortening: remove exactly the part the user names, trim repeated examples, keep every verified number and all sections; report old/new word count and minutes.
6. Illustrations: draw cartoon kids, football kids, icons (stairs, heart, bulb, phone, trophy) as vector helpers in `art.py` (reportlab paths). No stock photos; tell the user they are drawn, not photographs.
7. Topic ideas "from my cust devs": read `~/Desktop/Pedagogika/Zamonaviy Pedagog/CUST DEV final.xlsx` (sheet `Cust dev`, column `A nuqtasi (og'riqlari)`, plus `B nuqtasi`, `Idealidagi kurs`), count each pain by hand across respondents, rank by how many people named it, attach which knowledge base already holds material (Hattie effect sizes, Lemov techniques, Plevin, his own slides) and the sample caveat (small n, mostly Tashkent English teachers). Do not mix in the other custdev file, it is a different project.
8. A deck the user already made and wants restyled or animated: follow `references/redesign-existing-pptx.md`.

## User preferences (Mohir, motivatsiya video)
- Research studies (Lepper 1973, Deci 1999) go INSIDE the 6-types ladder section, tied to the step they illustrate (2-pog'ona tashqi nazorat, 2-3), never as an opening block.
- People/cartoon portraits only on the named-example slide (Ali va Dilnoza). No avatars, icons, stickers, trophies, hearts, bulbs elsewhere; keep it serious. Charts, ladder and triangle diagrams stay.
- Cheapest rebuild after such feedback: start from the plain earlier deck script (v1) and re-add only the wanted art; reorder slides by moving '# N' code blocks, then renumber scene 'slides' ranges and titles in yt_content.py.

## Pitfalls
- After adding art, render every slide and view contact sheets, then zoom into slides with charts/labels: drawn figures covered chart value labels, touched text lines and crossed circle edges. Anchor figures above labels, shrink bars, move captions, re-render the slide.
- Lists, ladders, card rows and chart bars must appear ONE BY ONE (user wants no clutter): draw each logical slide in K cumulative step pages via a `slide(K, fn)` helper where fn(S) draws item k only if S>=k; the deck writes slidemap.json (logical -> physical page range) and yt_content.py remaps scene 'slides' and 'Slayd N' text to physical pages. A 25-slide deck becomes ~90 pages / ~10 MB PPTX (under Telegram's 20 MB). PPTX is image-based, so steps are separate slides, not animations; say so.
- Split deck code by every '# N ...' comment (not uppercase-only); lowercase slide comments get skipped.
- If the deck is built from native shapes (python-pptx), do NOT split steps into extra slides: write real fade-in entrance animations. Tag every shape with a step number, then append a `p:timing` block to the slide (one `clickEffect` par per step, `withEffect` for the other shapes of that step, presetID=10 fade, `p:bldLst` with `bldP animBg=1` for sp shapes, appended after clrMapOvr). Put each list item in its own text box (stack y by wrapped line count) so items can appear separately. PowerPoint rendering cannot be tested on this Mac, so say so and also give a PDF preview where each step is its own page.
- Caption colour must contrast with its panel (white text on a pale strip vanished).
- Update slide counts and the 'minutes' text on the cover when length changes.
- If the user sends back your own file with no instruction, ask what to change instead of guessing.
