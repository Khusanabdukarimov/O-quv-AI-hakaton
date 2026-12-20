# OquvAI: funksiyalar

Har bir bo'limda: o'qituvchi nima qiladi va tizimda nima sodir bo'ladi. API yo'llari: [API.md](API.md).
"jarayonda" = hozir tugallanmoqda.

## 1. Hamjamiyat

### Fikrlar
- **O'qituvchi:** qisqa fikr yozadi (rasm ixtiyoriy), fan va #teg qo'yadi; boshqalarning fikriga like bosadi va izoh yozadi; lentani "Hammasi" yoki "Obuna bo'lganlarim" bo'yicha, fan va teg bo'yicha filtrlaydi.
- **Tizim:** fikrni saqlaydi, like va izoh sonini hisoblaydi. Faqat muallif (yoki admin) o'chira oladi.

### Shorts
- **O'qituvchi:** vertikal qisqa videolarni pastga suradi; bitta usul, bitta video. Like va izoh qoldiradi.
- **Tizim:** `kind=short` videolar (90 soniyagacha) lentasini beradi; ko'rishlar sonini yuritadi.

### Videolar: bo'limlar va fan bo'yicha toifa
- **O'qituvchi:** to'liq video darslar ro'yxatini ochadi, qidiradi va fan bo'yicha filtrlaydi (chiplar: Hammasi, Matematika, Fizika va h.k.). Videoni ochganda bo'limlar (chapter) ro'yxati chiqadi; bo'limni bossa video o'sha soniyaga o'tadi, har bo'limda asosiy fikrlar yoziladi.
- **Tizim:** har videoda `chapters` (boshlanish soniyasi, nom, fikrlar), `subject`, `grade`, `tags` saqlanadi.
- **Jarayonda:** haqiqiy videolarni import qilish va ularni to'g'ri toifalarga ajratish. Hozir toifa sifatida fan (`subject`) ishlaydi; demo videolarning bir qismida fayl yo'q, poster ko'rinadi.

### Pullik darslar va test to'lov
- **Muallif/admin:** videoga narx qo'yadi (so'mda, `0` = Bepul). Admin panelda ham o'zgartiriladi.
- **O'qituvchi (xaridor):** pullik videoda pleyer o'rniga "Sotib olish" ko'radi. To'lov usulini tanlaydi:
  - **Karta + SMS:** karta raqami va muddatni kiritadi, SMS kodni tasdiqlaydi.
  - **Click / Payme:** QR kod chiqadi; QR ochadigan sahifada to'lov "tasdiqlanadi" (test rejimda simulyatsiya).
- **Tizim:** to'lov holatini tekshirib turadi (har 1,5 soniya), `paid` bo'lsa xarid yoziladi va video ochiladi. To'lov 10 daqiqadan keyin eskiradi.
- **Test rejim, pul yechilmaydi.** Faqat ommaviy test kartalar qabul qilinadi (`backend/docs/api.md` dan):

  | Karta | Muddat | Brend |
  |---|---|---|
  | `8600 1234 5678 9012` | `12/30` | Uzcard |
  | `9860 1234 5678 9015` | `12/30` | Humo |
  | `4111 1111 1111 1111` | `12/30` | Visa |

  Test SMS kodi: `123456` (3 marta xato bo'lsa to'lov `failed`). Boshqa karta: "Test rejimda faqat test kartalar ishlaydi". To'liq karta raqami saqlanmaydi, faqat niqoblangan ko'rinish (`8600 •••• •••• 9012`).
- Muallif o'z videosini sotib ololmaydi; bepul videoga to'lov yo'q; bir videoni ikki marta sotib bo'lmaydi.

### Profil
- **O'qituvchi:** fan, sinflar, hudud, bio, avatar rangi/rasmini tahrirlaydi; boshqalarga obuna bo'ladi; o'z fikr va videolarini ko'radi; parolni o'zgartiradi (Google bilan kirgan bo'lsa parol qo'yadi).

### Chat (Telegram'ga o'xshash)
- **O'qituvchi:** boshqa o'qituvchining profilidan suhbat ochadi, xabar yozadi; "yozmoqda" belgisi, o'qildi belgisi, o'qilmaganlar soni ko'rinadi.
- **Tizim:** xabarlar real vaqtda Server-Sent Events orqali keladi. Faqat suhbat a'zolari o'qiy oladi. Kuzatuv hodisalari xotirada saqlanadi (bitta server jarayoni uchun).

## 2. AI agentlar

Hammasi kirgan foydalanuvchi uchun. AI kaliti ulanmagan bo'lsa ilova xato ko'rsatmaydi: tayyor namunani aniq "Namuna" belgisi bilan chiqaradi (yolg'on AI javobi sifatida emas).

### Maslahatchi (kitoblarga tayangan RAG)
- **O'qituvchi:** AI bo'limida savol yozadi (masalan "Formativ baholashni qanday boshlay?"). Javob ostida manba chiplari chiqadi (kitob nomi, bo'lim, bet); chipni bosib parchani ko'radi.
- **Tizim:** savol bo'yicha jamoaning kutubxonasidan eng mos parchalarni SQLite FTS5 bilan qidiradi (kirill va lotin yozuvi bir-biriga o'giriladi), parchalarni AI'ga beradi va faqat shularga tayanib javob yozdiradi.
- **Kutubxona (ekspert bazasi):** Doug Lemov (*Teach Like a Champion 3.0*), John Hattie (*Visible Learning*), Edutopia (10 video tahlili), 10 pedagogik sayt maqolalari (Edutopia, Cult of Pedagogy, TeachThought, ASCD, Learning Scientists, EEF, EdWeek, Faculty Focus, MERLOT, Vanderbilt) va SSL WIUT moduli xulosalari. Hisobot (`backend/knowledge/EXPERTS-INGEST-REPORT.md`): 1 386 ta manba (kitob, maqola, video), 9 633 bo'lak. Maqolalar taxminan 1 380 ta.
- **36 ta pedagogik kitob:** `knowledge/AI-mutaxassislar/INDEX.md` da tayyor deb yozilgan, lekin kitob matnlari repoga hali yuklanmagan (hisobotda "36 kitob matni repoga push qilinmagan"). **Jarayonda:** to'liq kutubxonani yuklash.
- **Halollik:** kitoblarda javob bo'lmasa, Maslahatchi "Bazadagi kitoblarda bu haqda ma'lumot topilmadi. Umumiy tajribadan: ..." deb aytadi va javobni umumiy tajriba deb belgilaydi. Bunday savol yozib qo'yiladi (admin panelda "javobsiz savollar"), keyin qaysi kitob yetishmasligi ko'rinadi.
- **Xavfsizlik:** tibbiy, huquqiy yoki bola xavfsizligi savolida maktab psixologi yoki ma'muriyatga murojaat qilishni maslahat beradi va kuchliroq modelga o'tadi (agar `OPENROUTER_HARD_MODEL` berilgan bo'lsa).

### Dars rejasi, Test savollari, Sodda tushuntirish
- **O'qituvchi:** AI bo'limida tabni tanlaydi, fan, sinf (1-11) va mavzuni kiritadi, "Yaratish" ni bosadi.
  - **Dars rejasi:** 45 daqiqalik reja (maqsad, materiallar, bosqichlar va daqiqalari, uy vazifasi).
  - **Test savollari:** 5 yoki 10 ta savol, 4 variantli, to'g'ri javob va izoh bilan.
  - **Sodda tushuntirish:** o'quvchiga sodda matn, misol va asosiy fikrlar.
- Natijani "Fikr sifatida ulashish" tugmasi bilan lentaga chiqarish mumkin; avtomatik e'lon qilinmaydi.

### AI video dars
- **O'qituvchi:** Videolar bo'limidan "AI video dars yaratish" ni ochadi; fan, sinf, mavzu va ovozni (**Madina** yoki **Sardor**) tanlaydi.
- **Tizim:** AI sahnalar rejasini yaratadi (sarlavha, ta'rif, asosiy fikrlar, savol beradigan nazorat nuqtasi, xulosa); har sahnani o'zbek neyron ovozi (edge-tts) o'qiydi. Natija ilova ichida o'ynaydigan animatsiyali dars (tayyor mp4 emas). Pleyerda subtitr va tezlik tugmalari bor; ovoz bo'lmasa subtitr bilan, ovozsiz ijro etiladi.
- Dvigatel Data365-Oqish dars-video dvigatelining sahna shartnomasiga asoslangan (kod izohida).

### Video montaj
- **O'qituvchi:** AI bo'limidan "Video montaj" ni ochadi; bir nechta klip yoki rasm yuklaydi, mavzuni yozadi.
- **Tizim:** AI ssenariy yozadi, har sahnaga o'zbekcha ovoz qo'yadi va ffmpeg bilan BITTA mp4 qilib yig'adi. Quvur Data365 Studio'ning video rejissyoridan ko'chirilgan: sahna uzunligi ovozga moslanadi, klip bitta o'lchamga keltiriladi, ovoz balandligi -16 LUFS ga tekislanadi, sarlavha va subtitrlar Go'da chiziladi.
- **Cheklovlar (koddan):** bitta montajda 8 tagacha kadr, umumiy 3 daqiqagacha, kuniga 4 ta video; bir vaqtda bitta montaj ishlaydi. Serverda ffmpeg va edge-tts bo'lmasa `503` qaytadi.

## 3. Admin panel (alohida ilova)

Faqat `admin` roli kiradi. Bo'limlar:
- **Umumiy:** KPI (foydalanuvchilar, faollar, AI so'rovlari, xaridlar, daromad), kunlik grafiklar, voronka, avtomatik tahlil matnlari.
- **Foydalanuvchilar:** qidirish, rolni o'zgartirish (`teacher`, `student`, `admin`), bloklash, yangi foydalanuvchi yaratish, parolni qayta tiklash.
- **Videolar va narxlar:** videolar ro'yxati, narxni o'zgartirish (0 dan 100 000 000 so'mgacha), o'chirish.
- **Xaridlar:** xaridlar va test to'lovlar (holat, usul, summa).
- **AI va bilimlar bazasi:** kitoblar ro'yxati (bo'laklar, betlar, til), bazani serverni to'xtatmay qayta yuklash, javobsiz savollar.
- **Faollik:** jonli hodisalar lentasi (15 soniyada yangilanadi).
- **Demo ma'lumot:** yangi bazada 120 ta sintetik foydalanuvchi va ~60 kunlik faollik qo'shiladi; panelda "Demo ma'lumot" belgisi bor va uni o'chirib qo'yish mumkin.

## 4. Kirish: Google va avtomatik parol

- **Google bilan kirish:** o'qituvchi "Google bilan kirish" ni bosadi; server Google tokenini tekshiradi (auditoriya, emitent, tasdiqlangan email). Email bo'yicha mavjud hisob bog'lanadi, aks holda yangi `teacher` hisobi ochiladi. Google hech kimni admin qilmaydi: admin faqat serverdagi `ADMIN_EMAILS` ro'yxatidagi emaillarga beriladi.
- **Avtomatik parol:** admin yangi foydalanuvchi yaratganda yoki parolni qayta tiklaganda server 10 belgili parol yaratadi va uni faqat shu javobda bir marta ko'rsatadi; bazada faqat xesh saqlanadi.
- Parol bilan kirishda login sifatida username yoki email ishlaydi. Bloklangan foydalanuvchi kira olmaydi.

## 5. Mobil ilova (Expo)

- Ekranlar: Fikrlar, Shorts, Videolar, Profil (pastki tab), video/post/foydalanuvchi sahifalari, kirish, AI (`ai.tsx`: Maslahatchi, Dars rejasi, Test, Tushuntirish) va AI video dars (`ai-video.tsx`).
- Backend manzili `EXPO_PUBLIC_API_URL` bilan beriladi; berilmasa ilova ichki demo ma'lumot bilan ishlaydi.
- Tekshirilmadi: mobilda to'lov, chat va Video montaj ekranlari kodda topilmadi (veb'da bor). Haqiqiy video ijro (`expo-video`) va yuklash ekrani `mobile/README.md` da "keyingi qadamlar" ro'yxatida.
