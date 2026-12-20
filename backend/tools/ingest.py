#!/usr/bin/env python3
"""OquvAI bilim bazasi: kitoblarni bo'laklarga bo'lib knowledge/chunks.jsonl ga yozadi.

Ishlatish (backend/ papkasidan):
    python3 tools/ingest.py                    # knowledge/ (yoki KNOWLEDGE_DIR) ichidagi barcha kitoblar
    python3 tools/ingest.py --dir boshqa/papka # boshqa papka (natija: <dir>/chunks.jsonl)
    python3 tools/ingest.py --force            # keshni e'tiborsiz qoldirib hammasini qayta o'qish
    python3 tools/ingest.py --no-ocr           # skanerlangan betlarni OCR qilmaslik

Formatlar: .pdf .docx .epub .txt .md
- PDF matni: pypdf (bo'lsa) yoki poppler `pdftotext`. Matni yo'q (skanerlangan) bet: `tesseract` + `pdftoppm` bilan OCR
  (uzb, uzb_cyrl, rus, eng — qaysi biri o'rnatilgan bo'lsa). tesseract yo'q bo'lsa bet hisobotda
  "skanerlangan — OCR kerak" deb yoziladi, skript to'xtamaydi.
- .docx: python-docx (bo'lsa) yoki zip ichidagi XML. .epub: zip + HTML tozalash.
- Tozalash: so'z bo'g'in ko'chirishi (de-\\nfis), ko'p betda takrorlangan kolontitul, bet raqamlari.
- Bo'lim (section): raqamli sarlavha, KATTA HARFLI qator, BOB / MAVZU / ГЛАВА / БОБ / § ...
- Bo'laklar: ~1200–1500 belgi, ~200 belgi ustma-ust, gap chegarasida. Bir xil bo'laklar bir marta yoziladi.

Natija qatori: {"book","section","page","text","lang","script","src"}
Yana: knowledge/INGEST-REPORT.md (har kitob bo'yicha hisobot) va knowledge/.ingest-cache.json
(fayl xeshi: o'zgarmagan kitob qayta o'qilmaydi, bo'laklari eski chunks.jsonl dan olinadi).
Faqat Python standart kutubxonasi; pypdf / python-docx ixtiyoriy.
"""
import argparse
import collections
import datetime
import hashlib
import html
import html.parser
import json
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import zipfile

VERSION = 2  # format o'zgarsa kesh bekor bo'ladi
CHUNK_MIN, CHUNK_MAX, OVERLAP = 1200, 1500, 200
SKIP_NAMES = {"chunks.jsonl", "readme.md", "ingest-report.md", "experts-ingest-report.md"}  # experts-* — tools/ingest_experts.py
READERS = {}


def reader(*exts):
    def deco(fn):
        for e in exts:
            READERS[e] = fn
        return fn
    return deco


# ---------- til va yozuv ----------
UZ_CYR = set("ўқғҳЎҚҒҲ")
UZ_LAT_RE = re.compile(r"\b(va|bilan|uchun|bo['ʻ’]l|o['ʻ’]qituvchi|o['ʻ’]quvchi|sh|ch|qanday|hamda|emas|yoki)\b|[og]['ʻ’]", re.I)
EN_RE = re.compile(r"\b(the|and|of|to|is|are|with|for|students?|teachers?)\b", re.I)


def detect(text):
    """(lang, script): uz/ru/en, cyrl/latn."""
    cyr = sum(1 for c in text if "\u0400" <= c <= "\u04ff")
    lat = sum(1 for c in text if c.isascii() and c.isalpha())
    if cyr == 0 and lat == 0:
        return "", ""
    if cyr >= lat:
        uz = sum(1 for c in text if c in UZ_CYR)
        return ("uz" if uz >= max(2, cyr // 400) else "ru"), "cyrl"
    uz, en = len(UZ_LAT_RE.findall(text)), len(EN_RE.findall(text))
    return ("en" if en > uz * 1.5 else "uz"), "latn"


# ---------- tashqi dasturlar ----------
def have(cmd):
    return shutil.which(cmd) is not None


def tesseract_langs():
    if not have("tesseract"):
        return []
    try:
        out = subprocess.run(["tesseract", "--list-langs"], capture_output=True, text=True, timeout=30).stdout
    except Exception:
        return []
    got = {l.strip() for l in out.splitlines()[1:]}
    return [l for l in ("uzb", "uzb_cyrl", "rus", "eng") if l in got]


def ocr_page(pdf, page_no, langs):
    """Bitta PDF betini rasmga aylantirib tesseract bilan o'qiydi."""
    with tempfile.TemporaryDirectory() as td:
        base = os.path.join(td, "p")
        subprocess.run(["pdftoppm", "-r", "300", "-gray", "-png", "-f", str(page_no), "-l", str(page_no), "-singlefile", str(pdf), base],
                       capture_output=True, timeout=180, check=True)
        out = subprocess.run(["tesseract", base + ".png", "stdout", "-l", "+".join(langs), "--psm", "3"],
                             capture_output=True, text=True, timeout=300)
        return out.stdout


# ---------- o'quvchilar: (title, [(page, text)], info) ----------
@reader(".pdf")
def from_pdf(path, opts):
    info = {"warnings": [], "ocr_pages": [], "scan_pages": [], "empty_pages": []}
    title, pages = "", []
    try:
        from pypdf import PdfReader
        r = PdfReader(str(path))
        if r.metadata and r.metadata.title:
            title = str(r.metadata.title)
        for p in r.pages:
            try:
                pages.append(p.extract_text() or "")
            except Exception as e:  # buzilgan bet — qolganlari davom etadi
                info["warnings"].append(f"bet {len(pages) + 1}: {e}")
                pages.append("")
    except ImportError:
        if not have("pdftotext"):
            info["warnings"].append("pypdf ham, pdftotext ham yo'q: pip install pypdf (yoki brew install poppler)")
            return path.stem, [], info
        out = subprocess.run(["pdftotext", "-enc", "UTF-8", str(path), "-"], capture_output=True, timeout=600)
        pages = out.stdout.decode("utf-8", "replace").split("\f")
        if pages and not pages[-1].strip():
            pages.pop()
        if have("pdfinfo"):
            meta = subprocess.run(["pdfinfo", "-enc", "UTF-8", str(path)], capture_output=True, timeout=60).stdout.decode("utf-8", "replace")
            m = re.search(r"^Title:\s*(.+)$", meta, re.M)
            title = m.group(1).strip() if m else ""
    except Exception as e:
        info["warnings"].append(f"PDF o'qilmadi: {e}")
        return path.stem, [], info
    langs = opts["ocr_langs"]
    out = []
    for i, text in enumerate(pages, 1):
        if len(re.sub(r"\s", "", text)) < 25:  # matni (deyarli) yo'q — skanerlangan bet
            if opts["ocr"] and langs and have("pdftoppm"):
                try:
                    text = ocr_page(path, i, langs)
                    info["ocr_pages"].append(i)
                except Exception as e:
                    info["warnings"].append(f"bet {i}: OCR xatosi: {e}")
            else:
                info["scan_pages"].append(i)
            if len(re.sub(r"\s", "", text)) < 25:
                info["empty_pages"].append(i)
                continue
        out.append((str(i), text))
    return title, out, info


class _HTMLText(html.parser.HTMLParser):
    BLOCK = {"p", "div", "br", "li", "tr", "section", "article", "blockquote", "h1", "h2", "h3", "h4", "h5", "h6"}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.parts, self.skip, self.head = [], 0, False

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "head"):
            self.skip += 1
        elif tag in self.BLOCK:
            self.parts.append("\n")
            if tag in ("h1", "h2", "h3"):
                self.parts.append("\x00H ")
                self.head = True

    def handle_endtag(self, tag):
        if tag in ("script", "style", "head"):
            self.skip = max(0, self.skip - 1)
        elif tag in self.BLOCK:
            self.parts.append("\n")
            self.head = False

    def handle_data(self, data):
        if not self.skip:
            self.parts.append(data.replace("\n", " ") if self.head else data)


def html_text(s):
    p = _HTMLText()
    p.feed(s)
    return "".join(p.parts)


@reader(".epub")
def from_epub(path, opts):
    info = {"warnings": [], "ocr_pages": [], "scan_pages": [], "empty_pages": []}
    with zipfile.ZipFile(path) as z:
        names = z.namelist()
        title, order = "", []
        try:
            cont = z.read("META-INF/container.xml").decode("utf-8", "replace")
            opf = re.search(r'full-path="([^"]+)"', cont).group(1)
            o = z.read(opf).decode("utf-8", "replace")
            m = re.search(r"<dc:title[^>]*>(.*?)</dc:title>", o, re.S)
            title = html.unescape(m.group(1)).strip() if m else ""
            base = posix_dir(opf)
            items = dict(re.findall(r'<item\b[^>]*?id="([^"]+)"[^>]*?href="([^"]+)"', o))
            items.update({i: h for h, i in re.findall(r'<item\b[^>]*?href="([^"]+)"[^>]*?id="([^"]+)"', o)})
            order = [base + items[i] for i in re.findall(r'<itemref\b[^>]*idref="([^"]+)"', o) if i in items]
        except Exception as e:
            info["warnings"].append(f"EPUB tarkibi (spine) o'qilmadi, fayl nomi tartibida: {e}")
        if not order:
            order = sorted(n for n in names if n.lower().endswith((".xhtml", ".html", ".htm")))
        out = []
        for n, name in enumerate(order, 1):
            if name in names:
                out.append(("", html_text(z.read(name).decode("utf-8", "replace"))))
    return title, out, info


def posix_dir(p):
    return p.rsplit("/", 1)[0] + "/" if "/" in p else ""


@reader(".docx")
def from_docx(path, opts):
    info = {"warnings": [], "ocr_pages": [], "scan_pages": [], "empty_pages": []}
    lines, title = [], ""
    try:
        import docx  # python-docx
        d = docx.Document(str(path))
        title = d.core_properties.title or ""
        for p in d.paragraphs:
            style = (p.style.name or "").lower() if p.style is not None else ""
            lines.append(("\x00H " if style.startswith(("heading", "title", "заголовок")) else "") + p.text)
    except ImportError:
        with zipfile.ZipFile(path) as z:
            xml = z.read("word/document.xml").decode("utf-8", "replace")
            try:
                core = z.read("docProps/core.xml").decode("utf-8", "replace")
                m = re.search(r"<dc:title>(.*?)</dc:title>", core, re.S)
                title = html.unescape(m.group(1)) if m else ""
            except KeyError:
                pass
        for p in re.findall(r"<w:p[ >].*?</w:p>", xml, re.S):
            text = "".join(re.findall(r"<w:t(?:\s[^>]*)?>([^<]*)</w:t>", p))
            head = re.search(r'<w:pStyle w:val="(Heading|Title|[^"]*[Zz]agolov)', p)
            lines.append(("\x00H " if head else "") + html.unescape(text))
    return title, [("", "\n".join(lines))], info


@reader(".md")
def from_md(path, opts):
    info = {"warnings": [], "ocr_pages": [], "scan_pages": [], "empty_pages": []}
    title, lines = "", []
    for line in path.read_text(encoding="utf-8", errors="replace").splitlines():
        if line.startswith("# ") and not title:
            title = line[2:].strip()
            continue
        if line.startswith(">"):  # izoh/eslatma qatorlari bazaga kirmaydi
            continue
        if re.match(r"#{2,4} ", line):
            line = "\x00H " + line.lstrip("#").strip()
        lines.append(line)
    return title, [("", "\n".join(lines))], info


@reader(".txt")
def from_txt(path, opts):
    info = {"warnings": [], "ocr_pages": [], "scan_pages": [], "empty_pages": []}
    raw = path.read_bytes()
    for enc in ("utf-8", "cp1251"):
        try:
            text = raw.decode(enc)
            break
        except UnicodeDecodeError:
            continue
    else:
        text = raw.decode("utf-8", "replace")
    pages = text.split("\f")
    if len(pages) > 1:
        return "", [(str(i), t) for i, t in enumerate(pages, 1) if t.strip()], info
    return "", [("", text)], info


# ---------- tozalash ----------
PAGE_NUM = re.compile(r"^\s*(?:[-–—]?\s*\d{1,4}\s*[-–—]?|(?:bet|стр\.?|страница|page|бет)\s*\d{1,4}|\d{1,4}\s*(?:-?bet|-бет))\s*$", re.I)


def norm_line(l):
    return re.sub(r"\d+", "#", re.sub(r"\s+", " ", l.strip().lower()))


def strip_running(pages):
    """Ko'p betning boshi/oxirida takrorlangan qatorlar (kolontitul) va bet raqamlarini olib tashlaydi."""
    if len(pages) < 4:
        return [(p, "\n".join(l for l in t.splitlines() if not PAGE_NUM.match(l))) for p, t in pages]
    cnt = collections.Counter()
    for _, t in pages:
        ls = [l for l in t.splitlines() if l.strip()]
        for l in set(norm_line(x) for x in ls[:3] + ls[-3:]):
            if 2 < len(l) < 120:
                cnt[l] += 1
    running = {l for l, n in cnt.items() if n >= max(3, len(pages) * 0.3)}
    out = []
    for p, t in pages:
        ls = t.splitlines()
        nonempty = [i for i, l in enumerate(ls) if l.strip()]
        edge = set(nonempty[:3] + nonempty[-3:])
        keep = [l for i, l in enumerate(ls) if not PAGE_NUM.match(l) and not (i in edge and norm_line(l) in running)]
        out.append((p, "\n".join(keep)))
    return out


HEAD_RE = re.compile(
    r"^(\d{1,2}(\.\d{1,2}){0,3}[.)]?\s+\S|§\s*\d|[IVXLC]{1,6}[.)]\s+\S|"
    r"(\d{1,2}[-–]?\s*)?(bob|mavzu|qism|bo['ʻ’]lim|dars|боб|мавзу|қисм|бўлим|глава|раздел|тема|часть|урок|chapter|part|unit|lesson)\b)",
    re.I,
)


def is_heading(line):
    l = line.strip()
    if not (3 <= len(l) <= 100) or l.endswith((",", ";", ":")) or PAGE_NUM.match(l):
        return False
    letters = [c for c in l if c.isalpha()]
    if len(letters) < 3:
        return False
    return head_strength(l) > 0


STRONG_RE = re.compile(r"^((\d{1,2}[-–]?\s*)?(bob|mavzu|боб|мавзу|глава|раздел|тема|chapter|unit|lesson)\b|§)", re.I)


def head_strength(l):
    """2 — aniq sarlavha (BOB/ГЛАВА/§ yoki KATTA HARF), 1 — raqamli (1.2 ...), 0 — sarlavha emas."""
    letters = [c for c in l if c.isalpha()]
    upper = sum(1 for c in letters if c.isupper())
    if len(letters) >= 4 and upper / len(letters) > 0.85 and len(l.split()) <= 12:
        return 2
    if STRONG_RE.match(l) and len(l) <= 90:
        return 2
    if HEAD_RE.match(l) and len(l) <= 90 and not l.endswith("."):
        return 1
    return 0


def paragraphs(text):
    """Bo'g'in ko'chirishini tiklaydi, yumshoq qator uzilishlarini birlashtiradi. Har bir element: (is_head, text)."""
    text = text.replace("\r", "").replace("\u00ad", "")
    text = re.sub(r"(\w)[-‐]\n\s*(\w)", r"\1\2", text)  # bo'g'in ko'chirish
    out, buf = [], []

    def flush():
        if buf:
            out.append((False, re.sub(r"\s+", " ", " ".join(buf)).strip()))
            buf.clear()

    for raw in text.split("\n"):
        line = raw.strip()
        if not line:
            flush()
            continue
        if line.startswith("\x00H "):
            flush()
            h = line[3:].strip()
            if h:
                out.append((True, h))
            continue
        if is_heading(line) and (head_strength(line) == 2 or not buf or buf[-1].rstrip().endswith((".", "!", "?", ":"))):
            flush()
            out.append((True, re.sub(r"\s+", " ", line)))
            continue
        if re.match(r"^([-–—•●▪*]|\d{1,2}[.)])\s", line):  # ro'yxat bandi — yangi qator
            flush()
        buf.append(line)
    flush()
    return [(h, t) for h, t in out if t]


# ---------- bo'laklash ----------
SENT_RE = re.compile(r"(?<=[.!?…])\s+(?=[\"«“(]?[A-ZА-ЯЎҚҒҲЁ0-9])")


def sentences(t):
    out = []
    for s in SENT_RE.split(t):
        while len(s) > CHUNK_MAX:  # juda uzun "gap" — bo'sh joyda bo'linadi
            cut = s.rfind(" ", CHUNK_MIN, CHUNK_MAX)
            cut = cut if cut > 0 else CHUNK_MAX
            out.append(s[:cut])
            s = s[cut:].strip()
        if s:
            out.append(s)
    return out


def chunk_blocks(blocks):
    """blocks: [(section, page, text)] -> [(section, page, text)]. Bo'lim chegarasida yangi bo'lak boshlanadi."""
    out = []
    i = 0
    while i < len(blocks):
        sec = blocks[i][0]
        sents = []  # (page, sentence)
        while i < len(blocks) and blocks[i][0] == sec:
            for s in sentences(blocks[i][2]):
                sents.append((blocks[i][1], s))
            i += 1
        start = 0
        while start < len(sents):
            size, end = 0, start
            while end < len(sents) and (size < CHUNK_MIN or end == start) and size + len(sents[end][1]) <= CHUNK_MAX + (0 if end > start else 10**6):
                size += len(sents[end][1]) + 1
                end += 1
            piece = " ".join(s for _, s in sents[start:end]).strip()
            p0, p1 = sents[start][0], sents[end - 1][0]
            page = p0 if p0 == p1 or not p1 else f"{p0}-{p1}"
            if len(piece) > 60:
                out.append((sec, page, piece))
            elif out and out[-1][0] == sec and len(out[-1][2]) + len(piece) < CHUNK_MAX + 300:
                out[-1] = (sec, out[-1][1], out[-1][2] + " " + piece)
            if end >= len(sents):
                break
            back, ov = end, 0  # ~200 belgi ustma-ust: oxirgi gaplar keyingi bo'lak boshiga
            while back - 1 > start and ov + len(sents[back - 1][1]) <= OVERLAP:
                back -= 1
                ov += len(sents[back][1])
            start = back if back > start else end
    return out


def clean_title(title, path):
    t = (title or "").strip()
    t = re.sub(r"^(Microsoft Word|Microsoft PowerPoint)\s*-\s*", "", t)
    if not t or t.lower() in {"untitled", "без названия", "document", "title"} or re.fullmatch(r"[\w\-]+\.(docx?|pdf|indd)", t, re.I) or len(t) < 3:
        t = re.sub(r"[_]+", " ", path.stem)
        t = re.sub(r"(?<=\w)-(?=\w)", " ", t) if " " not in t else t
        t = re.sub(r"\s+", " ", t).strip()
    return t[:160]


def process(path, opts):
    title, pages, info = READERS[path.suffix.lower()](path, opts)
    book = clean_title(title, path)
    pages = strip_running(pages)
    blocks, section = [], ""
    for page, text in pages:
        for head, t in paragraphs(text):
            if head:
                section = t[:120]
            else:
                blocks.append((section, page, t))
    chunks = []
    for sec, page, text in chunk_blocks(blocks):
        lang, script = detect(text)
        chunks.append({"book": book, "section": sec, "page": page, "text": text, "lang": lang, "script": script})
    langs = collections.Counter(f"{c['lang']}-{c['script']}" for c in chunks if c["lang"])
    real_pages = [p for p, _ in pages if p.isdigit()]
    info.update({
        "book": book,
        "pages": len(real_pages),
        "chunks": len(chunks),
        "lang": ", ".join(k for k, _ in langs.most_common(2)) or "?",
        "sections": len({c["section"] for c in chunks if c["section"]}),
    })
    if path.suffix.lower() == ".pdf":
        info["pages"] = max([int(p) for p in real_pages] + info["empty_pages"] + [0])
    if not chunks:
        info["warnings"].append("bo'lak chiqmadi — matn topilmadi")
    if info["chunks"] and info["sections"] == 0:
        info["warnings"].append("bo'lim sarlavhalari aniqlanmadi")
    return chunks, info


def sha256(path):
    h = hashlib.sha256()
    with path.open("rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def pages_str(ps):
    if not ps:
        return "—"
    s = ", ".join(map(str, ps[:15]))
    return s + (f" … (+{len(ps) - 15})" if len(ps) > 15 else "")


def write_report(path, rows, total, dupes, opts):
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")
    ocr = ", ".join(opts["ocr_langs"]) if opts["ocr_langs"] else ("o'chirilgan (--no-ocr)" if not opts["ocr"] else "YO'Q (tesseract o'rnatilmagan)")
    L = [f"# Ingest hisoboti — {now}", "",
         f"Kitoblar: **{len(rows)}**, bo'laklar: **{total}** (takrorlangani olib tashlandi: {dupes}). OCR tillari: {ocr}.", "",
         "| Kitob | Fayl | Betlar | Bo'laklar | Bo'limlar | Til | OCR betlar | Bo'sh betlar | Diqqat |",
         "|---|---|---|---|---|---|---|---|---|"]
    for src, i in rows:
        warn = list(i.get("warnings", []))
        if i.get("scan_pages"):
            warn.insert(0, f"skanerlangan — OCR kerak: bet {pages_str(i['scan_pages'])}")
        cell = "; ".join(warn).replace("|", "/") or "—"
        L.append(f"| {i['book']} | {src} | {i.get('pages') or '—'} | {i['chunks']} | {i.get('sections', 0)} | {i.get('lang', '?')} | "
                 f"{pages_str(i.get('ocr_pages', []))} | {pages_str(i.get('empty_pages', []))} | {cell} |")
    L += ["", "Til: uz-latn = o'zbek lotin, uz-cyrl = o'zbek kirill, ru-cyrl = rus, en-latn = ingliz.",
          "Bo'lak chiqmagan yoki \"OCR kerak\" yozilgan kitobni tekshiring (README.md ga qarang).", ""]
    path.write_text("\n".join(L), encoding="utf-8")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dir", default=os.environ.get("KNOWLEDGE_DIR", "knowledge"), help="kitoblar papkasi (standart: KNOWLEDGE_DIR yoki knowledge)")
    ap.add_argument("--out", default=None, help="natija fayli (standart: <dir>/chunks.jsonl)")
    ap.add_argument("--force", action="store_true", help="keshni e'tiborsiz qoldirish")
    ap.add_argument("--no-ocr", action="store_true", help="OCR qilmaslik")
    a = ap.parse_args()
    root = pathlib.Path(a.dir)
    out = pathlib.Path(a.out) if a.out else root / "chunks.jsonl"
    report, cache_path = out.parent / "INGEST-REPORT.md", out.parent / ".ingest-cache.json"
    opts = {"ocr": not a.no_ocr, "ocr_langs": [] if a.no_ocr else tesseract_langs()}
    if opts["ocr"] and not opts["ocr_langs"]:
        print("  diqqat: tesseract topilmadi — skanerlangan betlar hisobotda 'OCR kerak' deb belgilanadi", file=sys.stderr)

    files = sorted(p for p in root.rglob("*") if p.is_file() and p.suffix.lower() in READERS
                   and p.name.lower() not in SKIP_NAMES and not any(x.startswith(".") for x in p.relative_to(root).parts))
    cache = {}
    if cache_path.exists() and not a.force:
        try:
            cache = json.loads(cache_path.read_text(encoding="utf-8"))
            if cache.get("version") != VERSION or cache.get("ocr_langs") != opts["ocr_langs"]:
                cache = {}
        except Exception:
            cache = {}
    old = collections.defaultdict(list)  # src -> eski bo'laklar
    if cache and out.exists():
        for line in out.read_text(encoding="utf-8").splitlines():
            try:
                c = json.loads(line)
                old[c.get("src", "")].append(c)
            except Exception:
                pass

    new_cache = {"version": VERSION, "ocr_langs": opts["ocr_langs"], "files": {}}
    all_chunks, rows, seen, dupes = [], [], set(), 0
    for path in files:
        src = path.relative_to(root).as_posix()
        digest = sha256(path)
        prev = cache.get("files", {}).get(src)
        if prev and prev.get("sha256") == digest and (old.get(src) or prev["info"]["chunks"] == 0):
            chunks, info, tag = [{k: v for k, v in c.items() if k != "src"} for c in old[src]], prev["info"], "kesh"
        else:
            try:
                chunks, info = process(path, opts)
            except Exception as e:  # bitta buzuq fayl butun jarayonni to'xtatmaydi
                chunks, info = [], {"book": path.stem, "chunks": 0, "warnings": [f"o'qilmadi: {e}"], "ocr_pages": [], "scan_pages": [], "empty_pages": []}
            tag = "yangi"
        new_cache["files"][src] = {"sha256": digest, "info": info}
        kept = 0
        for c in chunks:
            key = hashlib.sha1(re.sub(r"\s+", " ", c["text"].lower()).encode()).hexdigest()
            if key in seen:
                dupes += 1
                continue
            seen.add(key)
            c["src"] = src
            all_chunks.append(c)
            kept += 1
        rows.append((src, info))
        print(f"  [{tag}] {src}: {kept} bo'lak ({info.get('lang', '?')})" + (f", OCR {len(info['ocr_pages'])} bet" if info.get("ocr_pages") else "")
              + (f", OCR kerak {len(info['scan_pages'])} bet" if info.get("scan_pages") else ""))

    tmp = out.with_suffix(".jsonl.tmp")
    with tmp.open("w", encoding="utf-8") as f:
        for c in all_chunks:
            f.write(json.dumps(c, ensure_ascii=False) + "\n")
    tmp.replace(out)
    cache_path.write_text(json.dumps(new_cache, ensure_ascii=False, indent=1), encoding="utf-8")
    write_report(report, rows, len(all_chunks), dupes, opts)
    print(f"Tayyor: {len(files)} fayl, {len(all_chunks)} bo'lak -> {out}\nHisobot: {report}")


if __name__ == "__main__":
    main()
