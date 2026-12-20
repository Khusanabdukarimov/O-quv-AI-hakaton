# OquvAI backend (Go)

O'qituvchilar hamjamiyati uchun REST API: auth (JWT), profil va obuna, fikrlar (X kabi), Shorts va to'liq videolar, like, izohlar, fayl yuklash.

API kontrakti: [docs/api.md](docs/api.md)

## Ishga tushirish

Talab: Go 1.26+ (eski Go bo'lsa, kerakli versiyani avtomatik yuklab oladi). CGO kerak emas — SQLite sof Go'da.

```bash
cd backend
go run ./cmd/server
# → http://localhost:8080/healthz
```

Birinchi ishga tushishda baza (`data/oquvai.db`) yaratiladi va namunaviy o'qituvchilar qo'shiladi:
`dilnoza`, `bekzod`, `madina`, `sardor` — parol `parol123`.

Bazani tozalash: `rm -rf data/`.

## Sozlamalar (env)

| O'zgaruvchi | Standart | Tavsif |
|---|---|---|
| `PORT` | `8080` | Port |
| `DB_PATH` | `data/oquvai.db` | SQLite fayli |
| `UPLOAD_DIR` | `uploads` | Yuklangan fayllar papkasi |
| `JWT_SECRET` | dev kaliti | Productionda albatta o'rnating |
| `CORS_ORIGINS` | `*` | Vergul bilan: `http://localhost:5173,https://oquvai.uz` |
| `GOOGLE_CLIENT_ID` | — | Google OAuth Web client ID. Bo'lmasa `/auth/google` `503 google_off` qaytaradi |
| `ADMIN_PASSWORD` | `parol123` (faqat yangi bazada) | Har ishga tushganda `admin` foydalanuvchisi shu parol bilan (rol admin) ta'minlanadi |
| `ADMIN_EMAILS` | — | Vergul bilan emaillar: shu emailli foydalanuvchi kirganda admin bo'ladi |
| `OPENROUTER_API_KEY` | — | OpenRouter kaliti (OpenAI-mos `chat/completions`). Bor bo'lsa barcha AI shu orqali ishlaydi (Gemini dan ustun) |
| `OPENROUTER_MODEL` | `openai/gpt-6-luna` | OpenRouter modeli |
| `OPENROUTER_HARD_MODEL` | — | Ixtiyoriy kuchli model: Maslahatchi birinchi model xato bersa yoki `needs_expert` desa shunga o'tadi |
| `AI_PROVIDER` | — | `openrouter` yoki `gemini` — provayderni majburlaydi (tanlangan provayder kaliti bo'lmasa `503 ai_off`) |
| `GEMINI_API_KEY` | — | Google Gemini kaliti. OpenRouter kaliti ham, Gemini kaliti ham bo'lmasa AI yo'llari `503 ai_off` qaytaradi |
| `GEMINI_MODEL` | `gemini-3.8-flash` | Gemini modeli nomi |
| `GEMINI_HARD_MODEL` | — | Gemini uchun ixtiyoriy kuchli model |

## Maslahatchi kitoblari

Kitoblarni `knowledge/books/` ga qo'ying, `python3 tools/ingest.py`, so'ng `knowledge/INGEST-REPORT.md` ni tekshiring va
`POST /api/v1/admin/knowledge/reload` (yoki qayta ishga tushirish). To'liq qo'llanma: `knowledge/books/README.md`.

## Docker

```bash
docker build -t oquvai-backend .
docker run -p 8080:8080 -e JWT_SECRET=... -v oquvai-data:/app/data oquvai-backend
```

## Tuzilish

```
cmd/server/      — main (konfiguratsiya, ishga tushirish)
internal/api/    — HTTP yo'llar va handlerlar
internal/auth/   — bcrypt parol, HS256 JWT
internal/db/     — SQLite sxema va namunaviy ma'lumotlar
docs/api.md      — frontend/mobil uchun kontrakt
```

## Test

```bash
go test ./...
```
