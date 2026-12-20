# OquvAI: API indeksi

To'liq kontrakt (maydonlar, xato kodlari, misollar): [../backend/docs/api.md](../backend/docs/api.md). Bu yerda faqat yo'llar guruhlar bo'yicha. Prefiks `/api/v1`, `/healthz` va `/uploads/...` prefikssiz. 🔒 = token kerak, 🛡 = faqat `admin`.

Autentifikatsiya: `Authorization: Bearer <JWT>`. Xato shakli: `{code, message}`. Ro'yxatlar `cursor` bilan sahifalanadi.

| Guruh | Yo'llar | api.md bo'limi |
|---|---|---|
| Tizim | `GET /healthz` | Tizim |
| Kirish | `POST /auth/register`, `POST /auth/login`, `POST /auth/google`, `GET /auth/me` 🔒, `POST /users/me/password` 🔒 | Auth; Hisoblar: Google, email, rollar |
| Foydalanuvchilar | `GET /users`, `GET /users/{username}`, `PATCH /users/me` 🔒, follow/unfollow, `followers`, `following`, `posts`, `videos` | Foydalanuvchilar va profil |
| Fikrlar | `GET/POST /posts`, `GET/DELETE /posts/{id}`, like, izohlar | Fikrlar (posts) |
| Videolar va Shorts | `GET/POST /videos`, `GET/DELETE /videos/{id}`, like, izohlar (`kind=short\|long`, `subject`, `q`) | Videolar |
| Izohlar | `DELETE /comments/{id}` 🔒 | Izohlar |
| Yuklash | `POST /uploads` 🔒, `GET /uploads/<nom>` | Fayl yuklash |
| Chat | `/conversations`, `/conversations/{id}/messages`, `read`, `typing`, `GET /messages/unread`, `GET /stream?token=` (SSE) | Xabarlar |
| To'lov (test) | `POST /payments`, `GET /payments/{id}`, `POST /payments/{id}/card`, `POST /payments/{id}/confirm`, `GET/POST /pay/{token}` | To'lovlar (test rejim) |
| Xaridlar | `POST /videos/{id}/purchase` 🛡 (to'lovsiz ochish), `GET /users/me/earnings` 🔒 | Xaridlar |
| AI | `POST /ai/assist` (reja, test, tushuntirish), `POST /ai/chat` (Maslahatchi), `POST /ai/video`, `GET /ai/tts`, `GET /ai/gaps`, `POST /ai/montage/script`, `POST/GET /ai/montage`, `GET /ai/montage/{id}` (hammasi 🔒) | AI yordamchi |
| Admin: foydalanuvchilar, videolar | `GET /admin/stats`, `GET/POST /admin/users`, `PATCH /admin/users/{id}`, `POST /admin/users/{id}/reset-password`, `GET /admin/videos`, `PATCH/DELETE /admin/videos/{id}` (hammasi 🛡) | Admin paneli; Video narxi |
| Admin: analitika | `GET /admin/analytics`, `GET /admin/purchases`, `GET /admin/events`, `GET /admin/payments` (hammasi 🛡) | Analitika; To'lovlar |
| Admin: kitoblar bazasi | `GET /admin/knowledge`, `POST /admin/knowledge/reload` (🛡) | Admin paneli |

Eslatma: `/ai/chat`, `/ai/video`, `/ai/tts`, `/ai/gaps` va `/ai/montage*` yo'llari kodda (`backend/internal/api/server.go`) bor, lekin `api.md` da ular uchun batafsil bo'lim yo'q (faqat `/ai/assist` yozilgan). Maydonlar uchun `ai_chat.go`, `ai_video.go`, `video_montage.go` fayllariga qarang. Bu hujjat bo'shlig'i.

Xato kodlari: `bad_request` 400, `unauthorized` 401, `forbidden`/`blocked` 403, `not_found` 404, `conflict` 409, `validation` 422, `ai_off` 503 (AI kaliti yo'q), `ai_error` 502, `tts_off` / `ffmpeg_off` 503.
