# OquvAI Admin

Separate admin dashboard for OquvAI (React + Vite + Tailwind). Own link, own login, only users with `role = admin` get in.

Sections: Umumiy (KPI, charts, funnel, Tahlil), Foydalanuvchilar, Videolar va narxlar, Xaridlar (purchases + test payments), AI va bilimlar bazasi, Faollik (live feed, 15 s).

## Run

```bash
cd admin
npm install
npm run dev            # http://127.0.0.1:5450  (dev proxy /api -> http://localhost:8080)
```

Other backend for the dev proxy: `VITE_PROXY_TARGET=http://127.0.0.1:8461 npm run dev`.

## Env

| Variable | Meaning |
|---|---|
| `VITE_API_URL` | Backend address, e.g. `https://api.example.uz`. Empty = same origin (`/api`). |
| `VITE_USE_MOCK` | `true` = demo data only, no backend needed. |
| `VITE_GOOGLE_CLIENT_ID` | Google OAuth web client id for «Google bilan kirish» on the login page. Empty = the Google button and the «yoki» divider are hidden. Must be the same id as the backend `GOOGLE_CLIENT_ID`, and this app's origin must be in the client's «Authorized JavaScript origins» in Google Cloud. |

If `/healthz` does not answer (or the server has no `/admin/analytics`), the app shows demo data. Demo data is always marked with the «Demo ma'lumot» chip. The «Demo ma'lumotni qo'shish» switch sends `include_demo=0|1` to the analytics endpoints.

Token: `localStorage["oquvai-admin-token"]`.

Google sign-in and the admin role: the login page sends Google's `credential` to `POST /api/v1/auth/google` (`{id_token}`) and gets `{token, user}`. Google itself never makes anyone an admin: the backend gives `role = admin` only to emails listed in its `ADMIN_EMAILS` env (comma-separated, compared in lower case), and applies it on every login (Google or password), so add the email there and have the person sign in again. Anyone else is created or linked as a `teacher`; the admin app then shows «Faqat administratorlar uchun» and does not store the token. (The backend only promotes, it never demotes: removing an email from `ADMIN_EMAILS` does not take the role away; use Foydalanuvchilar for that.)

## Build

```bash
npm run build          # tsc -b && vite build -> dist/
npm start              # serves dist on $PORT (default 5450)
```

## Railway

New service from the same repo:
- Root directory: `/admin`
- Build command: `npm run build`
- Start command: `npx serve -s dist -l $PORT`
- Variables: `VITE_API_URL=<backend public URL>` (set before the build; Vite bakes it in). The backend must allow this origin in `CORS_ORIGINS`.
