# Filename classifier rules (Mohir's files)

These worked well on his Desktop and Downloads. They left only about 55 unclear PDFs, such as `file (3).pdf` and `Untitled.pdf`, in the catch-all.

## Order of checks (first match wins)
1. **Shaxsiy hujjatlar:** `cv\b|cv[_ .]|rezyume|resume|diplom|obyektivka|obektivka|xazna|uzum|davrmobile|agromobile|orientfin|receipt|chek|perevod|contract|shartnoma|etrf|^uz0|^pp26|bildirgi|health|sertifikat|tolov|ilova|famil|mirzaxmedov|mirzakhmedov|mokhir|moxir|tbc|financial|sponsor|scan|pechat`
2. **Sayohat:** `\btur\b|тур|guangzhou|chendu|чэнду|tbilis|самарканд|ташкент|avatar|аватар|\.gpx`
3. **Ingliz tili:** `ielts|cambridge|writing task|english|grammar`
4. **Tarix (strong terms):** applies only when the name has no pedagogy marker (`pedagog|metod|ўқувчи|o.?quvchi|zamonaviy|ustoz`). The terms are:
   - `tarix|история|тарих|histor|(?<![a-z])ap(?![a-z])|whp|ccwh|jahon|darslik|mavzu|\d+-sinf|sinf|vedemost|vedomost|o.?zbek|to.?garak|(?<![a-z])(leq|saq|dbq)|rubric|asrlar|huquq`
   - Dynasty, place and topic stems: temur, usmon, ottoman, turkiya, islom/islam, arab, xalifa, mo'g'ul/mongol, xorazm, shayboni, somoniy, g'azna, chig'atoy, oltin o'rda, qipchoq, knyaz, slavyan, mayya, afrika, qul/slave, constantin, buddh, confuc, china, europe, karl, buxoro, koreya, napoleon, xristian, amerika, xoqon, renessans, navoiy, ulug'bek, manguberdi, britaniya, angliya, imperator, urush, inqilob, imperiya, industrial, germaniya, rossiya.
5. **Pedagogika:**
   - `test|imtihon|summative|formative|diagnostik|pedagog|metod|ustoz|o.?qituvchi|teach|trening|energ|o.?yin|motiv|learn|lesson|dars|дарс|baholash|assessment|class|tarbiya|фаросат|psix|zamonaviy|zp\b|mahorat|mentor|ta.?lim|seminar|семинар|wiut|malt|kurs|syllabus|reading|biggs|constructive|alignment|kreativ|feedback|ўқувчи|adhd|mayer|makarenko|pisa|pshe|dewey|venn|cw1|cw2|ssl|viva|scaffold|backward|handout|tarqatma|webinar|homework|uy ishi|zakovat|students|davomat|deck_|harvard|zurich`
   - Grade sheets (vedomost) are already caught in step 4 and stay in Tarix, because he is a history teacher.
6. **Biznes va marketing:** `lid|kontakt|marketing|offer|custdev|kontent|blog|sotuvchi|byudjet|elon|naval`
7. **AI va dasturlar:** `claude|gemini|obsidian|hermes|exceedshare|install|zoomus|stt|specialist|\.pkg$|\.dmg$|\.md$|\.html$|\.zip$`
8. **Anything left, by extension:** `.rar/.zip` go to Arxivlar, `.pdf/.epub` to Kitoblar va PDF, everything else to Boshqa hujjatlar.

## Extension routing (applied before the topic checks)
- **Presentations** `.pptx .ppt .key .pps .ppsx .odp` go to `Taqdimotlar/<topic>`. When the topic is unknown or Boshqa, use `Taqdimotlar/Boshqa`.
- **Loose media** `.jpg .jpeg .png .heic .hif .arw .webp .gif .mov .mp4 .jfif` go to `Rasm va video/<source>`. Media inside topic folders stays in place.
- **Audio** `.m4a .mp3 .wav` goes to `<topic>/Audio`, or to `Rasm va video/Audio` when there is no topic.

## Known misfires to fix by hand afterwards
- Bare country names such as `Hindiston.pptx` and `Xitoy tarixi` carry no strong term and can fall into Boshqa. Fix them by adding country stems.
- `NN-dars.pptx` matches pedagogy via `dars`, but in Tarix lesson folders it is usually a history lesson.
