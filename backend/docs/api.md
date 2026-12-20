# OquvAI REST API (v1)

Bu hujjat — React (web) va mobil ilova uchun backend bilan kelishuv (kontrakt).
Backend: Go, `backend/` papkasida. Mahalliy manzil: `http://localhost:8080`.

## Umumiy qoidalar

- Barcha yo'llar `/api/v1` bilan boshlanadi. So'rov va javob — JSON (`Content-Type: application/json`), fayl yuklash bundan mustasno.
- Vaqtlar — RFC 3339, UTC: `"2026-12-20T06:30:00Z"`.
- ID lar — satr (string), masalan `"p_8f3k2a"`. Frontend ularni ochiq matn sifatida ishlatsin, ichki tuzilishiga tayanmasin.
- CORS: hamma manbalarga ruxsat (`Access-Control-Allow-Origin: *`), `Authorization` sarlavhasi ruxsat etilgan.

### Avtorizatsiya

`POST /auth/login` yoki `/auth/register` qaytargan `token` ni har bir so'rovda yuboring:

```
Authorization: Bearer <token>
```

Token 30 kun amal qiladi. 🔒 belgili yo'llar tokensiz `401` qaytaradi. Qolgan GET yo'llar tokensiz ham ishlaydi; token bo'lsa javobda `liked`, `is_following` kabi shaxsiy maydonlar to'g'ri to'ldiriladi (aks holda `false`).

### Xatolar

Har qanday xato:

```json
{ "error": { "code": "not_found", "message": "Post topilmadi" } }
```

| HTTP | code | Qachon |
|---|---|---|
| 400 | `bad_request` | JSON noto'g'ri yoki maydon yetishmaydi |
| 401 | `unauthorized` | token yo'q yoki eskirgan; login/parol noto'g'ri |
| 403 | `forbidden` | boshqa birovning postini o'chirish va h.k. |
| 404 | `not_found` | obyekt topilmadi |
| 409 | `conflict` | username band |
| 422 | `validation` | maydon qiymati noto'g'ri (`message` da tafsilot) |
| 500 | `internal` | server xatosi |

### Sahifalash (pagination)

Ro'yxat qaytaradigan yo'llar: `?limit=20&cursor=<next_cursor>` (limit 1–50, standart 20).

```json
{ "items": [ ... ], "next_cursor": "MTczNDY..." }
```

`next_cursor` bo'sh satr (`""`) bo'lsa — boshqa sahifa yo'q. Tartib: eng yangisi birinchi.

## Obyektlar

### User (o'qituvchi yoki o'quvchi)

```json
{
  "id": "u_dilnoza",
  "username": "dilnoza",
  "full_name": "Dilnoza Karimova",
  "role": "teacher",
  "subject": "Matematika",
  "grades": "5–9-sinf",
  "region": "Toshkent",
  "bio": "15 yillik tajriba...",
  "avatar_color": "#F59E0B",
  "avatar_url": "",
  "followers_count": 1240,
  "following_count": 87,
  "posts_count": 12,
  "videos_count": 5,
  "is_following": false,
  "created_at": "2026-12-20T06:30:00Z"
}
```

- `role`: `"teacher"` | `"student"`.
- `avatar_url` bo'sh bo'lsa — `avatar_color` doirasi ichida ism bosh harflarini chizing.
- Postlar/videolar ichida muallif qisqa ko'rinishda keladi — **UserBrief**: `id, username, full_name, role, subject, avatar_color, avatar_url`.

### Post (Fikr — X kabi)

```json
{
  "id": "p_1a2b3c",
  "author": { "id": "u_bekzod", "username": "bekzod", "full_name": "Bekzod Rahimov", "role": "teacher", "subject": "Fizika", "avatar_color": "#3B82F6", "avatar_url": "" },
  "text": "Bugun 9-sinfda Nyuton qonunlarini...",
  "image_url": "",
  "subject": "Fizika",
  "tags": ["fizika", "metodika"],
  "like_count": 34,
  "comment_count": 5,
  "liked": false,
  "created_at": "2026-12-20T06:30:00Z"
}
```

`text` 1–1000 belgi. `subject` ixtiyoriy (bo'sh bo'lsa muallif fani olinadi). `tags` — matndagi `#teg` lardan avtomatik olinadi (kichik harfda, `#` siz).

### Video (Shorts va to'liq videolar)

```json
{
  "id": "v_9x8y7z",
  "kind": "short",
  "author": { "...": "UserBrief" },
  "title": "Kasrlarni 30 soniyada tushuntirish",
  "description": "5-sinf uchun oddiy usul",
  "video_url": "/uploads/abc.mp4",
  "poster_url": "",
  "poster_gradient": "linear-gradient(135deg,#F59E0B,#EF4444)",
  "duration_sec": 30,
  "subject": "Matematika",
  "category": "Metodik qo'llanmalar",
  "grade": "5-sinf",
  "tags": ["kasrlar"],
  "chapters": [ { "start": 0, "title": "Kirish", "points": ["Kasr nima?"] } ],
  "views": 1520,
  "like_count": 210,
  "comment_count": 12,
  "liked": false,
  "created_at": "2026-12-20T06:30:00Z"
}
```

- `chapters` — faqat to'liq videolarda (shorts da bo'sh massiv `[]`). `start` — soniyada.
- `kind`: `"short"` (vertikal, ≤ 90 soniya) | `"long"` (to'liq video).
- `video_url` / `poster_url` nisbiy (`/uploads/...`) bo'lsa, oldiga API manzilini qo'shing. Bo'sh bo'lishi mumkin (namunaviy ma'lumot) — unda `poster_gradient` fonli poster ko'rsating.

### Comment (izoh)

```json
{
  "id": "c_4d5e6f",
  "author": { "...": "UserBrief" },
  "text": "Zo'r usul, darsimda sinab ko'raman!",
  "created_at": "2026-12-20T06:30:00Z"
}
```

## Yo'llar (endpoints)

### Tizim

| Metod | Yo'l | Tavsif |
|---|---|---|
| GET | `/healthz` | `{"status":"ok"}` (prefikssiz, `/api/v1` emas) |

### Auth

| Metod | Yo'l | Body | Javob |
|---|---|---|---|
| POST | `/auth/register` | `{username, password, full_name, role?, subject?, grades?, region?, email?}` | `201 {token, user}` |
| POST | `/auth/login` | `{login, password}` (`login` — username yoki email; eski `username` maydoni ham qabul qilinadi) | `200 {token, user}`; bloklangan — `403 blocked` |
| POST | `/auth/google` | `{id_token}` (Google Identity Services `credential`) | `200 {token, user}` yoki yangi hisob `201`; sozlanmagan — `503 google_off` |
| POST | `/users/me/password` 🔒 | `{old_password?, new_password}` | `200 User`. `old_password` faqat hisobda parol o'rnatilgan bo'lsa kerak (`has_password`) |
| GET 🔒 | `/auth/me` | — | `200 User` |

- `username`: 3–30 belgi, `a-z 0-9 _`, kichik harfga o'tkaziladi. `password`: kamida 6 belgi. `role` standart `"teacher"`.

### Foydalanuvchilar va profil

| Metod | Yo'l | Tavsif |
|---|---|---|
| GET | `/users?q=&subject=&role=` | Qidiruv (ism yoki username bo'yicha), sahifalangan |
| GET | `/users/{username}` | Profil (`User`) |
| PATCH 🔒 | `/users/me` | `{full_name?, subject?, grades?, region?, bio?, avatar_color?, avatar_url?}` → `User` |
| POST 🔒 | `/users/{username}/follow` | Obuna bo'lish → `{"following": true, "followers_count": N}` |
| DELETE 🔒 | `/users/{username}/follow` | Obunani bekor qilish → `{"following": false, "followers_count": N}` |
| GET | `/users/{username}/followers` | Obunachilar (`User[]`, sahifalangan) |
| GET | `/users/{username}/following` | Obuna bo'lganlari (`User[]`, sahifalangan) |
| GET | `/users/{username}/posts` | Shu foydalanuvchi fikrlari (sahifalangan) |
| GET | `/users/{username}/videos?kind=short\|long` | Shu foydalanuvchi videolari (sahifalangan) |

O'ziga obuna bo'lish — `422`. Takroriy follow/like xato emas (idempotent).

### Fikrlar (posts)

| Metod | Yo'l | Tavsif |
|---|---|---|
| GET | `/posts?feed=all\|following&tag=&subject=` | Lenta. `feed=following` 🔒 talab qiladi |
| POST 🔒 | `/posts` | `{text, subject?, image_url?}` → `201 Post` |
| GET | `/posts/{id}` | Bitta post |
| DELETE 🔒 | `/posts/{id}` | Faqat muallif → `204` |
| POST 🔒 | `/posts/{id}/like` | → `{"liked": true, "like_count": N}` |
| DELETE 🔒 | `/posts/{id}/like` | → `{"liked": false, "like_count": N}` |
| GET | `/posts/{id}/comments` | Izohlar (eskisi birinchi, sahifalangan) |
| POST 🔒 | `/posts/{id}/comments` | `{text}` → `201 Comment` |

### Videolar (Shorts + to'liq)

| Metod | Yo'l | Tavsif |
|---|---|---|
| GET | `/videos?kind=short\|long&subject=&category=&q=&feed=all\|following` | Ro'yxat (Shorts lentasi: `kind=short`). `category` — aniq moslik |
| GET | `/videos/categories?kind=` | `{items: [{name, count}]}` — bo'sh bo'lmagan kategoriyalar, ko'pidan kamiga |
| POST 🔒 | `/videos` | `{kind, title, description?, video_url?, poster_url?, duration_sec?, subject?, category?, grade?, tags?, chapters?, price_uzs?}` → `201 Video` |
| GET | `/videos/{id}` | Bitta video, `views` +1 qiladi |
| DELETE 🔒 | `/videos/{id}` | Faqat muallif → `204` |
| POST 🔒 | `/videos/{id}/like` | → `{"liked": true, "like_count": N}` |
| DELETE 🔒 | `/videos/{id}/like` | → `{"liked": false, "like_count": N}` |
| GET | `/videos/{id}/comments` | Izohlar (sahifalangan) |
| POST 🔒 | `/videos/{id}/comments` | `{text}` → `201 Comment` |

`title` 1–150 belgi. `kind` faqat `short` yoki `long`.

### Izohlar

| Metod | Yo'l | Tavsif |
|---|---|---|
| DELETE 🔒 | `/comments/{id}` | Faqat izoh muallifi → `204` |

### Fayl yuklash

| Metod | Yo'l | Tavsif |
|---|---|---|
| POST 🔒 | `/uploads` | `multipart/form-data`, maydon nomi `file`. Rasm (jpg/png/webp/gif) yoki video (mp4/webm/mov), ≤ 200 MB → `201 {"url": "/uploads/<nom>"}` |
| GET | `/uploads/<nom>` | Faylni berish (prefikssiz, `/api/v1` emas) |

Video joylash tartibi: avval faylni `/uploads` ga yuklang, qaytgan `url` ni `POST /videos` dagi `video_url` ga qo'ying.

### AI yordamchi

| Metod | Yo'l | Tavsif |
|---|---|---|
| POST | `/ai/assist` 🔒 | O'qituvchi uchun AI vositalari (Google Gemini) |

So'rov:

```json
{ "tool": "lesson_plan", "subject": "Matematika", "grade": 6, "topic": "Kasrlarni qo'shish", "count": 5 }
```

- `tool`: `"lesson_plan"` (45 daqiqalik dars rejasi) | `"quiz"` (test savollari) | `"explain"` (o'quvchiga sodda tushuntirish).
- `grade`: 1–11. `topic`: 1–200 belgi. `subject` ixtiyoriy. `count` faqat `quiz` uchun: 5 (standart) yoki 10.

Javob — `tool` ga mos bitta maydon to'ldiriladi:

```json
{
  "tool": "lesson_plan", "source": "gemini", "model": "gemini-3.8-flash",
  "lesson_plan": {
    "title": "Kasrlarni qo'shish", "goal": "...", "materials": ["Doska", "..."],
    "stages": [ { "name": "Kirish", "minutes": 5, "activity": "..." } ],
    "homework": "..."
  }
}
```

- `quiz`: `{ "title", "questions": [ { "question", "options": ["4 ta variant"], "answer": 0, "explanation" } ] }` — `answer` to'g'ri variant indeksi (0–3).
- `explanation`: `{ "title", "text", "example", "key_points": ["..."] }` — `text` xatboshilari bo'sh qator bilan ajratilgan.

Xatolar: `422 validation` (maydon noto'g'ri), `503 ai_off` (serverda `OPENROUTER_API_KEY` ham, `GEMINI_API_KEY` ham o'rnatilmagan — `"AI kaliti o'rnatilmagan"`), `502 ai_error` (AI javob bermadi yoki javob yaroqsiz; Gemini 30 s, OpenRouter 60 s kutish chegarasi; OpenRouter hisobida pul tugasa (HTTP 402) xabar `"AI hisobida mablag' tugagan"`).

AI provayderi (barcha AI yo'llari uchun bir xil): `OPENROUTER_API_KEY` bo'lsa OpenRouter (`https://openrouter.ai/api/v1/chat/completions`, model `OPENROUTER_MODEL`, standart `openai/gpt-6-luna`, `response_format: json_schema` strict; model rad etsa `json_object` + sxema tizim matnida), aks holda Gemini (`GEMINI_API_KEY`). `AI_PROVIDER=openrouter|gemini` majburlaydi. Javobdagi `source` maydoni moslik uchun `"gemini"` bo'lib qoladi, `model` haqiqiy model nomini beradi. Veb ilova `ai_off` va demo rejimda namuna javobni "Namuna javob" belgisi bilan ko'rsatadi.

### Hisoblar: Google, email, rollar

- `role`: `teacher` | `student` | `admin`. Har bir rol (`student` ham) o'z profiliga video joylay oladi (`POST /videos`, muallif = token egasi). Admin istalgan post/video/izohni o'chira oladi.
- `/auth/me` va kirish javobidagi `user` da qo'shimcha: `email` (bo'lsa) va `has_password` (Google orqali ochilgan hisobda `false`). Boshqa foydalanuvchilar ro'yxatida email ko'rinmaydi.
- `/auth/google`: server tokenni `https://oauth2.googleapis.com/tokeninfo` orqali tekshiradi: `aud == GOOGLE_CLIENT_ID`, `iss` = accounts.google.com, `email_verified == true`. Avval `google_sub`, keyin `email` bo'yicha qidiradi (topilsa bog'laydi), aks holda yangi `teacher` hisobi yaratadi (username emaildan). Noto'g'ri token → `401`.
- `ADMIN_EMAILS` (vergul bilan) ro'yxatidagi emailli foydalanuvchi kirganda (parol yoki Google) roli `admin` bo'ladi.
- Bloklangan foydalanuvchi kira olmaydi va 🔒 yo'llar `403 blocked` qaytaradi.

### Video narxi

`Video.category` — metod turi (masalan `O'yin-metodlar`, `Energayzerlar`, `Interfaol metodlar`, `Sinf soati`, `Metodik qo'llanmalar`), bo'sh bo'lishi mumkin, 0–60 belgi. Seed'dagi 7 ta haqiqiy metod videosi: `internal/db/real_videos.json` (media `seed-media/`, ishga tushganda `UPLOAD_DIR/seed/` ga ko'chiriladi, `SEED_MEDIA_DIR`).

`Video.price_uzs` — butun son, so'mda; `0` = Bepul. Muallif `POST /videos` da `price_uzs` berishi mumkin, admin panelda o'zgartiriladi.

### Admin paneli (🔒 faqat `admin`, aks holda `403 forbidden`)

| Metod | Yo'l | Body / query | Javob |
|---|---|---|---|
| GET | `/admin/stats` | — | `{users, teachers, students, admins, blocked, posts, videos, paid_videos}` |
| GET | `/admin/users` | `?q=&role=&cursor=&limit=` | `Page<AdminUser>` — UserBrief + `email, blocked, has_password, posts_count, videos_count, created_at` |
| POST | `/admin/users` | `{full_name, email?, role, subject?}` | `201 {user: AdminUser, password}` — 10 belgili parol FAQAT shu javobda |
| PATCH | `/admin/users/{id}` | `{role?, blocked?}` | `200 AdminUser`; o'zini bloklash/adminlikdan chiqarish → `422 self` |
| POST | `/admin/users/{id}/reset-password` | — | `200 {user, password}` — yangi parol bir marta |
| GET | `/admin/videos` | `?q=&kind=&cursor=&limit=` | `Page<Video>` |
| PATCH | `/admin/videos/{id}` | `{price_uzs}` (0–100 000 000) | `200 Video` |
| DELETE | `/admin/videos/{id}` | — | `204` |
| GET | `/admin/knowledge` | — | `200 {books: [{book, chunks, pages, lang}], total_chunks, loaded_at}` — Maslahatchi kitoblar bazasi holati (`lang`: `uz-latn`, `uz-cyrl`, `ru-cyrl`, `en-latn`) |
| POST | `/admin/knowledge/reload` | — | `200` (xuddi shu shakl) — `KNOWLEDGE_DIR` dagi bo'lak fayllari serverni qayta ishga tushirmasdan qayta yuklanadi |

Kitoblar bazasi (Maslahatchi): server `KNOWLEDGE_DIR` dagi barcha `*.jsonl` va `*.jsonl.gz` fayllarni yuklaydi (bir nomning
ikkala shakli bo'lsa yangirog'i): `chunks.jsonl` — `tools/ingest.py` (kitob fayllari, hisobot `INGEST-REPORT.md`) va
`experts.jsonl.gz` — `tools/ingest_experts.py` (repo ildizidagi `knowledge/`: Lemov, Hattie, Edutopia, ~1 370 maqola, SSL;
hisobot `EXPERTS-INGEST-REPORT.md`). Haqiqiy baza bor bo'lsa "Namuna manba…" kitoblari yuklanmaydi (fayllar o'chirilmaydi).
Bo'lak qatori: `{book, section, page, text, lang, script, src, url?}` — `url` ixtiyoriy (maqola/video havolasi).

Qidiruv yozuvlararo: lotincha savol kirill kitobni topadi va aksincha; bitta kitobdan ko'pi bilan 3 parcha, ishonch
chegarasidan past parchalar berilmaydi. Manbalarning ko'pi inglizcha, shuning uchun savol ikki marta qidiriladi: o'z tilida
va inglizcha kalit so'zlar bilan — o'zbek/rus pedagogik lug'ati (`internal/api/knowledge_glossary.go`, ~100 mavzu) va AI kaliti
bo'lsa savolning inglizcha tarjimasi (bitta qisqa chaqiruv, keshlanadi; lug'at 3+ so'z bersa chaqirilmaydi; `GEMINI_FAST_MODEL`
bo'lsa o'sha model). Tarjima savol ta'limga oid emas desa inglizcha qidiruv qilinmaydi. Mos parcha bo'lmasa javob
`covered: false`, `sources: []` va "Bazadagi kitoblarda bu haqda ma'lumot topilmadi…" bilan boshlanadi.

`POST /ai/chat` javobidagi `sources[]`: `{book, section, page?, url?, snippet}` — `url` faqat maqola yoki video parchasida
bo'ladi (eski mijozlar uchun maydon yo'q bo'lishi mumkin). Batafsil: `knowledge/books/README.md`.

### Xaridlar (to'lov hali DEMO)

Haqiqiy to'lov tizimi **hali ulanmagan**: xarid darhol `status:"paid"`, `provider:"demo"` bilan yoziladi, pul yechilmaydi. Javobda doim `"payment":"demo"`.

| Metod | Yo'l | Body / query | Javob |
|---|---|---|---|
| POST 🔒 admin | `/videos/{id}/purchase` | — | To'lovsiz tezkor ochish — **faqat admin** (boshqalarga `403 forbidden`; oddiy foydalanuvchilar uchun `/payments` test-checkout ishlatiladi). `201 {purchase, payment:"demo"}` yangi xarid; qayta chaqirilsa `200` va o'sha xarid (idempotent). Bepul video → `422 free`; o'z videosi → `422 own_video`; yo'q → `404` |
| GET 🔒 | `/users/me/earnings` | — | `{purchases, earnings_uzs, payment:"demo"}` — muallif videolarining haqiqiy (is_demo=0) xaridlari yig'indisi |

`Purchase`: `{id, user_id, video_id, price_uzs, status:"paid", provider:"demo", is_demo, created_at}`.
`Video` obyektida `purchased: bool` — joriy ko'ruvchi shu videoni sotib olganmi (anonimda doim `false`).

### Analitika (🔒 faqat `admin`)

Faollik `events` jadvaliga avtomatik yoziladi (so'rov muvaffaqiyatli bo'lsa, xato bo'lsa ham so'rov buzilmaydi):
`register, login, google_login, post_create, comment_create, like, follow, video_create, video_view, short_view, ai_chat, ai_assist` (`target_id` = tool), `ai_video, purchase` (`amount_uzs`).
`users.last_seen_at` avtorizatsiyali so'rovlarda ko'pi bilan 5 daqiqada bir yangilanadi.

**Demo ma'lumot.** Yangi (bo'sh) bazaga seed paytida 120 ta sintetik foydalanuvchi (`demo_users` jadvali, `demo_user_001…`, ismlar "Demo o'quvchi 017" kabi — haqiqiy odamlar emas) va ularning ~60 kunlik faolligi va xaridlari yoziladi, barchasi `is_demo=1`. Demo foydalanuvchilar `users` jadvalida YO'Q (lenta, profillar, admin/users ro'yxatida ko'rinmaydi). RNG urug'i qat'iy. Barcha analitika yo'llarida `include_demo=1` (standart) yoki `include_demo=0` — faqat haqiqiy ma'lumot.

| Metod | Yo'l | Query | Javob |
|---|---|---|---|
| GET | `/admin/analytics` | `?days=30` (1–365) `&include_demo=1` | quyidagi obyekt |
| GET | `/admin/purchases` | `?cursor=&limit=&include_demo=` | `Page<AdminPurchase>` (yangidan eskiga) |
| GET | `/admin/events` | `?type=&limit=50` (≤200) `&include_demo=` | `{items: AdminEvent[]}` (yangidan eskiga) |

```json
{
  "range": {"from": "2026-11-21", "to": "2026-12-20", "days": 30},
  "include_demo": true,
  "totals": {
    "users": 125, "new_users": 105, "active_users_7d": 115, "active_users_30d": 121, "dau_today": 57,
    "posts": 5, "comments": 3, "likes": 23, "videos": 8, "paid_videos": 3, "views": 20380,
    "ai_requests": 171, "purchases": 14, "revenue_uzs": 495000, "paying_users": 12,
    "arppu_uzs": 41250, "conversion_to_paying": 0.099
  },
  "series": [{"date": "2026-12-20", "signups": 9, "active_users": 57, "logins": 57, "posts": 1,
              "views": 147, "ai_requests": 14, "purchases": 0, "revenue_uzs": 0}],
  "ai_by_tool": {"chat": 92, "lesson_plan": 27, "quiz": 17, "explain": 27, "video": 8},
  "top_videos": [{"id": "v_…", "title": "Olimpiadaga tayyorlov: mexanika", "author": "bekzod",
                  "views": 3150, "purchases": 6, "revenue_uzs": 270000}],
  "top_teachers": [{"username": "bekzod", "full_name": "Bekzod Rahimov", "followers": 2,
                    "posts": 1, "videos": 2, "earnings_uzs": 270000}],
  "funnel": {"registered": 125, "active": 121, "created_content": 64, "used_ai": 76, "purchased": 12},
  "roles": {"teacher": 20, "student": 104, "admin": 1},
  "knowledge_gaps_count": 0,
  "insights": [{"kind": "up", "text": "Faol foydalanuvchilar o'tgan haftaga nisbatan 46% oshdi (79 → 115)"}]
}
```

Maydonlar ma'nosi:
- `series` — `from`..`to` oralig'idagi HAR kun (nollar bilan), `days` ta element. `logins` = login+google_login, `views` = video_view+short_view eventlari, `ai_requests` = ai_chat+ai_assist+ai_video, `purchases/revenue_uzs` — `purchases` jadvalidan.
- `totals`: davr ichida — `new_users, ai_requests, purchases, revenue_uzs, paying_users, arppu_uzs` (= revenue / paying_users), `conversion_to_paying` (= paying_users / davrdagi faollar, 0..1). Qat'iy oynalar — `active_users_7d`, `active_users_30d`, `dau_today` (event yozgan yoki `last_seen_at` yangilangan foydalanuvchilar). Butun vaqt — `users, posts, comments, likes, videos, paid_videos, views` (`views` = videolar hisoblagichi yig'indisi).
- `top_videos` — davrdagi daromad, keyin ko'rishlar bo'yicha 5 ta. `top_teachers` — haqiqiy o'qituvchilar, butun vaqtdagi daromad bo'yicha 5 ta.
- `funnel` — `registered` hammasi; qolganlari davr ichida.
- `insights[].kind`: `up | down | info | warn`. Matnlar faqat raqamlardan hisoblanadi: oxirgi 7 kun vs oldingi 7 kun (ro'yxatdan o'tish, faollar, daromad), eng daromadli video, AI ishlatganlar ulushi, xarid konversiyasi, javobsiz maslahatchi savollari (`warn`), demo ma'lumot kiritilganligi (`warn`).

`AdminPurchase`: `{id, user:{id, username, full_name}, video:{id, title, author}, price_uzs, status, provider, is_demo, created_at}`.
`AdminEvent`: `{id, type, user:{id, username, full_name}, target_type, target_id, amount_uzs, meta:{}, is_demo, created_at}`.

### To'lovlar (test rejim)

> **TEST REJIM — pul yechilmaydi.** Faqat quyidagi test kartalar qabul qilinadi; haqiqiy Payme/Click ulash uchun merchant ID va maxfiy kalitlar kerak (keyinroq). Kodi: `internal/api/payments.go`.

| Test karta | Muddat | Brend |
|---|---|---|
| `8600 1234 5678 9012` | `12/30` | Uzcard |
| `9860 1234 5678 9015` | `12/30` | Humo |
| `4111 1111 1111 1111` | `12/30` | Visa |

Test SMS kod: `123456` (3 marta xato → `failed`). To'lov 10 daqiqadan keyin `expired`.

| Metod | Yo'l | Tavsif |
|---|---|---|
| POST 🔒 | `/payments` | `{video_id, method: "card"\|"click"\|"payme"}` → `201 Payment`. Summa videoning `price_uzs` dan. `422 free` / `own_video` / `already_purchased`. Click/Payme uchun `qr_token` + `qr_url` (`{PUBLIC_WEB_URL yoki so'rov Origin}/tolov/{qr_token}`) |
| GET 🔒 | `/payments/{id}` | Holat (polling uchun, har 1.5 s). Faqat egasi; boshqalarga `404` |
| POST 🔒 | `/payments/{id}/card` | `{number, expiry: "MM/YY"}` → Luhn + muddat + brend (8600/5614=Uzcard, 9860=Humo, 4=Visa). Test bo'lmagan karta → `422 test_card_only` ("Test rejimda faqat test kartalar ishlaydi"). OK → `status: "otp_sent"`. To'liq raqam saqlanmaydi: faqat `card_mask` = `8600 •••• •••• 9012` |
| POST 🔒 | `/payments/{id}/confirm` | `{otp}` → `paid` (idempotent). Xato: `422 wrong_otp`, 3-chi xatoda `422 otp_failed` |
| GET | `/pay/{qr_token}` | Ommaviy (QR ochadigan sahifa): `{merchant: "OquvAI", amount_uzs, video_id, video_title, method, status, expires_at, is_test}` |
| POST | `/pay/{qr_token}` | Ommaviy, test rejim: to'lovchi Click/Payme ilovasida tasdiqlaganini simulyatsiya qiladi → `paid` (idempotent) |
| GET 🔒 admin | `/admin/payments?status=&method=&limit=&cursor=` | `{items: [Payment + username], next_cursor, totals: {paid, paid_uzs}, test_mode: true}` |

`Payment`: `{id, user_id, video_id, video_title, amount_uzs, method, status: pending|otp_sent|paid|failed|expired, card_mask, card_brand, qr_token?, qr_url?, purchase_id?, created_at, paid_at, expires_at, is_test}`.

`paid` ga o'tganda: `purchases` ga yozuv (`provider` = `card|click|payme`, `is_demo=0`) + `purchase` hodisasi (`amount_uzs` bilan) → `/admin/analytics` dagi `totals.purchases` va `revenue_uzs` oshadi.

**Video qulfi.** Video JSON'da ko'ruvchi uchun: `purchased`, `can_watch` (bepul / sotib olingan / muallif / admin), `locked`. `locked: true` bo'lsa `video_url` = `""` — pleyer o'rniga "Sotib olish" ko'rsatiladi.

## Namunaviy ma'lumotlar (seed)

Server birinchi ishga tushganda baza bo'sh bo'lsa, prototipdagi 4 o'qituvchi, ularning fikrlari, shorts va videolari qo'shiladi. Hammasining paroli: **`parol123`**. Admin: **`admin`** / `ADMIN_PASSWORD` env (o'rnatilmagan bo'lsa `parol123`) (email `admin@oquvai.uz`). 3 ta to'liq video pullik (25 000, 45 000, 30 000 so'm).

| username | Ism | Fan | Sinf | Hudud | Rang |
|---|---|---|---|---|---|
| `dilnoza` | Dilnoza Karimova | Matematika | 5–9-sinf | Toshkent | #F59E0B |
| `bekzod` | Bekzod Rahimov | Fizika | 9–11-sinf | Samarqand | #3B82F6 |
| `madina` | Madina Yusupova | Ona tili va adabiyot | 5–7-sinf | Farg'ona | #EC4899 |
| `sardor` | Sardor Tursunov | Ingliz tili | 1–4-sinf | Buxoro | #10B981 |

## Misol

```bash
TOKEN=$(curl -s localhost:8080/api/v1/auth/login -d '{"username":"dilnoza","password":"parol123"}' | jq -r .token)
curl -s localhost:8080/api/v1/posts -H "Authorization: Bearer $TOKEN" -d '{"text":"Salom, hamkasblar! #metodika"}'
curl -s "localhost:8080/api/v1/videos?kind=short&limit=10"
```

## Xabarlar (1:1 chat, real vaqt)

Hammasi 🔒; faqat suhbat a'zolari kira oladi (aks holda `403 forbidden`). Kod: `internal/api/chat.go`.

| Metod | Yo'l | Tana / javob |
|---|---|---|
| POST | `/conversations` | `{username}` → `200 Conversation` (bor bo'lsa o'shani qaytaradi). O'zingizga — `422`, yo'q foydalanuvchi — `404`, bloklangan — `403` |
| GET | `/conversations` | `{items: Conversation[]}` — oxirgi xabar bo'yicha yangisi birinchi |
| GET | `/conversations/{id}/messages?cursor=&limit=` | `{items: Message[], next_cursor}` — eng yangi sahifa, ichida eskidan yangiga; `cursor` bilan eskiroq sahifa (limit ≤ 50, standart 50) |
| POST | `/conversations/{id}/messages` | `{text, client_id}` (1–2000 belgi) → `201 Message` |
| POST | `/conversations/{id}/read` | suhbatdoshning o'qilmagan xabarlarini o'qildi deb belgilaydi → `{read_at}` |
| POST | `/conversations/{id}/typing` | `204`; suhbatdoshga `typing` hodisasi |
| GET | `/messages/unread` | `{count}` — barcha suhbatlardagi o'qilmaganlar |
| GET | `/stream?token=<jwt>` | Server-Sent Events (pastda) |

```
Conversation { id, peer: UserBrief, last_message: Message|null, unread_count, last_message_at, created_at }
Message      { id, client_id?, conversation_id, sender_id, text, created_at, read_at: string|null }
```

**Real vaqt — `GET /api/v1/stream?token=<jwt>`.** EventSource sarlavha yubora olmaydi, shuning uchun token faqat shu yo'lda query'da qabul qilinadi (Bearer bilan bir xil tekshiriladi). Javob `text/event-stream`, `Cache-Control: no-cache`, `X-Accel-Buffering: no` (nginx buferlamasin). Hodisalar:

- `ready` — `{user_id}` ulanish tayyor
- `message` — `{conversation_id, message}` ikkala a'zoga darhol (yuboruvchi `client_id` orqali optimistik pufakchani almashtiradi)
- `read` — `{conversation_id, reader_id, read_at}` ikkala a'zoga
- `typing` — `{conversation_id, user_id}` faqat suhbatdoshga
- `: ping` har 20 soniyada (izoh qatori)

Hub xotirada (bitta server jarayoni uchun). Bir nechta replika bo'lsa, Redis pub/sub kabi umumiy shina kerak bo'ladi. Proksi (nginx) ortida `proxy_buffering off;` va uzun `proxy_read_timeout` qo'ying.
