# -*- coding: utf-8 -*-
"""docs/*.md + design-brief.md + CLAUDE.md -> bitta A4 PDF (reportlab).

Ishlatish:
    PY=$(hermes pm environment documents --extra documents --extra documents-pdf | tail -1)
    env -u PYTHONPATH -u VIRTUAL_ENV "$PY" md_docs_to_pdf.py <loyiha_papkasi> "<Sarlavha>"

Tizim python3 da reportlab yo'q — har doim documents env python'i bilan ishga tushiring.
Shriftlar: macOS Arial/Georgia. Arial'da ✓/✕ glifi yo'q, shuning uchun inline() ularni
matnga almashtiradi (aks holda PDF'da bo'sh kvadrat \u0000 chiqadi).
"""
import os, re, sys
from reportlab.lib.pagesizes import A4
from reportlab.platypus import (SimpleDocTemplate, Paragraph, Spacer, PageBreak, Table,
                                TableStyle, ListFlowable, ListItem, Preformatted)
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib import colors
from reportlab.lib.colors import HexColor
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

BASE = os.path.expanduser(sys.argv[1])
TITLE = sys.argv[2] if len(sys.argv) > 2 else os.path.basename(BASE.rstrip("/"))
OUT = os.path.join(BASE, "hujjatlar.pdf")

FD = "/System/Library/Fonts/Supplemental/"
for n, f in (("A", "Arial.ttf"), ("AB", "Arial Bold.ttf"), ("AI", "Arial Italic.ttf"), ("G", "Georgia Bold.ttf")):
    pdfmetrics.registerFont(TTFont(n, FD + f))
pdfmetrics.registerFontFamily("A", normal="A", bold="AB", italic="AI", boldItalic="AB")
PLUM, ROSE, MUTE, PALE, INK = (HexColor("#2B1741"), HexColor("#E11D48"), HexColor("#6E6283"),
                               HexColor("#F3EEF8"), HexColor("#241A4B"))
st = lambda **k: ParagraphStyle("x", **{"fontName": "A", "fontSize": 10.5, "leading": 15, "textColor": INK, **k})
body = st(spaceAfter=5)
h1 = st(fontName="G", fontSize=19, leading=24, textColor=PLUM, spaceBefore=2, spaceAfter=8)
h2 = st(fontName="AB", fontSize=11.5, leading=16, textColor=ROSE, spaceBefore=9, spaceAfter=3)
cell = st(fontSize=9.2, leading=12.4)
cellh = st(fontName="AB", fontSize=9.2, leading=12.4, textColor=colors.white)
mono = ParagraphStyle("m", fontName="Courier", fontSize=8, leading=10, textColor=INK)


def inline(t):
    t = t.replace("\u2713", "Ha").replace("\u2714", "Ha").replace("\u2715", "Yo'q").replace("\u2717", "Yo'q")
    t = t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
    t = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", t)
    t = re.sub(r"`(.+?)`", r"<font name='Courier' size='9'>\1</font>", t)
    return t


def table(rows):
    ncol = len(rows[0]); w = A4[0] - 100
    cw = {2: [w * .33, w * .67], 3: [w * .2, w * .45, w * .35]}.get(ncol, [w * .34] + [w * .22] * (ncol - 1))
    data = [[Paragraph(inline(c), cellh if i == 0 else cell) for c in r] for i, r in enumerate(rows)]
    t = Table(data, colWidths=cw, repeatRows=1)
    t.setStyle(TableStyle([("BACKGROUND", (0, 0), (-1, 0), PLUM),
                           ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, PALE]),
                           ("VALIGN", (0, 0), (-1, -1), "TOP"),
                           ("GRID", (0, 0), (-1, -1), .4, HexColor("#D9CFE6")),
                           ("LEFTPADDING", (0, 0), (-1, -1), 6), ("RIGHTPADDING", (0, 0), (-1, -1), 6),
                           ("TOPPADDING", (0, 0), (-1, -1), 4), ("BOTTOMPADDING", (0, 0), (-1, -1), 4)]))
    return t


def render(md_text):
    out, lines, i = [], md_text.splitlines(), 0
    buf_b, buf_n = [], []

    def flush():
        nonlocal buf_b, buf_n
        if buf_b:
            out.append(ListFlowable([ListItem(Paragraph(inline(x), body), leftIndent=14) for x in buf_b],
                                    bulletType="bullet", start="\u2022", leftIndent=14, bulletFontSize=9))
            out.append(Spacer(1, 4)); buf_b = []
        if buf_n:
            out.append(ListFlowable([ListItem(Paragraph(inline(x), body), leftIndent=16) for x in buf_n],
                                    bulletType="1", leftIndent=16, bulletFontName="AB", bulletFontSize=10))
            out.append(Spacer(1, 4)); buf_n = []

    while i < len(lines):
        ln = lines[i]; s = ln.strip()
        if s.startswith("```"):
            flush(); i += 1; code = []
            while i < len(lines) and not lines[i].strip().startswith("```"):
                code.append(lines[i]); i += 1
            i += 1
            out.append(Preformatted("\n".join(code), mono)); out.append(Spacer(1, 6)); continue
        if s.startswith("|"):
            flush(); rows = []
            while i < len(lines) and lines[i].strip().startswith("|"):
                r = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                if not all(set(c) <= set("-: ") for c in r):
                    rows.append(r)
                i += 1
            out.append(table(rows)); out.append(Spacer(1, 7)); continue
        if s.startswith("# "):
            flush(); out.append(Paragraph(inline(s[2:]), h1)); i += 1; continue
        if s.startswith("## ") or s.startswith("### "):
            flush(); out.append(Paragraph(inline(s.lstrip("# ")), h2)); i += 1; continue
        m = re.match(r"^[-*] (.+)", s)
        if m:
            if buf_n: flush()
            buf_b.append(m.group(1)); i += 1; continue
        m = re.match(r"^(\d+)\. (.+)", s)
        if m:
            if buf_b: flush()
            buf_n.append(m.group(2)); i += 1; continue
        if not s:
            flush(); i += 1; continue
        if ln.startswith("   ") and (buf_b or buf_n):          # ichki qator ro'yxat bandiga qo'shiladi
            (buf_b if buf_b else buf_n)[-1] += "<br/>" + inline(s.lstrip("- ")); i += 1; continue
        flush(); out.append(Paragraph(inline(s), body)); i += 1
    flush()
    return out


def footer(c, d):
    c.saveState(); c.setFont("A", 8.5); c.setFillColor(MUTE)
    c.drawString(50, 28, TITLE); c.drawRightString(A4[0] - 50, 28, str(d.page)); c.restoreState()


def cover(c, d):
    c.saveState(); c.setFillColor(PLUM); c.rect(0, A4[1] - 330, A4[0], 330, fill=1, stroke=0)
    c.setFillColor(HexColor("#F2B84B")); c.circle(A4[0] - 90, A4[1] - 90, 36, fill=1, stroke=0)
    c.setFillColor(ROSE); c.circle(A4[0] - 150, A4[1] - 140, 14, fill=1, stroke=0)
    c.setFillColor(colors.white); c.setFont("G", 34)
    for j, part in enumerate(TITLE.split(" · ")[:2]):
        c.drawString(50, A4[1] - 150 - j * 46, part[:26])
    c.restoreState()


ORDER = ["docs/01-one-pager.md", "docs/02-screen-map.md", "docs/03-user-flow.md", "docs/04-data-model.md",
         "docs/05-roles.md", "docs/06-acceptance.md", "docs/00-bpmn.md", "docs/07-taxminlar.md",
         "design-brief.md", "CLAUDE.md"]

S = [Spacer(1, 330 - 44)]
for path in ORDER:
    full = os.path.join(BASE, path)
    if not os.path.exists(full):
        continue
    txt = open(full, encoding="utf-8").read()
    title = (re.match(r"^# (.+)", txt) or [None, os.path.basename(full)])[1]
    txt = re.sub(r"^# .*\n", "", txt, count=1)
    if len(S) > 1:
        S.append(PageBreak())
    S.append(Paragraph(title, h1)); S += render(txt)

doc = SimpleDocTemplate(OUT, pagesize=A4, leftMargin=50, rightMargin=50, topMargin=48, bottomMargin=48, title=TITLE)
doc.build(S, onFirstPage=lambda c, d: (cover(c, d), footer(c, d)), onLaterPages=footer)
print(OUT, os.path.getsize(OUT))

# tekshiruv: bitta ham notdef (\u0000) bo'lmasin
try:
    from pypdf import PdfReader
    r = PdfReader(OUT)
    txt = "".join((p.extract_text() or "") for p in r.pages)
    print("pages", len(r.pages), "| notdef", txt.count(chr(0)))
except ImportError:
    pass
