#!/usr/bin/env python3
"""Multi-book Q&A library (no persona). Extracts each PDF in BOOKS, cuts ~300-word pieces that never cross
an outline section, keeps PDF page, embeds via OpenRouter + BM25. Incremental by PDF size+mtime.
Run with a python that has pypdf:  ~/.hermes/cache/scratch/ytenv/bin/python 3-library/build.py"""
import json, logging, os, pathlib, re, sys
from collections import Counter
logging.disable(logging.CRITICAL)
from pypdf import PdfReader
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from lib_common import load_key, embed, tokenize  # noqa: E402

LIB = pathlib.Path(__file__).resolve().parent
ROOT = LIB.parent
STORE = LIB / "store"; STORE.mkdir(exist_ok=True)
RAW = ROOT / "1-raw"; RAW.mkdir(exist_ok=True)
D = pathlib.Path.home() / "Desktop/Pedagogika/Pedagogik kitoblar"
P = D / "Педагоглар учун адабиётлар"
K = ROOT / "pdf"
BOOKS = [  # id, short citation name, author, language, path
    ("noisy-class", "Take Control of the Noisy Class", "Rob Plevin", "en", D / "Take_control_of_the_noisy_class_from_chaos_to_calm_in_15_seconds.pdf"),
    ("lemov-online", "Teaching in the Online Classroom", "Doug Lemov (ed.)", "en", P / "Teaching in the Online Classroom_Doug Lemov.pdf"),
    ("soloveychik-uchenie", "Учение с увлечением", "С. Соловейчик", "ru", P / "Рус тилида/Соловейчик С. Учение с увлечением.pdf"),
    ("soloveychik-pedagogika", "Педагогика для всех", "С. Соловейчик", "ru", P / "Рус тилида/Соловейчик С. Педагогика для всех.pdf"),
    ("andreev-etika", "Педагогическая этика", "В. Андреев", "ru", P / "Рус тилида/Андреев В. Педагогическая этика.pdf"),
    ("slutsky-elementarnaya", "Элементарная педагогика", "В. Слуцкий", "ru", P / "Рус тилида/Слуцкий В. Элементарная педагогика.pdf"),
    ("dewey-democracy", "Democracy and Education (1916)", "John Dewey", "en", K / "dewey-democracy.txt"),
    ("dewey-experience", "Experience and Education (1938) — excerpt, 19 pp", "John Dewey", "en", K / "dewey-experience.pdf"),
    ("rousseau-emile", "Emile, or On Education", "J.-J. Rousseau", "en", K / "rousseau-emile.pdf"),
    ("comenius-didactic", "The Great Didactic", "J. A. Comenius", "en", K / "comenius-didactic.pdf"),
    ("locke-thoughts", "Some Thoughts Concerning Education (1693 ed.)", "John Locke", "en", K / "locke-thoughts.pdf"),
    ("montessori-method", "The Montessori Method", "Maria Montessori", "en", K / "montessori-method.pdf"),
    ("froebel-education", "The Education of Man", "F. Froebel", "en", K / "froebel-education.pdf"),
    ("pestalozzi-gertrude", "How Gertrude Teaches Her Children", "J. H. Pestalozzi", "en", K / "pestalozzi-gertrude.pdf"),
    ("spencer-education", "Education: Intellectual, Moral and Physical", "Herbert Spencer", "en", K / "spencer-education.pdf"),
    ("makarenko-road", "The Road to Life (Pedagogical Poem)", "A. S. Makarenko", "en", K / "makarenko-road-en.pdf"),
    ("ssl-fullan-going-deeper", "Going Deeper (Fullan, Gardner & Drummy) — SSL WIUT", "M. Fullan, M. Gardner, M. Drummy", "en", K / "ssl-fullan-going-deeper.pdf"),
    ("ssl-coffield-learning-styles", "Learning Styles and Pedagogy in Post-16 Learning — SSL WIUT", "F. Coffield et al. (2004)", "en", K / "ssl-coffield-learning-styles.pdf"),
    ("ssl-learning-theories", "Learning Theories in Education — summary (SSL WIUT)", "SSL WIUT handout", "en", K / "ssl-learning-theories.txt"),
    ("ssl-lecture-experience", "Lecture: Learning through experience (SSL WIUT)", "E. Volkova (WIUT)", "en", K / "ssl-lecture-experience.txt"),
    ("ssl-reading-1", "SSL Reading One", "SSL WIUT reading", "en", K / "ssl-reading-1.txt"),
    ("ssl-reading-2", "SSL Reading Two", "SSL WIUT reading", "en", K / "ssl-reading-2.txt"),
    ("ssl-reading-7", "SSL Reading Seven", "SSL WIUT reading", "en", K / "ssl-reading-7.txt"),
    ("ssl-reading-8", "SSL Reading Eight", "SSL WIUT reading", "en", K / "ssl-reading-8.txt"),
    ("ssl-session-3", "SSL Session 3", "SSL WIUT session", "en", K / "ssl-session-3.txt"),
    ("ssl-session-4", "SSL Session 4", "SSL WIUT session", "en", K / "ssl-session-4.txt"),
    ("ssl-session-5", "SSL Session 5", "SSL WIUT session", "en", K / "ssl-session-5.txt"),
    ("ssl-session-6", "SSL Session 6", "SSL WIUT session", "en", K / "ssl-session-6.txt"),
    ("ssl-session-7", "SSL Session 7", "SSL WIUT session", "en", K / "ssl-session-7.txt"),
    ("ssl-session-8", "SSL Session 8", "SSL WIUT session", "en", K / "ssl-session-8.txt"),
    ("ssl-session-9", "SSL Session 9", "SSL WIUT session", "en", K / "ssl-session-9.txt"),
    ("ssl-session-10", "SSL Session 10", "SSL WIUT session", "en", K / "ssl-session-10.txt"),
    ("ssl-session-11", "SSL Session 11 — Error correction", "SSL WIUT session", "en", K / "ssl-session-11.txt"),
    ("ssl-viva-task", "My Metamorphoses — Reflective Viva task brief", "E. Volkova (WIUT)", "en", K / "ssl-viva-task.txt"),
    ("ssl-texts-to-read", "SSL Texts to read (reading list)", "SSL WIUT", "en", K / "ssl-texts-to-read.txt"),
    ("sukhomlinsky-studying", 'Studying — a Part of Spiritual Life (From «To Children I Give My Heart»)', 'V. A. Sukhomlinsky', "en", K / "tg-sukhomlinsky-studying.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("bikeeva-psixologiya", 'Уроки психологии для школьного учителя (советы усталому)', 'А. Бикеева', "ru", K / "tg-bikeeva-psixologiya.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("beyzerov-105-keysov", '105 кейсов по педагогике: педагогические задачи и ситуации', 'В. Бейзеров', "ru", K / "tg-beyzerov-105-keysov.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("gin-priemy", 'Приемы педагогической техники', 'А. А. Гин', "ru", K / "tg-gin-priemy.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("burgess-obuchenie", 'Обучение как приключение (Teach Like a Pirate)', 'Дэйв Берджесс', "ru", K / "tg-burgess-obuchenie.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("kondratyuk-doshkolnaya", 'Дошкольная педагогика: педагогические задачи и ситуации', 'С. В. Кондратюк', "ru", K / "tg-kondratyuk-doshkolnaya.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("mynbaeva-innovatsionnye", 'Инновационные методы обучения (фрагмент, 7 стр.)', 'А. К. Мынбаева', "ru", K / "tg-mynbaeva-innovatsionnye.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("jackson-klassny-uchitel", 'Классный учитель: как работать с трудными учениками', 'Нина Джексон', "ru", K / "tg-jackson-klassny-uchitel.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("petty-sovremennoe", 'Современное обучение (Teaching Today)', 'Джеф Петти', "ru", K / "tg-petty-sovremennoe.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("chernyshev-konflikty", 'Практикум по решению конфликтных педагогических ситуаций', 'А. С. Чернышев', "ru", K / "tg-chernyshev-konflikty.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("chibisova-roditeli", 'Психолого-педагогические приемы работы с родителями', 'М. Ю. Чибисова', "ru", K / "tg-chibisova-roditeli.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("faber-mazlish", 'Как говорить с детьми, чтобы они учились', 'Э. Мазлиш, А. Фабер', "ru", K / "tg-faber-mazlish.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("marshall-disciplina", 'Дисциплина без стресса', 'Marvin Marshall', "ru", K / "tg-marshall-disciplina.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("yurkevich-lozh", 'Феномен лжи в детском возрасте', 'В. С. Юркевич, И. В. Емельянова', "ru", K / "tg-yurkevich-lozh.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("akmal-tarbiya", 'Tarbiyaning oltin kaliti (2020)', "Akmal Miravaz o'g'li", "uz", K / "tg-akmal-tarbiya.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("ota-onalik-sanati", "Ota-onalik san'ati (2019)", "M. Mo'minjon qizi va b.", "uz", K / "tg-ota-onalik-sanati.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("nazarova-bola-qalbi", "Bola qalbiga yo'l", 'S. Nazarova', "uz", K / "tg-nazarova-bola-qalbi.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("aliqulova-innovatsion", 'Innovatsion pedagogika', 'M. M. Aliqulova', "uz", K / "tg-aliqulova-innovatsion.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("chontakdagi-hikmatlar", "Cho'ntakdagi hikmatlar 1", 'P. Ergashev, B. Muhammadiev', "uz", K / "tg-chontakdagi-hikmatlar.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("ishmuhamedov-texnologiyalar", "Ta'lim va tarbiyada innovatsion pedagogik texnologiyalar", 'R. Ishmuhamedov', "uz", K / "tg-ishmuhamedov-texnologiyalar.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("mahmudov-nutq", "O'qituvchi nutq madaniyati", 'N. Mahmudov', "uz", K / "tg-mahmudov-nutq.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("muslimov-texnologiyalar", "Innovatsion ta'lim texnologiyalari", 'N. Muslimov va b.', "uz", K / "tg-muslimov-texnologiyalar.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("chicherina-erta-tashxis", 'Erta tashxis va ilk aralashuv', 'Ya. Chicherina va b.', "uz", K / "tg-chicherina-erta-tashxis.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("montessori-10", 'The 10 Guiding Principles of Montessori', '(Montessori pedagogikasi)', "en", K / "tg-montessori-10.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("amonashvili-10-no", 'Teacher Shalva Amonashvili and his 10 NO', 'Sh. Amonashvili', "en", K / "tg-amonashvili-10-no.pdf"),  # Telegram: PEDAGOGLAR UCHUN MAXSUS
    ("darsga-tayyormiz", "Darsga tayyormiz(mi)", "P. Ergashev, M. Mirzahmedov", "uz", D / "Darsga tayyormiz(mi).pdf"),
]
TARGET = 300
JUNK = re.compile(r"^(Trim Size:.*|.*\.tex V\d.*|k k k k|\d{1,3})$")


def clean(t):
    t = t.replace("\t", " ")
    t = re.sub(r"(\w)-\n(\w)", r"\1\2", t)
    lines = [l.strip() for l in t.splitlines() if l.strip() and not JUNK.match(l.strip())]
    return re.sub(r"[ ]{2,}", " ", " ".join(lines))


def sections(r):
    out = []
    def walk(o):
        for x in o:
            if isinstance(x, list): walk(x)
            else:
                try: out.append((r.get_destination_page_number(x) + 1, str(x.title).strip()))
                except Exception: pass
    try: walk(r.outline)
    except Exception: pass
    return sorted(out)


class _P:
    def __init__(self, t): self.t = t
    def extract_text(self): return self.t


class TxtBook:
    """Plain-text book (no pages): pseudo-pages of ~400 words; sections from 'Chapter N' headings."""
    def __init__(self, path):
        lines = path.read_text(errors="ignore").splitlines()
        self.pages, self.secs, buf, n = [], [], [], 0
        for l in lines:
            if re.match(r"^\s*Chapter [A-Z][a-z-]+(-[A-Za-z]+)?:", l):  # body headings ("Chapter One:"), not the TOC
                self.secs.append((len(self.pages) + 1, l.strip()[:80]))
            buf.append(l); n += len(l.split())
            if n >= 400: self.pages.append(_P("\n".join(buf))); buf, n = [], 0
        if buf: self.pages.append(_P("\n".join(buf)))


def pieces_for(bid, name, author, lang, path):
    if path.suffix == ".txt":
        r = TxtBook(path); secs = r.secs
    else:
        r = PdfReader(str(path)); secs = sections(r)
    raw_lines, out, buf, start, cur = [], [], [], None, None
    def sec_at(pg):
        s = None
        for p, t in secs:
            if p <= pg: s = t
        return s
    def flush():
        nonlocal buf, start
        t = " ".join(buf).strip()
        if len(t.split()) >= 30:
            out.append({"id": bid, "book": name, "author": author, "lang": lang, "page": start, "section": cur, "text": t})
        buf, start = [], None
    for i, pg in enumerate(r.pages, 1):
        t = clean(pg.extract_text() or "")
        raw_lines.append(f"## [p.{i}]\n{t}")
        s = sec_at(i)
        if s != cur: flush(); cur = s
        for sent in re.split(r"(?<=[.!?…»])\s+", t):
            if not sent: continue
            if start is None: start = i
            buf.append(sent)
            if len(" ".join(buf).split()) >= TARGET: flush()
    flush()
    (RAW / f"{bid}.txt").write_text(f"BOOK: {name}\nAUTHOR: {author}\nPDF: {path}\n\n" + "\n".join(raw_lines), encoding="utf-8")
    return out


def main():
    key = load_key()
    if not key: sys.exit("No OPENROUTER_API_KEY")
    old = json.loads((STORE / "pieces.json").read_text()) if (STORE / "pieces.json").exists() else []
    hashes_old = json.loads((STORE / "hashes.json").read_text()) if (STORE / "hashes.json").exists() else {}
    pieces, hashes = [], {}
    for bid, name, author, lang, path in BOOKS:
        st = path.stat(); h = f"{st.st_size}-{int(st.st_mtime)}"; hashes[bid] = h
        prev = [p for p in old if p["id"] == bid]
        if hashes_old.get(bid) == h and prev:
            pieces += prev; print(f"{bid}: unchanged ({len(prev)})"); continue
        new = pieces_for(bid, name, author, lang, path)
        words = sum(len(p["text"].split()) for p in new)
        print(f"{bid}: {len(new)} pieces, {words} words — embedding…", flush=True)
        vecs = embed([f"{p['book']} — {p['section'] or ''}: {p['text']}" for p in new], key)
        for i, (p, v) in enumerate(zip(new, vecs)):
            p["pid"] = f"{bid}#{i:04d}"; p["v_person"] = v
            loc = f"text part {p['page']}" if path.suffix == ".txt" else f"PDF p.{p['page']}"
            p["link"] = f"{name} ({author}), {loc}" + (f" — {p['section']}" if p["section"] else "")
            p["speaker"] = author; p["person"] = p["text"]; p["context"] = []
            p["title"] = name; p["format"] = "book"; p["series"] = bid; p["date"] = "0000"
        pieces += new
        (STORE / "pieces.json").write_text(json.dumps(pieces + [p for p in old if p["id"] not in hashes], ensure_ascii=False))
    docs = [tokenize((p.get("section") or "") + " " + p["text"]) for p in pieces]
    df = Counter(t for d in docs for t in set(d))
    (STORE / "pieces.json").write_text(json.dumps(pieces, ensure_ascii=False))
    (STORE / "bm25.json").write_text(json.dumps({"docs": docs, "df": df, "N": len(docs),
                                                 "avg_dl": sum(map(len, docs)) / max(1, len(docs))}))
    (STORE / "hashes.json").write_text(json.dumps(hashes, indent=1))
    print(f"The library is ready: {len(pieces)} pieces from {len(hashes)} books.")


if __name__ == "__main__":
    main()
