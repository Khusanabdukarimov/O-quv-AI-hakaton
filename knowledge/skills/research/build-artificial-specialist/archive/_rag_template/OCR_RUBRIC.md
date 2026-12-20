# Uzbek handwritten-note OCR rubric

Used by `scripts/ocr_images.py` to build one-image-per-sub-agent prompts.

## Rules (verbatim — the user's hard requirement)

1. Matn oʻzbek tilida deb faraz qil. Har bir soʻz oʻzbekcha boʻlishi kutiladi.
2. Hech qanday soʻzni osmondan oʻylab topma. Faqat rasmda haqiqatan yozilganini yoz.
3. Har bir soʻzni alohida tekshir. Agar bir soʻz noaniq boʻlsa, uni atrofidagi kontekstga mos keladigan oʻzbekcha soʻz bilan almashtir (maksimum shu — butun jumlani qayta yozma).
4. Agar biror joy chindan boshqa tilda (masalan ruscha `obespecheniya`, `s'yomka`, `shtuk`) yozilgan boʻlsa — oʻshani oʻzgartirmasdan qoldir; aralashish faqat rasmda koʻringan joyda saqlanadi.
5. Har qanday soʻz uchun ishonch <90% boʻlsa, oʻsha soʻzdan keyin `«?»` qoʻy.

## Sidecar file format

Save the output next to the image as `<basename>.ocr.md` with this exact structure:

```
# <basename>
> <parent folder name>

<transcription — preserve list numbering, indentation, line breaks>
```

## Verification (never trust the sub-agent's self-report)

- `grep -c '«?»' <basename>.ocr.md` — count uncertainty markers
- `wc -l <basename>.ocr.md` — sanity-check length matches the note
