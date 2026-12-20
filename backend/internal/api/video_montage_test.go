package api

import (
	"bytes"
	"context"
	"encoding/json"
	"io"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"testing"
	"time"
)

func TestPlanMontage(t *testing.T) {
	segs := []montSeg{
		{VoiceSec: 1.0},                                                          // kartochka: minimum 2.6
		{File: "a.mp4", IsVideo: true, Info: mediaInfo{Seconds: 5}, VoiceSec: 2}, // klip o'z uzunligi
		{File: "b.mp4", IsVideo: true, Info: mediaInfo{Seconds: 2}, VoiceSec: 6}, // ovoz uzun: 6.3, oxirgi kadr ushlanadi
		{File: "c.mp4", IsVideo: true, Info: mediaInfo{Seconds: 90}},             // 30 s dan ko'p olinmaydi
		{File: "d.png"},                                                          // rasm: 3 s
	}
	total, err := planMontage(segs)
	if err != nil {
		t.Fatal(err)
	}
	want := []float64{2.6, 5, 6.3, 30, 3}
	start := 0.0
	for i, w := range want {
		if d := segs[i].Dur; d < w-0.04 || d > w+0.04 {
			t.Fatalf("%d-kadr: %.3f, kutilgan %.1f", i, d, w)
		}
		if segs[i].Start < start-1e-6 || segs[i].Start > start+1e-6 {
			t.Fatalf("%d-kadr boshi %.3f, kutilgan %.3f", i, segs[i].Start, start)
		}
		start += segs[i].Dur
	}
	if total < 46.8 || total > 47.0 {
		t.Fatalf("jami %.2f", total)
	}
	long := make([]montSeg, 7)
	for i := range long {
		long[i] = montSeg{File: "x.mp4", IsVideo: true, Info: mediaInfo{Seconds: 30}}
	}
	if _, err := planMontage(long); err == nil {
		t.Fatal("3 daqiqadan uzun video rad etilmadi")
	}
}

func TestCaptionChunks(t *testing.T) {
	c := captionChunks("Bugun biz kasrlarni oddiy misollar bilan tushunib olamiz va uyda mashq qilamiz", 6)
	if len(c) != 2 {
		t.Fatalf("bo'laklar: %d", len(c))
	}
	if c[len(c)-1].To > 6.06 || c[0].From > 0.1 {
		t.Fatalf("vaqtlar: %+v", c)
	}
	if strings.Join([]string{c[0].Text, c[1].Text}, " ") != "Bugun biz kasrlarni oddiy misollar bilan tushunib olamiz va uyda mashq qilamiz" {
		t.Fatalf("matn yo'qoldi: %+v", c)
	}
	if captionChunks("", 3) != nil {
		t.Fatal("bo'sh matn")
	}
}

func TestMontageValidation(t *testing.T) {
	ts := setup(t)
	tok := login(t, ts)
	var e errResp
	if c := call(t, ts, "POST", "/ai/montage", tok, map[string]any{"title": "Kasrlar", "frames": []any{}}, &e); c != 422 {
		t.Fatalf("kadrsiz: %d", c)
	}
	for _, media := range []string{"http://example.com/a.mp4", "/uploads/../t.db", "/etc/passwd", "/uploads/yoq.mp4"} {
		body := map[string]any{"title": "Kasrlar", "frames": []any{map[string]string{"media": media, "say": "salom"}}}
		if c := call(t, ts, "POST", "/ai/montage", tok, body, &e); c != 422 {
			t.Fatalf("%s qabul qilindi: %d", media, c)
		}
	}
	if c := call(t, ts, "POST", "/ai/montage", tok, map[string]any{"title": "Kasrlar", "frames": []any{map[string]string{"title": "Faqat sarlavha"}}}, &e); c != 422 {
		t.Fatalf("klipsiz: %d", c)
	}
	if c := call(t, ts, "POST", "/ai/montage", "", map[string]any{"title": "x"}, nil); c != 401 {
		t.Fatalf("kirishsiz: %d", c)
	}
	if c := call(t, ts, "GET", "/ai/montage/mt_yoq", tok, nil, nil); c != 404 {
		t.Fatalf("yo'q ish: %d", c)
	}
	var lst struct {
		Limit int `json:"limit"`
		Used  int `json:"used"`
	}
	if c := call(t, ts, "GET", "/ai/montage", tok, nil, &lst); c != 200 || lst.Limit != montDailyLimit {
		t.Fatalf("ro'yxat: %d %+v", c, lst)
	}
}

func TestMontageScript(t *testing.T) {
	ts := setup(t)
	tok := login(t, ts)
	body := map[string]any{"title": "5-sinf: kasrlar", "audience": "ota-onalar", "goal": "darsni sotish", "seconds": 30,
		"frames": []any{map[string]any{"kind": "card"}, map[string]any{"kind": "video", "name": "doska.mp4", "seconds": 6}}}
	t.Setenv("GEMINI_API_KEY", "")
	if c := call(t, ts, "POST", "/ai/montage/script", tok, body, nil); c != 503 {
		t.Fatalf("kalitsiz: %d", c)
	}
	t.Setenv("GEMINI_API_KEY", "test-key")
	t.Setenv("GEMINI_MODEL", "test-model")
	fakeGemini(t, `{"post_text":"Farzandingiz kasrlarni o'yin bilan o'rganadi.","hashtags":["#kasrlar","#matematika"],`+
		`"frames":[{"title":"Kasrlar oson!","say":"Kasrlarni pitsa misolida tushuntiramiz."},{"title":"Doskada","say":"Mana, yarim va chorak."}]}`, 200)
	var out montageScript
	if c := call(t, ts, "POST", "/ai/montage/script", tok, body, &out); c != 200 {
		t.Fatalf("ssenariy: %d", c)
	}
	if len(out.Frames) != 2 || out.Frames[0].Title != "Kasrlar oson!" || len(out.Hashtags) != 2 || out.PostText == "" {
		t.Fatalf("javob: %+v", out)
	}
}

func uploadFile(t *testing.T, ts *httptest.Server, tok, file string) string {
	t.Helper()
	var buf bytes.Buffer
	mw := multipart.NewWriter(&buf)
	fw, _ := mw.CreateFormFile("file", filepath.Base(file))
	f, err := os.Open(file)
	if err != nil {
		t.Fatal(err)
	}
	_, _ = io.Copy(fw, f)
	f.Close()
	mw.Close()
	req, _ := http.NewRequest("POST", ts.URL+"/api/v1/uploads", &buf)
	req.Header.Set("Authorization", "Bearer "+tok)
	req.Header.Set("Content-Type", mw.FormDataContentType())
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	var out struct{ URL string }
	_ = json.NewDecoder(res.Body).Decode(&out)
	if res.StatusCode != 201 {
		t.Fatalf("upload %d", res.StatusCode)
	}
	return out.URL
}

// To'liq yo'l: 2 ta klip (biri ovozli) + kirish kartochkasi → ovoz (soxta edge-tts: ffmpeg sinus) → bitta mp4.
func TestMontageEndToEnd(t *testing.T) {
	if _, err := exec.LookPath("ffmpeg"); err != nil {
		t.Skip("ffmpeg yo'q")
	}
	if _, err := exec.LookPath("ffprobe"); err != nil {
		t.Skip("ffprobe yo'q")
	}
	ts := setup(t)
	tok := login(t, ts)
	dir := t.TempDir()
	mk := func(name, src string, audio bool) string {
		p := filepath.Join(dir, name)
		args := []string{"-v", "error", "-y", "-f", "lavfi", "-i", src}
		if audio {
			args = append(args, "-f", "lavfi", "-i", "sine=frequency=330:duration=2", "-c:a", "aac", "-shortest")
		}
		args = append(args, "-t", "2", "-c:v", "libx264", "-pix_fmt", "yuv420p", p)
		if out, err := exec.Command("ffmpeg", args...).CombinedOutput(); err != nil {
			t.Fatalf("klip: %v %s", err, out)
		}
		return p
	}
	a := uploadFile(t, ts, tok, mk("a.mp4", "testsrc=size=640x360:rate=25:duration=2", true))
	b := uploadFile(t, ts, tok, mk("b.mp4", "testsrc2=size=360x640:rate=30:duration=2", false))

	t.Setenv("EDGE_TTS_BIN", "/bin/echo")
	old := runEdgeTTS
	runEdgeTTS = func(ctx context.Context, _, _, text, out string) error {
		sec := "1.5"
		if len(text) > 40 {
			sec = "3"
		}
		return exec.CommandContext(ctx, "ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "sine=frequency=520:duration="+sec, "-c:a", "libmp3lame", out).Run()
	}
	t.Cleanup(func() { runEdgeTTS = old })

	body := map[string]any{"title": "Kasrlar", "voice": "ayol", "format": "9:16", "captions": true, "keep_sound": true, "frames": []any{
		map[string]string{"title": "Kasrlar — oson!", "say": "Salom, bolalar!"},
		map[string]string{"media": a, "title": "Doskada misol", "say": "Bu klip ikki soniya, ovoz esa uch soniya davom etadi, oxirgi kadr ushlanadi."},
		map[string]string{"media": b, "title": "O'quvchi javobi"},
	}}
	var j montageJob
	if c := call(t, ts, "POST", "/ai/montage", tok, body, &j); c != 202 || j.ID == "" {
		t.Fatalf("boshlash: %d %+v", c, j)
	}
	if c := call(t, ts, "POST", "/ai/montage", tok, body, nil); c != 409 && c != 202 {
		t.Fatalf("ikkinchi ish: %d", c)
	}
	deadline := time.Now().Add(2 * time.Minute)
	for {
		call(t, ts, "GET", "/ai/montage/"+j.ID, tok, nil, &j)
		if j.Status == "done" || j.Status == "failed" {
			break
		}
		if time.Now().After(deadline) {
			t.Fatalf("tugamadi: %+v", j)
		}
		time.Sleep(300 * time.Millisecond)
	}
	if j.Status != "done" {
		t.Fatalf("xato: %s", j.Error)
	}
	// 2.6 (kartochka) + 3.3 (ovoz klipdan uzun) + 3.0 (klip minimum) = 8.9 s
	if j.DurationSec < 8.5 || j.DurationSec > 9.3 || !strings.HasPrefix(j.VideoURL, "/uploads/montage-") {
		t.Fatalf("natija: %+v", j)
	}
	res, err := http.Get(ts.URL + j.VideoURL)
	if err != nil || res.StatusCode != 200 {
		t.Fatalf("video ochilmadi: %v", err)
	}
	f := filepath.Join(dir, "out.mp4")
	data, _ := io.ReadAll(res.Body)
	res.Body.Close()
	_ = os.WriteFile(f, data, 0o644)
	info, err := probeMedia(context.Background(), f)
	if err != nil || !info.HasAudio || info.Width != 720 || info.Height != 1280 {
		t.Fatalf("probe: %+v %v", info, err)
	}
}
