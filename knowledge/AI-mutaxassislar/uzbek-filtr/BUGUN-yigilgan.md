# 1-bosqich: yig'ilgan manbalar (2026-12-20)
Papka: 1-raw/. Hammasi matnli (pypdf bilan tekshirildi), baza hali qurilmagan.

| Fayl | Qatlam | Hajm | Holat |
|---|---|---|---|
| B1-talim-qonuni-ORQ637.pdf | Sharoit (qonun) | 27 bet | ✅ |
| B2-umumiy-orta-talim-nizomi-VMQ140.html | Sharoit | lex.uz | ✅ |
| B3-DTS-VMQ187.html | Sharoit | lex.uz | ✅ |
| B11-stat-umumiy-orta-talim-2025.pdf | Sharoit (statistika 2025/26) | 10 bet | ✅ |
| C1-TALIS2024-uzbekistan.html | Sharoit (OECD, ustozlar) | ~8.6k so'z | ✅ |
| C4-WB-learning-poverty.pdf | Sharoit (Jahon banki) | 4 bet | ✅ |
| C5-UNICEF-situation-analysis-2024.pdf | Sharoit (UNICEF) | 176 bet | ✅ |
| A-avloniy-turkiy-guliston.txt | Qadriyat | ~25k so'z | ✅ |
| A-otkan-kunlar.pdf | O'zbekchilik | 377 bet | ✅ (OCR biroz xatoli) |
| T-qutadgu-bilig.pdf | Tarix/turkiy | 56 bet | ✅ (tanlangan parchalar) |
| T-orxon-bitiklari.pdf | Tarix/turkiy | 133 bet | ✅ |
| T-boburnoma.pdf | Tarix | 509 bet | ✅ (kirill) |
| T-ozbekiston-tarixi-10sinf.pdf | Tarix | 144 bet | ✅ (shifr ochildi) |
| T-ozbekiston-tarixi-FA.pdf | Tarix | 88 bet | ✅ |

## Kiritilmadi
- A-Shayx-Isrof.pdf — skan, matn yo'q (OCR kerak).
- B4 tayanch o'quv reja 2025-26 — api-portal.gov.uz ulanishni uzdi; keyin brauzer orqali.
- Otamdan qolgan dalalar — ochiq PDF topilmadi (Mohir beradi yoki ziyouz).
- Shayxning aqida/oila kitoblari (Baxtiyor oila, Ijtimoiy odoblar, Sog'lom bola, Sunniy aqiydalar, Aqidatut-Tahoviya) — ochiq PDF yo'q, faqat mutolaa/hilolnashr (pullik/ilova). Mohir PDF beradi.

## Keyingi safar
1. Shayx kitoblari PDF'lari (Mohirdan) → qadriyat qatlami.
2. B4 + Otamdan qolgan dalalar.
3. build.py (OpenRouter + BM25, qatlam teglari) → CLAUDE.md, «Filtr: ...» triggeri, sinov.
