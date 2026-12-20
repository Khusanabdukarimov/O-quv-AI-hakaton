# -*- coding: utf-8 -*-
"""Uzbek Cyrillic -> Latin for .docx paragraphs.

Usage: python cyr2lat.py SRC.docx OUT.json   (python-docx required)
Writes {"cyr": [...], "lat": [...]}, one entry per paragraph.
Loanwords need a manual pass (stsenariy -> ssenariy).
"""
import json, re, sys

MAP = {
    "\u0430": "a", "\u0431": "b", "\u0432": "v", "\u0433": "g", "\u0434": "d", "\u0436": "j", "\u0437": "z",
    "\u0438": "i", "\u0439": "y", "\u043a": "k", "\u043b": "l", "\u043c": "m", "\u043d": "n", "\u043e": "o",
    "\u043f": "p", "\u0440": "r", "\u0441": "s", "\u0442": "t", "\u0443": "u", "\u0444": "f", "\u0445": "x",
    "\u0447": "ch", "\u0448": "sh", "\u044d": "e", "\u044e": "yu", "\u044f": "ya", "\u0451": "yo",
    "\u045e": "o\u02bb", "\u049b": "q", "\u0493": "g\u02bb", "\u04b3": "h", "\u044a": "\u02bc",
    "\u044c": "", "\u044b": "i", "\u0449": "shch",
}
VOW = set("\u0430\u0435\u0451\u0438\u043e\u0443\u044d\u044e\u044f\u045e")
E_CH, TS_CH = "\u0435", "\u0446"
CYR = "\u0410-\u044f\u0401\u0451\u040e\u045e\u049a\u049b\u0492\u0493\u04b2\u04b3"
WORD = re.compile("[%s]+|[^%s]+" % (CYR, CYR))


def conv_word(w):
    out = []
    for i, ch in enumerate(w):
        lo = ch.lower()
        prev = w[i - 1].lower() if i else ""
        if lo == E_CH:
            r = "ye" if (i == 0 or prev in VOW) else "e"
        elif lo == TS_CH:
            r = "ts" if i else "s"
        else:
            r = MAP.get(lo, ch)
        if ch.isupper() and r:
            r = r[0].upper() + r[1:]
        out.append(r)
    res = "".join(out)
    letters = [c for c in w if c.isalpha()]
    if len(letters) > 1 and all(c.isupper() for c in letters):
        res = res.upper()
    return res


def convert(text):
    return "".join(conv_word(p) if re.match("[%s]" % CYR, p) else p for p in WORD.findall(text))


if __name__ == "__main__":
    from docx import Document
    paras = [p.text for p in Document(sys.argv[1]).paragraphs]
    json.dump({"cyr": paras, "lat": [convert(t) for t in paras]},
              open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print(len(paras), "paragraphs converted")
