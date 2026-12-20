# History decks and handouts for Mohir (Sodiq School)

Workflow that worked repeatedly (Rus knyazliklari, Turk dinlari, Legitimacy, Africa, Ivan IV decks).

## Deck (16:9 PDF, 960x540, drawn directly with reportlab)
- Always draw PDF with reportlab (no LibreOffice/Keynote on host). Render with pdf_page_image.py, build 8-slide contact sheets (2x4) and check each with vision_analyze; re-render only changed pages.
- Tag every content slide by source: green "Darslikdan" (matches textbook text), orange "Qo'shimcha manba" (outside facts, e.g. Wikipedia), blue "Bog'lanish" (my comparison to other topics). Reason: the user teaches from the textbook and wants outside material visible.
- Before tagging "Darslikdan", compare dates and names against the textbook text (jahon8_text.json style extraction, or the user's page photos). Fix the deck if they differ.
- Images: Wikimedia Commons only, chosen by title, verified by vision, license in small footer text. Paintings are labelled "rassom talqini" (artist's interpretation); titulyarnik portraits are not real likenesses.
- Include what the user asks each time: group games (5 with scoring + teacher answers slide), picture quiz when requested, map when asked. Draw own maps with PIL on Natural Earth geojson (geo/countries.geojson), mark "o'quv sxemasi".
- Slide fonts: auto-shrink bullets; keep 18+ pt. Put tags at right of header; title width limit W-330 when 2 tags.

## Handouts
- A4, black-and-white, printer-friendly (thin lines, no fills). Front: short easy text split in numbered paragraphs; back: 6 Bloom questions (remember, understand, apply, analyze, evaluate, create) with writing lines, or pictures with writing lines.
- Multi-language handouts (uz/ru/en): translate myself and say plainly that a native speaker has not reviewed them.
- Auto-fit font by dry-run drawing onto a throwaway canvas, then render.
- Texts written by me for POV/source work are labelled as classroom texts, not original sources.

## Images the tools cannot make
- No image generator available: line-art 'anime/chibi' scenes are drawn with PIL (imgenv). Say it is schematic, not professional art.

## Chat behaviour
- Voice messages often fail transcription: ask for a short text, do not guess the content.
- When the request is ambiguous (e.g. 'taqdimot' vs 'tarqatma', which war), state the interpretation or ask.
