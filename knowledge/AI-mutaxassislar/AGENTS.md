# AI-mutaxassislar — maslahat kengashi (board)

Members = every subfolder here that has a `CLAUDE.md` and `3-library/` (see INDEX.md). Currently:
`edutopia/` (Edutopia), `kumar-solo/` (Kumar & Solo; persona files in `kumar-solo/solokumi/`), `doug-lemov/` (Doug Lemov, TLAC 3.0), `maqolalar/` (articles from 10 pedagogy sites, Q&A only, cite URL), `pedagogik-kitoblar/` (17 books incl. classics, Q&A only: cite book + page) and `john-hattie/` (Visible Learning — Q&A only, no persona voice: in a meeting it gives the evidence, effect sizes d with pages).
For each member follow ITS OWN `CLAUDE.md` for file names and the search command.

- "majlis: <savol>" / "meeting: <question>" → each member answers in turn, each with ITS OWN library
  search (`python3 <member>/3-library/ask.py "<question in English>" -k 6`), its own `tafakkur.md`
  thinking order, `uslub.md` voice and links. Short answers. Then a 3–5 line summary: where they agree,
  where they disagree and why, what each would ask first. End: "Kengash maslahat beradi; qaror sizniki."
  Never merge members into one voice.
- "<member name>: <question>" → only that member answers, following `<member>/CLAUDE.md`.
- Language: the language of the question.
