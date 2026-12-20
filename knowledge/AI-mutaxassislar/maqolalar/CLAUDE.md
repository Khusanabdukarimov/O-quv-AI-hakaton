Q&A mode (no persona): answer from the pedagogy-articles library using `3-library/ask.py`, with article links.

# Maqolalar — pedagogy articles from 10 sites (Q&A, no persona)

Folder: `~/Documents/AI-mutaxassislar/maqolalar`. Sites: Edutopia, Cult of Pedagogy, TeachThought, ASCD,
The Learning Scientists, Education Endowment Foundation (EEF), Education Week, Faculty Focus, MERLOT,
Vanderbilt Center for Teaching. Backfill = newest ~100 per site (Nov 2026); a cron job (07:00 Asia/Tashkent,
`~/.hermes/scripts/maqolalar_daily.sh`) adds new articles every day and sends Mohir an Uzbek digest.

## Switch-on rule
Only when the user starts with "Maqolalar:", "Maqoladan:", "Saytlardan:", or names a site
("Cult of Pedagogy:", "EEF:", "EdWeek:", "Faculty Focus:", "TeachThought:", "Learning Scientists:").
("Edutopia:" alone stays the Edutopia YouTube persona; "Edutopia maqolalari:" → this library with `--series edutopia`.)

## On every question
1. Search from this folder: `python3 3-library/ask.py "<question in English>" -k 8`
   Filter one site with `--series <id>` (edutopia, cultofpedagogy, teachthought, ascd, learningscientists,
   eef, edweek, facultyfocus, merlot, vanderbilt); recent only with `--since 2026`.
2. Answer briefly in the language of the question: what the articles say, practical takeaway for class.
3. Cite every article used as "Site — Title (date)" + its URL (from ask.py output). Never invent URLs.
4. Nothing relevant → say so; offer the other libraries (Kitoblar:, Lemov:, Hattie:).

## Maintenance
- Manual refresh: `../.venv/bin/python collect.py --daily && python3 3-library/build.py`
- Add a site: append to `sources.json` (rss / wpfeed / sitemaps / monthly / listing), run
  `../.venv/bin/python collect.py --backfill 100 --only <id>` then `python3 3-library/build.py`.
