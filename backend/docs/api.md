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
| POST | `/auth/register` | `{username, password, full_name, role?, subject?, grades?, region?}` | `201 {token, user}` |
| POST | `/auth/login` | `{username, password}` | `200 {token, user}` |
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
| GET | `/videos?kind=short\|long&subject=&q=&feed=all\|following` | Ro'yxat (Shorts lentasi: `kind=short`) |
| POST 🔒 | `/videos` | `{kind, title, description?, video_url?, poster_url?, duration_sec?, subject?, grade?, tags?, chapters?}` → `201 Video` |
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

## Namunaviy ma'lumotlar (seed)

Server birinchi ishga tushganda baza bo'sh bo'lsa, prototipdagi 4 o'qituvchi, ularning fikrlari, shorts va videolari qo'shiladi. Hammasining paroli: **`parol123`**.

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
