package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"sync"
	"testing"
)

// orReq — soxta OpenRouter serveriga kelgan so'rov.
type orReq struct {
	Auth, Referer, Title string
	Body                 struct {
		Model          string         `json:"model"`
		Messages       []struct{ Role, Content string }
		ResponseFormat map[string]any `json:"response_format"`
		Reasoning      map[string]any `json:"reasoning"`
	}
}

// fakeOpenRouter chat/completions ga o'xshab javob beradi; reply har so'rov uchun (status, content) qaytaradi.
func fakeOpenRouter(t *testing.T, reply func(q orReq) (int, string)) *[]orReq {
	t.Helper()
	var mu sync.Mutex
	reqs := &[]orReq{}
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path != "/chat/completions" || r.Method != http.MethodPost {
			t.Errorf("yo'l: %s %s", r.Method, r.URL.Path)
		}
		var q orReq
		q.Auth, q.Referer, q.Title = r.Header.Get("Authorization"), r.Header.Get("HTTP-Referer"), r.Header.Get("X-Title")
		_ = json.NewDecoder(r.Body).Decode(&q.Body)
		mu.Lock()
		*reqs = append(*reqs, q)
		mu.Unlock()
		code, content := reply(q)
		w.WriteHeader(code)
		if code != 200 {
			_ = json.NewEncoder(w).Encode(map[string]any{"error": map[string]any{"code": code, "message": "xato"}})
			return
		}
		_ = json.NewEncoder(w).Encode(map[string]any{"choices": []any{map[string]any{"message": map[string]any{"role": "assistant", "content": content}}}})
	}))
	t.Cleanup(srv.Close)
	old := openrouterBase
	openrouterBase = srv.URL
	t.Cleanup(func() { openrouterBase = old })
	// Gemini ga hech narsa ketmasligi kerak
	gs := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		t.Errorf("OpenRouter tanlanganda Gemini chaqirildi")
		w.WriteHeader(500)
	}))
	t.Cleanup(gs.Close)
	oldG := geminiBase
	geminiBase = gs.URL
	t.Cleanup(func() { geminiBase = oldG })
	return reqs
}

func setOR(t *testing.T) {
	t.Setenv("AI_PROVIDER", "")
	t.Setenv("GEMINI_API_KEY", "gem-key") // ikkalasi bor — OpenRouter ustun
	t.Setenv("OPENROUTER_API_KEY", "or-test-key")
	t.Setenv("OPENROUTER_MODEL", "")
	t.Setenv("OPENROUTER_HARD_MODEL", "")
}

const orPlan = `{"title":"Kasrlarni qo'shish","goal":"Kasrlarni qo'shishni o'rganish","materials":["doska"],"stages":[{"name":"Kirish","minutes":45,"activity":"Tushuntirish"}],"homework":"5-mashq"}`

func TestAIProviderSelection(t *testing.T) {
	cases := []struct {
		force, or, gem, want, model string
	}{
		{"", "", "", "", "gemini-3.8-flash"},
		{"", "", "g", "gemini", "gemini-3.8-flash"},
		{"", "o", "", "openrouter", defaultOpenRouterModel},
		{"", "o", "g", "openrouter", defaultOpenRouterModel},
		{"gemini", "o", "g", "gemini", "gemini-3.8-flash"},
		{"OpenRouter", "", "g", "openrouter", defaultOpenRouterModel},
	}
	for _, c := range cases {
		t.Setenv("AI_PROVIDER", c.force)
		t.Setenv("OPENROUTER_API_KEY", c.or)
		t.Setenv("GEMINI_API_KEY", c.gem)
		t.Setenv("OPENROUTER_MODEL", "")
		t.Setenv("GEMINI_MODEL", "")
		if got := aiProvider(); got != c.want {
			t.Errorf("%+v: provayder %q", c, got)
		}
		if _, m := aiCreds(); m != c.model {
			t.Errorf("%+v: model %q", c, m)
		}
	}
	t.Setenv("AI_PROVIDER", "openrouter")
	t.Setenv("OPENROUTER_API_KEY", "")
	t.Setenv("GEMINI_API_KEY", "g")
	if k, _ := aiCreds(); k != "" {
		t.Errorf("majburiy openrouter kalitsiz bo'lsa kalit bo'sh bo'lishi kerak")
	}
	t.Setenv("AI_PROVIDER", "")
	t.Setenv("OPENROUTER_MODEL", "x/y")
	t.Setenv("OPENROUTER_API_KEY", "o")
	t.Setenv("OPENROUTER_HARD_MODEL", "x/hard")
	t.Setenv("GEMINI_HARD_MODEL", "g-hard")
	if _, m := aiCreds(); m != "x/y" || aiHardModel() != "x/hard" {
		t.Errorf("OPENROUTER_MODEL/HARD: %q %q", m, aiHardModel())
	}
}

func TestToJSONSchema(t *testing.T) {
	js := toJSONSchema(chatSchema)
	b, _ := json.Marshal(js)
	s := string(b)
	for _, want := range []string{`"type":"object"`, `"additionalProperties":false`, `"clarify":{"type":["string","null"]}`, `"type":"array"`} {
		if !strings.Contains(s, want) {
			t.Errorf("sxemada yo'q %s:\n%s", want, s)
		}
	}
	if strings.Contains(s, "OBJECT") || strings.Contains(s, "STRING") || strings.Contains(s, "nullable") {
		t.Errorf("Gemini kalit so'zlari qolib ketdi: %s", s)
	}
	// strict: barcha xususiyatlar required; majburiy bo'lmagani null bo'la oladi
	g := map[string]any{"type": "OBJECT", "properties": map[string]any{"a": map[string]any{"type": "STRING"}, "b": map[string]any{"type": "INTEGER"},
		"k": map[string]any{"type": "STRING", "enum": []string{"x", "y"}}}, "required": []string{"a", "k"}}
	b, _ = json.Marshal(toJSONSchema(g))
	if got := string(b); !strings.Contains(got, `"required":["a","b","k"]`) || !strings.Contains(got, `"b":{"type":["integer","null"]}`) || !strings.Contains(got, `"enum":["x","y"]`) {
		t.Errorf("aylantirish: %s", got)
	}
}

func TestOpenRouterAssist(t *testing.T) {
	ts := setup(t)
	tok := login(t, ts)
	setOR(t)
	reqs := fakeOpenRouter(t, func(orReq) (int, string) { return 200, "```json\n" + orPlan + "\n```" })
	body := map[string]any{"tool": "lesson_plan", "subject": "Matematika", "grade": 6, "topic": "Kasrlarni qo'shish"}
	var out aiResponse
	if c := call(t, ts, "POST", "/ai/assist", tok, body, &out); c != 200 || out.LessonPlan == nil || out.LessonPlan.Title != "Kasrlarni qo'shish" {
		t.Fatalf("assist: %d %+v", c, out)
	}
	if len(*reqs) != 1 {
		t.Fatalf("so'rovlar: %d", len(*reqs))
	}
	q := (*reqs)[0]
	if q.Auth != "Bearer or-test-key" || q.Referer != "https://oquvai.data365dashboard.uz" || q.Title != "OquvAI" {
		t.Errorf("sarlavhalar: %q %q %q", q.Auth, q.Referer, q.Title)
	}
	if q.Body.Model != defaultOpenRouterModel {
		t.Errorf("model: %q", q.Body.Model)
	}
	if len(q.Body.Messages) != 2 || q.Body.Messages[0].Role != "system" || q.Body.Messages[0].Content != aiSystem || q.Body.Messages[1].Role != "user" || !strings.Contains(q.Body.Messages[1].Content, "Kasrlarni qo'shish") {
		t.Errorf("xabarlar: %+v", q.Body.Messages)
	}
	rf := q.Body.ResponseFormat
	js, _ := rf["json_schema"].(map[string]any)
	if rf["type"] != "json_schema" || js == nil || js["strict"] != true || js["name"] == "" {
		t.Fatalf("response_format: %+v", rf)
	}
	if sch, _ := js["schema"].(map[string]any); sch["type"] != "object" || sch["additionalProperties"] != false {
		t.Errorf("sxema: %+v", sch)
	}
	if q.Body.Reasoning["effort"] != "low" {
		t.Errorf("reasoning: %+v", q.Body.Reasoning)
	}
}

func TestOpenRouterJSONObjectFallback(t *testing.T) {
	ts := setup(t)
	tok := login(t, ts)
	setOR(t)
	t.Setenv("OPENROUTER_MODEL", "some/model")
	reqs := fakeOpenRouter(t, func(q orReq) (int, string) {
		if q.Body.ResponseFormat["type"] == "json_schema" {
			return 400, ""
		}
		return 200, orPlan
	})
	body := map[string]any{"tool": "lesson_plan", "subject": "Matematika", "grade": 6, "topic": "Kasrlarni qo'shish"}
	var out aiResponse
	if c := call(t, ts, "POST", "/ai/assist", tok, body, &out); c != 200 || out.LessonPlan == nil {
		t.Fatalf("fallback: %d %+v", c, out)
	}
	if len(*reqs) != 2 {
		t.Fatalf("2 ta so'rov kutilgan: %d", len(*reqs))
	}
	q := (*reqs)[1]
	if q.Body.Model != "some/model" || q.Body.ResponseFormat["type"] != "json_object" {
		t.Errorf("2-so'rov: %q %+v", q.Body.Model, q.Body.ResponseFormat)
	}
	if sys := q.Body.Messages[0].Content; !strings.HasPrefix(sys, aiSystem) || !strings.Contains(sys, "JSON Schema") || !strings.Contains(sys, `"stages"`) {
		t.Errorf("sxema tizim matnida yo'q: %s", sys)
	}
}

func TestOpenRouterNoCredit(t *testing.T) {
	ts := setup(t)
	tok := login(t, ts)
	setOR(t)
	fakeOpenRouter(t, func(orReq) (int, string) { return 402, "" })
	var e errResp
	body := map[string]any{"tool": "explain", "subject": "Fizika", "grade": 7, "topic": "Bosim"}
	if c := call(t, ts, "POST", "/ai/assist", tok, body, &e); c != 502 || e.Error.Message != "AI hisobida mablag' tugagan" {
		t.Fatalf("assist 402: %d %+v", c, e)
	}
	e = errResp{}
	chat := map[string]any{"messages": []map[string]string{{"role": "user", "text": "Sinfda shovqin ko'p"}}}
	if c := call(t, ts, "POST", "/ai/chat", tok, chat, &e); c != 502 || e.Error.Message != "AI hisobida mablag' tugagan" {
		t.Fatalf("chat 402: %d %+v", c, e)
	}
}

func TestOpenRouterChatHistoryAndHardModel(t *testing.T) {
	ts := setup(t)
	tok := login(t, ts)
	setOR(t)
	t.Setenv("OPENROUTER_MODEL", "base/m")
	t.Setenv("OPENROUTER_HARD_MODEL", "hard/m")
	reqs := fakeOpenRouter(t, func(q orReq) (int, string) {
		if q.Body.Model == "base/m" {
			return 503, ""
		}
		return 200, `{"reply":"Chiqish chiptasini bering.","sources":[],"covered":false,"clarify":null,"needs_expert":false}`
	})
	chat := map[string]any{"messages": []map[string]string{
		{"role": "user", "text": "Salom"},
		{"role": "assistant", "text": "Va alaykum assalom!"},
		{"role": "user", "text": "Dars oxirida qanday tekshiraman?"},
	}}
	var out chatResponse
	if c := call(t, ts, "POST", "/ai/chat", tok, chat, &out); c != 200 || out.Model != "hard/m" || out.Reply != "Chiqish chiptasini bering." {
		t.Fatalf("chat: %d %+v", c, out)
	}
	if len(*reqs) != 2 || (*reqs)[0].Body.Model != "base/m" || (*reqs)[1].Body.Model != "hard/m" {
		t.Fatalf("5xx dan keyin kuchli modelga o'tish kerak: %d", len(*reqs))
	}
	var roles []string
	for _, m := range (*reqs)[1].Body.Messages {
		roles = append(roles, m.Role)
	}
	if got := strings.Join(roles, ","); got != "system,user,assistant,user,user" {
		t.Errorf("rollar: %s", got)
	}
	if (*reqs)[1].Body.Messages[0].Content != chatSystem {
		t.Errorf("tizim matni chatSystem emas")
	}
}

func TestAIOffWhenForcedProviderHasNoKey(t *testing.T) {
	ts := setup(t)
	tok := login(t, ts)
	t.Setenv("AI_PROVIDER", "openrouter")
	t.Setenv("OPENROUTER_API_KEY", "")
	t.Setenv("GEMINI_API_KEY", "gem-key")
	var e errResp
	body := map[string]any{"tool": "explain", "subject": "Fizika", "grade": 7, "topic": "Bosim"}
	if c := call(t, ts, "POST", "/ai/assist", tok, body, &e); c != 503 || e.Error.Code != "ai_off" {
		t.Fatalf("ai_off: %d %+v", c, e)
	}
}
