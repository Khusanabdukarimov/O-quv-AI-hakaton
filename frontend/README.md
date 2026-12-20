# OquvAI — veb frontend (React)

O'qituvchilar hamjamiyati: **Fikrlar** (X kabi), **Shorts** (qisqa vertikal videolar), **Videolar** (YouTube kabi to'liq darslar) va **o'qituvchi profili**.
Stack: React 19 + TypeScript + Vite + React Router. Tashqi UI kutubxonasi yo'q, mobil birinchi (telefonda pastki menyu, kompyuterda yon menyu).

## Ishga tushirish

```bash
cd frontend
npm install
npm run dev          # http://localhost:5173
```

Go backend (`backend/`, port 8080) ishlab tursa, frontend unga avtomatik ulanadi: dev rejimida `/api`, `/healthz`, `/uploads` so'rovlari Vite proxy orqali `http://localhost:8080` ga yo'naltiriladi.
Backend topilmasa, ilova **Demo rejim**ga o'tadi: ma'lumotlar brauzerning o'zida (localStorage) saqlanadi, hamma funksiya ishlaydi.

Sinov uchun login: `dilnoza` / `parol123` (shuningdek `bekzod`, `madina`, `sardor`).

## Sozlamalar (`.env`)

| O'zgaruvchi | Tavsif |
|---|---|
| `VITE_API_URL` | Backend manzili (masalan `https://api.oquvai.uz`). Bo'sh bo'lsa, shu domendagi `/api/v1` ishlatiladi |
| `VITE_USE_MOCK` | `true` bo'lsa backendga murojaat qilinmaydi, doim demo rejim |
| `VITE_API_PROXY` | Faqat dev: proxy manzili (standart `http://localhost:8080`) |

## Tuzilish

```
src/
  api/        http.ts (Go backend /api/v1), mock.ts (demo rejim), index.ts (avtomatik tanlov)
  pages/      Feed (Fikrlar), Shorts, Videos, VideoPage, Profile, Login
  components/ Layout, PostCard, Comments, VideoCard, Poster, Avatar, Icons
  types.ts    Backend kontrakti bo'yicha turlar (backend/docs/api.md)
```

## Build

```bash
npm run build     # dist/ — istalgan statik hostingga (Nginx, Vercel, Netlify)
```

SPA bo'lgani uchun serverda barcha yo'llarni `index.html` ga qaytaring.
