5 QADAMDAN 3-QADAM — Kutubxonani yarating (RAG)

Qayerda ishga tushirish kerak: Claude Code’da yoki Claude desktop ilovasining "Code" bo‘limida, oldingi
qadamlardagi XUDDI O‘SHA papkani ochib. Fayllar va terminalga kirish kerak — oddiy claude.ai chatida bu ISHLAMAYDI.

PERSON: <avvalgi ismning o‘zi>

Buni 1–2-qadamlardagi papkada ishga tushiring. Kirish: `2-speakers/*.exchanges.jsonl`, `2-speakers/_report.md`,
`1-raw/classification.json`. Natija: `3-library/`.
Men sizga qaysi tilda yozsam, o‘sha tilda javob bering. Xabarlar qisqa va sodda bo‘lsin. Har bir ❓ belgisida to‘xtab,
menga raqamlangan variantlar bilan savol bering (avval tavsiyangiz). Javobimni hech qachon taxmin qilmang.

Biz nima yaratyapmiz, sodda qilib aytganda: lahzalar kutubxonasini. Har bir parcha — bitta fikr almashinuvi: kimdir
nima dedi yoki so‘radi va PERSON qanday javob berdi. Men keyinroq savol berganimda, qidiruv kimdir
PERSON’ga shunga o‘xshash vaziyat bilan murojaat qilgan lahzalarni topadi va AI o‘sha yerda PERSON qanday javob bergan bo‘lsa,
shunday javob beradi — aynan o‘sha soniyaga havolalar bilan.

Qoidalar
- Hammasi shu kompyuterda lokal ishlaydi: bepul, API kalitlarisiz, pullik servislarsiz, hech narsa yuklanmaydi.
- Kerakli narsalarni `3-library/.venv` (Python) ichiga o‘zingiz o‘rnating va menga bir qatorda ayting.
  O‘rnatishdan OLDIN ogohlantiring: qidiruv modeli va kutubxonalar bir marta taxminan 1–2 GB yuklaydi, birinchi
  build esa bir necha daqiqa vaqt olishi mumkin — bu normal, dastur qotib qolmagan. Windows’da `3-library\.venv\Scripts\python` dan foydalaning.
  Quyidagilarni ishlating: `chromadb`, Uzbek, Russian, English tillarida ishlaydigan
  `sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2` ko‘p tilli modeli bilan `sentence-transformers`
  va kalit so‘zlar bo‘yicha qidiruv uchun `rank-bm25`.
- `1-raw/` yoki `2-speakers/` ni hech qachon o‘zgartirmang.

1-BOSQICH — Kirish ma’lumotlarini tekshiring
Ko‘rsating: materiallar, exchanges, PERSON’ning so‘zlari va 2-qadamda belgilangan materiallar (rollar almashgan, ko‘p
uncertain qatorlar, noto‘g‘ri fayl).
❓ Belgilangan materiallar ham kirsinmi? (yo‘q / ha / avval menga ko‘rsating)
❓ PERSON’ning o‘z replikasi uncertain bo‘lgan exchange’larni chiqarib tashlaymi (tavsiya) yoki belgilangan holda qoldiraymi?
Tizer exchange’lari doim chiqarib tashlanadi (xuddi shu so‘zlar videoda keyinroq yana takrorlanadi).

2-BOSQICH — Parchalarga bo‘ling
Standart sozlama (menga ayting, keyin ❓ OK / o‘zgartirish):
- Bitta parcha = bitta exchange: `context` (boshqalar nima dedi) + PERSON javobi.
- PERSON javobi faqat juda uzun (~500+ so‘z) bo‘lsa bo‘linadi: mavzu almashgan joydan bo‘ling,
  har bir qismda XUDDI SHU to‘liq kontekst saqlansin.
- Juda qisqa javoblar (~15 so‘zdan kam: "ha", "to‘g‘ri", "davom eting") shu suhbatdagi keyingi exchange bilan
  birlashtiriladi, shunda fikr zanjiri yo‘qolmaydi.
- Monolog materiallar (kontekstsiz): ~300 so‘z, paragraf/bob oxiridan bo‘ling.
- Har bir parchada quyidagilar saqlanadi: id, title, date, format, series, chapter, aynan o‘sha soniyaga havola hamda kontekstda
  gapirgan har bir odamning ismi va roli.

3-BOSQICH — Yaratish
Ikkita kichik skript yozing:
- `3-library/build.py` — `2-speakers/` ni o‘qiydi, bo‘ladi va indeks yaratadi. Har bir parchani IKKI
  usulda qidirish mumkin: boshqalar aytgan gap bo‘yicha (mening savolimga o‘xshash savol meniki kabi vaziyatni topsin) va
  PERSON aytgan gap bo‘yicha (mavzu uning qarashlarini topsin); ikkisi ham ayni bir parchaga olib boradi. Qayta ishga tushirilganda faqat
  yangi/o‘zgargan materiallar qo‘shiladi (keyin yangi videolar qo‘shish mumkin).
- `3-library/ask.py "<question>" -k 6 [--format razbor] [--series "..."] [--since 2023]` — gibrid qidiruv
  (ma’no + kalit so‘zlar, chunki odamlar tillar va o‘zlashma so‘zlarni aralashtiradi); har bir parchani bir marta qaytaradi,
  chiqaradi: ball, sarlavha, sana, format, havola, keyin to‘liq `CONTEXT (who, role): …` va `PERSON: …`.
`build.py` ni ishga tushiring. Menga ayting: "Kutubxona tayyor: M ta materialdan N ta parcha."

4-BOSQICH — Mening savollarim bilan sinash (majburiy)
❓ Bu insonga rostdan ham bermoqchi bo‘lgan 3 ta savolingizni bering (yoki materiallar asosida men taklif qilgan 3 savoldan tanlang).
Har biri uchun `ask.py` ni ishga tushirib, eng yaxshi 3 parchani ko‘rsating: kim nimani so‘radi (bir qator) → PERSON qanday javob berdi
(qisqa iqtibos) + havola.
Natijalar mavzudan tashqari bo‘lsa, buni va sababini rost ayting (parchalar juda uzun, tillar aralash yoki bu mavzu
materiallarda umuman yo‘q).
❓ Natijalar yaxshimi? — ha / bo‘lish usulini o‘zgartiring / bu mavzu materiallarda umuman yo‘q

Oxirida quyidagilarni yozing: parchalar soni, savol berish komandasi, keyin yangi materiallarni qo‘shish komandasi va
"Keyingi qadam: shu papkada 4-qadam promptini joylang."
