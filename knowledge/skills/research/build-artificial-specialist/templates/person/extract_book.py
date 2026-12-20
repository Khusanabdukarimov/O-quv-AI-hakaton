#!/usr/bin/env python3
"""Step 1 D (book): TLAC 3.0 PDF -> 1-raw/file-<item>.txt per chapter with page + technique markers.
Run with a python that has pypdf (~/.hermes/cache/scratch/ytenv/bin/python)."""
import json, pathlib, re
from pypdf import PdfReader

ROOT = pathlib.Path(__file__).resolve().parent.parent
PDF = pathlib.Path.home() / "Desktop/Pedagogik kitoblar/Педагоглар учун адабиётлар/Teach_Like_a_Champion_3_0_63_Techniques_that_Put_Students_Doug_Lemov.pdf"
BOOK = "Teach Like a Champion 3.0 (Doug Lemov, Jossey-Bass, 2021)"
r = PdfReader(str(PDF))

outline = []
def walk(o, lvl=0):
    for x in o:
        if isinstance(x, list): walk(x, lvl + 1)
        else: outline.append((lvl, str(x.title).strip(), r.get_destination_page_number(x) + 1))
walk(r.outline)

tops = [(t, p) for l, t, p in outline if l == 0]
keep = [i for i, (t, _) in enumerate(tops) if t.startswith(("Preface", "Introduction", "Chapter"))]
items, catalog = [], []
for i in keep:
    title, start = tops[i]
    end = tops[i + 1][1] - 1
    subs = [(t, p) for l, t, p in outline if l == 1 and start <= p <= end]
    slug = ("ch%02d" % int(re.match(r"Chapter (\d+)", title)[1])) if title.startswith("Chapter") else title.split()[0].lower()
    head = [f"TITLE: {title}", f"BOOK: {BOOK}", f"PDF PAGES: {start}-{end}", "AUTHOR: Doug Lemov",
            "SECTIONS:"] + [f"  p.{p} {t}" for t, p in subs] + ["", "TEXT:"]
    body, words = [], 0
    for pg in range(start, end + 1):
        for t, p in subs:
            if p == pg: body.append(f"### {t}")
        txt = (r.pages[pg - 1].extract_text() or "").strip()
        words += len(txt.split())
        body.append(f"## [p.{pg}]")
        body.append(txt)
    (ROOT / "1-raw" / f"file-{slug}.txt").write_text("\n".join(head + body) + "\n", encoding="utf-8")
    techs = [t for t, _ in subs if t.startswith("TECHNIQUE")]
    items.append({"id": slug, "title": title, "pages": [start, end], "words": words, "techniques": techs,
                  "notes_pages": [p for t, p in subs if t == "Notes"]})
    print(f"{slug}: {title} p.{start}-{end}, {words} words, {len(techs)} techniques")

cls = {it["id"]: {"title": it["title"], "date": "2021", "format": "book", "series": BOOK, "person_role": "solo",
                  "people": [], "speaker_setup": "Author writes; embedded classroom transcripts quote other teachers/students (Lemov's selected exemplars)",
                  "confidence": "high", "pages": it["pages"], "techniques": it["techniques"]} for it in items}
(ROOT / "1-raw" / "classification.json").write_text(json.dumps(cls, ensure_ascii=False, indent=1))
md = ["# sources.md", "", "| # | type | pages | words | status | title |", "|---|---|---|---|---|---|"]
for n, it in enumerate(items, 1):
    md.append(f"| {n} | book chapter | {it['pages'][0]}-{it['pages'][1]} | {it['words']} | ok | {it['title']} |")
(ROOT / "1-raw" / "sources.md").write_text("\n".join(md) + "\n")
cat = ["# catalog.md — TLAC 3.0", "", f"## book — {len(items)} items, {sum(i['words'] for i in items)} words", ""]
cat += [f"- {i['title']} ({len(i['techniques'])} techniques, {i['words']} words)" for i in items]
(ROOT / "1-raw" / "catalog.md").write_text("\n".join(cat) + "\n")
print("TOTAL", sum(i["words"] for i in items), "words in", len(items), "items")
