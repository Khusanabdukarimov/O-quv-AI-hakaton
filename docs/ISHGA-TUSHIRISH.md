# OquvAI: ishga tushirish

Kalit va parollar bu hujjatda yozilmaydi: ularni jamoadan oling va faqat muhit o'zgaruvchilariga (yoki `.env` fayllarga, gitga qo'shmasdan) qo'ying.

## Talablar

- Go 1.26+ (backend)
- Node.js 20+ (veb, admin, mobil)
- Python 3 (kitoblarni yuklash skriptlari)
- Ixtiyoriy: `edge-tts` (AI video dars ovozi), `ffmpeg` (Video montaj), `tesseract` (skanerlangan PDF uchun OCR)

## 1. Backend (port 8080)

```bash
cd backend
go run ./cmd/server
# http://localhost:8080/healthz  ->  {"status":"ok"}
```

Birinchi ishga tushishda `backend/data/oquvai.db` yaratiladi, demo o'qituvchilar (`dilnoza`, `bekzod`, `madina`, `sardor`, seed parol bilan), namunaviy ma'lumot va admin panel uchun sintetik demo ma'lumot qo'shiladi. Bazani tozalash: `rm -rf backend/data/`. Test: `go test ./...`.

### Muhit o'zgaruvchilari (faqat nomlari)

| O'zgaruvchi | Nima uchun |
|---|---|
| `PORT`, `DB_PATH`, `UPLOAD_DIR` | port, SQLite fayli, yuklangan fayllar papkasi |
| `JWT_SECRET` | token imzosi (productionda albatta) |
| `CORS_ORIGINS` | ruxsat etilgan manzillar, vergul bilan |
| `PUBLIC_WEB_URL` | Click/Payme QR havolasi uchun veb manzil |
| `ADMIN_PASSWORD` | `admin` foydalanuvchisi paroli (har ishga tushishda ta'minlanadi) |
| `ADMIN_EMAILS` | shu emaillar kirganda `admin` bo'ladi |
| `GOOGLE_CLIENT_ID` | Google bilan kirish (bo'lmasa `503 google_off`) |
| `OPENROUTER_API_KEY`, `OPENROUTER_MODEL` (standart `openai/gpt-6-luna`), `OPENROUTER_HARD_MODEL` | asosiy AI |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_HARD_MODEL` | zaxira AI |
| `AI_PROVIDER` | `openrouter` yoki `gemini`: provayderni majburlash |
| `KNOWLEDGE_DIR` | kitoblar bazasi papkasi (standart `knowledge`) |
| `EDGE_TTS_BIN`, `FFMPEG_BIN`, `FFPROBE_BIN` | dasturlar yo'li (PATH da bo'lsa shart emas) |

To'liq jadval va standart qiymatlar: [../backend/README.md](../backend/README.md). Hech qanday AI kaliti bo'lmasa ham ilova ishlaydi: AI qismlari "Namuna" belgisi bilan tayyor javob ko'rsatadi.

## 2. Veb ilova (port 5173)

```bash
cd frontend
npm install
npm run dev
# http://localhost:5173
```

Dev rejimda `/api`, `/healthz`, `/uploads` Vite proxy orqali `localhost:8080` ga ketadi. Backend ishlamasa "Demo rejim" (mock). O'zgaruvchilar (`frontend/.env.example`): `VITE_API_URL`, `VITE_USE_MOCK`, `VITE_GOOGLE_CLIENT_ID`.

## 3. Admin panel (port 5450)

```bash
cd admin
npm install
npm run dev
# http://127.0.0.1:5450
```

Boshqa backend uchun: `VITE_PROXY_TARGET=http://127.0.0.1:8461 npm run dev`. O'zgaruvchilar: `VITE_API_URL`, `VITE_USE_MOCK`, `VITE_GOOGLE_CLIENT_ID`. Faqat `role = admin` foydalanuvchilar kiradi. Build: `npm run build` (natija `dist/`).

## 4. Mobil ilova (Expo)

```bash
cd mobile
npm install
npx expo start
```

Telefonda Expo Go bilan QR'ni skanerlang. Backendga ulash uchun kompyuter IP manzilini bering: `EXPO_PUBLIC_API_URL=http://<kompyuter-ip>:8080` (yoki `mobile/.env` da). Berilmasa ilova ichki demo ma'lumot bilan ishlaydi. Tekshiruv: `npm run typecheck`.

## 5. Kitob qo'shish (Maslahatchi bazasi)

Hamma buyruq `backend/` papkasidan. To'liq qo'llanma: [../backend/knowledge/books/README.md](../backend/knowledge/books/README.md).

1. Fayllarni `backend/knowledge/books/` ga qo'ying (`.pdf`, `.docx`, `.epub`, `.txt`, `.md`). Fayl nomini kitob nomiga yaqin qiling.
2. `python3 tools/ingest.py` (faqat yangi/o'zgargan fayllar; hammasini qayta: `--force`). PDF uchun `pypdf` yoki `poppler`; skaner uchun `tesseract` (OCR).
3. `backend/knowledge/INGEST-REPORT.md` ni tekshiring: "OCR kerak" yoki "0 bo'lak" yozilgan kitobni ko'rib chiqing.
4. Serverga yuklang: admin panelda (yoki admin tokeni bilan `POST /api/v1/admin/knowledge/reload`) bazani qayta yuklash, yoki serverni qayta ishga tushirish.
5. Productionga `knowledge/chunks.jsonl` va `INGEST-REPORT.md` ni commit qilish kerak. Kitob fayllarining o'zi gitga kirmaydi; serverga faqat `chunks.jsonl` boradi.

Ekspert materiallari (Lemov, Hattie, Edutopia, maqolalar): repo ildizidagi `knowledge/` dan `python3 tools/ingest_experts.py` bilan `backend/knowledge/experts.jsonl.gz` hosil bo'ladi.

**Jarayonda:** hozir `backend/knowledge/chunks.jsonl` da faqat 2 ta namuna manba (10 bo'lak) bor; 36 kitobning to'liq matnini yuklash tugallanmoqda. Haqiqiy videolarni import qilish ham jarayonda.

## 6. Test serverga deploy (basyra)

Test nusxa: veb https://oquvai.data365dashboard.uz, admin https://oquvai-admin.data365dashboard.uz. Railway puli tugagani uchun 2026-12-20 da shu serverga qo'yilgan. Server: systemd xizmati `oquvai`, Go binar 8841 portda (internetga yopiq, faqat nginx), nginx va Let's Encrypt TLS. Ma'lumotlar `/opt/oquvai/data` da (baza va yuklashlar), sozlamalar serverdagi `app.env` faylida (kalitlarni egasi o'sha yerga qo'yadi).

```bash
bash _work/deploy/server/deploy.sh              # joriy ishchi nusxani build qiladi, yuklaydi, qayta ishga tushiradi, tekshiradi
bash _work/deploy/server/deploy.sh --verify     # faqat jonli saytni tekshiradi
bash _work/deploy/server/deploy.sh --build-only # faqat build
```

- Skript commit qilinmagan fayllarni ham oladi; boshqa kishi yozayotgan paytda `go build` yiqilsa, bir daqiqa kutib qayta ishga tushiring.
- Serverda hech narsa o'chirilmaydi: oldingi binar `oquvai-server.prev` bo'lib qoladi. Qaytarish: `.prev` ni `oquvai-server` ustiga nusxalab, xizmatni qayta ishga tushirish.
- Test nusxadagi baza faqat o'sha serverda; Railway yoki Mac bilan sinxronlanmaydi.
- Google kirish uchun Google Cloud'dagi "Authorized JavaScript origins" ga ikkala manzil qo'shilishi kerak. Admin manzili uchun Google hozircha rad etgan (2026-12-20): tekshirilmagan holat, jamoadan so'rang.
- Batafsil: [../_work/deploy/server/README.md](../_work/deploy/server/README.md).

## 7. Railway (zaxira yo'l)

- **Backend:** `backend/Dockerfile` bilan servis. Imageda `ffmpeg` va `edge-tts` bor. **Volume kerak:** `/app/data` ga ulang, chunki baza (`DB_PATH=/app/data/oquvai.db`) va yuklashlar (`UPLOAD_DIR=/app/data/uploads`) shu yerda; volume'siz har deployda ma'lumot yo'qoladi. Kitoblar bazasi imagega kiradi (`knowledge/`), shuning uchun `chunks.jsonl` ni commit qiling.
- Muhit: `JWT_SECRET`, `CORS_ORIGINS` (veb va admin manzillari), `ADMIN_PASSWORD`, `ADMIN_EMAILS`, `GOOGLE_CLIENT_ID`, `PUBLIC_WEB_URL`, AI kaliti.
- **Admin:** shu repodan yangi servis; root directory `/admin`, build `npm run build`, start `npx serve -s dist -l $PORT`, `VITE_API_URL=<backend manzili>` build'dan OLDIN (Vite uni ichiga kiritadi). Backend `CORS_ORIGINS` da admin manzili bo'lsin.
- Eslatma: SSE chat va bitta ffmpeg navbati bitta server nusxasi uchun mo'ljallangan; bir nechta nusxaga ko'paytirmang.
