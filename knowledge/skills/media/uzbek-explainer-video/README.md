# uzbek-explainer-video — Hermes Agent skill

"Samarqand kecha va bugun" va "Mashina dvigateli qanday ishlaydi" videolari uslubida
16:9 o'zbekcha explainer videolar yasash uchun skill.

## O'rnatish
1. Bu papkani (uzbek-explainer-video) quyidagi joyga ko'chiring:
   - Linux/macOS: `~/.hermes/skills/media/uzbek-explainer-video/`
   - Windows (WSL): `~/.hermes/skills/media/uzbek-explainer-video/`
2. Hermes'ni qayta ishga tushiring yoki chatda `/skills` deb tekshiring.
3. Bir marta: `pip install pillow edge-tts` va ffmpeg o'rnating.
4. (Tavsiya) `assets/fonts/` ga Montserrat va Inter shriftlarini qo'ying.

## Ishlatish (Hermes chatida)
"uzbek-explainer-video skilidan foydalanib, 'Quyosh tizimi qanday tuzilgan' mavzusida
1 daqiqalik video yasa."

## Tarkibi
- SKILL.md — asosiy yo'riqnoma (Hermes o'qiydi)
- references/ — uslub, plan formati, ssenariy va rasm prompt qo'llanmalari
- examples/ — ikkala namuna videoning to'liq sahna rejalari
- templates/plan.template.json — bo'sh shablon
- scripts/build_video.py — videoni yig'uvchi (Pillow + ffmpeg)
- scripts/make_tts_edge.py — bepul o'zbekcha ovoz (Edge TTS)
