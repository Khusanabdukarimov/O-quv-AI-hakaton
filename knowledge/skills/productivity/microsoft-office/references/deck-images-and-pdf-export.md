# Deck images and PDF export (no LibreOffice)

Use when a user wants pictures in a deck (monuments, portraits, maps) or a PDF
of a deck on a host where `soffice` is missing.

## Sourcing free images from Wikimedia Commons

1. Query the Commons API (`action=query&generator=search&gsrsearch=<terms> filetype:bitmap&gsrnamespace=6&prop=imageinfo&iiprop=url|extmetadata|size|mime&iiurlwidth=900`)
   with a descriptive `User-Agent`. `extmetadata.LicenseShortName` gives the
   license; `thumburl` at 900px is enough for a slide and keeps the deck small.
2. Space requests (5-6 s) and retry with a 15 s back-off on HTTP 429; the API
   rate-limits bursts of searches.
3. Prefer public-domain artworks and CC BY / CC BY-SA / CC0 photos. Record
   title, license, and file page URL per image; CC BY and CC BY-SA require
   attribution, so put a small credit line on the slide and list sources in
   the lesson notes.
4. Select candidates by exact file title (re-fetch with `titles=`), never by
   list index: indexes shift between result sets and the wrong file gets
   downloaded.
5. Search ranking is loose: results are often detail crops, grainy sketches,
   or a building that stands on the site rather than the site itself. Build a
   contact sheet of all candidates (PIL, labeled) and inspect it with
   `vision_analyze` before inserting anything; swap bad ones and re-check.
   Say so on the slide when an image shows a later structure (e.g. a
   convent built on an older temple).

## Custom maps when Commons maps are unusable

Commons historical maps are often unlabeled, low-res, or labeled in another
language (e.g. Hungarian). For a classroom map in the user's language, draw
one: download Natural Earth `ne_110m_admin_0_countries.geojson` (public
domain, raw.githubusercontent.com/nvkelso/natural-earth-vector), project
lon/lat linearly onto a PIL canvas (about 2000x1250 so text stays legible when
scaled), fill polygons, then overlay route arrows, numbered stops, a legend,
and a source line. Pitfalls:
- The 110m dataset renders the Caspian and Aral seas as grey shapes. Paint
  hand-drawn sea polygons over them, and as a last pass recolour the exact
  grey pixel value to sea blue (the semi-transparent realm overlay changes
  colours, so filter after compositing).
- Draw any translucent "realm" polygon first, then re-paint seas on top so it
  never covers water.
- Keep legend text inside the box when scaling fonts: size the box from the
  scaled font, then view the PNG with `vision_analyze`.
- numpy is missing from the shared documents env; use a venv with
  `pillow numpy` (run with `env -u PYTHONPATH -u VIRTUAL_ENV PYTHONNOUSERSITE=1`
  to avoid another venv's PIL shadowing it).
- Label the map as simplified for teaching (borders approximate).

## Classroom lesson decks (school teacher user)

For a lesson deck the user expects, in addition to content: a lesson-plan
slide, a warm-up question, a timeline (one row per event, large text; a
two-sided horizontal timeline with 7 events is unreadable), a group-work
instruction slide plus one slide per group (image + 3 questions), and
picture-question (rasm-savol) slides with 4 options and an answers slide, an
exit ticket with homework, and a sources slide. Match reading level to the
grade, write in the lesson's language, and keep each group question answerable
from the picture or the lesson text. When sources disagree on dates or counts,
leave the contested figures off the slides and tell the user to check the
textbook. Say plainly when no authentic portrait exists and a stand-in is used.

## Picture-first decks with drawn illustrations (few words)

When the user asks for "few words, but with pictures" and the topic is
abstract (teaching techniques, routines, a framework) there is nothing to
search for on Commons: draw flat illustrations yourself with PIL and keep
text to 1-3 short phrases per slide.

1. One script (`make_<topic>_imgs.py`) draws every picture at 900x600
   (render at 2x and downsample with LANCZOS so lines stay smooth). Reuse small
   helpers: `person()`, `door()`, `paper()`, `clock()`, speech `bubble()`;
   scene = floor strip + 1-3 figures + one label. Run it with the PIL venv
   (`env -u PYTHONPATH -u VIRTUAL_ENV PYTHONNOUSERSITE=1 imgenv/bin/python`).
2. Tile all pictures into one labeled contact sheet and check it with
   `vision_analyze` BEFORE building the deck. Typical defects: label pills
   wider than their text and clipped at the canvas edge, a clock/prop drawn
   on top of a figure, a caption touching the figure under it, a figure far
   taller than its neighbours. Fix, rebuild, re-check only the changed
   pictures.
3. Slide template (reportlab, 960x540): title bar + tag pill, picture on the
   left (about 555x362 with a rounded frame via `clipPath`), 1-3 numbered
   cards on the right (largest font that fits), one quote bar at the bottom.
   Contact-sheet the finished PDF (6 slides per image) and re-check the
   quote bar and the bottom edge: long quotes overflow the bar, so shorten
   with an ellipsis rather than shrinking the font.
4. A deck built on a book: verify every quoted sentence (including shortened
   ones) against the extracted raw text with whitespace and curly quotes
   normalized before it goes on a slide, and cite the page.
5. Save the PDF plus a short note into the Obsidian `Darslar/` folder and
   link it from that folder's `INDEX.md` (append a row; do not rewrite it).

## PDF of a deck without LibreOffice

- Check for Keynote/Pages but do not rely on them: scripted Keynote `open`
  can return `missing value` or no document, and a desktop screenshot may be
  unavailable, leaving no way to see what happened.
- Reliable path: read the PPTX with python-pptx and redraw each slide with
  reportlab on a 960x540pt page (16:9): background fill, title bar, wrapped
  bullets (`simpleSplit`, largest font that fits), tables as cell grids,
  pictures via `ImageReader(io.BytesIO(shape.image.blob))` scaled from EMU to
  points. Register Arial from `/System/Library/Fonts/Supplemental/` so
  non-ASCII punctuation renders.
- Tell the user it is a faithful re-render of text, tables, and images, not a
  byte-exact PowerPoint export, and that speaker notes are not included.
- Verify by rendering pages with `pdf_page_image.py` (pypdfium2), tiling them
  into contact sheets, and checking each with `vision_analyze` for cut-off
  text, caption/bullet overlap, and distorted images. Fix and regenerate
  until clean.
- When the user wants only a PDF and no editable deck, skip the PPTX and draw
  the pages directly with reportlab (same 960x540pt layout helpers): faster,
  and every slide is under your control.
- Deliver by writing `MEDIA:/absolute/path.pdf` in the reply when the user
  is on a chat platform and asked for the file "here" rather than in their
  notes vault.
