# 02 · Ekranlar xaritasi

## Ekranlar
| ID | Ekran | Nima bor |
|---|---|---|
| S0 | Kirish nuqtasi | Platformaning pastki menyusida o'rtadagi "✦ AI" tugmasi (faqat shu tugma chiziladi) |
| S1 | AI Studiya bosh sahifa | 2 ta asosiy yo'l: "Dars uchun rasm", "Dars uchun video"; kunlik limit; oxirgi 4 ta ish |
| **Rasm yo'li** | | |
| S2 | Rasm — mavzu | Mavzu maydoni (masalan: "Fotosintez"), "Darslik sahifasini yuklash" (kamera/fayl), tayyor misollar chiplari |
| S3 | Rasm — sozlamalar | Sinf (1–4 / 5–9 / 10–11), uslub (multfilm, realistik, infografika, doska, akvarel — har biri namuna rasm bilan), format (kvadrat, vertikal, gorizontal), yozuvlar tili; "Yaratish" tugmasi |
| S4 | Rasm — yaratilmoqda | Progress, "AI mavzuni o'qiyapti → chizyapti" bosqichlari, bekor qilish |
| S5 | Rasm — natija | 4 ta variant to'ri; tanlangani katta; tahrir maydoni ("fonni oq qil"); tugmalar: Qayta yaratish, Yuklab olish, Postga qo'yish, Videoga qo'shish |
| **Video yo'li** | | |
| S6 | Video — dars haqida | Dars nomi, kimga (o'quvchi/ota-ona), maqsad (darsni sotish / reklama / foydali maslahat), davomiylik (15/30/60 s) |
| S7 | Video — g'oyalar | 5 ta g'oya kartochkasi: hook (birinchi gap), qisqa mazmun; "Boshqa g'oyalar" |
| S8 | Video — ssenariy | Kadrlar ro'yxati: № · soniya · ekranda nima · gapiriladigan matn; har birini tahrirlash, kadr qo'shish/o'chirish |
| S9 | Video — kadrlar (storyboard) | Har kadrga AI rasm, alohida "qayta chizish"; o'z rasmini qo'yish |
| S10 | Video — ovoz va musiqa | O'z ovozini yozish yoki AI ovoz (erkak/ayol); subtitr yoq/o'chir; musiqa 3 tadan tanlash |
| S11 | Video — yaratilmoqda | Progress bosqichlari |
| S12 | Video — tayyor | 9:16 pleyer; post matni + heshteglar (nusxa olish); Yuklab olish, Postga qo'yish, Instagram'ga |
| **Umumiy** | | |
| S13 | Mening ishlarim | Filtr: Rasmlar / Videolar; to'r; bo'sh holat |
| S14 | Xato / limit | "Internet yo'q", "AI javob bermadi — qayta urinish", "Bugungi limit tugadi — ertaga yangilanadi" |

## O'tishlar
- S0 → S1
- S1 → S2 (rasm) · S1 → S6 (video) · S1 → S13 (hammasi)
- S2 → S3 → S4 → S5
- S5 → S3 (qayta yaratish, sozlamalar saqlanadi) · S5 → S9 ("Videoga qo'shish")
- S6 → S7 → S8 → S9 → S10 → S11 → S12
- S12 → S8 (ssenariyni o'zgartirish) · S12 → S13
- Har qaysi "yaratilmoqda" ekranidan xato bo'lsa → S14 → orqaga (kiritilgan ma'lumot yo'qolmaydi)
- Har ekranda "←" orqaga; S1'da "×" yopish

## Ko'pincha unutiladi (tekshirildi)
- Bo'sh holat: S13 hali ish yo'q · S1 oxirgi ishlar yo'q
- Xato: S14
- Uzun jarayon: video yaratilayotganda ilovadan chiqsa → S1'da "Video tayyorlanmoqda…" kartochkasi
- Kirish/ro'yxatdan o'tish — platformada bor, biz chizmaymiz
