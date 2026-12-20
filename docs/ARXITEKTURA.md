# OquvAI: arxitektura

## Texnologiyalar

| Qatlam | Nima | Izoh |
|---|---|---|
| Backend | Go 1.26, standart `net/http`, SQLite (sof Go, CGO kerak emas) | REST `/api/v1`, bitta binar |
| Qidiruv | SQLite **FTS5** (`book_chunks` jadvali) | kitoblar bazasi (RAG), kirill/lotin o'girish |
| Veb | React 19 + Vite + TypeScript | UI kutubxonasiz; backend yo'q bo'lsa "Demo rejim" |
| Admin | React + Vite + Tailwind | alohida ilova, alohida havola |
| Mobil | Expo (React Native, Expo Router) | veb bilan bir xil API |
| AI | **OpenRouter**, standart model `openai/gpt-6-luna`; zaxira: Google Gemini | provayderni `AI_PROVIDER` majburlaydi |
| Ovoz | `edge-tts` (Microsoft neyron ovozlari: `uz-UZ-MadinaNeural`, `uz-UZ-SardorNeural`) | server CLI orqali chaqiradi, natija keshlanadi |
| Video | `ffmpeg` | Video montaj; sarlavha/subtitr Go'da PNG qilib chiziladi |
| Baza fayli | SQLite `oquvai.db` + `uploads/` | bitta papkada (Railway'da volume) |

AI tanlash tartibi: `OPENROUTER_API_KEY` bo'lsa OpenRouter, aks holda `GEMINI_API_KEY` bo'lsa Gemini, ikkalasi ham yo'q bo'lsa AI yo'llari `503 ai_off` qaytaradi (ilova buni "Namuna" belgisi bilan ko'rsatadi). Maslahatchida ixtiyoriy kuchli model (`OPENROUTER_HARD_MODEL`): birinchi javob xato bo'lsa yoki murakkab/sezgir savol bo'lsa shunga o'tadi.

## Diagramma

```mermaid
flowchart LR
  subgraph Mijozlar
    W[Veb ilova<br/>React + Vite]
    A[Admin panel<br/>React + Vite]
    M[Mobil ilova<br/>Expo]
  end
  N[nginx / Railway<br/>TLS, /api, /uploads]
  subgraph Server["Go server (:8080 / :8841)"]
    API[REST API /api/v1<br/>JWT, rollar]
    SSE[SSE: /stream<br/>real vaqt chat]
    RAG[Maslahatchi<br/>FTS5 qidiruv]
    PAY[To'lov<br/>test rejim]
    MON[Video montaj<br/>navbat, 1 ta bir vaqtda]
  end
  DB[(SQLite<br/>oquvai.db)]
  FS[(uploads/<br/>videolar, tts keshi)]
  KB[(knowledge/<br/>chunks.jsonl,<br/>experts.jsonl.gz)]
  OR[OpenRouter<br/>gpt-6-luna]
  GM[Gemini<br/>zaxira]
  TTS[edge-tts]
  FF[ffmpeg]
  G[Google<br/>tokeninfo]

  W & A & M --> N --> API
  W --> SSE
  API --> DB
  API --> FS
  RAG --> DB
  KB -- yuklanadi --> DB
  API --> RAG
  API --> PAY
  API --> MON
  RAG --> OR
  API --> OR
  OR -. xato/kalit yo'q .-> GM
  API --> TTS
  MON --> TTS
  MON --> FF
  API --> G
```

## Ma'lumot oqimi

### Chat (1:1, real vaqt)
1. Ilova `POST /conversations/{id}/messages` yuboradi (`text`, `client_id`).
2. Server xabarni SQLite'ga yozadi va xotiradagi hub orqali ikkala a'zoga `message` hodisasini SSE (`GET /stream?token=...`) bilan yuboradi.
3. Yuboruvchi `client_id` bo'yicha vaqtincha pufakchani haqiqiy xabarga almashtiradi. `read` va `typing` hodisalari shu kanaldan keladi; server har 20 soniyada `ping` yuboradi.
4. Hub xotirada: bir nechta server nusxasi bo'lsa umumiy shina (masalan Redis pub/sub) kerak bo'ladi. nginx'da `proxy_buffering off`.

### Maslahatchi (RAG)
1. **Tayyorlash (oldindan):** kitoblar `tools/ingest.py` bilan matnga, so'ng ~1 200-1 500 belgili bo'laklarga bo'linadi (kitob, bo'lim, bet, til, yozuv bilan) va `knowledge/chunks.jsonl` ga yoziladi. Ekspert bazasi (Lemov, Hattie, Edutopia, maqolalar) `tools/ingest_experts.py` bilan `experts.jsonl.gz` ga yoziladi.
2. **Yuklash:** server ishga tushganda (yoki `POST /admin/knowledge/reload`) fayllarni SQLite FTS5 jadvaliga yuklaydi.
3. **Savol:** `POST /ai/chat` savolni oladi; FTS5 bilan eng mos bo'laklar qidiriladi (kirill va lotin bir-biriga o'giriladi; rus savol rus kitobni topadi, o'zbekcha savol rus kitobni topmaydi, tarjima qilinmaydi).
4. **Javob:** AI'ga savol va topilgan parchalar beriladi; u faqat shularga tayanib javob yozadi va `sources` (kitob, bo'lim, bet) qaytaradi. Parcha topilmasa `covered=false` va "Bazadagi kitoblarda bu haqda ma'lumot topilmadi" deb boshlanadi.
5. **Yozib qo'yish:** javobsiz savol `advisor_gaps` jadvaliga tushadi; admin ularni ko'radi.

### To'lov (test rejim)
1. `POST /payments {video_id, method}`: server summani videoning narxidan oladi (mijoz summa yubormaydi), `pending` to'lov yaratadi. Click/Payme uchun `qr_token` va QR havola qaytadi.
2. **Karta:** `POST /payments/{id}/card` raqam va muddatni tekshiradi (Luhn, muddat, brend, faqat test kartalar). To'liq raqam saqlanmaydi, faqat niqob; holat `otp_sent`. `POST /payments/{id}/confirm {otp}` to'g'ri bo'lsa `paid`.
3. **Click/Payme:** QR ochgan sahifa `GET /pay/{token}` ma'lumot oladi, `POST /pay/{token}` to'lovni tasdiqlashni simulyatsiya qiladi.
4. Ilova `GET /payments/{id}` ni har 1,5 soniyada so'raydi. `paid` bo'lganda `purchases` ga yozuv qo'shiladi va `purchase` hodisasi analitikaga tushadi; video JSON'ida `locked` o'rniga `can_watch=true` bo'ladi.

### AI video dars va Video montaj
- **AI video dars:** `POST /ai/video` AI'dan sahna rejasini JSON qilib oladi; ilova har sahna matni uchun `GET /ai/tts` dan ovoz oladi (edge-tts, `uploads/tts/` ga keshlanadi) va darsni animatsiya qilib ijro etadi.
- **Video montaj:** `POST /ai/montage/script` ssenariy yozadi; `POST /ai/montage` ishni boshlaydi (bir vaqtda bitta ffmpeg); ilova `GET /ai/montage/{id}` bilan holatni so'raydi; tayyor mp4 `uploads/` da turadi.

## Xavfsizlik

- **Kirish:** parol bcrypt bilan xeshlanadi; JWT (HS256) 30 kunga beriladi; `JWT_SECRET` productionda albatta o'rnatiladi. SSE'da brauzer sarlavha yubora olmagani uchun token faqat `/stream` da query orqali qabul qilinadi.
- **Rollar:** `teacher`, `student`, `admin`. `student` video joylay olmaydi. `/admin/*` yo'llari faqat `admin` uchun (aks holda `403`). Admin roli faqat `ADMIN_EMAILS` ro'yxati yoki `ADMIN_PASSWORD` bilan yaratilgan `admin` hisobi orqali beriladi; Google'ning o'zi hech kimni admin qilmaydi.
- **Bloklash:** bloklangan foydalanuvchi kira olmaydi va himoyalangan yo'llarda `403 blocked` oladi.
- **Parollar:** admin yaratgan parol faqat bir marta javobda ko'rinadi, bazada faqat xesh.
- **Karta ma'lumotlari:** to'liq karta raqami hech qayerda saqlanmaydi, faqat niqob va brend.
- **Test rejim:** to'lov pul yechmaydi, faqat ommaviy test kartalar qabul qilinadi; admin panelda `test_mode: true` ko'rinadi. Haqiqiy Click/Payme uchun merchant kalitlari kerak: rejada.
- **Yuklash:** faqat rasm (jpg/png/webp/gif) va video (mp4/webm/mov), 200 MB gacha; `/uploads/` papka ro'yxatini bermaydi.
- **Sirlar:** AI kalitlari, JWT va Google client ID serverning muhit o'zgaruvchilarida; repoda yozilmaydi.
- **Qulf:** pullik videoda ko'ruvchi sotib olmagan bo'lsa server `video_url` ni bo'sh qaytaradi (`locked: true`), ya'ni qulf serverda, ilovada emas.

## Papkalar

```
backend/   Go API (cmd/server, internal/api, internal/auth, internal/db), knowledge/, tools/ (ingest), docs/api.md
frontend/  veb ilova (src/pages: Feed, Shorts, Videos, VideoPage, Assistant, VideoMaker, VideoMontage, Messages, Profile, Admin)
admin/     admin panel (src/pages: Overview, Users, Videos, Purchases, Ai, Activity)
mobile/    Expo ilova (src/app: (tabs), ai, ai-video, video, post, user, login)
knowledge/ tahlil qilingan ekspert materiallari (ingest manbasi)
ai-studiya/ jamoadoshlarning AI Studiya rejasi va dizayn-prototipi (hujjat, kodga ko'chirilmagan)
_work/     deploy skriptlari, pitch, QA
```
