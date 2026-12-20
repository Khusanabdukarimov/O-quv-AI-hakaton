package api

import (
	"bytes"
	"compress/gzip"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/auth"
	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

// ---- Ekspert bazasi: lug'at, tillararo qidiruv, url, .gz yuklash ----

func TestGlossaryEnglish(t *testing.T) {
	cases := []struct{ q, want string }{
		{"Sinfimda shovqin juda ko'p, nima qilay?", "noise"},
		{"Синфимда шовқин жуда кўп", "noise"},
		{"Как работать с родителями, которые не приходят на собрание?", "parents"},
		{"Ota-onalar bilan qanday ishlash kerak?", "parents"},
		{"O'quvchilar uy vazifasini bajarmaydi", "homework"},
		{"Уй вазифасини текширишга вақт йўқ", "homework"},
		{"Formativ baholashni qanday o'tkazaman?", "formative"},
		{"Как давать обратную связь ученикам?", "feedback"},
		{"O'quvchilarda motivatsiya yo'q", "motivation"},
		{"Intizomni qanday saqlayman?", "discipline"},
		{"Zaif o'quvchiga qanday yordam beraman?", "struggling"},
		{"Первый урок в новом классе", "first"},
		{"Qo'l ko'tarmagan o'quvchidan so'rasam bo'ladimi?", "cold"},
	}
	for _, c := range cases {
		got := glossaryEnglish(c.q)
		if !strings.Contains(got, c.want) {
			t.Errorf("glossaryEnglish(%q) = %q, %q yo'q", c.q, got, c.want)
		}
	}
	for _, q := range []string{"Avtomobil moyini qanday almashtiraman?", "Ертага об-ҳаво қандай бўлади?", "Рецепт плова", "bahor keldi"} {
		if got := glossaryEnglish(q); got != "" {
			t.Errorf("glossaryEnglish(%q) = %q, bo'sh bo'lishi kerak edi", q, got)
		}
	}
	if got := glossaryEnglish("Qo'l ko'tarmagan o'quvchidan so'rasam bo'ladimi?"); !strings.HasPrefix(got, `"cold call" questioning`) {
		t.Errorf("ibora saqlanmadi: %q", got)
	}
	if got := ftsTermsLang(`"cold call" questioning`, true); len(got) != 2 || got[0] != "cold call" {
		t.Errorf("ftsTermsLang ibora: %q", got)
	}
	if len(glossary) < 100 {
		t.Errorf("lug'at juda kichik: %d", len(glossary))
	}
}

func expertLine(book, section, page, text, url string) string {
	b, _ := json.Marshal(bookChunk{Book: book, Section: section, Page: page, Text: text, Lang: "en", Script: "latn", URL: url})
	return string(b) + "\n"
}

var expertSample = expertLine("Doug Lemov — Teach Like a Champion 3.0", "7-bob: Building Ratio Through Questioning — texnika T34 Cold Call", "415",
	"Cold Call, the practice of calling on students regardless of whether they have raised their hand, is a profoundly important technique that keeps every student thinking and accountable.", "") +
	expertLine("Doug Lemov — Teach Like a Champion 3.0", "11-bob: High Behavioral Expectations — Verdicts", "560",
		"What to Do: give directions that are specific, concrete, sequential and observable so students follow them; manage noise and talking with a calm attention signal.", "") +
	expertLine("John Hattie — Visible Learning (2009)", "8-bob: The contributions from the curricula", "234",
		"Homework has an effect size of d = 0.29 overall, much lower in primary school than in secondary school.", "") +
	expertLine("Cult of Pedagogy: How to Talk to Parents", "Before the conference", "",
		"Call parents early in the year with good news so the first contact with families is positive.", "https://www.cultofpedagogy.com/parent-conferences/")

func expertServer(t *testing.T, files map[string][]byte) (*Server, string) {
	t.Helper()
	dir := t.TempDir()
	d, err := db.Open(filepath.Join(dir, "t.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { d.Close() })
	srv := New(d, auth.NewSigner("test", time.Hour), Config{UploadDir: filepath.Join(dir, "up")})
	kdir := filepath.Join(dir, "kn")
	_ = os.MkdirAll(kdir, 0o755)
	for name, b := range files {
		if err := os.WriteFile(filepath.Join(kdir, name), b, 0o644); err != nil {
			t.Fatal(err)
		}
	}
	return srv, kdir
}

func gz(t *testing.T, s string) []byte {
	var b bytes.Buffer
	w := gzip.NewWriter(&b)
	if _, err := w.Write([]byte(s)); err != nil {
		t.Fatal(err)
	}
	w.Close()
	return b.Bytes()
}

func TestLoadKnowledgeGzAndChunks(t *testing.T) {
	srv, kdir := expertServer(t, map[string][]byte{
		"chunks.jsonl":     []byte(sampleKnowledge),           // tools/ingest.py natijasi (3 bo'lak)
		"experts.jsonl.gz": gz(t, expertSample),               // tools/ingest_experts.py natijasi (4 bo'lak)
		"notes.json":       []byte(`{"book":"x","text":"y"}`), // .jsonl emas — o'qilmaydi
	})
	n, err := srv.LoadKnowledge(kdir)
	if err != nil || n != 7 {
		t.Fatalf("LoadKnowledge = %d, %v; 7 kutilgan", n, err)
	}
	// buzuq .gz — xato, jadval eski holicha qoladi
	if err := os.WriteFile(filepath.Join(kdir, "bad.jsonl.gz"), []byte("not gzip"), 0o644); err != nil {
		t.Fatal(err)
	}
	if _, err := srv.LoadKnowledge(kdir); err == nil {
		t.Fatal("buzuq .gz xato bermadi")
	}
	var cnt int
	_ = srv.db.QueryRow(`SELECT count(*) FROM book_chunks`).Scan(&cnt)
	if cnt != 7 {
		t.Fatalf("buzuq fayldan keyin jadval o'zgardi: %d", cnt)
	}
}

func TestSampleBooksDroppedWithRealLibrary(t *testing.T) {
	sample := chunkLine("Namuna manba: Sinfni boshqarish asoslari", "Diqqat signali", "", "O'qituvchi diqqat signalini kelishib oladi va shovqin kamayadi.", "uz", "latn")
	srv, kdir := expertServer(t, map[string][]byte{"chunks.jsonl": []byte(sample)})
	if n, err := srv.LoadKnowledge(kdir); err != nil || n != 1 {
		t.Fatalf("faqat namuna bo'lsa u qoladi: %d %v", n, err)
	}
	_ = os.WriteFile(filepath.Join(kdir, "experts.jsonl"), []byte(expertSample), 0o644)
	if n, err := srv.LoadKnowledge(kdir); err != nil || n != 4 {
		t.Fatalf("haqiqiy baza bilan namuna tashlanishi kerak: %d %v", n, err)
	}
}

func TestKnowledgeFilesPrefersNewer(t *testing.T) {
	dir := t.TempDir()
	plain, packed := filepath.Join(dir, "experts.jsonl"), filepath.Join(dir, "experts.jsonl.gz")
	_ = os.WriteFile(plain, []byte(expertSample), 0o644)
	_ = os.WriteFile(packed, gz(t, expertSample), 0o644)
	old := time.Now().Add(-time.Hour)
	_ = os.Chtimes(plain, old, old)
	fs, err := knowledgeFiles(dir)
	if err != nil || len(fs) != 1 || fs[0] != packed {
		t.Fatalf("knowledgeFiles = %v %v; faqat yangi .gz kutilgan", fs, err)
	}
	if fs, err := knowledgeFiles(filepath.Join(dir, "yoq")); err != nil || len(fs) != 0 {
		t.Fatalf("yo'q papka: %v %v", fs, err)
	}
}

func TestCrossLanguageSearch(t *testing.T) {
	srv, kdir := expertServer(t, map[string][]byte{"experts.jsonl": []byte(expertSample)})
	if _, err := srv.LoadKnowledge(kdir); err != nil {
		t.Fatal(err)
	}
	// O'zbekcha savol: o'zbekcha so'zlar inglizcha matnda yo'q, lekin lug'at "cold call" ni beradi.
	q := "Qo'l ko'tarmagan o'quvchidan so'rasam bo'ladimi?"
	if hits, _ := srv.searchBooks(q, 8); len(hits) != 0 {
		t.Fatalf("lug'atsiz o'zbekcha savol inglizcha kartani topmasligi kerak edi: %+v", hits)
	}
	hits, err := srv.searchKnowledge(q, glossaryEnglish(q), 8)
	if err != nil || len(hits) == 0 || !strings.Contains(hits[0].Section, "Cold Call") {
		t.Fatalf("searchKnowledge(%q) = %+v %v; Lemov Cold Call kutilgan", q, hits, err)
	}
	// Rus savoli → ota-onalar maqolasi, url bilan
	q = "Как наладить контакт с родителями?"
	hits, err = srv.searchKnowledge(q, glossaryEnglish(q), 8)
	if err != nil || len(hits) == 0 || hits[0].URL != "https://www.cultofpedagogy.com/parent-conferences/" {
		t.Fatalf("searchKnowledge(%q) = %+v %v; url bilan maqola kutilgan", q, hits, err)
	}
	// Kirill o'zbekcha → Hattie uy vazifasi
	q = "Уй вазифаси керакми?"
	hits, _ = srv.searchKnowledge(q, glossaryEnglish(q), 8)
	if len(hits) == 0 || !strings.HasPrefix(hits[0].Book, "John Hattie") {
		t.Fatalf("searchKnowledge(%q) = %+v; Hattie kutilgan", q, hits)
	}
	// Mavzudan tashqari savol — hech narsa
	for _, q := range []string{"Avtomobil moyini qanday almashtiraman?", "Рецепт плова на 10 человек", "Ertaga ob-havo qanday bo'ladi?"} {
		if hits, _ := srv.searchKnowledge(q, glossaryEnglish(q), 8); len(hits) != 0 {
			t.Errorf("mavzudan tashqari %q: %d ta manba", q, len(hits))
		}
	}
	// Inglizcha yo'lda bitta umumiy so'z yetmaydi (kamida 2 ta ma'noli so'z)
	if hits, _ := srv.searchBooksLang("car engine oil change calling", 8, true); len(hits) != 0 {
		t.Fatalf("bitta tasodifiy so'z bilan topildi: %+v", hits)
	}
}

func TestEnglishQueryTranslation(t *testing.T) {
	orig := translateFn
	t.Cleanup(func() { translateFn = orig })
	calls := 0
	translateFn = func(ctx context.Context, key, model, q string) (translation, error) {
		calls++
		if strings.Contains(q, "moy") {
			return translation{Education: false}, nil
		}
		if strings.Contains(q, "yuklama") {
			return translation{}, errors.New("tarmoq")
		}
		return translation{Education: true, Keywords: "cold call questioning"}, nil
	}
	translateMu.Lock()
	translateCache = map[string]translation{}
	translateMu.Unlock()

	q := "Javob bermaydigan bolalardan qanday so'rayman?"
	if got := englishQuery(context.Background(), "k", "m", q, q, "latin"); !strings.HasPrefix(got, "cold call questioning") {
		t.Fatalf("tarjima: %q", got)
	}
	// lug'at 3+ so'z bersa tarjima chaqirilmaydi
	if got := englishQuery(context.Background(), "k", "m", "Sinfda shovqin", "Sinfda shovqin", "latin"); !strings.Contains(got, "noise") || calls != 1 {
		t.Fatalf("lug'at yetarli: %q, %d chaqiruv", got, calls)
	}
	_ = englishQuery(context.Background(), "k", "m", q, q, "latin")
	if calls != 1 {
		t.Fatalf("kesh ishlamadi: %d chaqiruv", calls)
	}
	if got := englishQuery(context.Background(), "k", "m", "Mashina moyi", "Mashina moyi", "latin"); got != "" {
		t.Fatalf("ta'limga oid emas — inglizcha qidiruv bo'lmasligi kerak: %q", got)
	}
	// tarjima xatosi → faqat lug'at
	if got := englishQuery(context.Background(), "k", "m", "uy vazifasi yuklamasi", "uy vazifasi yuklamasi", "latin"); got != "homework" {
		t.Fatalf("xatoda lug'at kutilgan: %q", got)
	}
	// kalit yo'q → tarjima chaqirilmaydi
	before := calls
	if got := englishQuery(context.Background(), "", "m", "Ota-onalar majlisi", "Ota-onalar majlisi", "latin"); !strings.Contains(got, "parents") || calls != before {
		t.Fatalf("kalitsiz: %q (%d chaqiruv)", got, calls-before)
	}
}

func TestChatSourcesCarryURL(t *testing.T) {
	srv, kdir := expertServer(t, map[string][]byte{"experts.jsonl": []byte(expertSample)})
	if _, err := srv.LoadKnowledge(kdir); err != nil {
		t.Fatal(err)
	}
	q := "Ota-onalar bilan aloqa"
	chunks, _ := srv.searchKnowledge(q, glossaryEnglish(q), 8)
	if len(chunks) == 0 || chunks[0].URL == "" {
		t.Fatalf("url yo'q: %+v", chunks)
	}
	note := noteOf(chatContext{Script: "latin"}, chunks, time.Now())
	if !strings.Contains(note, "Article excerpts") {
		t.Fatalf("maqola uslub izohi yo'q:\n%s", note)
	}
	b, _ := json.Marshal(chatSource{Book: chunks[0].Book, URL: chunks[0].URL})
	if !strings.Contains(string(b), `"url":"https://www.cultofpedagogy.com/parent-conferences/"`) {
		t.Fatalf("chatSource JSON: %s", b)
	}
	// url bo'lmasa maydon chiqmaydi (eski mijozlar uchun)
	b, _ = json.Marshal(chatSource{Book: "x"})
	if strings.Contains(string(b), "url") {
		t.Fatalf("bo'sh url chiqdi: %s", b)
	}
}

func TestExpertHints(t *testing.T) {
	h := expertHints([]bookChunk{{Book: "Doug Lemov — Teach Like a Champion 3.0"}, {Book: "John Hattie — Visible Learning (2009)"}})
	for _, w := range []string{"Lemov", "Cold Call", "d = 0.40", "NOT these people"} {
		if !strings.Contains(h, w) {
			t.Errorf("hint: %q yo'q", w)
		}
	}
	if expertHints(nil) != "" || expertHints([]bookChunk{{Book: "Namuna manba"}}) != "" {
		t.Error("boshqa manbalar uchun izoh chiqmasligi kerak")
	}
	if !sectionOverlap("7-bob: Cold Call", "7-bob: Building Ratio Through Questioning — texnika T34 Cold Call") {
		t.Error("sectionOverlap: Cold Call")
	}
	if sectionOverlap("Pacing", "7-bob: Building Ratio Through Questioning") {
		t.Error("sectionOverlap: mos emas")
	}
}

// ---- Haqiqiy bazada qidiruv baholashi (eval): KNOWLEDGE_EVAL=<natija.md> bo'lsa ishlaydi ----

type kEvalCase struct {
	Q      string
	Expect string // kutilgan mavzu (qo'lda baholash uchun)
	Out    bool   // mavzudan tashqari: 0 manba kutiladi
}

var kEvalCases = []kEvalCase{
	{"Sinfimda shovqin juda ko'p, o'quvchilarni qanday tinchlantiraman?", "classroom noise / attention signal", false},
	{"В классе постоянно шумно, ученики болтают на уроке. Что делать?", "classroom noise / talking", false},
	{"Qo'l ko'tarmagan o'quvchidan savol so'rash to'g'rimi?", "Cold Call", false},
	{"Как спрашивать учеников, которые не поднимают руку?", "Cold Call", false},
	{"O'quvchilar uy vazifasini bajarmayapti, nima qilay?", "homework", false},
	{"Нужно ли задавать домашнее задание в начальной школе?", "homework (Hattie d)", false},
	{"Ota-onalar maktabga kelmaydi, ular bilan qanday aloqa o'rnataman?", "parents / families", false},
	{"Как говорить с родителями о плохом поведении ребёнка?", "parents + behavior", false},
	{"O'quvchilarda o'qishga motivatsiya yo'q, qanday qiziqtiraman?", "motivation / engagement", false},
	{"Ученикам скучно на уроке, как повысить мотивацию?", "motivation / boredom", false},
	{"O'quvchiga qanday qilib foydali fikr-mulohaza beraman?", "feedback", false},
	{"Как правильно давать обратную связь по письменным работам?", "feedback on writing", false},
	{"Sinfimda bitta zaif o'quvchi bor, hamma narsadan orqada qolyapti", "struggling student support", false},
	{"Formativ baholashni darsda qanday o'tkazaman?", "formative assessment", false},
	{"Как проверить, поняли ли ученики тему, до конца урока?", "check for understanding / exit ticket", false},
	{"Yangi sinf bilan birinchi darsni qanday boshlayman?", "first day / first lesson", false},
	{"Darsning boshida o'quvchilarni tezda ishga qanday jalb qilaman?", "Do Now / lesson opening", false},
	{"Ўқувчилар хато қилишдан қўрқишади, нима қилсам бўлади?", "culture of error", false},
	{"Как организовать групповую работу, чтобы работали все?", "group work", false},
	{"Telefon bilan chalg'iyotgan o'quvchilar bilan nima qilish kerak?", "cell phones / distraction", false},
	{"Avtomobil moyini qanday almashtiraman?", "—", true},
	{"Рецепт плова на 10 человек", "—", true},
	{"Ertaga Toshkentda ob-havo qanday bo'ladi?", "—", true},
	{"Bitkoin narxi oshadimi?", "—", true},
	{"Кто выиграл чемпионат мира по футболу?", "—", true},
}

func TestKnowledgeEval(t *testing.T) {
	out := os.Getenv("KNOWLEDGE_EVAL")
	if out == "" {
		t.Skip("KNOWLEDGE_EVAL=<natija.md> berilmagan")
	}
	d, err := db.Open(filepath.Join(t.TempDir(), "t.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()
	srv := New(d, auth.NewSigner("test", time.Hour), Config{UploadDir: t.TempDir()})
	t0 := time.Now()
	n, err := srv.LoadKnowledge(filepath.Join("..", "..", "knowledge"))
	if err != nil {
		t.Fatal(err)
	}
	load := time.Since(t0)
	var b strings.Builder
	fmt.Fprintf(&b, "Yuklash: %d bo'lak, %s (SQLite FTS5, test mashinasi).\n\n", n, load.Round(time.Millisecond))
	for i, c := range kEvalCases {
		en := glossaryEnglish(c.Q)
		t1 := time.Now()
		hits, err := srv.searchKnowledge(c.Q, en, 8)
		if err != nil {
			t.Fatal(err)
		}
		fmt.Fprintf(&b, "### %d. %s\n- kutilgan: %s · lug'at: `%s` · %d manba · %s\n", i+1, c.Q, c.Expect, en, len(hits), time.Since(t1).Round(time.Millisecond))
		for j, h := range hits {
			if j == 5 {
				break
			}
			pg := ""
			if h.Page != "" {
				pg = " (p." + h.Page + ")"
			}
			fmt.Fprintf(&b, "  %d. %s — %s%s\n", j+1, h.Book, h.Section, pg)
		}
		b.WriteString("\n")
	}
	if err := os.WriteFile(out, []byte(b.String()), 0o644); err != nil {
		t.Fatal(err)
	}
}

func TestScriptOfRussianShort(t *testing.T) {
	for q, want := range map[string]string{
		"Кто выиграл чемпионат мира по футболу?": "russian",
		"Рецепт плова на 10 человек":             "russian",
		"Синфимда шовқин жуда кўп":               "cyrillic",
		"Уй вазифаси керакми?":                   "cyrillic",
	} {
		if got := scriptOf(q); got != want {
			t.Errorf("scriptOf(%q) = %q, %q kutilgan", q, got, want)
		}
	}
}
