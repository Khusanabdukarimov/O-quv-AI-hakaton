# `plan.json` formati

Barcha yo‘llar `plan.json` turgan papkaga nisbatan.

```json
{
  "title": "Mashina dvigateli qanday ishlaydi",
  "size": [1920, 1080],
  "fps": 25,
  "music": "music/bg.mp3",
  "music_volume": 0.12,
  "line_gap": 0.25,
  "scene_gap": 0.35,
  "crossfade": 0.45,
  "tail": 1.2,
  "scenes": [ { ...sahna... } ]
}
```
Faqat `scenes` majburiy; qolganlari ixtiyoriy (yuqoridagi qiymatlar — standart).

## Sahna (umumiy maydonlar)
| Maydon | Tavsif |
|---|---|
| `image` | **majburiy.** Fon rasmi (16:9, ≥1920×1080). |
| `layout` | `intro` · `title_left` · `title_right` · `cards` · `bullets` · `photo` · `outro` (standart `photo`). |
| `lines` | Diktor gaplari ro‘yxati. Har biri satr yoki obyekt: `{"text": "subtitr", "audio": "vo/01_01.mp3"}`. Audio bo‘lmasa vaqt = 0.9 + 0.062×belgilar soni; aniq vaqt: `"duration": 3.2`. |
| `zoom` | `in` (standart) · `out` · `none` — Ken Burns. |
| `pan` | −0.5…0.5 — sahna davomida gorizontal siljish. |
| `hold` | Sahna oxirida qo‘shimcha soniya (gapsiz pauza). |
| `blur` | `true` — fonni xiralashtirish (matn ko‘p bo‘lsa). |

> TTS uchun boshqa matn kerak bo‘lsa (masalan yil so‘z bilan), gapga `"say"` maydoni qo‘shing va audioni shu matndan yarating; videoda `text` ko‘rinadi.

## Layoutlar
**intro** — chapda katta sarlavha, chap tomon qorong‘ilashadi.
`kicker` (masalan “1 daqiqa”), `title` (`\n` bilan 2 qator), `subtitle`, `tags` (3 ta qisqa so‘z, ko‘k ajratgich bilan).

**title_left / title_right** — yon tomonda katta sarlavha + ko‘k chiziq, ostida izohlar.
`title`, `notes` (0–3 qisqa satr), `notes_follow_lines: true` — izohlar 2-, 3-gap bilan birga chiqadi.

**cards** — xira fon, tepada sarlavha, o‘rtada 2–4 ta raqamli karta (ko‘k kvadrat raqam).
`title`, `items` (har biri 2–5 so‘z), `arrows: true` — kartalar orasida strelka (jarayon bosqichlari uchun),
`number_top: true` — raqam karta tepasida markazda, `cards_follow_lines: true` — har karta mos gap bilan chiqadi.

**bullets** — chapda sarlavha + ko‘k nuqtali ro‘yxat (3–5 band).
`title`, `items`, `align` (`left`), `items_follow_lines: true`.

**photo** — faqat rasm + subtitr (hikoya qismlari uchun).

**outro** — xira fon, “ESDA QOLSIN” xulosasi.
`kicker`, `text` (1 jumla, asosiy xulosa), `footer` (video nomi).

## Misol (qisqa)
```json
{
  "scenes": [
    {"image": "img/01.jpg", "layout": "intro", "kicker": "1 daqiqa",
     "title": "Samarqand\nkecha va bugun", "subtitle": "Savdo va meros Samarqand qiyofasini shakllantirgan",
     "tags": ["Afrosiyob", "Buyuk Ipak yo‘li", "Registon"],
     "lines": [{"text": "Afrosiyob xarobalari Samarqandning qadimiy tarixidan darak beradi.", "audio": "vo/01_01.mp3"}]},
    {"image": "img/02.jpg", "layout": "cards", "title": "Dvigatelning asosiy qismlari",
     "items": ["Porshen yuqoriga-pastga harakat", "Klapanlar kirish-chiqish", "Tirsakli val aylanishga aylantiradi"],
     "cards_follow_lines": true,
     "lines": [{"text": "Porshenlar silindr ichida yuqoriga-pastga harakatlanadi.", "audio": "vo/02_01.mp3"},
               {"text": "Klapanlar havo va yoqilg‘i kirish-chiqishini boshqaradi.", "audio": "vo/02_02.mp3"},
               {"text": "Tirsakli val porshen harakatini aylanishga aylantiradi.", "audio": "vo/02_03.mp3"}]},
    {"image": "img/09.jpg", "layout": "outro", "kicker": "Esda qolsin",
     "text": "To‘rt taktli sikl dvigatelni uzluksiz ishlatadi.", "footer": "Mashina dvigateli qanday ishlaydi", "lines": []}
  ]
}
```
