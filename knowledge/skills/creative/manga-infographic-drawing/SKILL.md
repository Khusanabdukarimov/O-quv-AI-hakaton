---
name: manga-infographic-drawing
description: Use when asked to draw a manga, comic or infographic image.
---

# Drawing manga PDFs and infographics (no image-gen tool)

## Tools
- Single PNG infographic / mind map: Pillow in `~/.hermes/cache/scratch/imgenv` (run with `env -u PYTHONPATH -u VIRTUAL_ENV PYTHONNOUSERSITE=1 .../imgenv/bin/python`). Draw at 2x and downsample with LANCZOS. Helvetica.ttc index 1 = bold.
- Manga/comic PDF or art with characters: reportlab in the documents env (`hermes pm environment documents --extra documents --extra documents-pdf` prints the python path). Render pages with pypdfium2 (`page.render(scale=1.5).to_pil()`).
- Reusable code from an earlier job: `~/.hermes/cache/scratch/manga/manga.py` (kid() boy with optional walker, cat() with twisted front legs and half-open eyes, bubble() speech/thought/caption with auto-wrap, tone() screentone, focus_lines, panel()/page() layout by row fractions), `story.py` (7-page Oskar meets Timur manga), `smd.py` (medical vs social model infographic), `build.sh` (rebuild + PNG per page). Cache dir is pruned after 24h idle, so re-check it exists. Font: Comic Sans MS in /System/Library/Fonts/Supplemental.

## Picking the form
- "Rasm qilib ber" for a list of concepts (e.g. 10 barriers) -> card grid infographic in Pillow (numbered coloured cards, one-line gloss each, title band, closing takeaway).
- "Metaphorical mind map" -> central image with a metaphor (mountain + flag = goal) and each branch node as a small drawn icon in a white circle (backpack, speedometer, signpost in fog, padlock, tag, storm cloud, crossed wifi, thermometer, fence, stairs with a missing step) plus bold label and a one-line metaphor caption. Draw icons from primitives; keep branches ending at a fixed x column between the centre and the icon circles so lines never cross label text, and put the centre caption below the circle, not inside it.
- Compare/contrast concept (medical vs social model) -> two-panel infographic drawn with the reportlab character helpers (`smd.py`), bottom formula bar, then render to PNG with pypdfium2.
- Always view the render with vision_analyze and fix once or twice; send PNG via MEDIA: path. Keep the on-image text in the language of the user's source text, then offer the Uzbek version.

## Workflow that worked
1. Write helpers once, then the story as panel specs (bg fn, character lambdas, bubbles with tail targets as panel fractions).
2. Build, render PNGs, inspect each page with vision_analyze (or a 3-page contact sheet) and fix: bubbles covering faces, tails crossing characters, clipped text, characters too big for the panel.
3. Fixes that mattered: scale characters to 0.6-0.7 of panel height when a bubble sits beside them; keep tail targets just above the speaker's head; use caption boxes for narration; maxw 100-140 in half-width panels.
4. Send with MEDIA:/abs/path (a 9 MB PDF is fine; Telegram documents over 20 MB are not delivered).

## Dialogue-collection manga (teacher-student scripts)
- `story2_head.py` + `story2_body.py` -> `story3.py` (build with `build2.sh`) hold a `D()` helper: teacher left (th~.56-.66), student right (sh~.40-.46), teacher bubble top-left, student bubble below it, tail target = head top (never face centre), optional bottom caption (characters then start at y=.15). Banner rows (black strip: number, title, source, Uzbek one-liner) separate each technique.
- Reading order: the bubble that speaks first sits higher; swap tpos/spos when the student speaks first.
- Comic Sans MS lacks U+02BB/02BC (use ASCII apostrophe) but renders Cyrillic and ellipsis fine.
- Quote only verbatim lines found via ask.py; label anything illustrative (e.g. tone variants) as such.

## Pitfalls
- macOS `sed -i` needs an empty suffix argument; do multi-line edits with a small python3 script.
- reportlab: wrap stroke helpers in saveState/restoreState or the stroke colour leaks into later shapes.
- Script runs via heredoc or -c may ask for approval; that is normal.
- Image text defaulted to English (matching the user's source text); offer an Uzbek version afterwards.
