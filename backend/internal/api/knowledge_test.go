package api

import (
	"fmt"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/auth"
	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

func knowledgeServer(t *testing.T, jsonl string) (*Server, string) {
	t.Helper()
	dir := t.TempDir()
	d, err := db.Open(filepath.Join(dir, "t.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { d.Close() })
	if _, err := db.SeedIfEmpty(d, ExtractTags); err != nil {
		t.Fatal(err)
	}
	srv := New(d, auth.NewSigner("test", time.Hour), Config{UploadDir: filepath.Join(dir, "up")})
	kdir := filepath.Join(dir, "kn")
	_ = os.MkdirAll(kdir, 0o755)
	if err := os.WriteFile(filepath.Join(kdir, "chunks.jsonl"), []byte(jsonl), 0o644); err != nil {
		t.Fatal(err)
	}
	if _, err := srv.LoadKnowledge(kdir); err != nil {
		t.Fatal(err)
	}
	return srv, kdir
}

func chunkLine(book, section, page, text, lang, script string) string {
	return fmt.Sprintf(`{"book":%q,"section":%q,"page":%q,"text":%q,"lang":%q,"script":%q}`+"\n", book, section, page, text, lang, script)
}

var sampleKnowledge = chunkLine("Форматив баҳолаш", "1-БОБ. ЧИҚИШ ЧИПТАСИ", "3",
	"Дарс охирида ҳар бир ўқувчига кичик қоғоз берилади. Ўқувчи бугун нимани ўрганганини ёзади. Ўқитувчи чипталарни ўқиб, эртанги дарсни режалаштиради.", "uz", "cyrl") +
	chunkLine("Sinfni boshqarish asoslari", "1-BOB. DIQQAT SIGNALI", "5",
		"O'qituvchi o'quvchilar bilan bitta diqqat signalini kelishib oladi. Bu usul sinfdagi shovqinni tez kamaytiradi.", "uz", "latn") +
	chunkLine("Работа с родителями", "ГЛАВА 1. РОДИТЕЛЬСКОЕ СОБРАНИЕ", "7",
		"Учитель заранее сообщает родителям тему собрания. Собрание длится не более сорока минут.", "ru", "cyrl")

func TestCanonLatin(t *testing.T) {
	cases := map[string]string{
		"Ўқитувчи":      "oqituvchi",
		"O'qituvchi":    "oqituvchi",
		"Oʻqituvchi":    "oqituvchi",
		"ғоя":           "goya",
		"Ер юзи":        "yer yuzi",
		"Шовқин ҳақида": "shovqin haqida",
		"Чиқиш чиптаси": "chiqish chiptasi",
	}
	for in, want := range cases {
		if got := canonLatin(in); got != want {
			t.Errorf("canonLatin(%q) = %q, want %q", in, got, want)
		}
	}
	if a, b := ftsQuery("Чиқиш чиптаси нима?"), ftsQuery("Chiqish chiptasi nima?"); a != b {
		t.Fatalf("kirill va lotin so'rov bir xil bo'lishi kerak: %s | %s", a, b)
	}
	if got := stemUz("sinfimda"); got != "sinf" {
		t.Fatalf("stemUz: %s", got)
	}
}

func TestSearchAcrossScripts(t *testing.T) {
	srv, _ := knowledgeServer(t, sampleKnowledge)
	cases := []struct{ q, book string }{
		{"Chiqish chiptasi qanday o'tkaziladi?", "Форматив баҳолаш"},             // lotin savol → kirill kitob
		{"Синфдаги шовқинни қандай камайтираман?", "Sinfni boshqarish asoslari"}, // kirill savol → lotin kitob
		{"Как провести родительское собрание?", "Работа с родителями"},           // rus savol → rus kitob
	}
	for _, c := range cases {
		hits, err := srv.searchBooks(c.q, 8)
		if err != nil || len(hits) == 0 || hits[0].Book != c.book {
			t.Fatalf("%q: %+v %v", c.q, hits, err)
		}
	}
}

func TestSearchThresholdNoJunk(t *testing.T) {
	srv, _ := knowledgeServer(t, sampleKnowledge)
	for _, q := range []string{"Kimyo laboratoriyasida xavfsizlik qoidalari", "Футбол чемпионати натижалари", "kvant fizikasi"} {
		if hits, _ := srv.searchBooks(q, 8); len(hits) != 0 {
			t.Fatalf("%q: aloqasiz bo'laklar qaytdi: %+v", q, hits)
		}
	}
	// Ko'p so'zli savolda faqat bitta umumiy so'z mos kelsa — parcha berilmaydi.
	if hits, _ := srv.searchBooks("O'quvchilarning kimyo laboratoriyasida xavfsizlik texnikasi", 8); len(hits) != 0 {
		t.Fatalf("bitta umumiy so'z yetarli bo'lmasligi kerak: %+v", hits)
	}
}

func TestSearchPerBookCap(t *testing.T) {
	var b strings.Builder
	for i := 0; i < 6; i++ {
		b.WriteString(chunkLine("Bitta kitob", fmt.Sprintf("%d-bo'lim", i), fmt.Sprint(i+1), fmt.Sprintf("Diqqat signali va shovqin haqida %d-misol.", i), "uz", "latn"))
	}
	b.WriteString(chunkLine("Ikkinchi kitob", "Signal", "1", "Diqqat signali shovqinni kamaytiradi.", "uz", "latn"))
	srv, _ := knowledgeServer(t, b.String())
	hits, err := srv.searchBooks("diqqat signali shovqin", 8)
	if err != nil {
		t.Fatal(err)
	}
	per := map[string]int{}
	for _, h := range hits {
		per[h.Book]++
	}
	if per["Bitta kitob"] != perBookCap || per["Ikkinchi kitob"] != 1 {
		t.Fatalf("kitob bo'yicha cheklov: %v", per)
	}
}

func TestKnowledgeAdminReload(t *testing.T) {
	srv, kdir := knowledgeServer(t, sampleKnowledge)
	t.Setenv("KNOWLEDGE_DIR", kdir)
	ts := httptest.NewServer(srv.Handler())
	defer ts.Close()
	adm := loginAs(t, ts, "admin", "parol123")

	var st knowledgeStatus
	if c := call(t, ts, "GET", "/admin/knowledge", adm.Token, nil, &st); c != 200 || st.TotalChunks != 3 || len(st.Books) != 3 || st.LoadedAt == "" {
		t.Fatalf("status: %d %+v", c, st)
	}
	if c := call(t, ts, "POST", "/admin/knowledge/reload", login(t, ts), nil, nil); c != 403 {
		t.Fatalf("oddiy foydalanuvchi qayta yuklay olmasligi kerak: %d", c)
	}
	if c := call(t, ts, "POST", "/admin/knowledge/reload", "", nil, nil); c != 401 {
		t.Fatalf("tokensiz: %d", c)
	}
	// Yangi kitob qo'shildi — server qayta ishga tushmasdan yuklanadi
	more := sampleKnowledge + chunkLine("Yangi kitob", "Kirish", "1", "Loyiha asosida o'qitish o'quvchilarni mustaqil izlanishga undaydi.", "uz", "latn") +
		chunkLine("Yangi kitob", "Bosqichlar", "2", "Loyiha bosqichlari: rejalashtirish, izlanish, taqdimot.", "uz", "latn")
	_ = os.WriteFile(filepath.Join(kdir, "chunks.jsonl"), []byte(more), 0o644)
	if c := call(t, ts, "POST", "/admin/knowledge/reload", adm.Token, nil, &st); c != 200 || st.TotalChunks != 5 || len(st.Books) != 4 {
		t.Fatalf("reload: %d %+v", c, st)
	}
	for _, b := range st.Books {
		if b.Book == "Yangi kitob" && (b.Chunks != 2 || b.Pages != 2 || b.Lang != "uz-latn") {
			t.Fatalf("kitob ma'lumoti: %+v", b)
		}
	}
	if hits, _ := srv.searchBooks("Loyiha asosida o'qitish", 8); len(hits) == 0 || hits[0].Book != "Yangi kitob" {
		t.Fatalf("yangi kitob qidiruvda yo'q: %+v", hits)
	}
}

// TestKnowledgeQASamples — haqiqiy ingest natijasi bilan qo'lda tekshirish:
// KNOWLEDGE_QA_DIR=../_work/qa/kn go test ./internal/api -run QASamples -v
func TestKnowledgeQASamples(t *testing.T) {
	dir := os.Getenv("KNOWLEDGE_QA_DIR")
	if dir == "" {
		t.Skip("KNOWLEDGE_QA_DIR berilmagan")
	}
	data, err := os.ReadFile(filepath.Join(dir, "chunks.jsonl"))
	if err != nil {
		t.Fatal(err)
	}
	srv, _ := knowledgeServer(t, string(data))
	for _, q := range []string{
		"Chiqish chiptasi nima?", "Ўзаро баҳолаш қандай ўтказилади?", "Sinfda shovqinni qanday kamaytiraman?",
		"Синф қоидаларини қандай ёзиш керак?", "Ota-onalar majlisi qancha davom etadi?", "Родительское собрание сколько длится?",
		"O'quvchini qanday maqtash kerak?", "Kimyo laboratoriyasida xavfsizlik", "Matematikadan olimpiadaga tayyorlash",
	} {
		hits, err := srv.searchBooks(q, 8)
		if err != nil {
			t.Fatal(err)
		}
		var got []string
		for _, h := range hits {
			got = append(got, fmt.Sprintf("%s / %s / bet %s", h.Book, h.Section, h.Page))
		}
		if len(got) == 0 {
			got = []string{"(hech narsa — kitoblarda yo'q)"}
		}
		t.Logf("%s\n    → %s", q, strings.Join(got, "\n    → "))
	}
}
