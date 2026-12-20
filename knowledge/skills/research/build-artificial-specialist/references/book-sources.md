# Books / long PDFs as a PERSON source

Templates (copy, then adjust PDF path/book title): `templates/person/extract_book.py` → `_scripts/`,
`build_book.py` → `3-library/build.py`, `lib_common.py` → `3-library/`, `ask_book.py` → `3-library/ask.py`.
Reference build: `~/Documents/AI-mutaxassislar/doug-lemov/` (734 pp, 229k words, 669 pieces, ~45 min end to end).

## Procedure
1. **Check the text layer first** (pypdf, any venv that has it, e.g. `~/.hermes/cache/scratch/ytenv/bin/python`):
   page count, total words, near-empty pages. Scans → tell the user, don't guess text.
2. **Ask once how to add it** when experts already exist: separate expert for the author (recommended —
   one person = one folder) / into an existing expert's library / both. A book by X is never silently merged
   into Y's persona. A previous answer for another book of the same kind ("alohida mutaxassis") carries over —
   say so in one line instead of re-asking.
2b. **Ask BEFORE step 4 whether a persona is wanted at all**: persona (MAP + REDUCE + tafakkur/uslub/persona,
   ~30–45 min of agents) vs plain Q&A (library + Q&A `CLAUDE.md`, done right after step 3). For data-heavy
   books (meta-analyses, reference works) recommend Q&A — the user rejected persona files for such a book
   mid-REDUCE, wasting the MAP wave. Q&A `CLAUDE.md` shape: top line "Q&A mode (no persona)"; prefix triggers;
   `ask.py "<q in English>" -k 8`; answer briefly in the question's language with page + key numbers;
   attribute other researchers' findings; "not in the book" instead of inventing; note the book's year.
   Reference: `~/Documents/AI-mutaxassislar/john-hattie/CLAUDE.md`.
3. **Items = chapters from the PDF outline** (`reader.outline`, level 0 = Preface/Introduction/Chapter N,
   level 1 = techniques/sections). Skip cover, copyright, acknowledgments, index, license. Write
   `1-raw/file-<slug>.txt` with a header (title, book, PDF pages, sections) then `### <section>` and
   `## [p.N]` markers. Page numbers are PDF page numbers — say so in citations (`TLAC 3.0, PDF p.N`).
   Appendices that are tables (ranked influences, per-study lists) are separate items; give `build.py` a hard
   cut at ~1.5× target words because table rows have no sentence ends. Silence pypdf font warnings
   (`logging.getLogger("pypdf").setLevel(logging.ERROR)`) — they flood the output by 200k+ chars — and fix
   kerning splits like "T eacher" with `re.sub(r"\bT (e[a-z])", r"T\1", text)` before writing.
   For number-heavy books keep a ranked-table card (influence | value | page) and have Q&A answers check it.
4. **Step 2 = monologue**: every line is the author's; no labelling waves, no pilot needed. Embedded classroom
   transcripts and quotes of researchers stay in the text but are exemplars, not the author's opinion —
   state that rule in every MAP task ("Lemov describes teacher X…").
5. **Step 3 pieces**: ~300 words, cut at sentence ends, never across a `###` section; drop the in-chapter
   "Notes" (endnotes) section; embed `"<section>: <text>"` (one vector per piece), BM25 alongside.
   ~230k words ≈ 310k tokens ≈ 5 cents — announce, then build in the background (>10 min possible).
6. **Step 4 MAP**: adapt the 14-section card for books (diagnosis = questions the author tells teachers to ask;
   stories = classrooms/teachers he describes; citations = PDF pages) and add "list the chapter's techniques in
   his words" at the top. Batch chapters by WORDS (~25–40k words per sub-agent, 7 agents for ~230k words),
   tell each to read in chunks with `read_file` offset/limit and to self-check its quotes against the source file.
   MAP can start in parallel with the step-3 build — it reads `1-raw/`, not the library.
7. **REDUCE**: same 4 children as for videos; counts become "seen in N/<chapters>"; the B child may read only
   card sections 4–7, 9, 13 (cards total ~60k words). Keep the book's own contradictions as listed tensions.
8. **Assemble**: `tafakkur.md` gets an extra compact technique index (every named technique, one line + page).
   Spot-check 10–12 random quotes from the final files against `1-raw/` text (not only the layer files).
9. **Citations** in answers: `(TLAC 3.0, PDF p.N — TECHNIQUE N: NAME)`; tell the user pages are PDF pages and
   a piece's page is its start page, so a quote can sit one page later.
