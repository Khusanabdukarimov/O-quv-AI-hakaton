# Context-filter base ("O'zbek filtri"): a RAG that judges foreign material

Use when the user wants a base that does NOT answer questions about a person but **filters foreign
material** (articles, methods) against local values and conditions. Folder: `~/Documents/AI-mutaxassislar/uzbek-filtr/`.
The build is source curation first, ingest second; the user and the agent assemble the list together.

## Design (agreed shape)
- Verdict per method: ✅ mos / 🔧 moslashtirib mos / ❌ mos emas, with a verbatim quote + URL from the base and, for 🔧, an adapted version. Never invent a verdict: if no source covers it, say "bazada yo'q, Mohir hal qilsin". The base is not a fatwa; on disputed religious points say "bazada ixtilof bor".
- Layers are tagged per piece: qadriyat (values), sharoit (conditions/regulation), tarix (history/Turkic tradition), amaliy (user's own practice). Conditions and history are never mixed with values in one verdict. History verdicts say "an'anada o'xshash holat bor" with a source, not mos/mos emas.
- Filters (axes): value, class size (user range 20–40, not a fixed 40), resources, regulation (DTS, curriculum, assessment, attestation), lesson time (40 min), teacher role/culture, parents/society, age/psychology, evidence level (link to Hattie base), adaptability.
- Two profiles judged separately: davlat maktab vs xususiy maktab (user asked for both; do the checking yourself, do not ask him for the numbers).
- Trigger: user pastes link/text and writes «Filtr: …».
- Unverified assumptions (e.g. private-school class size) are stored with an "unverified" flag until a source is found.

## Source curation procedure
1. Offer sources by layer in a table (source, link, status). Mark every link "topildi" (found by search) vs read; never call a source verified before opening it.
2. Save lists to `<folder>/manbalar*.md` (one per layer: general, qadriyat, tarix) so the user can edit them; reply in chat with a short grouped summary + ≤3 numbered questions. "Hamma manbani ro'yxat qil" = the full layered list in the file, grouped summary in chat.
3. Official-condition sources: lex.uz (qonun O'RQ-637, VMQ-140 nizom, VMQ-187 DTS, VMQ-403 nodavlat xizmatlari, VMQ-130 attestatsiya), api-portal.gov.uz (tayanch o'quv reja), stat.uz, xalqtaliminfo.uz (vazirlik buyruqlari), OECD TALIS/PISA country notes, World Bank, UNICEF, UN CCA.
4. Religious sources: do not claim a book is "approved by the Muslim Board" without proof. Since 2022 dinshunoslik ekspertizasi is done by the Din ishlari bo'yicha qo'mita (VMQ-180); record per book: publisher, ISBN, imprint note. Check route: Din.uz bot. Shayx Muhammad Sodiq Muhammad Yusuf catalog: uz.wikipedia list «…kitoblari ro'yxati», hilolnashr.uz/shayx-kitoblari-uz, asarlar.uz, zakm.uz PDFs. Aqida titles first, then oila/odob titles, huge series (Tafsiri Hilol, Hadis va hayot) last. Most of his books have no open text PDF (mutolaa/hilolnashr are app/shop) — ask the user for the PDFs instead of searching repeatedly.
5. Uzbekchilik and history: literary classics (O'tkan kunlar, Otamdan qolgan dalalar, ...) via ziyouz.com / kutubxonachi.uz / akbt.urspi.uz; Turkic and Uzbek history via zenodo/namdu.uz/bilimmarkazi.uz PDFs. Controversial authors (e.g. Gumilev) get a "munozarali" tag; Soviet-era editions a separate tag.
6. Copyright: books stay in the user's private base, never redistributed.

## Time-boxed collection ("N daqiqam bor, eng muhimlarini ol")
1. Give a time estimate table first when asked (collect 40–60 min, quality check 15–20, value books 30–60, embed 15–25, CLAUDE.md + tests 20–30; huge series +1–1.5 h). Say it is an estimate.
2. When time is short, pick ~15 core items (laws/DTS/stat/TALIS/UNICEF + 2–3 value books + 4–5 history texts) and download them in ONE parallel call (curl, 8 threads, browser UA, `-k`, max-time 150) into `<folder>/1-raw/` with layer-prefixed names (`B1-…`, `C5-…`, `A-…`, `T-…`).
3. Triage with `~/Documents/AI-mutaxassislar/.venv/bin/python` + pypdf: chars/page on 3 pages (0 = scan → OCR later). Recipes that worked:
   - 403 from plain curl (OECD pages): `curl_cffi` `impersonate="chrome"`.
   - archive.org books: `https://archive.org/download/<id>/<file>_djvu.txt` gives the OCR text directly; list files via `https://archive.org/metadata/<id>`.
   - Encrypted PDF ("cryptography>=3.1 is required for AES"): `pip install cryptography` into that venv, then `PdfReader(p).decrypt('')`.
   - A host that resets the connection: record it as pending, don't loop on it.
4. Write `<folder>/BUGUN-yigilgan.md`: table of what is in (file, layer, pages, ✅) + "not included and why" + next steps. Report in chat by layer, then the gaps, then ask whether to build now.

## Storage destination
Ask early where the base must live (local `3-library/store`, a Railway Postgres, a private GitHub repo) — the user may switch targets mid-run. Never take a DB URL or token in chat: Desktop txt file or `gh auth login` in the browser. GitHub: private repo only (copyrighted books); push raw files + lists; embedding vectors (3072-dim JSON) can exceed GitHub's 100 MB file limit, so the search index lives in the DB/local store.

## Build
Then follow ARCHIVE or the many-books recipe (stdlib `build.py` + BM25 + OpenRouter embeddings; copy `pedagogik-kitoblar/3-library/build.py` and replace `BOOKS`) with a `layer` field on each piece, and write CLAUDE.md = AGENTS.md with the «Filtr:» trigger; update the memory line of ready experts.
