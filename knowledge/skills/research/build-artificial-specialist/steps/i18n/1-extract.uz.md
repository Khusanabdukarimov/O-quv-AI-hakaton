5 QADAMDAN 1-QADAM — Boshlang‘ich materiallarni to‘plang

Qayerda ishga tushirish kerak: Claude Code’da yoki Claude desktop ilovasining "Code" bo‘limida,
kompyuteringizdagi bo‘sh papkani ochib. Fayllar va terminalga kirish kerak — oddiy claude.ai chatida bu ISHLAMAYDI.

PERSON:   <kengashingizga qo‘shmoqchi bo‘lgan insonning to‘liq ismi>
SOURCE:   <bitta yoki bir nechta manba, har biri alohida qatorda:
           YouTube kanal / pleylist / video havolasi
           ochiq Telegram kanal (t.me/…)
           sayt yoki blog havolasi
           "shu papkadagi fayllar" (PDF, txt, docx)>
LANGUAGE: <u asosan qaysi tilda gapiradi/yozadi, masalan Uzbek, Russian, English>

Siz dasturlashni bilmaydigan insonga real shaxsning ochiq materiallari asosida AI "kengash a’zosi"ni yaratishda yordam beryapsiz.
Bu 5 qadamdan 1-qadam: materiallarni to‘liq kontekst bilan oddiy matn fayllari ko‘rinishida to‘plang va tasniflang. 2–5-qadamlar keyinroq, alohida promptlarda beriladi.
Men sizga qaysi tilda yozsam, o‘sha tilda javob bering. Xabarlar qisqa va sodda bo‘lsin — jargonsiz.

Qoidalar
- Joriy papkada ishlang. Natija uchun `1-raw/` yarating. Mening fayllarimni hech qachon o‘chirmang yoki ustidan yozmang.
- Kerakli narsalarni o‘zingiz o‘rnating va menga bir qatorda ayting. Mac: `brew` yoki `pip`. Windows: `pip`;
  agar Python o‘zi o‘rnatilmagan bo‘lsa, uni python.org saytidan o‘rnatishni birma-bir tushuntiring.
- Faqat ochiq va allaqachon matn ko‘rinishida mavjud materiallardan foydalaning: YouTube’ning o‘z subtitrlari, ochiq postlar,
  ochiq sahifalar, mening fayllarim. Hech qachon video yoki audio yuklab olmang. Pullik servislar, API kalitlari va loginlar kerak emas.
- Har bir ❓ belgisida to‘xtab, menga raqamlangan variantlar bilan savol bering (avval tavsiyangiz). Javobimni hech qachon taxmin qilmang.
- Agar SOURCES bir nechta bo‘lsa, quyidagi tegishli qismlarni har biri uchun bajaring, so‘ng bitta umumiy tekshiruv (E) va ro‘yxat (F) tuzing.

A) YouTube
1. youtube.com ochilishini curl bilan tekshiring. Ochilmasa, u shu kompyuterda bloklangan bo‘lishi mumkinligini ayting va to‘xtang.
2. Barcha video va pleylistlarni ro‘yxatlang (`yt-dlp --flat-playlist -J <channel>/videos` va `<channel>/playlists`).
   Videolarni ruknlarga ajrating — avval pleylist bo‘yicha, keyin takrorlanuvchi sarlavha andozalari bo‘yicha (masalan, "12-son",
   "| Podcast", Shorts). Jadval ko‘rsating: rukn · videolar soni · jami soat · sanalar.
   ❓ Qaysi ruknlarni olay? (bir nechtasini tanlash mumkin; "hammasi" va "Shorts’dan tashqari hammasi" variantlarini taklif qiling)
3. Har bir tanlangan video uchun yuklab olishdan OLDIN subtitrlarni tekshiring: `yt-dlp --skip-download -J <url>`
   (8 tagacha parallel; yopiq/o‘chirilgan video `null` qaytaradi — uni o‘tkazib yuboring). Muallif yuklagan
   subtitrlarni afzal ko‘ring; bo‘lmasa kodi `-orig` bilan tugaydigan avtomatik trekni (asl gapirilgan til) oling.
   Avtomatik tarjima qilingan treklarni hech qachon ishlatmang.
   Nechta videoda subtitr borligi va nechtasida yo‘qligini ayting. Subtitrsiz videolar o‘tkazib yuboriladi — odatda
   kanal video tilini ko‘rsatmagan bo‘ladi, shuning uchun YouTube subtitr yaratmagan.
4. Faqat subtitrlarni yuklab oling:
   `yt-dlp --skip-download --write-subs --write-auto-subs --sub-langs "<code>-orig,<code>" --sub-format json3 --sleep-subtitles 2 -o "1-raw/captions/%(id)s.%(ext)s" -a ids.txt`
5. Har bir videoning metama’lumotlarini ham (`yt-dlp --skip-download -J`; saqlang: sarlavha, sana, davomiylik, ko‘rishlar,
   tavsif, boblar, teglar, pleylistlar) `1-raw/meta/<video_id>.json` fayliga yozing.
6. Har birini `1-raw/yt-<video_id>.txt` ga aylantiring: boshida TO‘LIQ kontekst — sarlavha, havola, sana, davomiylik,
   pleylistlar, teglar, to‘liq tavsif (unda odatda mehmonlar va ularning tarjimai holi ko‘rsatiladi), boblar
   ro‘yxati — keyin `[mm:ss] matn` qatorlari ko‘rinishidagi transkript. Qator boshidagi `>>` belgilarini SAQLANG —
   ular gapiruvchi almashgan joyni ko‘rsatadi (2-qadamda kerak bo‘ladi). Bob nomlarini `## [mm:ss] …` ko‘rinishida kiriting.
   Hech narsani qisqartirmang yoki olib tashlamang.

B) Ochiq Telegram kanal
1. `https://t.me/s/<channel>` ochiq veb-ko‘rinishini `?before=<post id>` orqali sahifama-sahifa orqaga yurib o‘qing,
   ehtiyotkorlik bilan (sahifalar orasida qisqa tanaffus qiling). Yopiq kanalni o‘qib bo‘lmaydi — menga ayting va uni o‘tkazib yuboring.
2. Har bir post uchun quyidagilarni saqlang: matn, sana, havola (`https://t.me/<channel>/<id>`), ko‘rishlar va u
   boshqa birovdan forward qilinganmi.
   Ko‘rsating: postlar soni, sanalar oralig‘i, nechta forward qilingan, nechta matnsiz (faqat foto/video).
   ❓ Qaysi postlar? — hammasi / faqat oxirgi N yil / faqat ~50 so‘zdan uzun postlar
   ❓ Forward qilingan postlar boshqa odamlarning so‘zlari — ularni o‘tkazib yuboraymi? (tavsiya: o‘tkazib yuborish)
3. Har bir postni `1-raw/tg-<id>.txt` sifatida, bosh qismi (sana, havola, ko‘rishlar) bilan saqlang.
   Faqat foto/video bor, matni yo‘q postlarni o‘tkazib yuboring (rasm o‘qilmaydi).

C) Sayt yoki blog
1. `robots.txt` ni tekshiring va unga rioya qiling. Sahifalarni toping: avval `sitemap.xml`, u bo‘lmasa faqat
   shu sayt ichidagi havolalarni kuzating. Topilgan bo‘limlarni (blog, maqolalar, intervyular, muallif haqida…) sahifalar soni bilan ko‘rsating.
   ❓ Qaysi bo‘limlarda PERSON’ning o‘zi yozgan matnlar bor? (odatda blog/maqolalar, do‘kon yoki kontakt sahifalari emas)
2. Har bir tanlangan sahifadan faqat asosiy matnni qoldiring — menyu, footer, izohlar va reklamalarsiz
   (masalan, `trafilatura` bilan). `1-raw/web-<short-name>.txt` sifatida bosh qismi (sarlavha, havola, ko‘rsatilgan bo‘lsa sana) bilan saqlang.
3. Sekin ishlang (sahifalar orasida qisqa tanaffus qiling). Sayt bloklasa, to‘xtab menga ayting — hech qachon chetlab o‘tishga urinmang.

D) Shu papkadagi fayllar
Har bir PDF / txt / docx faylini `1-raw/file-<name>.txt` ga aylantiring, bosh qismiga (ma’lum bo‘lsa sarlavha, muallif, yil)
va sahifa yoki bob belgilarini qo‘shing. PDF’da matn qatlami bo‘lmasa (skan bo‘lsa), menga ayting — matnni taxmin qilmang.

E) Sifatni tekshiring va har bir manba uchun bittadan jadval ko‘rsating:
- YouTube: qamrov (oxirgi subtitr vaqti ÷ video davomiyligi, odatda ~100%), bir daqiqadagi so‘zlar (100–140 = odatiy
  nutq), matnsiz eng uzun oraliq, `>>` belgilarining soni (qaysi fayllarda yo‘qligini aniq ayting), sarlavhadagi
  ismlar / mavzuga oid so‘zlar matnda uchrashi (matn videoga mosligini tasdiqlaydi)
- Telegram va sayt: materiallar soni, har bir materialdagi so‘zlar, bo‘sh yoki deyarli bo‘sh materiallar, dublikatlar
- Kitoblar: matnli sahifalar ÷ jami sahifalar
G‘alati holatlarni belgilang.

F) `1-raw/sources.md` ni saqlang: #, manba turi, sana, daqiqa / so‘z / sahifa, holat
(ok / no captions / skipped + sababi), sarlavha, havola.

G) Har bir materialni tasniflang (subagentlar parallel ishlasin, har bir agentga ~30 ta material, bir vaqtda 6 tagacha;
   subagentlarsiz paketma-paket ishlang). Har bir agentga har bir material bo‘yicha quyidagilarni bering: sarlavha, sana, uzunlik, `>>` belgilar soni,
   pleylistlar, tavsif, bob sarlavhalari va dastlabki ~200 so‘z. Pleylistlar ishonchsiz — hammasiga qarab qaror qiling.
   Har bir material uchun bitta JSON obyekti:
   - `format`: podcast_interview / razbor (biznes tahlili) / panel_debate / pitch_to_investors /
     person_interviewed / solo_talk / speech / q_and_a / vlog / clip / post / article / book / other
   - `series`: rukn yoki shou nomi yoxud null
   - `person_role`: host / co_host / investor_panel / guest / solo / speaker_on_stage / absent / unclear
   - `people`: PERSON’dan TASHQARI hamma — ism sarlavha/tavsifda qanday bo‘lsa, aynan shunday (ism ko‘rsatilmasa,
     tavsiflovchi belgi, masalan "Founder of pitch #2"), roli, u haqda bir qator va ma’lumot qayerdan olingani
     (title / description / transcript / inferred). Hech qachon ism o‘ylab topmang.
   - `speaker_setup`: ovozlar qanday tashkil qilingani haqida bir qator, masalan "PERSON bitta mehmon bilan intervyu qiladi;
     PERSON savol beradi, mehmon javob beradi" — 2-qadam shunga tayanadi.
   - `confidence`: high / medium / low va ikkilansangiz, qisqa izoh.
   Har bir material aynan bir marta uchrashi kerak — sonini tekshiring. `1-raw/classification.json` (kalit — id)
   va `1-raw/catalog.md` (materiallar format bo‘yicha guruhlangan, soni va soatlari bilan) fayllarini saqlang.
   Katalogni ko‘rsating. ❓ Portretdan biror format yoki series’ni chiqarib tashlaymi? (masalan, vloglar, kliplar, musiqa)

Oxirida 3 qator yozing: nechta fayl tayyor, jami nechta so‘z va
"Keyingi qadam: shu papkada 2-qadam promptini joylang."
