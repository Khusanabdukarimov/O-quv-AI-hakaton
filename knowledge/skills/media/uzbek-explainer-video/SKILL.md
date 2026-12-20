---
name: uzbek-explainer-video
description: Make 1–3 minute Uzbek 16:9 explainer videos with AI images, Uzbek voiceover, title cards, numbered step cards and subtitle pills.
version: 1.0.0
metadata:
  hermes:
    tags: [video, uzbek, explainer, education, ffmpeg, tts, image-generation]
    category: media
    requires_toolsets: [terminal]
---

# O‘zbekcha explainer video (“1 daqiqada tushuntirish” uslubi)

Bu skill bitta mavzu (masalan “Samarqand kecha va bugun”, “Mashina dvigateli qanday ishlaydi”) bo‘yicha
**gorizontal 16:9 (1920×1080, 25 fps)** ma’rifiy video yasaydi:
kinematografik AI rasmlar + o‘zbekcha diktor ovozi + sarlavha kartalari + raqamli kartalar + ro‘yxatlar +
pastda subtitr pufakchasi + oxirida “ESDA QOLSIN” xulosa kartasi.

## When to Use
- Foydalanuvchi “mavzu bo‘yicha video qil”, “explainer”, “1 daqiqalik tushuntirish videosi”, “Samarqand / dvigatel kabi video” desa.
- Ta’limiy, tarixiy, texnik, ilmiy-ommabop mavzular; YouTube, Telegram, Instagram (gorizontal) uchun.
- Vertikal reels kerak bo‘lsa ham shu oqim ishlaydi: `plan.json` da `"size": [1080, 1920]` qo‘ying (joylashuvni qisqaroq matn bilan tekshiring).

## Bu kompyuterda (Mohir, macOS) — tayyor muhit
- Python: `PY=~/.hermes/venvs/explainer/bin/python` (Pillow, edge-tts, fonttools o'rnatilgan).
- ffmpeg: `export PATH="$(ls -d ~/.hermes/tools/ffmpeg-*/ | head -1):$PATH"` — ffprobe YO'Q, build_video.py ffmpeg orqali davomiylikni o'qiydi.
- Shriftlar `assets/fonts/` da (Montserrat Bold/SemiBold, Inter Regular/SemiBold — Google Fonts, OFL).
- Rasm generatori (FAL) yoqilmagan: rasmlarni Wikimedia Commons'dan oling (16:9 ga kesing, ≥1920 px bo'lmasa ham ishlaydi), muallif/litsenziyani tavsifga yozing; yoki foydalanuvchidan rasm so'rang.
- Ovoz: `$PY scripts/make_tts_edge.py plan.json` (uz-UZ-SardorNeural erkak, `--voice uz-UZ-MadinaNeural` ayol).
- Skill ikki nusxada: `~/.hermes/skills/media/` va `~/.hermes/profiles/jigardars/skills/media/` (bot ham video yasaydi).
  Skript/SKILL.md ni tuzatsangiz, ikkinchi nusxaga ham ko'chiring.
- Render: 10 sahna / ~110 s video 1920×1080 da 10 daqiqadan oshishi mumkin — `final.mp4` ni fon jarayonida
  (notify bilan) ishga tushiring, kutish paytida `--stills` kadrlarini tekshiring.

## Procedure

### 0. Muhit (bir marta)
1. `ffmpeg` va `ffprobe` o‘rnatilgan bo‘lsin (`ffmpeg -version`).
2. `pip install pillow` (ovoz uchun bepul variant: `pip install edge-tts`).
3. Shriftlar (tavsiya, aks holda Arial/DejaVu ishlatiladi): Google Fonts’dan **Montserrat** (Bold, SemiBold) va
   **Inter** (Regular, SemiBold) TTF fayllarini yuklab `assets/fonts/` ga qo‘ying. Litsenziya: SIL OFL.

### 1. Ssenariy (diktor matni)
- Davomiylik: 1 daqiqa ≈ 110–130 so‘z; 3 daqiqa ≈ 330–380 so‘z. Har gap 8–16 so‘z, bitta fikr.
- Tuzilma: **savol-hook** → kontekst → 3–5 bo‘lim (har birida 2–4 gap) → xulosa gapi.
- Har bir bo‘lim alohida **sahna** bo‘ladi; har bir gap — alohida subtitr (`lines`).
- Imlo: **o‘zbek lotin alifbosi** — o‘, g‘, sh, ch, ng (turkcha ş, ç, ğ, ı ishlatmang!). Tutuq belgisi: ’.
- Faktlarni tekshiring (yil, ism, raqam). Shubhali bo‘lsa — umumiyroq yozing.
- Batafsil qoidalar va ikkita to‘liq namuna: `references/script-guide.md`, `examples/`.

### 2. Sahna rejasi — `plan.json`
- Format: `references/plan-format.md`. Bo‘sh shablon: `templates/plan.template.json`.
- Har sahnaga bitta **layout** tanlang: `intro`, `title_left`/`title_right`, `cards`, `bullets`, `photo`, `outro`.
- Tavsiya etilgan ketma-ketlik: `intro` → `photo`/`title_*` → `cards` → `photo` → `bullets` → … → `outro`.
  Bir xil layout ketma-ket 2 martadan ko‘p kelmasin.
- Kartalar matni 2–5 so‘z, ro‘yxat bandlari 3–6 so‘z (subtitrdagi gapni takrorlamang — qisqartiring).

### 3. Rasmlar
- Har sahnaga bitta 16:9 rasm (≥1920×1080). Mavjud image-generation vositasi bilan yarating.
- Generator bo'lmasa — Wikimedia Commons (hujjatli ko'rinish):
  1. Har sahna uchun 2–3 so'rov, API: `generator=search`, `gsrsearch="<so'rov> filetype:bitmap"`, `prop=imageinfo`,
     `iiprop=url|mime|size|extmetadata`, `iiurlwidth=1920`; faqat landshaft (`width > 1.1*height`) jpg/png ni oling,
     ketma-ket so'rang (~0.7–1 s pauza, 3 marta qayta urinish) va `meta.json` ga title/litsenziya/muallifni yozing.
  2. Nomzodlarni indeks raqamli contact sheet'ga tering va vision bilan tanlang (nom bo'yicha emas: "caravanserai"
     so'rovi it fotosini, "steel" so'rovi pagodani qaytardi).
  3. Mavzuga eng yaqin: obida/xarita/artefakt/tarixiy miniatyura (masalan Katalan atlasi karvoni); xarita yoki
     yozuvli rasm faqat `blur: true` sahnalarda.
  4. Javobda davri mos kelmaydigan rasmlarni ayting (zamonaviy bozor fotosi, keyingi asr chinnisi).
- AP World mavzusi bo'yicha video: faktlarni CED topic sahifasidagi KC va "illustrative examples" dan oling
  (`ap-unit-guides` matni); o'zbekcha diktor, inglizcha atama kartada qavsda ("Veksel (bill of exchange)");
  oxirgi `bullets` sahnasi "AP uchun esda tuting" (sabab → natija + skill). Inglizcha ovozli variantni taklif qiling.
- Prompt qoidalari `references/image-prompts.md` da: fotorealistik, kinematografik yorug‘lik,
  **rasmda hech qanday yozuv/harf bo‘lmasin**, chap yoki o‘ng tomonda matn uchun “bo‘sh joy” qoldiring.
- Fayllarni `img/01.jpg, img/02.jpg …` qilib saqlang.

### 4. Ovoz (TTS)
- Har bir `lines[]` gapi uchun alohida audio: `vo/01_01.mp3` (sahna_gap).
- Yaxshi sifat: ElevenLabs (o‘zbekcha klon yoki ko‘p tilli ovoz, eleven_v3/v4 model).
- Bepul, avtomatik: `python scripts/make_tts_edge.py plan.json` — har gap uchun `vo/SS_GG.mp3` yaratib, `plan.json` ga yozadi
  (ayol ovoz: `--voice uz-UZ-MadinaNeural`). `say` maydoni bo‘lsa ovoz shundan olinadi.
- Audio yo‘lini `plan.json` dagi gapga `"audio"` sifatida yozing. Audio yo‘q gaplar matn uzunligiga qarab vaqt oladi.
- Ixtiyoriy fon musiqasi: `"music": "music/bg.mp3"` (mualliflik huquqidan xoli), ovoz avtomatik -14 LUFS.

### 5. Tekshiruv kadrlari → render
```bash
python scripts/build_video.py plan.json --stills stills     # har sahnadan PNG — ko‘zdan kechiring
python scripts/build_video.py plan.json -o preview.mp4 --preview   # 960x540 tez variant
python scripts/build_video.py plan.json -o final.mp4        # 1920x1080 yakuniy
```
`--stills` kadrlarini ko‘rib chiqing (vision bilan): matn rasm ustida o‘qilishi, kartalar sig‘ishi,
subtitr 2 qatordan oshmasligi. Muammo bo‘lsa `plan.json` ni tuzating va qayta yig‘ing.

### 6. Topshirish
- `final.mp4` + qisqa tavsif (sarlavha, 3–5 hashtag) + ixtiyoriy muqova (intro sahnasining kadri: `--stills` dagi `scene_01.png`).
- Mohir uchun: to'liq sifatli nusxani `~/Documents/Obsidian/Ilovalar/Videolar/<mavzu>.mp4` ga saqlang va Telegram uchun
  siqilgan nusxa yasang: `ffmpeg -i final.mp4 -c:v libx264 -crf 30 -preset medium -c:a aac -b:a 96k "<mavzu> (Telegram).mp4"`
  (~110 s: 30 MB → 8 MB; katta fayl Telegram'da yetib bormasligi mumkin). Desktop chatda MEDIA: bilan bering; Telegram'ga
  bot orqali bir martalik no-agent cron bilan yuboring (stdout'da `MEDIA:<yo'l>`), keyin `agent.log` da "delivered" ni tekshiring.
- Render qilingan videoni to'liq ko'rmagan bo'lsangiz, buni ayting (stills tekshiruvi ≠ videoni ko'rish).

## Pitfalls
- **Turkcha harflar** (ş, ç, ğ, ı) — o‘zbek lotinida yo‘q. Faqat o‘, g‘, sh, ch.
- Rasm ichida AI chizgan “yozuvlar” — buzuq harflar chiqadi. Promptda “no text, no letters, no watermark”.
- Subtitr juda uzun bo‘lsa 3 qatorga tushadi — gapni ikkiga bo‘ling.
- Kartalar 4 tadan ko‘p bo‘lsa sig‘maydi — 3 ta optimal.
- TTS raqamlarni noto‘g‘ri o‘qishi mumkin: yillarni so‘z bilan yozing (“ming uch yuz yetmishinchi yil”), subtitrda esa raqam qoldiring
  (`"text"` subtitr uchun, `"say"` maydoni TTS uchun alohida matn — `references/plan-format.md`).
- Juda qorong‘i rasmlar ustida oq matn yaxshi, juda yorug‘ (oq osmon) ustida — `"blur": true` yoki boshqa rasm tanlang.
  `blur` yorug‘ gumbaz/osmonni qoraytirmaydi: `bullets`/`title_*` sahnalarida stills'da matn xira bo‘lsa, rasmni
  qorong‘iroq (ichki makon, kechqurun) nomzod bilan almashtiring — bu blurdan ishonchliroq.
- Topic raqamlari va yillar ("2.2", "1200–1450") uchun `say` yozing ("ikki nuqta ikki", "ming ikki yuzinchi ..."),
  aks holda TTS ularni noto‘g‘ri o‘qiydi.

## Verification
- `ffprobe final.mp4` → 1920×1080, h264 + aac, davomiylik ssenariyga mos (±10%).
- `--stills` kadrlarida: har sahna sarlavhasi to‘liq ko‘rinadi, hech narsa ekrandan chiqmaydi, subtitr pufakchasi pastda markazda.
- Ovoz subtitr bilan sinxron (har gap o‘z audiosi bilan bir vaqtda chiqadi).
- Imlo: matnda `ş ç ğ ı` belgilari yo‘qligini tekshiring:
  `python3 -c "import re;print(re.findall('[şçğıŞÇĞİ]',open('plan.json').read()))"` → `[]`
  (macOS `grep` da `-P` yo‘q).
- ffprobe bo‘lmasa davomiylik/format: `ffmpeg -hide_banner -i final.mp4 2>&1 | grep -E "Duration|Stream"`.
