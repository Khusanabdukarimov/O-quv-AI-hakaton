# 03 · User Flow

## A. Dars uchun rasm (asosiy yo'l)
| # | O'qituvchi | Ekran | Noto'g'ri ketsa → nima ko'radi |
|---|---|---|---|
| 1 | Pastki menyuda "✦ AI" ni bosadi | S0 → S1 | — |
| 2 | "Dars uchun rasm" | S2 | Limit tugagan → S14 "limit" xabari, S1'ga qaytish |
| 3 | "Fotosintez" deb yozadi yoki darslik sahifasini suratga oladi | S2 | Maydon bo'sh → "Mavzu yozing yoki sahifa yuklang" (tugma faol emas). Fayl katta/noto'g'ri → "Faqat rasm yoki PDF, 10 MB gacha" |
| 4 | 5–9 sinf, "Multfilm", "Kvadrat" ni tanlaydi | S3 | Standart tanlov oldindan belgilangan — o'tkazib yuborsa ham ishlaydi |
| 5 | "Yaratish" | S4 | AI javob bermadi → S14 "Qayta urinish" (sozlamalar saqlangan) |
| 6 | 4 variantdan birini tanlaydi | S5 | Hech biri yoqmadi → "Qayta yaratish" yoki tahrir maydoniga yozadi |
| 7 | "Yozuvlarni o'zbekcha qil" deb tahrirlaydi | S5 → S4 → S5 | Xato → S14, oldingi variant yo'qolmaydi |
| 8 | "Yuklab olish" yoki "Postga qo'yish" | S5 | Postga qo'yish platformaning post ekranini ochadi (biz chizmaymiz). Yuklab olindi → "Galereyaga saqlandi" toast |
| 9 | Ish S13 ga avtomatik tushadi | S13 | — |

## B. Dars sotish uchun video (asosiy yo'l)
| # | O'qituvchi | Ekran | Noto'g'ri ketsa → nima ko'radi |
|---|---|---|---|
| 1 | S1 → "Dars uchun video" | S6 | Limit → S14 |
| 2 | "5-sinf matematika: kasrlar", kimga: ota-onalar, maqsad: darsni sotish, 30 s | S6 | Dars nomi bo'sh → tugma faol emas |
| 3 | 5 g'oyadan birini tanlaydi | S7 | Yoqmadi → "Boshqa g'oyalar" (yana 5 ta) |
| 4 | Ssenariyni o'qiydi, 2-kadr matnini o'zgartiradi | S8 | Matn juda uzun → "Bu kadrga 5 soniyalik matn ko'p" ogohlantirish |
| 5 | Kadr rasmlarini ko'radi, bittasini qayta chizdiradi | S9 | Bitta kadr chizilmadi → o'sha kadrda "Qayta urinish", qolganlar joyida |
| 6 | O'z ovozini yozadi yoki AI ovoz tanlaydi, musiqa tanlaydi | S10 | Mikrofonga ruxsat yo'q → "Ruxsat bering yoki AI ovozni tanlang" |
| 7 | "Videoni yaratish" | S11 | Uzoq davom etsa → "Ilovani yopsangiz ham tayyorlaymiz", S1'da kartochka |
| 8 | Videoni ko'radi, post matnini nusxalaydi | S12 | Xato → S14, ssenariy va kadrlar saqlangan |
| 9 | "Yuklab olish" / "Postga qo'yish" / "Instagram'ga" | S12 | — |

## Boshi berk joy yo'q
Har bir xato ekranida 2 ta yo'l: "Qayta urinish" va "Orqaga". Kiritilgan ma'lumot hech qachon yo'qolmaydi.
