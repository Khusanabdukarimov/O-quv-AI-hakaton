---
name: voucher-from-reference
description: Use when Mohir wants printable vouchers designed.
---
# Printable vouchers (A4 portrait, PDF + PNG per denomination)

Class of task: Mohir sends a reference image of a voucher and the denominations (e.g. Zamonaviy Pedagog 300 000 / 200 000 / 100 000 so'm) to print and hand to teachers.

## Machinery
- `~/.hermes/scripts/voucher_zp/voucher.py` (`make(amount, ribbon, out)`) + `run.py`; run with the documents venv (`~/.hermes/environments/documents/gen-*/venv/bin/python`, PIL + reportlab, NO numpy). Output `~/Documents/Vaucherlar_ZP/Vaucher_<amount>.png/.pdf` (2480x3508 px = A4 at 300 dpi; PDF page A4 portrait, one JPEG q94).
- Design: emerald top panel with a self-drawn 8-point-star pattern and curved lower edge, vertical ribbon + bow (ring ellipses with a 3-stop gradient, V-notch tails), title VAUCHER (Georgia Bold), big amount, script "so'mlik" (SnellRoundhand), round seal with arc text, gold + green double frame. Ribbon metal encodes the value: gold 300k, silver 200k, bronze 100k.

## Current format (Mohir: "razmerni kichraytiraylik, namunadagidek 2:1, bitta A4 ga uchta")
- Landscape 2:1 voucher 190 x 90 mm (2250 x 1065 px) from `voucher2.py`; `run2.py` writes per denomination: `Vaucher_<amt>_1ta.png`, `Vaucher_<amt>_A4_3ta.pdf/.png` (3 identical vouchers stacked on A4 portrait, 10 mm gaps, dashed cut lines in the gaps). The first big vertical design is kept as `voucher.py` / folder `oldingi_katta_vertikal`.
- Layout mirrors the reference: emerald panel on the left with a curved gold edge, vertical ribbon + bow, brand/title/amount/text on the right, seal top right.
- Satin ribbon recipe: draw on a black RGB layer, mask by (shape mask x non-black), 3-stop gradient (light/mid/dark) via `Image.linear_gradient` rotated BEFORE resize, dark outline = `MaxFilter(9)` of the mask pasted first, white highlight arcs on ring edges, stitched dashes along the ribbon, blurred offset shadow limited to the panel, 4-point sparkles. Scale the whole bow with one factor `k` (0.74) so loops stay inside the panel; centre x=350.

## Latest format: reference style (navy + gold), "SOVG‘A Vaucher" (current, Mohir's choice)
- `voucher3.py` (`make3(amount, ribbon, out)`, imports `voucher2` helpers and overrides its colour globals) + `run3.py`: navy panel with gold satin bow on the left, cream right side: flower logo + ZAMONAVIY PEDAGOG, big SOVG‘A with gold script "Vaucher", ornament, label PUL MUKOFOTI, the amount very large with "so‘m", italic line "Zamonaviy Pedagog kursini muvaffaqiyatli tamomlagani va namunaviy o‘qishlari uchun taqdim etiladi." (his wording), blanks Ism-familiya/Sana, navy seal. 4 denominations: 300k gold, 200k silver, 100k bronze, 500k ruby; each `Vaucher_<amt>_A4_3ta.pdf/.png` + `_1ta.png` in `~/Documents/Vaucherlar_ZP/`; earlier emerald set kept in `oldingi_zumrad_variant`.
- Spacing lessons: keep >=40 px between the amount baseline and the italic lines, and the ornament line below the script word, not through it.

## Rules
- Text only from Mohir's own words ("namunali qatnashgani uchun beriladi", "keyingi guruhning istalgan guruhiga"); do NOT invent expiry dates, serial numbers, codes, terms. Leave handwritten blanks (Ism-familiya, Sana) because they are printed and given by hand. Offer numbered copies / expiry only if he asks.
- Same palette as the Zamonaviy Pedagog certificates (emerald, gold, cream).

## Pitfalls
- `Image.linear_gradient` is a 256x256 square: rotate it BEFORE resizing to the target box, otherwise the ribbon gradient comes out flat brown.
- Bow tails must end above the panel's curved edge (about cy+530) or they touch the title.
- "ha" as an answer to a 3-question clarification means: go with the recommended defaults and say which were assumed.
