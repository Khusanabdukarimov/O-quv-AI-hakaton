# YouTube / video package: research-backed script + speaker deck

Use when the teacher asks for a video script (e.g. a 10-15 min YouTube talk) plus a presentation to speak over. Output: script PDF + deck (PDF and PPTX). Uzbek Latin, plain apostrophe `'`.

## Procedure
1. Pin the spec from his outline/deck: hook, intro line (his own credentials, as he wrote them), the concepts, target length, "all subjects" solutions. His uploaded lesson deck lists sources; treat them as unverified until checked.
2. Research order: (a) his AI-specialist libraries (`~/Documents/AI-mutaxassislar/<folder>`, run `3-library/ask.py` in English and Russian for pedagogik-kitoblar, plus john-hattie cards `4-analysis/cards/appb.md` for ranks/d); (b) when a primary source is missing from the library (e.g. Ryan & Deci), find it online himself-style: `web_search` the exact title, `web_extract` the PDF from selfdeterminationtheory.org / PsycNET / PubMed abstracts. Take numbers only from abstracts or the paper text (d values, n of studies, table percentages). Where Hattie cites a meta-analysis that disagrees (Cameron & Pierce vs Deci 1999), say the debate is open in the script.
3. Write `yt_content.py` (SCENES with title, slides, visual, text paragraphs; SOURCES; VERIFY list) so the PDF script, deck numbering and PPTX notes all come from one file.
4. Time it: count words per scene, 135 wpm for Uzbek speech; first drafts come out short (about 9 min for 1200 words). Expand with classroom translations of each finding, not filler; stay at 1500-1900 words for 10-15 min. Report speech time and total with pauses/hook video.
5. Script PDF (reportlab, A4): cover with schedule table (time range, scene, slide numbers), then per scene a coloured header strip with time + slides, an italic "Ko'rinish:" line, the spoken text in 12 pt; end with APA sources and a "Tekshiruv" list of every number said on camera with its origin.
6. Deck (reportlab, 1920x1080 pt, Arial from /System/Library/Fonts/Supplemental): one idea per slide, charts drawn natively (bars with value labels), a bottom source line for each study, subject slides as 3 cards (autonomy/competence/relatedness) plus a "MISOL" row and a banner. Hook slide 1 is only the question, the user adds his video in editing.
7. Render to PNGs, tile contact sheets of 8, inspect with vision, fix, re-render. Typical defects: cards starting under the header strip (start content below y = H-170), diverging-bar labels colliding with bars (put the label above its bar, value beyond the bar end), half-empty cards on subject slides (bigger font plus an example row).
8. PPTX: no LibreOffice/PowerPoint on this Mac, so build it with python-pptx as full-bleed slide images (pypdfium2 render at scale 1.0) and put each scene's spoken text in the notes of its first slide. Say plainly the PPTX text is not editable and offer to re-render after changes.
9. After the deck is final recompute the slide numbers in the script (deck count may differ from the plan), rebuild the script PDF, copy all three files to `~/Documents/`, send them with MEDIA:.

## Always say
- Which claims are from the abstract only (paywalled papers) and which debates exist.
- Hook video and any dates/credentials come from the user, not verified by you.
