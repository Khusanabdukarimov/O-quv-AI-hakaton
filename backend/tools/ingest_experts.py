#!/usr/bin/env python3
"""Maslahatchi: tahlil qilingan ekspert bazasini (repo ildizidagi knowledge/) bo'laklarga bo'ladi.

Ishlatish (backend/ papkasidan):
    python3 tools/ingest_experts.py                       # ../knowledge -> knowledge/experts.jsonl.gz
    python3 tools/ingest_experts.py --src /yol/knowledge  # boshqa manba papkasi
    python3 tools/ingest_experts.py --plain               # .gz emas, oddiy experts.jsonl

Natija qatori tools/ingest.py bilan bir xil format: {"book","section","page","text","lang","script","src"}
va maqola/video uchun qo'shimcha "url". Server (LoadKnowledge) KNOWLEDGE_DIR dagi chunks.jsonl bilan birga
experts.jsonl(.gz) ni ham yuklaydi, shuning uchun tools/ingest.py ning chunks.jsonl i ustidan yozilmaydi.
Hisobot: knowledge/EXPERTS-INGEST-REPORT.md.

Nima olinadi (sababi _work/knowledge/ANALYSIS.md da):
- AI-mutaxassislar/doug-lemov, john-hattie: 4-analysis/cards/*.md (bob kartalari) + A,B,C,E,F tahlillari.
- AI-mutaxassislar/edutopia: 10 video kartasi (YouTube havolasi bilan) + A,B,C,E,F.
- AI-mutaxassislar/maqolalar: articles.jsonl + articles/<sayt>/<id>.md (sarlavha, sayt, URL bilan).
- SSL-WIUT-summaries/sum_A..F.md (modul xulosalari).
Nima olinmaydi: kumar-solo (IT-biznes/marketing kanali, pedagogika emas), D-voice.md, persona/uslub/tafakkur
(ular faqat uslub ko'rsatmasi, Go kodida qisqa izoh sifatida), uzbek-filtr (rejalar ro'yxati), viva_prep.md
(talabaning shaxsiy imtihon tayyorgarligi), skills/, scripts/, Kontent-zavod/.
Faqat Python standart kutubxonasi.
"""
import argparse
import collections
import datetime
import gzip
import hashlib
import json
import os
import pathlib
import re
import sys

TARGET, HARD_MAX = 1500, 2200

SECRET_RE = re.compile(r"(sk-[A-Za-z0-9_-]{20,}|sk-or-v1-[A-Za-z0-9]{20,}|AIza[0-9A-Za-z_-]{30,}|ghp_[A-Za-z0-9]{30,}"
                       r"|\b\d{8,10}:AA[A-Za-z0-9_-]{30,}|xox[baprs]-[A-Za-z0-9-]{10,})")

PAGE_RE = re.compile(r"\bpp?\.\s?(\d{1,4})(?:\s?[–-]\s?(\d{1,4}))?")


def clean_md(line):
    line = line.replace("**", "").replace("__", "")
    s = line.strip()
    if re.fullmatch(r"\|?\s*:?-{2,}.*", s):  # jadval ajratgichi |---|---|
        return ""
    if s.startswith("|") and s.endswith("|"):
        cells = [c.strip() for c in s.strip("|").split("|")]
        return " · ".join(c for c in cells if c)
    return line.rstrip()


def pages_of(text):
    ps = []
    for a, b in PAGE_RE.findall(text):
        a = int(a)
        ps.append(a)
        if b:
            ps.append(int(b))
    ps = [p for p in ps if 0 < p < 1000]
    if not ps:
        return ""
    lo, hi = min(ps), max(ps)
    return str(lo) if lo == hi else f"{lo}-{hi}"


def pack(lines, target=TARGET):
    """Qatorlarni ~target belgili bo'laklarga yig'adi (qator chegarasida)."""
    out, cur, n = [], [], 0
    for l in lines:
        if not l.strip():
            if cur and cur[-1] != "":
                cur.append("")
            continue
        while len(l) > HARD_MAX:  # juda uzun qator: gap chegarasida bo'linadi
            cut = l.rfind(". ", 0, TARGET)
            cut = cut + 1 if cut > TARGET // 3 else TARGET
            if cur:
                out.append("\n".join(cur).strip())
                cur, n = [], 0
            out.append(l[:cut].strip())
            l = l[cut:].strip()
        if n + len(l) > target and n > target // 3:
            out.append("\n".join(cur).strip())
            cur, n = [], 0
        cur.append(l)
        n += len(l) + 1
    if cur:
        t = "\n".join(cur).strip()
        if t:
            # oxirgi juda kichik qoldiq oldingisiga qo'shiladi
            if out and len(t) < 300 and len(out[-1]) + len(t) < HARD_MAX:
                out[-1] = out[-1] + "\n" + t
            else:
                out.append(t)
    return [o for o in out if len(o) >= 80]


def md_sections(text, levels=("## ",)):
    """Markdown faylni sarlavhalar bo'yicha bo'ladi: [(sarlavha, [qatorlar])]. Birinchi '# ' — fayl sarlavhasi."""
    title, secs, cur, head = "", [], [], ""
    for raw in text.splitlines():
        if raw.startswith("# ") and not title:
            title = raw[2:].strip()
            continue
        hit = next((lv for lv in levels if raw.startswith(lv)), None)
        if hit:
            if cur:
                secs.append((head, cur))
            head, cur = raw[len(hit):].strip(), []
            continue
        cur.append(clean_md(raw))
    if cur:
        secs.append((head, cur))
    return title, secs


def strip_num(h):
    return re.sub(r"^\d+(\.\d+)*\.?\s+", "", h).strip()


SKIP_SECTIONS = {"voice samples"}


def is_empty_section(lines):
    body = " ".join(l for l in lines if l.strip()).strip().lower()
    return not body or body.startswith("none") and len(body) < 160


class Out:
    def __init__(self):
        self.chunks, self.seen, self.dupes = [], set(), 0
        self.by_source = collections.Counter()
        self.flags = []

    def add(self, source, book, section, text, page="", url="", src=""):
        text = text.strip()
        if len(text) < 80:
            return
        if SECRET_RE.search(text):
            self.flags.append(src)
            return
        key = hashlib.sha1(re.sub(r"\s+", " ", text.lower()).encode()).hexdigest()
        if key in self.seen:
            self.dupes += 1
            return
        self.seen.add(key)
        c = {"book": book, "section": section[:160], "page": page, "text": text, "lang": "en", "script": "latn", "src": src}
        if url:
            c["url"] = url
        self.chunks.append(c)
        self.by_source[source] += 1


# ---------- Lemov / Hattie bob kartalari ----------

def chapter_label(stem, title, uz_book):
    m = re.match(r"ch(\d+)", stem)
    if m:
        n = int(m.group(1))
        # "MAP card — ch05: Lesson Structures (TLAC ...)" yoki 'MAP card — ch05 "The contributions..." (...)'
        t = re.sub(r"^MAP card\s*[—-]\s*(?:ch\d+|Chapter\s+\d+)\s*[:]?\s*", "", title, flags=re.I)
        t = re.sub(r"\s*\((?:TLAC|Visible Learning)[^)]*\)\s*$", "", t).strip(' "“”')
        t = t.strip(' "“”‘’')
        return f"{n}-bob: {t}" if t else f"{n}-bob"
    names = {"preface": "So'zboshi", "introduction": "Kirish", "appa": "A ilova", "appb": "B ilova (138 omil reytingi)"}
    return names.get(stem, stem)


def ingest_cards(out, source, folder, book, rel):
    for p in sorted((folder / "4-analysis" / "cards").glob("*.md")):
        title, secs = md_sections(p.read_text(encoding="utf-8"))
        chap = chapter_label(p.stem, title, book)
        head_pages = pages_of(title)
        for head, lines in secs:
            h = strip_num(head)
            if h.lower() in SKIP_SECTIONS or is_empty_section(lines):
                continue
            if h.lower().startswith("techniques in this chapter"):
                # har texnika alohida bo'lak: "Cold Call" savoli aynan shu texnikani topsin
                tech, cur = [], None
                for l in lines:
                    m = re.match(r"^- (\d+ [^—–]+?)\s+[—–]", l) or re.match(r"^- ([A-Z][^—–]{2,60}?)\s+[—–]", l)
                    if m:
                        if cur:
                            tech.append(cur)
                        cur = (m.group(1).strip(), [l])
                    elif cur and l.strip():
                        cur[1].append(l)
                if cur:
                    tech.append(cur)
                for name, tl in tech:
                    t = "\n".join(tl)
                    out.add(source, book, f"{chap} — texnika {name}", t, pages_of(t) or head_pages, src=f"{rel}/{p.name}")
                continue
            for t in pack(lines):
                out.add(source, book, f"{chap} — {h}", t, pages_of(t) or head_pages, src=f"{rel}/{p.name}")


def ingest_analysis(out, source, folder, book, rel, url=""):
    for letter in "ABCEF":  # D-voice — faqat ovoz/uslub tahlili, qidiruvga kerak emas
        for p in sorted((folder / "4-analysis").glob(f"{letter}-*.md")):
            title, secs = md_sections(p.read_text(encoding="utf-8"), levels=("### ", "## "))
            kind = re.sub(r"^[A-F]\s*·\s*", "", title.split(":")[0]).strip() or p.stem
            for head, lines in secs:
                if is_empty_section(lines):
                    continue
                h = strip_num(head)
                for t in pack(lines):
                    out.add(source, book, f"Tahlil {letter} ({kind}) — {h}" if h else f"Tahlil {letter} ({kind})", t,
                            pages_of(t), url=url, src=f"{rel}/{p.name}")


def ingest_edutopia(out, folder, rel):
    for p in sorted((folder / "4-analysis" / "cards").glob("*.md")):
        title, secs = md_sections(p.read_text(encoding="utf-8"))
        vid = p.stem
        name = re.sub(r"^" + re.escape(vid) + r"\s*[—-]\s*", "", title).strip()
        base = f"https://www.youtube.com/watch?v={vid}"
        for head, lines in secs:
            h = strip_num(head)
            if h.lower() in SKIP_SECTIONS or is_empty_section(lines):
                continue
            for t in pack(lines):
                m = re.search(r"https://www\.youtube\.com/watch\?v=" + re.escape(vid) + r"&t=\d+", t)
                out.add("edutopia-video", f"Edutopia (video): {name}", h, t, "", url=m.group(0) if m else base,
                        src=f"{rel}/{p.name}")
    ingest_analysis(out, "edutopia-video", folder, "Edutopia — 10 video tahlili", rel)


# ---------- maqolalar ----------

BOILER_RE = re.compile(r"Bookshop\.org|Listen to this post as a podcast|subscribe|contact me on (X|Twitter)|Consider contributing a question"
                       r"|^Sponsored by|^LEARN MORE$|ON-DEMAND GUIDE TO ED TECH|Teacher.s Guide to Tech is|Responses today answered"
                       r"|From time to time, we pick a theme|^By [A-Z][\w.\- ]{2,40}$|^by [A-Z][\w.\- ]{2,40}$|^©|^Photo|^Image:|^Image by|Pixabay|Unsplash|Getty Images|^By [A-Z][^.!?]{2,80}$|^Courtesy of", re.I)
END_RE = re.compile(r"^(References?|Sources|Works Cited|Further reading)\s*:?\s*$", re.I)
TITLE_SUFFIX_RE = re.compile(r"\s*(\| TeachThought.*|— The Learning Scientists)$")


def is_heading(l, nxt):
    s = l.strip()
    w = s.split()
    return (2 <= len(w) <= 12 and len(s) < 90 and s[0].isupper() and s[-1] not in ".!?:;,\"”)’'"
            and len(nxt.strip()) > len(s))


def ingest_articles(out, folder, rel):
    meta = [json.loads(l) for l in (folder / "articles.jsonl").open(encoding="utf-8") if l.strip()]
    for a in meta:
        p = folder / a["file"]
        if not p.exists():
            continue
        lines = p.read_text(encoding="utf-8").splitlines()
        body = []
        for l in lines:
            if END_RE.match(l.strip()):
                break  # adabiyotlar ro'yxati maslahat emas
            if re.match(r"^(TITLE|SITE|URL|DATE|AUTHOR):", l) or BOILER_RE.search(l.strip()):
                continue
            body.append(l)
        book = f"{a.get('site_name') or a['site']}: {TITLE_SUFFIX_RE.sub('', a['title'].strip())}"
        # bo'limlar: sarlavha qatorlari bo'yicha, keyin ~1500 belgi
        groups, head, cur = [], "", []
        for i, l in enumerate(body):
            nxt = body[i + 1] if i + 1 < len(body) else ""
            if l.strip() and is_heading(l, nxt) and cur:
                groups.append((head, cur))
                head, cur = l.strip(), []
            elif l.strip() and is_heading(l, nxt) and not cur:
                head = l.strip()
            else:
                cur.append(l)
        if cur:
            groups.append((head, cur))
        # juda kichik bo'limlar qo'shni bo'lim bilan birlashadi
        merged = []
        for h, ls in groups:
            size = sum(len(x) for x in ls)
            if merged and (size < 500 or sum(len(x) for x in merged[-1][1]) < 500):
                merged[-1] = (merged[-1][0] or h, merged[-1][1] + ([h] if h else []) + ls)
            else:
                merged.append((h, ls))
        for h, ls in merged:
            for t in pack(ls):
                out.add("maqolalar:" + a["site"], book, h, t, "", url=a.get("url", ""), src=f"{rel}/{a['file']}")


# ---------- SSL WIUT ----------

def ingest_ssl(out, folder, rel):
    for p in sorted(folder.glob("sum_*.md")):
        title, secs = md_sections(p.read_text(encoding="utf-8"))
        part = p.stem.split("_")[-1]
        for head, lines in secs:
            if is_empty_section(lines):
                continue
            for t in pack(lines):
                out.add("ssl-wiut", f"SSL WIUT moduli (Supporting Student Learning) — xulosa {part}", head, t, "",
                        src=f"{rel}/{p.name}")


def write_report(path, out, src_root, size, gz):
    rows = sorted(out.by_source.items())
    books = collections.Counter(c["book"] for c in out.chunks)
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    L = [f"# Ekspert bazasi ingest hisoboti — {now}", "",
         f"Manba: repo ildizidagi `knowledge/`. Natija: `knowledge/{path.name}` ({size/1e6:.1f} MB{', gzip' if gz else ''}).",
         f"Bo'laklar: **{len(out.chunks)}**, kitob/maqola/video: **{len(books)}**, takror tashlandi: {out.dupes}.", "",
         "| Manba | Bo'laklar |", "|---|---|"]
    L += [f"| {k} | {v} |" for k, v in rows]
    if out.flags:
        L += ["", "Kalit/tokenga o'xshash matn topilgan va tashlab yuborilgan fayllar:"] + [f"- `{f}`" for f in sorted(set(out.flags))]
    L += ["", "Eng ko'p bo'lakli 15 manba:", ""] + [f"- {b}: {n}" for b, n in books.most_common(15)]
    L += ["", "Olinmagan: kumar-solo (IT-biznes kanali), pedagogik-kitoblar (36 kitob matni repoga push qilinmagan — faqat skriptlar bor),",
          "persona/uslub/tafakkur (Go kodidagi qisqa uslub izohiga aylantirildi), D-voice.md, uzbek-filtr, viva_prep.md.", ""]
    path.parent.joinpath("EXPERTS-INGEST-REPORT.md").write_text("\n".join(L), encoding="utf-8")


def main():
    here = pathlib.Path(__file__).resolve().parent.parent  # backend/
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--src", default=str(here.parent / "knowledge"), help="repo ildizidagi knowledge/ papkasi")
    ap.add_argument("--out-dir", default=os.environ.get("KNOWLEDGE_DIR", str(here / "knowledge")))
    ap.add_argument("--plain", action="store_true", help="gzip qilmasdan experts.jsonl yozish")
    a = ap.parse_args()
    src = pathlib.Path(a.src)
    am = src / "AI-mutaxassislar"
    if not am.is_dir():
        sys.exit(f"topilmadi: {am}")
    out = Out()
    ingest_cards(out, "doug-lemov", am / "doug-lemov", "Doug Lemov — Teach Like a Champion 3.0", "AI-mutaxassislar/doug-lemov")
    ingest_analysis(out, "doug-lemov", am / "doug-lemov", "Doug Lemov — Teach Like a Champion 3.0", "AI-mutaxassislar/doug-lemov")
    ingest_cards(out, "john-hattie", am / "john-hattie", "John Hattie — Visible Learning (2009)", "AI-mutaxassislar/john-hattie")
    ingest_edutopia(out, am / "edutopia", "AI-mutaxassislar/edutopia")
    ingest_articles(out, am / "maqolalar", "AI-mutaxassislar/maqolalar")
    if (src / "SSL-WIUT-summaries").is_dir():
        ingest_ssl(out, src / "SSL-WIUT-summaries", "SSL-WIUT-summaries")

    od = pathlib.Path(a.out_dir)
    od.mkdir(parents=True, exist_ok=True)
    data = "".join(json.dumps(c, ensure_ascii=False) + "\n" for c in out.chunks).encode()
    if a.plain:
        path, other = od / "experts.jsonl", od / "experts.jsonl.gz"
        tmp = path.with_suffix(".jsonl.tmp")
        tmp.write_bytes(data)
    else:
        path, other = od / "experts.jsonl.gz", od / "experts.jsonl"
        tmp = od / "experts.jsonl.gz.tmp"
        with gzip.GzipFile(tmp, "wb", mtime=0) as f:
            f.write(data)
    tmp.replace(path)
    if other.exists():
        print(f"  diqqat: {other} ham bor — server yangirog'ini o'qiydi; eskisini qo'lda olib tashlang", file=sys.stderr)
    write_report(path, out, src, path.stat().st_size, not a.plain)
    for k, v in sorted(out.by_source.items()):
        print(f"  {k}: {v}")
    print(f"Tayyor: {len(out.chunks)} bo'lak ({len(data)/1e6:.1f} MB matn) -> {path}")
    if out.flags:
        print(f"  kalitga o'xshash matn tashlandi: {len(set(out.flags))} fayl (hisobotda)")


if __name__ == "__main__":
    main()
