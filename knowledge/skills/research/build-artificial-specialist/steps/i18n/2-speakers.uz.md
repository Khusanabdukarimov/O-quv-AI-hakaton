5 QADAMDAN 2-QADAM — Kim gapiryapti: har bir qatorni belgilang, hammasini saqlang

Qayerda ishga tushirish kerak: Claude Code’da yoki Claude desktop ilovasining "Code" bo‘limida, oldingi
qadamlardagi XUDDI O‘SHA papkani ochib. Fayllar va terminalga kirish kerak — oddiy claude.ai chatida bu ISHLAMAYDI.

PERSON: <1-qadamdagi ismning o‘zi>

Buni 1-qadamdagi papkada ishga tushiring. Kirish: `1-raw/*.txt`, `1-raw/meta/`, `1-raw/classification.json`.
Natija: `2-speakers/`. `1-raw/` ichidagi hech narsani o‘zgartirmang yoki o‘chirmang.
Men sizga qaysi tilda yozsam, o‘sha tilda javob bering. Xabarlar qisqa va sodda bo‘lsin. Har bir ❓ belgisida to‘xtab,
menga raqamlangan variantlar bilan savol bering (avval tavsiyangiz). Javobimni hech qachon taxmin qilmang, ❓ ni o‘tkazib yubormang.

Bu qadam nima qiladi, sodda qilib aytganda: biz hech narsani kesib TASHLAMAYMIZ. Faqat kontekstga qarab har bir
qatorni KIM aytganini aniqlaymiz va unga ism biriktiramiz. Keyin PERSON’ning har bir javobi uchun undan oldin
qarshi tomon aynan nima degani yoki so‘raganini saqlaymiz. Shu juftlik — "unga nima deyildi → u qanday javob berdi" —
AI’ga PERSON kabi javob berishni o‘rgatadi. Noto‘g‘ri odamga yozilgan qator noto‘g‘ri mantiqni o‘rgatadi,
shuning uchun PERSON deb belgilangan qatorlarga ayniqsa ehtiyot bo‘ling.

YouTube subtitrlari haqida bilishingiz kerak bo‘lganlar
- Ularda KIM gapirayotgani hech qachon ko‘rsatilmaydi.
- `>>` bilan boshlangan qator YouTube shu joyda gapiruvchi almashganini aniqlaganini bildiradi — lekin kimligini emas.
  Ko‘p videolarda (odatda eskilarida) `>>` umuman bo‘lmaydi, ko‘pincha tinish belgilari va bosh harflar ham yo‘q.
- Tanib olish xatolari ko‘p uchraydi, ismlar buziladi. Ma’nosiga qarab o‘qing. So‘zlarni hech qachon "tuzatmang" yoki o‘ylab topmang.
- Ko‘p videolar TIZER bilan boshlanadi: haqiqiy boshlanishdan (odatda salomlashuvdan) oldin videoning keyingi
  qismidan olingan 20–90 soniyalik iqtiboslar. Bu qatorlar ikki marta eshitiladi.

1-BOSQICH — Qamrov
1. `classification.json` asosida jadval ko‘rsating: format · materiallar · soatlar · nechtasida `>>` belgisi bor.
   - Monolog turidagi materiallarda (solo_talk, speech, post, article, book) har bir qator PERSON’ga tegishli —
     belgilash shart emas, ularni shunchaki PERSON deb belgilang. Boshqalarning repost/iqtiboslarini OTHER deb belgilang.
   - Dialog turidagi materiallarni (interviews, razbor, panels, pitches, Q&A, vlogs) belgilash kerak.
   ❓ Qaysi materiallar portretga kirsin? (bir nechtasini tanlash mumkin; "hammasi" ham variant)

2-BOSQICH — Raqamlangan qatorlarni tayyorlang (kichik skript yozing, masalan `_scripts/make_label_input.py`)
Har bir dialog materiali uchun `_work/label/in/<id>.txt` va `_work/label/in/<id>.lines.json` yozing:
- .txt faylining boshida: material tasnifi (format, PERSON’ning roli, rollari bilan odamlar, speaker_setup —
  "1-qadamdan olingan, xato bo‘lishi mumkin") va to‘liq metama’lumot bosh qismi (sarlavha, tavsif, boblar).
- Keyin transkriptni `L0001 [mm:ss] matn` ko‘rinishida raqamlangan qatorlarga ajrating. HAR BIR `>>` da (`>>` ni
  qator boshida saqlang) va gap tugaganida yangi qator boshlang, shunda gapiruvchi almashuvi qator o‘rtasida qolmaydi.
- Tinish belgilarisiz eski subtitrlarda: ~1,5 soniya yoki undan uzun har bir pauzada va kamida har
  ~12 soniyada yangi qator boshlang — gapiruvchilar odatda pauzada almashadi. Hech bir qator ~40 soniyadan oshmasin.
- Bob sarlavhalarini `## CHAPTER [mm:ss] title` ko‘rinishida yozing — ular nutq emas va belgi olmaydi.

3-BOSQICH — Belgilovchi uchun ko‘rsatmalar (`_work/label/INSTRUCTIONS.md` ga BIR MARTA yozing, har bir subagent o‘qiydi)
Quyidagilarni kiriting:
- PERSON kimligi (tavsiflardan: nima ish qiladi, kompaniyalari, kanaldagi odatiy roli).
- Faqat matndan kim gapirayotganini aniqlash: shouni kim ochadi va yopadi; mehmonni kim tanishtiradi; kim so‘raydi,
  kim javob beradi; kim e’tiroz bildirib, qo‘shimcha savol beradi; kim o‘z biznesi haqida birinchi shaxsda
  ("mening kompaniyamda…") hikoya qiladi — bu hikoyalarni tavsifda har bir inson haqida yozilgan ma’lumot bilan solishtiring;
  murojaat shakllari ("<ism>, ayting…" degani KEYINGI qator ehtimol <ism> ga tegishli); grammatik jins;
  kim kimga javob qaytaryapti. Pitch/panel shoularida investorlarni ism, kompaniya va pozitsiyalari bo‘yicha ajrating; qaysi
  biri ekanini aniqlay olmasangiz, taxmin qilish o‘rniga `unknown_investor` dan foydalaning. Dalillar u kishini ko‘rsatsagina qatorni PERSON deb belgilang.
- Tasnif xato bo‘lishi mumkin: transkript buning aksini aniq ko‘rsatsa, transkriptga ishoning va
  buni `notes` da yozing.
- Natija: har bir material uchun BITTA JSON fayl, ichida boshqa hech narsa bo‘lmasin:
  ```
  {
    "id": "…",
    "people": [
      {"key": "person", "name": "<PERSON>", "role": "host"},
      {"key": "p1", "name": "Guest name", "role": "guest", "about": "one line"},
      {"key": "unknown", "name": "Unknown", "role": "other", "about": ""}
    ],
    "teaser": {"from": "L0001", "to": "L0004"},
    "runs": [["L0001","L0002","p1"], ["L0003","L0003","person"], ["L0004","L0011","p1"]],
    "splits": [{"line": "L0012", "parts": [["person", ""], ["p1", "first 3-8 words of p1 exactly"]]}],
    "uncertain": [["L0040","L0043"]],
    "notes": "anything the next reader must know"
  }
  ```
  Qoidalar: `runs` HAR BIR qatorni aynan bir marta, tartib bilan, bo‘shliq va ustma-ustliksiz qamrab oladi (yonma-yon kelgan
  bir xil gapiruvchilarni birlashtiring). `splits` = ikki yoki undan ko‘p odam gapiradigan qator: birinchi qismning iborasi "",
  keyingi har bir qism esa o‘sha gapiruvchi boshlagan joydagi dastlabki 3–8 so‘zni O‘ZGARTIRMAY ko‘rsatadi; qatorning o‘zi ham
  run ichida (birinchi qism gapiruvchisi bilan) turadi. Kalitlar: `person`, `p1`, `p2`… (ro‘yxatdan, yangi topilgan
  odamlar bilan), `unknown`, `unknown_investor`, `audience` — ishlatilgan har bir kalit `people` ichida bo‘lishi kerak.
  `uncertain` = ishonch ~80% dan past bo‘lgan oraliqlar. Tizer bo‘lmasa, `teaser` = null.
- Tugatishdan oldin: butun transkriptni boshidan oxirigacha o‘qing (uzun bo‘lsa qismlarga bo‘lib — hech qachon ko‘z yugurtirib chiqmang),
  runs L0001 dan oxirgi qatorgacha uzluksizligini va har bir kalit mavjudligini tekshiring, xato bo‘lsa tuzating. Yakuniy javob ko‘pi bilan 6
  qator: id, PERSON deb belgilangan qatorlar ulushi, noaniq qatorlar soni, eng qiyin joylar.

4-BOSQICH — Yig‘ish (kichik skript yozing, masalan `_scripts/assemble_speakers.py`)
U har bir belgilovchining JSON faylini raqamlangan qatorlar bilan birlashtiradi. Hech narsa olib tashlanmaydi yoki qisqartirilmaydi. Avval
TEKSHIRADI: bo‘shliq/ustma-ustlik yo‘qligi, barcha kalitlar ma’lumligi, split iboralari topilgani (split iborasi topilmasa →
qatorni butun qoldiring va uncertain deb belgilang). Noto‘g‘ri fayl → xabar bering va shu material belgilovchisini qayta ishga tushiring.
Har bir material uchun quyidagilarni yozadi:
- `2-speakers/<id>.md` — to‘liq transkript, har bir replika gapiruvchi ismi va bosiladigan taymkod bilan
  (`…watch?v=ID&t=SECONDS`), boblar sarlavha sifatida, tizer "tizer — quyida yana eshitiladi" deb belgilangan,
  noaniq replikalarda "(?)". Yuqorida odamlar va rollar jadvali.
- `2-speakers/<id>.exchanges.jsonl` (+ o‘qishga qulay `.exchanges.md`) — PERSON’ning har bir replikasi uchun bitta birlik:
  `{id, title, date, format, series, chapter, teaser, context: [PERSON’ning oldingi replikasidan beri
  boshqalar aytgan HAMMA NARSA — gapiruvchi, rol, vaqt, to‘liq matn, uncertain], person: {time, full text,
  uncertain}, link}`. To‘liq matn, qisqartirishsiz.
  Monolog materiallar: har bir paragraf/bob/post uchun bo‘sh `context` bilan bitta birlik.
- `2-speakers/_report.md` — har bir material bo‘yicha: format, qatorlar, replikalar, PERSON so‘zlarining ulushi,
  exchanges soni, % uncertain, splits (topilmagan), sarlavha.

5-BOSQICH — 2–3 ta materialda pilot sinov (majburiy)
Bittasini `>>` belgisi BILAN, bittasini bu belgisiz va (bo‘lsa) ko‘p ovozli bittasini (panel yoki pitch
shou) tanlang. Ularda belgilovchini ishga tushiring (subagentlar parallel), yig‘ing va har biri uchun menga quyidagilarni ko‘rsating: ~20 ta belgilangan
replika, 3 ta exchange, PERSON ulushi, % uncertain va belgilovchi izohlari.
❓ Pilot to‘g‘rimi? — ha, hammasini ishga tushiring / shu qoidalarni tuzating: … (men INSTRUCTIONS.md ni yangilayman va pilotni takrorlayman)

6-BOSQICH — To‘liq ishga tushirish
Subagentlar parallel to‘lqinlarda ishlaydi (har agentga bitta material, bir vaqtda 6 tagacha; qobiliyatli o‘rta darajadagi model — bu
mulohaza talab qiladigan ish). Subagentlarsiz materiallarni bittadan bajaring. Har biri `_work/label/out/<id>.json` faylini yozadi;
allaqachon fayli bor materiallar o‘tkazib yuboriladi, shuning uchun to‘xtab qolgan ishni shunchaki qayta boshlash mumkin. Har bir to‘lqindan keyin yig‘ing.

7-BOSQICH — O‘zingiz tekshiring (subagent hisobotlariga ishonib qolmang — fayllarni oching)
`_report.md` dan quyidagilarni belgilang: noto‘g‘ri fayllar; dialogda PERSON ulushi ~10% dan past yoki ~90% dan yuqori (rollar
almashib ketganining belgisi); uncertain ~20% dan yuqori; PERSON qatnashmagan materiallar. Belgilanganlarini
nima noto‘g‘ri ko‘ringani haqida izoh bilan bir marta qayta ishga tushiring. 3 ta tasodifiy `.exchanges.md` faylini ochib, bir nechta exchange’ni
o‘qing va kontekst haqiqatan PERSON javobiga olib kelishini tasdiqlang.

Oxirida quyidagilarni yozing: nechta material belgilandi, nechta exchange yig‘ildi, qaysi materiallar belgilandi va
"Keyingi qadam: shu papkada 3-qadam promptini joylang."
