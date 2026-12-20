---
name: document-signature-stamping
description: Use when Mohir wants his signature or date placed on a form.
---
# Placing Mohir's own signature/date on a form (image or scan)

Class of task: he sends a form (PNG/JPG or scanned PDF) with empty Signature/Date lines and asks for his hand signature to be put there, "from my earlier certificates".

## Steps
1. `vision_analyze` the form: whose name sits above each Signature line, which column is his, which fields are already filled. Roles can differ between two copies of the same form (he is "Participant" on one, "Student giving feedback" on the other): put the signature only where HIS name is printed.
2. Signature source: the ZP certificate template `~/.hermes/scripts/cert_zp14/tpl.jpg` (2526x1785) holds his blue hand signature; crop `(470,1485,740,1635)` and turn it into transparent ink with a Pillow pixel loop (documents venv has PIL but NO numpy): alpha = clip((b-r-25)/90) * clip((255-r)/120), colour (15,45,170); trim to the alpha bbox. Save the PNG outside scratch (e.g. `~/.hermes/scripts/`) if it will be reused; scratch is pruned after 24 h.
3. Scale to ~165 px wide on a ~1550 px-wide page image (about 3x that for a 3x render of an A4 PDF page). Paste with the alpha mask so the baseline of the signature sits just above the underscore line, centred a little right of the label "Signature:". Bigger sizes collide with the printed name in the row above and with the table border.
4. Scanned PDF: render with `pypdfium2` at scale 3 (no text layer, use vision to locate fields), paste, save PNG and PDF (`img.save(pdf, resolution=216)`).
5. Always crop the signature area at full size and check with `vision_analyze` (not touching the printed name, the label, the table border or the Date line); iterate once or twice, the first paste is usually too big or too high.
6. Date: handwritten-style text only when he gives the date or says "the same date as the other person" (Bradley Hand Bold, ~56 px at 3x, ink (20,45,170) on the Date underline). Otherwise leave it empty and ask; never invent a date.
7. Send PNG and PDF with `MEDIA:`; say which copy to submit.

## Rules
- Only Mohir's own signature is stamped, and only into his own field. Never copy another person's signature or date from one document into another, even on request; instead stamp his signature onto the copy that person has genuinely signed, and say why.
- Point out that a pasted digital signature may not satisfy a tutor asking for a wet signature; offer a print-and-sign alternative once.
- If two copies of the form exist, tell him which one is right for submission (the one the other party actually signed).
- Pixel-identical resends (compare with `ImageChops.difference().getbbox()`) are the same file: reuse the result.
