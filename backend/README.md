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
