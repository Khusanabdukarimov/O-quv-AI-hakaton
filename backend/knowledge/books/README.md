# Kitoblar papkasi (Maslahatchi bilim bazasi)

Maslahatchi o'qituvchiga faqat shu kitoblarga tayanib javob beradi. Kitoblarda bo'lmagan savolga
"Bazadagi kitoblarda bu haqda ma'lumot topilmadi. Umumiy tajribadan: …" deb halol aytadi.

## Kitoblar kelganda: 5 qadam

Hamma buyruqlar `backend/` papkasidan.

1. **Fayllarni shu papkaga nusxalang** (`backend/knowledge/books/`). Ichida papkalar bo'lishi mumkin.
   Qabul qilinadi: `.pdf` `.docx` `.epub` `.txt` `.md`. Fayl nomini kitob nomiga yaqin qiling
   (masalan `Formativ_baholash_asoslari.pdf`): PDF ichida nom bo'lmasa, nom fayldan olinadi.

2. **Bazani yangilang:**
   ```bash
   python3 tools/ingest.py
   ```
   Faqat yangi yoki o'zgargan fayllar qayta o'qiladi (`knowledge/.ingest-cache.json`).
   Hammasini qaytadan: `python3 tools/ingest.py --force`.

3. **Hisobotni tekshiring:** `knowledge/INGEST-REPORT.md`. Har kitob uchun: betlar, bo'laklar, bo'limlar, til,
   OCR qilingan va bo'sh betlar, ogohlantirishlar.
   - **"skanerlangan — OCR kerak"** — PDF rasm ko'rinishida (skaner). OCR ni o'rnating (pastda) va `--force` bilan qayta yurgizing.
   - **0 bo'lak** — fayl o'qilmadi yoki ichida matn yo'q: faylni ochib ko'ring, kerak bo'lsa boshqa nusxasini toping.
   - **"bo'lim sarlavhalari aniqlanmadi"** — ishlaydi, faqat manbada bo'lim nomi chiqmaydi (kitob nomi va bet chiqadi).

4. **Serverga yuklang** (ikki yo'ldan biri):
   - Admin paneldan yoki `POST /api/v1/admin/knowledge/reload` (admin tokeni bilan) — server to'xtamaydi.
     Holat: `GET /api/v1/admin/knowledge` (kitoblar, bo'laklar, betlar, til, qachon yuklangani).
   - Yoki serverni qayta ishga tushiring: u `knowledge/chunks.jsonl` ni o'zi o'qiydi.

5. **Railway (prod) uchun commit qiling:** `knowledge/chunks.jsonl` va `knowledge/INGEST-REPORT.md`.
   Kitob fayllarining o'zi gitga kirmaydi (`.gitignore`), serverga faqat `chunks.jsonl` boradi.

## Ekspertlar bazasi (repo ildizidagi `knowledge/`)

Jamoa tahlil qilgan baza (`knowledge/AI-mutaxassislar/`, `knowledge/SSL-WIUT-summaries/`) alohida skript bilan olinadi:

```bash
python3 tools/ingest_experts.py          # natija: knowledge/experts.jsonl.gz + knowledge/EXPERTS-INGEST-REPORT.md
```

- Nima kiradi: Doug Lemov (Teach Like a Champion 3.0) va John Hattie (Visible Learning) bob kartalari va tahlillari,
  Edutopia 10 video kartasi (YouTube havolasi bilan), 10 saytdan ~1 370 maqola (sarlavha, sayt, URL bilan), SSL WIUT xulosalari.
- Nima kirmaydi va nega — `_work/knowledge/ANALYSIS.md` da (masalan, 36 pedagogik kitobning matni repoga push qilinmagan).
- `tools/ingest.py` ning `chunks.jsonl` iga tegmaydi: server ikkala faylni birga o'qiydi. `experts.jsonl.gz` gzip qilingan (~4 MB).
- Haqiqiy baza bo'lsa "Namuna manba" kitoblari yuklanmaydi (fayllar joyida qoladi).
- Manbalar inglizcha, savollar o'zbek/rus tilida: server savolni inglizcha kalit so'zlarga o'giradi (o'zbek/rus pedagogik
  lug'ati `internal/api/knowledge_glossary.go` + AI kaliti bo'lsa tarjima). Yangi atama kerak bo'lsa lug'atga bir qator qo'shing.
- Javob manbalarida maqola/video uchun `url` ham bor.
- Maslahatchi Lemov/Hattie/Edutopia parchasi topilsa ularning ruhida (texnika nomi, aniq so'zlar, effekt hajmi d) javob beradi,
  lekin o'zini o'sha odam deb ko'rsatmaydi va manbani yozadi: [Lemov, 7-bob: Cold Call, p.415].

## Kerakli dasturlar

- **Python 3** — bo'ldi, qolgani ixtiyoriy.
- **PDF matni:** `pip install pypdf` yoki `brew install poppler` (`pdftotext`). Ikkalasidan biri yetadi.
- **Skanerlangan PDF (OCR):** `brew install tesseract tesseract-lang poppler`
  (Ubuntu: `apt install tesseract-ocr tesseract-ocr-uzb tesseract-ocr-uzb-cyrl tesseract-ocr-rus poppler-utils`).
  Tekshirish: `tesseract --list-langs` ichida `uzb`, `uzb_cyrl`, `rus`, `eng` bo'lsin.
  OCR sekin (bir bet ~3–10 soniya); o'chirish: `--no-ocr`.
- `.docx` uchun `python-docx` shart emas (bo'lsa ishlatiladi).

## Qanday ishlaydi (qisqa)

- Matn tozalanadi: so'z ko'chirish (`baho-\nlash`), har betda takrorlanadigan kolontitul, bet raqamlari olib tashlanadi.
- Bo'lim nomi sarlavhalardan olinadi: `1-BOB`, `2-MAVZU`, `ГЛАВА 3`, `§ 4`, `1.2 ...`, KATTA HARFLI qatorlar.
- Bo'laklar ~1200–1500 belgi, 200 belgi ustma-ust, gap chegarasida; bir xil bo'laklar bir marta yoziladi.
- Har bo'lakda: kitob, bo'lim, bet, til (`uz`/`ru`/`en`), yozuv (`latn`/`cyrl`).
- Qidiruv kirill ↔ lotin o'giradi: lotincha savol kirill kitobni topadi va aksincha. Rus savol rus kitobni topadi.
  O'zbekcha/ruscha savol inglizcha manbani lug'at va tarjima orqali topadi (yuqoridagi "Ekspertlar bazasi" bo'limi);
  o'zbekcha savol ruscha kitobni hali topmaydi (lug'at faqat inglizchaga o'giradi).
- Boshqa papkada sinab ko'rish: `python3 tools/ingest.py --dir /yol/papka` (natija o'sha papkaga yoziladi).
