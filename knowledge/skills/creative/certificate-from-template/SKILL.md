---
name: certificate-from-template
description: Use when Mohir wants certificates made from a template.
---
# Certificates from a template image (PDF + PNG per person)

Class of task: Mohir sends a finished certificate (JPG/PNG of a past one) plus a list of names and says what to change (text, seal, wording). Output: one PDF and one PNG per person, same design.

## Steps
1. Look at the template (`vision_analyze`) and list what stays (pattern, title, mentor names, hand signatures) and what changes (name, paragraph, seal). Ask ONE question only if unclear: "2 tadan" = one PDF + one PNG per person (confirmed meaning), not 2 of each.
2. Copy the template into a scratch folder; keep working copies under `~/.hermes/scripts/` if it will be reused (scratch is pruned after 24 h).
3. Measure with plain PIL pixel scans (the documents venv has PIL + reportlab but NO numpy): bounding boxes of the name, paragraph, seal (dark navy `sum<330`, seal blue `b>150 and r,g<90`), the underline rows/x-range and the underline colour. The background is near white (254), so erasing = `rectangle(fill=(254,254,254))`; do not blur/inpaint.
4. Erase old name INCLUDING descenders below the baseline (they hang past the underline), then redraw the underline with the measured colour/x-range, otherwise stray marks remain under the line.
5. Name: `SnellRoundhand.ttc` (index 0, ~210 px at 2500 px width) with `anchor="ls"` at the underline baseline; shrink in steps of 6 px until width <= ~1700. Paragraph: `Georgia Italic.ttf` 50 px, the quoted programme name in `Georgia Bold Italic.ttf`, navy sampled from the template, width ~2200 px, line step ~72 px, hand-wrapped by `textlength`. Use the template's apostrophes (U+2018 in o‘/g‘) and curly quotes.
6. Seal: redraw on a 4x supersampled RGBA layer: two rings, stars at both sides, bold Arial text. Arc text per character: top arc rotate `-mid`, position `(sin, -cos)`; bottom arc runs left to right with start angle `-span/2`, position `(sin, +cos)` and rotate `+mid` (the first attempt came out mirrored). Keep the centre text smaller than the inner ring and do not repeat a phrase that is already on the arcs. Paste at the old seal's centre.
7. Save PNG at template resolution; PDF with reportlab: A4 landscape page, `drawImage` of a quality-95 JPEG of the same render. Output folder `~/Documents/Sertifikatlar_<group>/`, names `Sertifikat_<Ism_Familiya>.pdf/.png`.
8. Verify with `vision_analyze`: crop the name and the seal at full size, then a contact sheet of the PDFs rendered with `pypdfium2`. Check name fits the line, paragraph not clipped, no old-name remnants, signatures intact.
9. Send each file with `MEDIA:`; list what was kept, what changed, and what the agent added or dropped (e.g. a colon removed from dictated text, seal redrawn not original, no date/number because the template had none).

## Extra touches Mohir asked for ("naqshga va pechatga ozgina detal")
- Vague words (“seriyashka”, “naqsh”) -> one clarify with concrete options; if unanswered, ask in chat once. He meant background pattern + seal details, not a serial number.
- Header pattern retouch (`retouch_header`): recolour gold pixels (r>170, 120<g<205, b<160, r-b>55) to a warmer/darker gold, fade the bottom 70 px into white, add a row of gold dots. Keep the navy banner untouched.
- Background decor (`decor`): thin double gold frame with corner ornaments under the header, an ornament line with a diamond under the name; draw on a 3x RGBA layer and alpha-composite. Erase rectangles for the old name must stop above the ornament (y<=846).
- Seal extras: outer thin ring with a dotted ring, inner thin ring; enlarge the layer box so rings are not clipped and lift the seal ~27 px so it clears the frame.
- Working copy lives in `~/.hermes/scripts/cert_zp14/` (tpl.jpg, build.py, run.py); outputs `~/Documents/Sertifikatlar_ZP14/`. Re-run `run.py` with the documents venv after editing the names tuple.

- Bigger redesign ("yanayam o'zgartir, ranglar va naqshlarni"): recolour the banner by luminance (navy->emerald, keep white text), replace the header pattern with a self-drawn 8-point-star tile pattern (3x supersample, tile 150 px, paste the recoloured banner on top), gold+green frame, seal ink burgundy, text colour dark green. Keep the previous outputs in `oldingi_variant/`.
- SnellRoundhand renders `ji` so that the tail of j touches the dot of i (reads as ü): draw the name in segments split after every `j` followed by `i` with a ~26 px gap.

- Seal ink: when the palette changes, ask whether the seal follows it; Mohir wanted the seal back in the original blue (11,24,209) while everything else turned green.
- Changing a printed label ("Mehmon spikerlar" -> "Modul ustozlari"): erase the label box, redraw BOTH labels in one font so they match (Optima 38 px, baseline y=1347, x=210 and 975; Georgia looked different from the template's humanist sans). Recolour the remaining navy ink (mentor names, lines) to the new text colour with `b-r<=55` so the blue hand signatures stay untouched.
- "Sertifikat yozuvi o'rtada" = the SERTIFIKAT word centred inside the banner (crop the white glyphs, fill the old spot with the banner colour, paste centred). Ask if he meant the whole page instead.

- Batch of many names (48 done in one run, ~7 min: run it as a background process): keep `names.txt`, `run_all.py`, `done.txt` in `~/.hermes/scripts/cert_zp14/`; strip the apostrophes only in file names (`Sertifikat_Qochqorova_Durdona`), keep U+02BB in the printed name. Verify ALL names with contact sheets of name strips (12 per sheet, red caption of the expected name) instead of trusting one sample.
- SnellRoundhand's capital Q looks like "2" (Qodirov -> 2odirov): draw every `Q` in Savoye LET at 1.18x size (anchor `ls`, same baseline), the rest in Snell; recompute total width with both fonts before shrinking. Georgia/Apple Chancery Q also readable but look unlike the script.
- Deliver as `MEDIA:` pairs in order PNG then PDF per person; each file ~1.7 MB, so the 20 MB Telegram limit is no issue.

## Adding one more person later
- Append the name to `names.txt`, then call `make(name, out_base)` from `~/.hermes/scripts/cert_zp14/build.py` (documents venv) and write the PDF with reportlab (A4 landscape, JPEG of the same render); render the PDF page with `pypdfium2` and check the name by vision.
- Before rebuilding, `ls` the output folder for the surname: if the person already has a file, send that one instead of redrawing. If a near-identical spelling exists (Kamoladdin/Kamoliddin), ask once whether it is the same person before deleting the old file.

## Preferences
- Keep hand signatures and mentor names untouched unless told otherwise; do not invent dates, serial numbers or extra lines.
- Dictated wording is used as given; only fix punctuation that breaks the sentence and say so.
- Offer to swap in a real seal file if the user has one.
