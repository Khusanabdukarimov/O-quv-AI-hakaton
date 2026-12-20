package api

import (
	"context"
	"encoding/json"
	"net/http"
	"os"
	"strings"
	"testing"
)

const fakeVideoLesson = `{"title":"Kasrlarni qo'shish","scenes":[
{"kind":"title","title":"Kasrlarni qo'shish","subtitle":"Matematika · 6-sinf","say":["Salom, bugun kasrlarni qo'shamiz.","Bu juda oson va qiziq."]},
{"kind":"definition","term":"Kasr","text":"Butunning teng bo'laklaridan bir nechtasini bildiruvchi son.","keys":["teng bo'laklaridan"],"say":["Kasr nima?","Kasr butunning teng bo'laklarini bildiradi.","Asosiy so'z: teng bo'laklar.","Ta'rif qisqa va aniq."]},
{"kind":"bullets","title":"Qoida","items":["Maxrajlarni tenglashtiring","Suratlarni qo'shing","Natijani qisqartiring"],"say":["Avval maxrajlarni tenglashtiramiz.","Keyin suratlarni qo'shamiz.","Oxirida javobni qisqartiramiz."]},
{"kind":"checkpoint","question":"1/4 + 2/4 nechaga teng?","options":["3/4","3/8","1/2"],"answer":"3/4","explain":["To'g'ri javob 3/4.","Maxrajlar bir xil, suratlarni qo'shamiz."],"say":["Endi navbat sizda, javobni tanlang."]},
{"kind":"summary","title":"Xulosa","items":["Maxraj bir xil bo'lsin","Suratlar qo'shiladi","Javob qisqartiriladi"],"say":["Birinchi: maxraj bir xil.","Ikkinchi: suratlar qo'shiladi.","Uchinchi: javobni qisqartiring."]},
{"kind":"graph","say":["bu tashlab ketiladi"]}]}`

func TestAIVideo(t *testing.T) {
	ts := setup(t)
	tok := login(t, ts)

	// kalitsiz: 503 ai_off
	t.Setenv("GEMINI_API_KEY", "")
	var e errResp
	if c := call(t, ts, "POST", "/ai/video", tok, map[string]any{"subject": "Matematika", "grade": 6, "topic": "Kasrlar"}, &e); c != 503 || e.Error.Code != "ai_off" {
		t.Fatalf("ai_off kutilgan: %d %s", c, e.Error.Code)
	}
	// login talab qilinadi
	if c := call(t, ts, "POST", "/ai/video", "", map[string]any{"grade": 6, "topic": "Kasrlar"}, nil); c != 401 {
		t.Fatalf("401 kutilgan: %d", c)
	}

	t.Setenv("GEMINI_API_KEY", "test-key")
	t.Setenv("GEMINI_MODEL", "test-model")
	fakeGemini(t, fakeVideoLesson, 200)

	if c := call(t, ts, "POST", "/ai/video", tok, map[string]any{"grade": 0, "topic": "Kasrlar"}, nil); c != 400 {
		t.Fatalf("400 kutilgan: %d", c)
	}
	var out videoResponse
	if c := call(t, ts, "POST", "/ai/video", tok, map[string]any{"subject": "Matematika", "grade": 6, "topic": "Kasrlarni qo'shish"}, &out); c != 200 {
		t.Fatalf("video %d", c)
	}
	l := out.Lesson
	if out.Source != "gemini" || out.Model != "test-model" || len(l.Scenes) != 5 {
		t.Fatalf("javob: %+v", out)
	}
	kinds := []string{"title", "definition", "bullets", "checkpoint", "summary"}
	for i, k := range kinds {
		if l.Scenes[i].Kind != k || len(l.Scenes[i].Beats) == 0 {
			t.Fatalf("%d-sahna: %s", i, l.Scenes[i].Kind)
		}
	}
	cp := l.Scenes[3]
	if cp.Data["answer"] != "3/4" || cp.Beats[0].Show != "question" {
		t.Fatalf("checkpoint: %+v", cp)
	}
	raw, _ := json.Marshal(l.Scenes[4].Data)
	if !strings.Contains(string(raw), `"points"`) {
		t.Fatalf("summary points yo'q: %s", raw)
	}

	// javob variantlarda yo'q — 502 ai_failed
	fakeGemini(t, strings.Replace(fakeVideoLesson, `"answer":"3/4"`, `"answer":"5/4"`, 1), 200)
	if c := call(t, ts, "POST", "/ai/video", tok, map[string]any{"subject": "Matematika", "grade": 6, "topic": "Kasrlar"}, &e); c != 502 || e.Error.Code != "ai_failed" {
		t.Fatalf("ai_failed kutilgan: %d %s", c, e.Error.Code)
	}
}

func TestAITTS(t *testing.T) {
	ts := setup(t)
	tok := login(t, ts)
	req := func(q string) *http.Response {
		r, _ := http.NewRequest("GET", ts.URL+"/api/v1/ai/tts?"+q, nil)
		r.Header.Set("Authorization", "Bearer "+tok)
		res, err := http.DefaultClient.Do(r)
		if err != nil {
			t.Fatal(err)
		}
		return res
	}
	if res := req("text=&voice=uz-UZ-MadinaNeural"); res.StatusCode != 400 {
		t.Fatalf("400 kutilgan: %d", res.StatusCode)
	}
	if res := req("text=salom&voice=en-US-AriaNeural"); res.StatusCode != 400 {
		t.Fatalf("ovoz cheklanmagan: %d", res.StatusCode)
	}
	t.Setenv("EDGE_TTS_BIN", "/bin/echo")
	calls := 0
	old := runEdgeTTS
	runEdgeTTS = func(_ context.Context, _, voice, text, out string) error {
		calls++
		return os.WriteFile(out, []byte("ID3fake-mp3-"+voice+text), 0o644)
	}
	t.Cleanup(func() { runEdgeTTS = old })
	for i := 0; i < 2; i++ {
		res := req("text=Salom%2C+bolalar&voice=uz-UZ-MadinaNeural")
		if res.StatusCode != 200 || res.Header.Get("Content-Type") != "audio/mpeg" {
			t.Fatalf("tts %d %s", res.StatusCode, res.Header.Get("Content-Type"))
		}
	}
	if calls != 1 {
		t.Fatalf("kesh ishlamadi: %d chaqiriq", calls)
	}
}
