# Turan edu AI — AI Studiya (dizayn-prototip)

Platformaning AI qismi: o'qituvchi uchun **AI rasm** (mavzu yoki kitob/fayldan) va dars sotish uchun **AI video yordamchi**.

Bu papka mavjud `backend/`, `frontend/`, `mobile/` dan alohida — ularga tegilmagan.

| Fayl | Nima |
|---|---|
| `prototype/index.html` | Bosiladigan prototip (mobil 390 px + desktop 1280 px, yuqorida almashtirgich). Bitta fayl, brauzerda ikki marta bosib ochiladi |
| `prototype/design-system.html` | Dizayn tizimi: ranglar, shrift, tugmalar, maydonlar, kartochkalar |
| `docs/` | Talablar: one-pager, ekranlar xaritasi, user flow, qabul mezonlari, dizayn-brif |

## Holat
- AI javoblari hozircha **soxta (mock)**, haqiqiy API ulanmagan.
- Ekranlar: S0–S14 (`docs/02-screen-map.md`).
- Burchakdagi "Demo" tugmasi: xato, limit 0, bo'sh holatni ko'rsatadi.
- Limit: kuniga 10 rasm, 4 video (docs da hali "2 video" taxmini turibdi).

## Keyingi qadam (kodga o'tkazish)
Prototip tayyor bo'lgach `frontend/` (React) va `mobile/` (Expo) ga ekranma-ekran ko'chiriladi; AI so'rovlari uchun `backend/` ga yangi endpointlar kerak bo'ladi.
