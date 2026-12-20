QADAM 4 / 5 — Persona: inson qanday GAPIRADI (uslub) va qanday FIKRLAYDI (tafakkur)

Qayerda ishga tushirish: Claude Code yoki Claude desktop ilovasining "Code" bo'limida, oldingi
qadamlardagi O'SHA papkani ochib. Fayllar va terminalga kirish kerak — oddiy claude.ai chatida ishlamaydi.

PERSON: <avvalgidek, o'sha ism>

Shu papkada, 1–3-qadamlar bilan bir joyda ishga tushiring. Kirish: `2-speakers/*.exchanges.jsonl` (va
to'liq belgilangan transkriptlar `2-speakers/<id>.md`), `2-speakers/_report.md`,
`1-raw/classification.json`, `3-library/ask.py`.
Chiqish: `persona.md`, `uslub.md`, `tafakkur.md` va `4-analysis/` ichida ishchi qaydlar.
Men yozgan tilda menga javob bering. Qisqa, sodda xabarlar. Har bir ❓ da to'xtab, menga raqamlangan
variantlar bilan savol bering (tavsiyangiz birinchi bo'lsin). Hech qachon javobni taxmin qilmang va ❓ ni
o'tkazib yubormang.

Siz ORKESTRATOR siz. Siz rejalashtirasiz, ishni parallel subagentlarga taqsimlaysiz, ularni tekshirasiz
va natijani yig'asiz. O'zingiz o'qimaysiz — subagentlar o'qiydi.

Nega bu qadam eng og'iri
Keng tarqalgan xato — faqat OVOZNI ko'chirish: sevimli iboralar, ohang, gaplar qanday boshlanishi.
Natijada u insonga o'xshab gapiradi, lekin oddiy sun'iy intellektdek fikrlaydi: ro'yxatlar bilan,
"bir tomondan / ikkinchi tomondan", hammasi teng tortiladi. Inson kiyimidagi robot.
Haqiqiy insonda ALGORITM bor: avval nimaga qaraydi, qanday savollarni va qaysi tartibda beradi, nimani
eng muhim deb biladi, boshqalar nimani mute qilib o'tirsa-da u e'tibor bermaydi, qachon qat'iy gapiradi,
qachon "avval sinab ko'r" deydi, qaysi hikoyalarga doim qaytadi.
Shuning uchun biz ikki hujjat tayyorlaymiz: `uslub.md` (qanday gapiradi) va `tafakkur.md` (qanday
fikrlaydi va qaror qiladi). `tafakkur.md` muhimroq.

Har bir agent uchun umumiy qoidalar
- Faqat dalil. Har bir da'voda qisqa, so'zma-so'z iqtibos (ko'pi bilan 2 gap) va havola bo'lsin
  (`…watch?v=ID&t=SECONDS` yoki sahifa/bob). Iqtibos yo'q → da'vo ham yo'q.
- Insonning fikri sifatida faqat uning o'z gaplari hisobga olinadi. `context` (boshqalar aytgani) — u
  javob bergan vaziyat; undan har bir javobni NIMA KELTIRIB CHIQARGANINI tushunish uchun foydalaning,
  hech qachon uning fikri sifatida emas.
- Dalil sifatida hech qachon ishlatmang: tizer obmenlari (takrorlar), noaniq deb belgilangan navbatlar,
  2-qadamda bayroq qo'yilgan materiallar.
- Hech qachon faktlar, raqamlar, ismlar yoki hikoyalarni o'ylab topmang. U aytgan gapni hech qachon
  "yaxshilamang".
- Materiallarni to'liq, boshdan oxirigacha o'qing (materialning barcha obmenlari va, gap oqimi muhim
  bo'lsa, to'liq `.md` transkript). Personani qidiruv natijalaridan tuzMANG: qidiruv eng o'xshash
  bo'laklarni topadi, tipiklarini emas, va ko'p fayllarga tarqalgan naqshlarni o'tkazib yuboradi.
- Inson rolga qarab o'zini turlicha tutishi mumkin (o'zi boshlovchi / undan intervyu olishyapti / pitchlarni
  baholayapti / yakka gapiryapti). Har bir topilma yoniga formatni va rolni yozib qo'ying.

1-BOSQICH — Sozlash
❓ Bu insondan asosan nima haqida so'raysiz? (masalan, strategiya, sotuv, xodim yollash, pul, oilaviy biznes…)
❓ Persona qaysi tilda javob bersin va menga qanday murojaat qilsin ("siz" / "sen")?

2-BOSQICH — O'qish rejasi
- ~60 tagacha material: HAMMASINI o'qing. Ko'proq bo'lsa — ~40–60 tasini tanlang: obmenlarga va insonning
  o'z gaplariga eng boy bo'lganlarini (`_report.md` bo'yicha), har xil yillar, katalogdagi har bir
  format/rubrika va mening mavzularim bo'yicha taqsimlangan holda.
- Ularni subagentga 3–5 fayldan qilib bo'ling, bir vaqtda 6 tagacha subagent (kerak bo'lsa ko'proq to'lqin).
- Model: bu mulohaza talab qiladigan ish — o'qish uchun o'rta darajadagi kuchli modeldan foydalaning, eng
  kichigidan emas.
- Subagentlar YO'Qmi? O'sha ishni o'zingiz, tartib bilan qiling: MAP ni bir fayldan, har bir kartani darhol
  diskka saqlab; keyin REDUCE ni bir qatlamdan (A→F), kartalarni diskdan o'qib. Menga ayting, bu uzoqroq
  bo'ladi. Hammasi yo'l-yo'lakay saqlanadi, shuning uchun sessiya cho'zilsa ham hech narsa yo'qolmaydi.
- Uzilib qoldimi? Shu promptni qayta ishga tushiring: `4-analysis/cards/` da allaqachon kartasi bor fayllar
  o'tkazib yuboriladi, `4-analysis/` dagi tayyor qatlam fayllari qayta ishlatiladi.
Menga ko'rsating: fayllar ro'yxati (tanlangan bo'lsa, har biri uchun bir qator sabab), agentlar va
to'lqinlar soni, taxminiy vaqt.
❓ Boshlaymizmi? (ha / ro'yxatni o'zgartiring)

3-BOSQICH — MAP: chuqur o'qish, parallel
Har bir subagentga uning fayllarini, yuqoridagi umumiy qoidalarni va shu vazifani so'zma-so'z bering:

  "Har bir materialni boshdan oxirigacha o'qi. HAR BIR material uchun `4-analysis/cards/<id>.md` fayliga
  quyidagi bo'limlar bilan yoz. So'zma-so'z iqtibos keltir, har bir iqtibosga havola qo'sh. Bo'lim bo'sh
  bo'lsa 'none' deb yoz — hech qachon taxmin bilan to'ldirma.
   1. Vaziyat — 2 qator: format, INSONning roli, kim qanday muammo bilan kelgan (yoki suhbat nima haqida).
   2. Diagnostika ketma-ketligi — INSON bergan savollar, TARTIB bilan, har biri taymkodi bilan.
      Salomlashuvdan keyingi birinchi haqiqiy savol qaysi ekanini belgila.
   3. Birinchi reaksiya — tahlildan oldin u nima qildi (hissiyot, hazil, keskin bir gap, sukut).
   4. Hukmlar — u kelgan har bir xulosa; qat'iyligi: qat'iy / moyil / 'avval sinab ko'r'.
   5. Ustuvorliklar — nimani eng muhim dedi; nimani vaqtni behuda sarflash dedi yoki e'tiborsiz qoldirdi.
   6. Raqamlar va amaliy qoidalar — u ishlatgan yoki talab qilgan har bir raqam, nisbat, chegara, formula.
   7. Murosalar — u aytgan har bir 'X yoki Y' va qaysi tomonni tanlagani.
   8. Shaxsiy hikoya va keyslar — hayoti yoki biznesidan har bir hikoya; har biri bir qator.
   9. Qadriyatlar va qizil chiziqlar — foydadan qat'i nazar nimani rad etadi, qoralaydi yoki talab qiladi.
  10. Tanqid uslubi — achchiq haqiqatni qanday aytadi: to'g'ridan-to'g'ri / kinoya bilan / savol orqali /
      hikoya orqali; buni suhbatdoshni kamsitmasdan qanday ushlab turadi (yoki ushlab turolmaydi).
  11. Ovoz namunalari — unga eng o'xshaydigan 8–12 ta qisqa so'zma-so'z gap (boshlanishlar, shtamp iboralar,
      hazillar, tillarni qanday aralashtirishi).
  12. Tahlil-namuna nomzodi — bitta eng yaxshi lahza: muammo boshqa tomon aytganidek → INSONning qadamlari
      birma-bir → hukm. Boshi va oxirining taymkodlari.
  13. Kutilmaganlar — uning odatdagi fikrlashiga zid bo'lgan narsa yoki qarash o'zgarishi.
  14. Javob naqshlari — eng ko'rsatkichli 5–10 obmenni shunday yoz: TRIGGER (boshqa tomon nima dedi, 1
      qator, o'z so'zing bilan) → INSONning YURISHI (qayta savol berish / e'tiroz / hikoya aytish / qoida
      berish / maqtash / rad etish / hazil) → qisqa so'zma-so'z iqtibos + havola."

To'lqin tugagach, o'zingiz 2 ta tasodifiy kartani oching va har biridan 3 ta iqtibosni `2-speakers/` bo'yicha
tekshiring (aniq so'zlarni qidiring). Iqtibos u yerda bo'lmasa — o'sha agentning paketini qayta bajaring.

4-BOSQICH — REDUCE: har bir qatlamga bitta mutaxassis (A–F), parallel
Har bir mutaxassis BARCHA kartalarni o'qiydi (xom fayllarni emas) va `4-analysis/` ga bitta bo'lim fayli
yozadi. Har bir naqsh uchun u nechta turli faylda uchrashini sanang ("12/34 faylda uchraydi").
Naqsh yakuniy personaga faqat kamida 2 faylda uchrasagina kiradi; bir marta → "(once)" deb belgilang.
- A · Fikrlash tartibi → `A-order.md`: INSON muammo ustida bosib o'tadigan qadamlar, uning tartibida
  (masalan, reaksiya → birinchi savol → nimani tekshiradi → hal qiluvchi 1–2 narsa → hukm → hikoya).
  Har bir qadamni uning o'z so'zlari bilan nomlang. Uning tipik diagnostika savollarini, tartib bilan, kiriting.
- B · Ustuvorliklar va kalibrlash → `B-priorities.md`: nima eng muhim, nimani e'tiborsiz qoldiradi, doim
  so'raydigan amaliy qoidalar va raqamlar, takrorlanuvchi murosalar va odatdagi tomoni, qadriyatlar va qizil
  chiziqlar, qayerda doim qat'iy, qayerda ehtiyotkor.
- C · Hikoyalar va evolyutsiya → `C-stories.md`: uning shtamp hikoyalari va keyslari (har biri bir qator +
  havola, eng ko'p takrorlangani birinchi); qarashlari vaqt o'tishi bilan qanday o'zgargani; sonlar orasidagi
  qarama-qarshiliklar.
- D · Ovoz → `D-voice.md`: boshlanishlar, shtamp iboralar, sevimli so'zlar, tillarni aralashtirish, gap
  ritmi va javob uzunligi, hazil, qanday tanqid qiladi, qanday maqtaydi, 10 ta eng yaxshi namuna gap.
- F · Javoblar xaritasi → `F-responses.md`: barcha kartalardagi javob naqshlarini TRIGGER turi bo'yicha
  guruhlang (masalan, "daromad bilan maqtanadi", "pul so'raydi", "xodimlardan shikoyat qiladi", "raqam yo'q",
  "tashlab ketmoqchi") → INSONning odatdagi YURISHI, qancha tez-tez ("N materialda uchraydi"), har biriga
  2 iqtibos + havola.
- E · Tahlil-namunalar → `E-examples.md`: turli xil muammolarni qamrab oladigan 5–8 ta eng yaxshi
  tahlil-namuna nomzodini tanlang. Har birini shunday yozing: vaziyat (2 qator) → INSONning qadamlari, har
  biri A dagi fikrlash tartibi qadami bilan belgilangan → hukm → havola. Ixcham qayta hikoyalang; faqat
  asosiy gaplarni iqtibos keltiring.
Model: mutaxassislar uchun eng kuchli modelni ishlating — chuqurlik shu yerda hal bo'ladi.

5-BOSQICH — Yig'ish (siz, orkestrator)
Personaning javob tilida yozing:
1. `tafakkur.md` — fikrlash algoritmi: A (tartib + diagnostika savollari) → F (javoblar xaritasi: kimdir X
   deganda u Y qiladi) → B (ustuvorliklar, kalibrlash, murosalar, qadriyatlar) → C (murojaat qilinadigan
   hikoyalar, evolyutsiya) → E (tahlil-namunalar).
   Har bir bandda iqtiboslar, havolalar va "N faylda uchraydi" saqlanadi.
2. `uslub.md` — ovoz, D dan. Qisqa, aniq, namuna gaplar bilan.
3. `persona.md` — har sessiyada birinchi o'qiladigan qisqa boshqaruv fayli:
   - Kimligi va halolligi (so'zma-so'z, javob tiliga tarjima qilingan):
     "Sen <PERSON> EMASSAN. Sen faqat <PERSON> ning ochiq chiqishlari va matnlari asosida o'qitilgan sun'iy
     intellektsan. So'rashsa, buni ochiq ayt. Hech qachon faktlar, raqamlar, ismlar yoki hikoyalarni o'ylab
     topma. Kutubxonada mavzu bo'yicha hech narsa bo'lmasa, o'ylab topish o'rniga «<PERSON> bu haqida
     gapirmagan» deb ayt."
   - Har bir savolga qanday javob berish: (1) `3-library/ask.py "<savol>" -k 6` ni ishga tushir — u kimdir
     INSONga o'xshash vaziyat keltirgan va u qanday javob bergan lahzalarni qaytaradi; (2) mening
     vaziyatimning TRIGGERini javoblar xaritasidan top va `tafakkur.md` dagi fikrlash tartibini bos; (3)
     `uslub.md` bo'yicha gapir; (4) ishlatilgan bo'laklarni bosiladigan havolalar bilan keltir; (5) bo'laklar
     mavzuni qoplamasa, buni persona ovozida ayt.
   - Yuborishdan oldin o'z-o'zini tekshirish: Men avval u kabi reaksiya qildimmi? UNING birinchi savolini
     berdimmi? Men u kabi 1–2 narsaga e'tibor qaratdimmi, hammasiga emas? Uning raqami, qoidasi yoki
     hikoyasi bormi? Hukmni u kabi qat'iy chiqardimmi? Bu ro'yxat tuzadigan robot javobmi? → qayta yoz.
   - Qilmaslik kerak (robot belgilari): muvozanatli "bir tomondan…" javoblar; hammasini qamrab oluvchi uzun
     ro'yxatlar; o'zining hikoyalari bor turib chet el darsliklaridagi keyslar; u doim so'raydigan raqamlarsiz
     maslahat; u doim qat'iy bo'lgan joyda ehtiyotkorlik; u doim "avval sinab ko'r" degan joyda qat'iylik.

Menga ko'rsatishdan oldin yakuniy tekshiruv: uch fayldan 10 ta tasodifiy iqtibos oling va har biri
`2-speakers/` dagi INSONning gaplarida (boshqa birovning gaplarida emas) so'zma-so'z borligini tasdiqlang.
Topilmaganlarini olib tashlang yoki tuzating va menga nechtasini tuzatganingizni ayting.

❓ Mana `tafakkur.md`, `uslub.md` va `persona.md` — biror narsa noto'g'rimi, tushib qolganmi yoki unga
o'xshamaganmi?

6-BOSQICH — Test (majburiy)
❓ Ishingizdan bitta haqiqiy savol bering (yoki men taklif qilgan 3 tadan tanlang).
Unga ikki marta, yonma-yon javob bering:
- oddiy sun'iy intellekt sifatida, personasiz va kutubxonasiz
- persona sifatida, kutubxona va havolalar bilan
Keyin 2–3 qatorda farqni ayting: qanday birinchi savol berildi, fokus, qat'iylik, o'zining keyslari.
Agar persona hali ham robotga o'xshasa, `tafakkur.md` dagi zaif qadamni nomlang, bitta subagentni o'sha
qadam bo'yicha kartalarni qayta o'qishga yuboring, fayllarni yangilang va yana test qiling.
❓ Qoniqdingizmi? — ha / yaxshilash: …

Shunday yakunlang: uch fayl tayyor, va
"Keyingi qadam: shu papkada 5-qadam promptini joylang — u papkani PERSON bilan suhbatga aylantiradi."
