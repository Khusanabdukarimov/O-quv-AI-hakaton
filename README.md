# OquvAI

O'zbekiston o'qituvchilari uchun hamjamiyat platformasi: fikrlar (X kabi), Shorts (qisqa videolar), to'liq videolar (YouTube kabi) va profil.

| Papka | Nima | Texnologiya |
|---|---|---|
| `backend/` | REST API | Go, SQLite, JWT |
| `frontend/` | Veb ilova | React + Vite + TypeScript |
| `mobile/` | Mobil ilova | React Native (Expo) |

API kontrakti: [backend/docs/api.md](backend/docs/api.md)

## Ishga tushirish

### 1. Backend (port 8080)

Talab: Go 1.26+.

```bash
cd backend
go run ./cmd/server
# http://localhost:8080/healthz
```

Birinchi ishga tushishda `backend/data/oquvai.db` yaratiladi va demo o'qituvchilar qo'shiladi.

### 2. Frontend (veb)

Talab: Node.js 20+.

```bash
cd frontend
npm install
npm run dev
# http://localhost:5173
```

Dev rejimida `/api` so'rovlari Vite proxy orqali `localhost:8080` ga ketadi. Backend ishlamasa, ilova "Demo rejim"da (mock ma'lumot bilan) ochiladi. Sozlamalar: `frontend/.env.example`.

### 3. Mobil ilova (Expo)

```bash
cd mobile
npm install
npx expo start
```

Telefonda Expo Go ilovasi bilan QR kodni skanerlang. Backendga ulash uchun kompyuteringiz IP manzilini bering:

```bash
# Windows (PowerShell)
$env:EXPO_PUBLIC_API_URL="http://192.168.x.x:8080"; npx expo start
```

`EXPO_PUBLIC_API_URL` berilmasa, ilova ichki demo ma'lumot bilan ishlaydi.

## Demo login

Foydalanuvchi: `dilnoza` (yoki `bekzod`, `madina`, `sardor`)
Parol: `parol123`
