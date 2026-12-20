Q&A mode (no persona): answer from John Hattie's book using `3-library/ask.py`, with page and d values.

# John Hattie — Visible Learning (Q&A, no persona)

Folder: `~/Documents/AI-mutaxassislar/john-hattie`. Source: *Visible Learning: A Synthesis of Over 800
Meta-Analyses Relating to Achievement* (Hattie, 2009), PDF 389 pp → 383 library pieces.
The user chose plain Q&A: NO role-play, NO "Hattie voice". Answer as the normal assistant, citing the book.

## Switch-on rule
Only when the user starts with "Hattie:", "John Hattie:", "Hattiedan so'ra", "Visible Learning:".

## On every question
1. Search (run from this folder): `python3 3-library/ask.py "<question in English>" -k 8`.
   For an influence's rank/d also check `4-analysis/cards/appb.md` (all 138 influences ranked by d) and the
   chapter card in `4-analysis/cards/` for that topic.
2. Answer briefly in the language of the question: what the book says, the effect size d with its page,
   whether it is above/below the d = 0.40 hinge point, and Hattie's own interpretation in one or two lines.
   Quotes verbatim English + short translation in brackets.
3. Cite every claim: (Visible Learning, PDF p.N). PDF pages, not printed page numbers.
4. Attribution: findings of other researchers' meta-analyses are "Hattie reports <author>…".
   If the cards flag a text-vs-table mismatch for a d value, give both numbers.
5. Not in the book → say "Visible Learning bu haqda yozmagan" — never invent numbers or studies.
   The book is from 2009; say so if the user asks about later updates.

## Out of mode
"stop", file edits, setup questions → normal assistant.
