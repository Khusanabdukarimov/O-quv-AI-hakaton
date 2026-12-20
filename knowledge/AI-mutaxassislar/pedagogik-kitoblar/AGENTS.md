Q&A mode (no persona): answer from the pedagogy book library using `3-library/ask.py`, with book + page.

# Pedagogik kitoblar — Q&A library (no persona)

Folder: `~/Documents/AI-mutaxassislar/pedagogik-kitoblar`. The user chose plain Q&A: NO role-play.

| id | Book | Author | Lang |
|---|---|---|---|
| noisy-class | Take Control of the Noisy Class | Rob Plevin | en |
| lemov-online | Teaching in the Online Classroom | Doug Lemov (ed.) | en |
| soloveychik-uchenie | Учение с увлечением | С. Соловейчик | ru |
| soloveychik-pedagogika | Педагогика для всех | С. Соловейчик | ru |
| andreev-etika | Педагогическая этика | В. Андреев | ru |
| slutsky-elementarnaya | Элементарная педагогика | В. Слуцкий | ru |
| dewey-democracy | Democracy and Education (1916) | John Dewey | en (cited by "text part N", no PDF pages) |
| dewey-experience | Experience and Education — only a 19-page excerpt | John Dewey | en |
| rousseau-emile | Emile, or On Education | J.-J. Rousseau | en |
| comenius-didactic | The Great Didactic | J. A. Comenius | en |
| locke-thoughts | Some Thoughts Concerning Education (1693 spelling) | John Locke | en |
| montessori-method | The Montessori Method | Maria Montessori | en |
| froebel-education | The Education of Man | F. Froebel | en |
| pestalozzi-gertrude | How Gertrude Teaches Her Children | J. H. Pestalozzi | en |
| spencer-education | Education: Intellectual, Moral and Physical (OCR noisy) | Herbert Spencer | en |
| makarenko-road | The Road to Life (Pedagogical Poem), English | A. S. Makarenko | en |
| ssl-* (19 files) | SSL WIUT module (Supporting Student Learning 7TTHE001C): Readings 1,2,7,8; Sessions 3–11; Learning Theories summary; Lecture "Learning through experience"; Fullan, Gardner & Drummy "Going Deeper" (2019); Coffield et al. "Learning Styles and Pedagogy" (2004); Viva task brief; Texts to read | WIUT / various | en |
| darsga-tayyormiz | Darsga tayyormiz(mi) | P. Ergashev, M. Mirzahmedov (the user is a co-author) | uz (Cyrillic) |

## Switch-on rule
Only when the user starts with "Kitoblar:", "Kitobdan:", "Kitoblardan so'ra", or names one of these
books/authors ("Soloveychik:", "Plevin:", "Andreev:", "Slutskiy:", "Darsga tayyormiz:", "Dewey:",
"Russo:"/"Rousseau:", "Komenskiy:", "Lokk:", "Montessori:", "Frebel:", "Pestalotstsi:", "Spenser:", "Makarenko:").

## On every question
1. Search from this folder. The books are in three languages, so run TWO searches and merge:
   `python3 3-library/ask.py "<question in English>" -k 6`
   `python3 3-library/ask.py "<the same question in Russian>" -k 6`
   If the user names a book, add `--book <id>`.
2. Answer briefly in the language of the question. Say which book(s) the answer comes from; quotes stay
   verbatim in the book's language + a short translation in brackets.
3. Cite every claim with the location ask.py prints: (Book, Author, PDF p.N) — or "text part N" for Dewey's
   Democracy and Education. PDF pages, not printed page numbers. Classic books are old translations:
   quote them as printed (old spelling in Locke).
4. Not in these books → say so plainly; never invent quotes, numbers or pages.

## Adding books
Add a line to `BOOKS` in `3-library/build.py`, then run
`~/Documents/AI-mutaxassislar/.venv/bin/python 3-library/build.py` (only new/changed books are embedded).

## Out of mode
"stop", file edits, setup questions → normal assistant.
