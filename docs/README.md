# OquvAI: hujjatlar

> **English summary.** OquvAI is a community and AI platform for Uzbek school teachers. Teachers share ideas (text posts), short videos and full video lessons, chat with each other, and sell paid lessons (test-mode checkout, no real money moves). Three AI agents help them prepare lessons: (1) *Maslahatchi*, an advisor that answers from the team's library of pedagogy books and articles and cites its sources, and says honestly when the library has no answer; (2) *AI video dars*, which turns a topic into a voiced, animated lesson with Uzbek neural voices (Madina, Sardor); (3) AI helpers for lesson plans, quiz questions and simple explanations. A *Video montaj* tool joins several clips into one narrated mp4. A separate admin dashboard covers analytics, users and roles, prices, payments and the book library. Stack: Go + SQLite (FTS5 search), React 19 + Vite, Expo (mobile), OpenRouter (`openai/gpt-6-luna`, Gemini as a fallback), edge-tts, ffmpeg. Status: working demo on a test server; the real-video import and the full book-library ingest are still in progress (*jarayonda*).

## OquvAI nima?

**Muammo.** O'zbekistonda 2024/2025 o'quv yili boshida umumiy o'rta ta'lim maktablarida 564,9 ming o'qituvchi ishlagan, maktablar soni 10 943 ta (manba: [anhor.uz](https://anhor.uz/uzl/news/o-zbekiston-maktablarida-nechta/), Statistika agentligi ma'lumoti). Yaxshi dars usullari maktab ichida qoladi. Dars rejasi, test va tushuntirish tayyorlash ko'p vaqt oladi. Telegram va YouTube o'qituvchi uchun yig'ilmagan: fan va sinf bo'yicha qidirish qiyin.

**Yechim.** OquvAI: o'qituvchilar tajriba ulashadigan, o'rganadigan va AI yordamida darsga tez tayyorlanadigan bitta joy. Hamjamiyat qismi (fikr, video, chat, profil) AI qismi (maslahatchi, video dars, reja) bilan birlashgan.

## Imkoniyatlar (bir qatorda)

- **Fikrlar**: X'ga o'xshash lenta, fan va #teg bo'yicha filtr, like, izoh.
- **Shorts**: qisqa vertikal videolar (90 soniyagacha).
- **Videolar**: to'liq video darslar; bo'limlar (chapter), fan bo'yicha filtr.
- **Pullik darslar**: video narxi so'mda; test rejimdagi to'lov (karta + SMS, Click/Payme QR).
- **Profil va chat**: obuna, profilni tahrirlash, Telegram'ga o'xshash 1:1 chat.
- **Maslahatchi**: kitoblar bazasiga tayangan AI maslahatchi, manba ko'rsatadi.
- **Dars rejasi, Test savollari, Sodda tushuntirish**: uchta AI yordamchi.
- **AI video dars**: mavzudan ovozli (Madina/Sardor) animatsiyali dars.
- **Video montaj**: bir nechta klip va rasmdan bitta ovozli video.
- **Admin panel**: analitika, foydalanuvchilar va rollar, narxlar, to'lovlar, kitoblar bazasi.
- **Google bilan kirish** va admin yaratgan avtomatik parollar.
- **Mobil ilova** (Expo): Fikrlar, Shorts, Videolar, Profil, AI video dars.

## Hujjatlar

| Fayl | Nima |
|---|---|
| [FUNKSIYALAR.md](FUNKSIYALAR.md) | Har bir imkoniyat: o'qituvchi nima qiladi, tizim nima qiladi |
| [ARXITEKTURA.md](ARXITEKTURA.md) | Texnologiya, diagramma, ma'lumot oqimi, xavfsizlik |
| [ISHGA-TUSHIRISH.md](ISHGA-TUSHIRISH.md) | Lokal ishga tushirish, kitob qo'shish, deploy, Railway |
| [API.md](API.md) | API yo'llari guruhlar bo'yicha (to'liq kontrakt: [../backend/docs/api.md](../backend/docs/api.md)) |
| [../_work/show/pitch.md](../_work/show/pitch.md) | Pitch va jonli demo ssenariysi |

Eslatma: ildizdagi [../README.md](../README.md) birinchi (MVP) versiyadan qolgan: unda AI, admin, to'lov va chat yozilmagan. Joriy holat shu `docs/` papkasida.

## Jonli test havolalari

- Veb ilova: https://oquvai.data365dashboard.uz
- Admin panel: https://oquvai-admin.data365dashboard.uz (admin login; parol jamoada, bu yerda yozilmaydi)

Bu TEST nusxa: baza faqat o'sha serverda. Demo o'qituvchilar: `dilnoza`, `bekzod`, `madina`, `sardor` (seed parol, jamoadan so'rang yoki `backend/README.md` ga qarang). To'lov test rejimda: pul yechilmaydi.

## Hozirgi holat

| Nima | Holat |
|---|---|
| Hamjamiyat (fikr, Shorts, Videolar, profil, chat) | tayyor |
| Test to'lov, admin panel, Google kirish | tayyor |
| Maslahatchi, AI yordamchilar, AI video dars, Video montaj | tayyor (kalit ulangan bo'lsa haqiqiy AI; yo'q bo'lsa "Namuna" belgisi) |
| Haqiqiy videolarni import qilish va toifalarga ajratish | jarayonda |
| To'liq kitoblar bazasini yuklash (36 kitob) | jarayonda |
| Haqiqiy Click/Payme to'lov | rejada (merchant kalitlari kerak) |
