# OquvAI — mobil ilova (React Native, Expo)

O'qituvchilar hamjamiyati: **Fikrlar** (X kabi), **Shorts** (vertikal qisqa videolar), **Videolar** (YouTube kabi to'liq videolar) va **Profil**.

- Expo SDK 58, Expo Router (`src/app/`), TypeScript
- API kontrakti: `backend/docs/api.md` (Go backend, `/api/v1`)

## Ishga tushirish

```bash
cd mobile
npm install
npx expo start          # telefonda Expo Go ilovasi bilan QR kodni skanerlang
```

### Mock (demo) rejim
`EXPO_PUBLIC_API_URL` berilmasa, ilova xotiradagi namunaviy ma'lumotlar bilan ishlaydi (backend kerak emas).
Kirish: `dilnoza` / `parol123` (yoki `bekzod`, `madina`, `sardor`).

### Go backendga ulash
```bash
# telefon va kompyuter bir Wi‑Fi tarmog'ida bo'lsin; localhost emas, kompyuter IP manzilini yozing
EXPO_PUBLIC_API_URL=http://192.168.1.10:8080 npx expo start
```
Yoki `mobile/.env` faylida: `EXPO_PUBLIC_API_URL=http://192.168.1.10:8080`.

## Tuzilish

```
src/app/(tabs)/        index (Fikrlar), shorts, videolar, profil
src/app/user/[username] boshqa o'qituvchi profili
src/app/post/[id]       fikr + izohlar
src/app/video/[id]      video sahifasi (bo'limlar, izohlar, keyingi videolar)
src/app/login           kirish / ro'yxatdan o'tish
src/api/                types.ts (kontrakt), http.ts (backend), mock.ts + mock-data.ts (demo)
src/components/         UI bo'laklari
```

## Tekshiruv
```bash
npm run typecheck
```

## Hozircha yo'q (keyingi qadamlar)
- Haqiqiy video ijro (`expo-video`) — hozir poster va soxta pleyer (namunaviy videolarda fayl yo'q)
- Video/rasm yuklash (`POST /uploads`) va Shorts joylash
- Profilni tahrirlash (`PATCH /users/me`), cheksiz sahifalash (`next_cursor`)
