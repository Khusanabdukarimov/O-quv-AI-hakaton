---
name: channel-persona-analysis
description: Use when Mohir wants his channel or posts analysed as a PDF.
---

# Channel / persona analysis with infographics

Class of task: «oxirgi N ta postni olib meni tahlil qil», «X nuqtai nazaridan tahlil qil», «diagramma va infografikalar bilan, PDF qilib ber». Output: one A4 PDF (cover with a one-line answer, one infographic per section, each followed by 3–4 bullets) plus 2–3 key PNGs sent in chat.

## Steps
1. **Fetch read-only** with the Telethon venv (`~/.hermes/tg-outreach-venv/bin/python`, session/api files in `~/.hermes/credentials/`). `iter_messages(limit=N)`, keep id, date (+5h Tashkent), text, views, forwards, reactions sum, kind (matn/rasm/video). Save `posts.json` in a scratch folder. Never mark anything read, never post.
2. **Read every post yourself** (print in two batches of ~150 with `[id date kind views reactions]`). Quote evidence by `#id`; keyword counts alone do not describe a person.
3. **Stats** (plain python): topic buckets by keyword regex (state they are approximate and overlap), hour/weekday histogram, views and reactions per month, reactions per 1000 views by post length, top posts by views and by reaction rate, gaps >3 days, question/dialog/emoji counts.
   - Compare views only on posts older than ~5 days, and still say recent months may be under-counted; never claim the cause of a decline without subscriber history.
   - Normalise apostrophes before regex, otherwise Uzbek words do not match.
4. **Draw infographics with PIL**, 1600 px wide, Arial/Georgia from `/System/Library/Fonts/Supplemental/`. Use the documents venv (`~/.hermes/environments/documents/gen-*/venv/bin/python`, has PIL+reportlab; matplotlib is not installed there). Helpers: wrap text by `textlength`, rounded cards, bar charts, hub-and-spoke, heatmap 0–3 scorecard, two-column pairs of tension, roadmap. Footer on every image: source + caveat.
5. **Verify visually**: paste images into a contact sheet (half size, 2 per row) and run `vision_analyze` asking for overflow/clipping/overlap; fix and re-run. Typical defects: text running below a short box, legend touching the footer, cards taller than content. Do the same for PDF pages (`pypdfium2` render scale 0.5, 5 pages per sheet).
6. **Build the PDF with reportlab** (register Arial incl. Italic/Bold, `registerFontFamily`). Copy to `~/Documents/`, send with `MEDIA:` plus 2–3 PNGs. Chat reply: short summary + «Ehtiyot bo'ling» limits.

## User preferences
- Uzbek Latin, short chat answer; the depth lives in the PDF. Quote the user's own posts with `#id`; no invented biography.
- Say plainly which numbers are approximate (keyword buckets, subjective 0–3 scores, hand-tallied cust dev ±1) and that conclusions are interpretation, not diagnosis.
- Include uncomfortable findings kindly (what is NOT special, tensions, burnout signs): the user asked to be explained to himself.

## Pitfalls
- macOS `sed -i` needs `-i ''`; a failed `sed` in an `&&` chain silently skips the rest of the script. Edit scripts with a small python `str.replace` and assert the match count.
- In reportlab content lists, `S+=[...]+B([...]),PageBreak()]` is a syntax error and a trailing comma after `S+=B(...)` creates a tuple. Write `S+=[...]+B([...])+[PageBreak()]`.
- Fixed-height boxes: size them from content (wrapped lines x line height) before drawing; short staircase steps clipped their captions.

For a framework lens (Naval specific knowledge) see `references/naval-specific-knowledge-lens.md`.
