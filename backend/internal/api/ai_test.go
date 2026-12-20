package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/auth"
	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

// fakeGemini Gemini generateContent ga o'xshab javob beradi va kelgan so'rovni tekshiradi.
func fakeGemini(t *testing.T, payload string, status int) *httptest.Server {
	t.Helper()
	gs := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("x-goog-api-key") != "test-key" {
			t.Errorf("kalit sarlavhada kelmadi")
		}
		if strings.Contains(r.URL.String(), "test-key") {
			t.Errorf("kalit URL ga tushib qoldi")
		}
		if !strings.HasSuffix(r.URL.Path, "/models/test-model:generateContent") {
			t.Errorf("yo'l: %s", r.URL.Path)
		}
		var body struct {
			GenerationConfig struct {
				ResponseMimeType string         `json:"responseMimeType"`
				ResponseSchema   map[string]any `json:"responseSchema"`
			} `json:"generationConfig"`
		}
		_ = json.NewDecoder(r.Body).Decode(&body)
		if body.GenerationConfig.ResponseMimeType != "application/json" || body.GenerationConfig.ResponseSchema == nil {
			t.Errorf("JSON rejimi yoqilmagan")
		}
		w.WriteHeader(status)
		resp := map[string]any{"candidates": []any{map[string]any{"content": map[string]any{"parts": []any{map[string]any{"text": payload}}}}}}
		_ = json.NewEncoder(w).Encode(resp)
	}))
	t.Cleanup(gs.Close)
	old := geminiBase
	geminiBase = gs.URL
	t.Cleanup(func() { geminiBase = old })
	return gs
}

func login(t *testing.T, ts *httptest.Server) string {
	t.Helper()
	var a authResp
	if c := call(t, ts, "POST", "/auth/login", "", map[string]string{"username": "dilnoza", "password": "parol123"}, &a); c != 200 {
		t.Fatalf("login %d", c)
	}
	return a.Token
}

type errResp struct {
	Error struct{ Code, Message string } `json:"error"`
}

func TestAIAssist(t *testing.T) {
	ts := setup(t)
	tok := login(t, ts)
	body := map[string]any{"tool": "lesson_plan", "subject": "Matematika", "grade": 6, "topic": "Kasrlarni qo'shish"}

	// Tokensiz — 401
	if c := call(t, ts, "POST", "/ai/assist", "", body, nil); c != 401 {
		t.Fatalf("tokensiz: %d", c)
	}

	// Kalit yo'q — 503 ai_off
	t.Setenv("GEMINI_API_KEY", "")
	var e errResp
	if c := call(t, ts, "POST", "/ai/assist", tok, body, &e); c != 503 || e.Error.Code != "ai_off" {
		t.Fatalf("kalitsiz: %d %+v", c, e)
	}

	t.Setenv("GEMINI_API_KEY", "test-key")
	t.Setenv("GEMINI_MODEL", "test-model")

	// Validatsiya
	bad := []map[string]any{
		{"tool": "poem", "grade": 6, "topic": "x"},
		{"tool": "quiz", "grade": 6, "topic": ""},
		{"tool": "quiz", "grade": 13, "topic": "x"},
		{"tool": "quiz", "grade": 6, "topic": "x", "count": 7},
	}
	for _, b := range bad {
		if c := call(t, ts, "POST", "/ai/assist", tok, b, nil); c != 422 {
			t.Fatalf("validatsiya %v: %d", b, c)
		}
	}

	// Dars rejasi
	fakeGemini(t, `{"title":"Kasrlarni qo'shish","goal":"Maqsad","materials":["Doska"],"stages":[{"name":"Kirish","minutes":5,"activity":"Salom"},{"name":"Yangi mavzu","minutes":40,"activity":"Tushuntirish"}],"homework":"5-mashq"}`, 200)
	var lp aiResponse
	if c := call(t, ts, "POST", "/ai/assist", tok, body, &lp); c != 200 {
		t.Fatalf("lesson_plan: %d", c)
	}
	if lp.Source != "gemini" || lp.Model != "test-model" || lp.LessonPlan == nil || len(lp.LessonPlan.Stages) != 2 || lp.LessonPlan.Stages[1].Minutes != 40 {
		t.Fatalf("lesson_plan javobi: %+v", lp)
	}

	// Test savollari (```json o'rami bilan ham o'qiladi, ortiqcha savol kesiladi)
	q := `{"question":"1/2+1/2?","options":["1","2","1/4","0"],"answer":0,"explanation":"Ikki yarim — bir butun"}`
	fakeGemini(t, "```json\n{\"title\":\"Test\",\"questions\":["+strings.Repeat(q+",", 5)+q+"]}\n```", 200)
	var qz aiResponse
	if c := call(t, ts, "POST", "/ai/assist", tok, map[string]any{"tool": "quiz", "subject": "Matematika", "grade": 6, "topic": "Kasrlar", "count": 5}, &qz); c != 200 {
		t.Fatalf("quiz: %d", c)
	}
	if qz.Quiz == nil || len(qz.Quiz.Questions) != 5 || len(qz.Quiz.Questions[0].Options) != 4 {
		t.Fatalf("quiz javobi: %+v", qz)
	}

	// Yaroqsiz test (3 variant) — 502
	fakeGemini(t, `{"title":"T","questions":[{"question":"?","options":["a","b","c"],"answer":0,"explanation":""}]}`, 200)
	if c := call(t, ts, "POST", "/ai/assist", tok, map[string]any{"tool": "quiz", "grade": 6, "topic": "x"}, &e); c != 502 || e.Error.Code != "ai_error" {
		t.Fatalf("yaroqsiz quiz: %d", c)
	}

	// Sodda tushuntirish
	fakeGemini(t, `{"title":"Kasr","text":"Kasr — butunning bir qismi.","example":"Pitsa","key_points":["a","b","c"]}`, 200)
	var ex aiResponse
	if c := call(t, ts, "POST", "/ai/assist", tok, map[string]any{"tool": "explain", "grade": 5, "topic": "Kasr"}, &ex); c != 200 || ex.Explanation == nil || ex.Explanation.Example != "Pitsa" {
		t.Fatalf("explain: %d %+v", c, ex)
	}

	// Gemini xatosi — 502
	fakeGemini(t, `{}`, 500)
	if c := call(t, ts, "POST", "/ai/assist", tok, body, &e); c != 502 || e.Error.Code != "ai_error" {
		t.Fatalf("gemini 500: %d", c)
	}
}

func TestFTSQuery(t *testing.T) {
	if q := ftsQuery("Formativ baholashni qanday boshlayman?"); q != `"format"* OR "bahola"* OR "boshla"*` {
		t.Fatalf("ftsQuery: %s", q)
	}
	if q := ftsQuery(`"; DROP TABLE x; --`); strings.ContainsAny(q, ";-") {
		t.Fatalf("tozalanmagan: %s", q)
	}
}

func TestAIChat(t *testing.T) {
	dir := t.TempDir()
	d, err := db.Open(filepath.Join(dir, "t.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()
	if _, err := db.SeedIfEmpty(d, ExtractTags); err != nil {
		t.Fatal(err)
	}
	srv := New(d, auth.NewSigner("test", time.Hour), Config{UploadDir: filepath.Join(dir, "up")})
	kdir := filepath.Join(dir, "kn")
	_ = os.MkdirAll(kdir, 0o755)
	_ = os.WriteFile(filepath.Join(kdir, "chunks.jsonl"), []byte(
		`{"book":"Namuna manba: Sinfni boshqarish asoslari","section":"Diqqat signali","page":"","text":"Bitta kelishilgan diqqat signali sinfdagi shovqinni kamaytiradi."}`+"\n"+
			`{"book":"Namuna manba: Formativ baholash asoslari","section":"Chiqish chiptasi","page":"12","text":"Dars oxirida chiqish chiptasi beriladi."}`+"\n"), 0o644)
	if n, err := srv.LoadKnowledge(kdir); err != nil || n != 2 {
		t.Fatalf("LoadKnowledge: %d %v", n, err)
	}
	// BM25 (FTS5) qidiruvi: qo'shimchali so'z ham topiladi
	if hits, err := srv.searchBooks("Sinfdagi shovqinni qanday kamaytiraman?", 8); err != nil || len(hits) == 0 || hits[0].Section != "Diqqat signali" {
		t.Fatalf("searchBooks: %+v %v", hits, err)
	}
	if hits, _ := srv.searchBooks("kimyo laboratoriya", 8); len(hits) != 0 {
		t.Fatalf("mos emas: %+v", hits)
	}

	ts := httptest.NewServer(srv.Handler())
	defer ts.Close()
	tok := login(t, ts)
	body := map[string]any{"messages": []map[string]string{
		{"role": "assistant", "text": "Salom! Qanday yordam beray?"},
		{"role": "user", "text": "Sinfdagi shovqinni qanday kamaytiraman?"},
	}}
	if c := call(t, ts, "POST", "/ai/chat", "", body, nil); c != 401 {
		t.Fatalf("tokensiz: %d", c)
	}
	t.Setenv("GEMINI_API_KEY", "")
	var e errResp
	if c := call(t, ts, "POST", "/ai/chat", tok, body, &e); c != 503 || e.Error.Code != "ai_off" {
		t.Fatalf("kalitsiz: %d %+v", c, e)
	}
	t.Setenv("GEMINI_API_KEY", "test-key")
	t.Setenv("GEMINI_MODEL", "test-model")
	t.Setenv("GEMINI_HARD_MODEL", "")
	if c := call(t, ts, "POST", "/ai/chat", tok, map[string]any{"messages": []map[string]string{{"role": "assistant", "text": "x"}}}, nil); c != 422 {
		t.Fatalf("faqat assistant: %d", c)
	}

	answer := `{"reply":"1. Diqqat signalini kelishing [Namuna manba: Sinfni boshqarish asoslari, Diqqat signali].","sources":[{"book":"Namuna manba: Sinfni boshqarish asoslari","section":"Diqqat signali"},{"book":"To'qima kitob","section":"1"}],"covered":true,"clarify":null,"needs_expert":false}`
	var got struct {
		Contents []struct {
			Role  string
			Parts []struct{ Text string }
		}
	}
	gs := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.Header.Get("x-goog-api-key") != "test-key" {
			t.Errorf("kalit sarlavhada emas")
		}
		_ = json.NewDecoder(r.Body).Decode(&got)
		_ = json.NewEncoder(w).Encode(map[string]any{"candidates": []any{map[string]any{"content": map[string]any{"parts": []any{
			map[string]any{"text": "ichki fikr", "thought": true},
			map[string]any{"text": answer},
		}}}}})
	}))
	defer gs.Close()
	old := geminiBase
	geminiBase = gs.URL
	defer func() { geminiBase = old }()

	var out chatResponse
	if c := call(t, ts, "POST", "/ai/chat", tok, body, &out); c != 200 {
		t.Fatalf("chat: %d", c)
	}
	if !strings.HasPrefix(out.Reply, "1. Diqqat signalini") || out.Source != "gemini" || out.Covered == nil || !*out.Covered || out.Clarify != nil {
		t.Fatalf("javob: %+v", out)
	}
	if len(out.Sources) != 1 || out.Sources[0].Section != "Diqqat signali" || out.Sources[0].Snippet == "" {
		t.Fatalf("manbalar (to'qima kitob tashlanishi kerak): %+v", out.Sources)
	}
	// boshidagi assistant xabari tashlanadi; savol alohida, manbalar oxirgi alohida navbatda
	if len(got.Contents) != 2 || got.Contents[0].Parts[0].Text != "Sinfdagi shovqinni qanday kamaytiraman?" ||
		!strings.Contains(got.Contents[1].Parts[0].Text, `<parcha kitob="Namuna manba: Sinfni boshqarish asoslari"`) {
		t.Fatalf("gemini so'rovi: %+v", got.Contents)
	}

	// covered=false → advisor_gaps ga yoziladi
	answer = `{"reply":"Bazadagi kitoblarda bu haqda ma'lumot topilmadi.","sources":[],"covered":false,"clarify":"Qaysi sinf?","needs_expert":false}`
	if c := call(t, ts, "POST", "/ai/chat", tok, map[string]any{"messages": []map[string]string{{"role": "user", "text": "Kimyo laboratoriyasi xavfsizligi"}}}, &out); c != 200 || out.Covered == nil || *out.Covered || out.Clarify == nil {
		t.Fatalf("covered=false: %d %+v", c, out)
	}
	var gaps struct{ Items []struct{ Question string } }
	if c := call(t, ts, "GET", "/ai/gaps", tok, nil, &gaps); c != 200 || len(gaps.Items) != 1 || gaps.Items[0].Question != "Kimyo laboratoriyasi xavfsizligi" {
		t.Fatalf("gaps: %d %+v", c, gaps)
	}

	// o'qib bo'lmaydigan javob — 502 (taxmin qilinmaydi)
	answer = `bu JSON emas`
	if c := call(t, ts, "POST", "/ai/chat", tok, body, &e); c != 502 {
		t.Fatalf("yaroqsiz: %d", c)
	}
}
