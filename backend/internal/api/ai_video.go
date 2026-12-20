package api

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"
	"unicode/utf8"
)

// ---- AI video dars: Gemini Lesson JSON (Data365-Oqish sahna shartnomasi) + o'zbekcha ovoz (edge-tts) ----

type videoRequest struct {
	Subject string `json:"subject"`
	Grade   int    `json:"grade"`
	Topic   string `json:"topic"`
}

// VBeat — bitta gap: ovozda aytiladi va sahnaning bitta qadamini ochadi.
type VBeat struct {
	Say  string `json:"say"`
	Show any    `json:"show,omitempty"` // qadam raqami yoki id
}

type VScene struct {
	ID    string         `json:"id"`
	Kind  string         `json:"kind"` // title | bullets | definition | checkpoint | summary
	Beats []VBeat        `json:"beats"`
	Data  map[string]any `json:"data"`
}

type VLesson struct {
	ID         string   `json:"id"`
	SubjectID  string   `json:"subjectId"`
	TopicID    string   `json:"topicId"`
	Title      string   `json:"title"`
	Level      string   `json:"level"`
	SourceRefs []any    `json:"sourceRefs"`
	Scenes     []VScene `json:"scenes"`
}

type videoResponse struct {
	Source string  `json:"source"` // "gemini"
	Model  string  `json:"model"`
	Lesson VLesson `json:"lesson"`
}

// Gemini javobi uchun tekis sxema (Gemini sxemasida erkin "data" obyekti yo'q, shuning uchun maydonlar tekis).
type genScene struct {
	Kind     string   `json:"kind"`
	Title    string   `json:"title"`
	Subtitle string   `json:"subtitle"`
	Items    []string `json:"items"`
	Term     string   `json:"term"`
	Text     string   `json:"text"`
	Keys     []string `json:"keys"`
	Question string   `json:"question"`
	Options  []string `json:"options"`
	Answer   string   `json:"answer"`
	Explain  []string `json:"explain"`
	Say      []string `json:"say"`
}

type genLesson struct {
	Title  string     `json:"title"`
	Scenes []genScene `json:"scenes"`
}

const videoSystem = "Sen O'zbekiston maktablari uchun qisqa video darslar yozadigan tajribali o'qituvchisan. " +
	"Faqat o'zbek tilida (lotin yozuvida) yoz. Gaplar qisqa, iliq va sinf yoshiga mos bo'lsin. " +
	"Faqat so'ralgan JSON tuzilmasini qaytar."

func videoPrompt(in videoRequest) (string, map[string]any) {
	str := map[string]any{"type": "STRING"}
	arr := map[string]any{"type": "ARRAY", "items": str}
	scene := map[string]any{"type": "OBJECT", "properties": map[string]any{
		"kind": map[string]any{"type": "STRING", "enum": []string{"title", "bullets", "definition", "checkpoint", "summary"}},
		"title": str, "subtitle": str, "items": arr, "term": str, "text": str, "keys": arr,
		"question": str, "options": arr, "answer": str, "explain": arr, "say": arr,
	}, "required": []string{"kind", "say"}}
	schema := map[string]any{"type": "OBJECT", "properties": map[string]any{
		"title": str, "scenes": map[string]any{"type": "ARRAY", "items": scene},
	}, "required": []string{"title", "scenes"}}
	p := fmt.Sprintf("Fan: %s. Sinf: %d. Mavzu: %q.\n"+
		"Shu mavzu bo'yicha 2–3 daqiqalik video dars ssenariysini yoz. Aynan 5 ta sahna, shu tartibda:\n"+
		"1) kind=title: title (dars nomi), subtitle (fan va sinf), say — 2 gap (birinchisi salomlashish).\n"+
		"2) kind=definition: term (asosiy tushuncha), text (ta'rif, 20 so'zdan kam), keys (text ichidagi 2–3 ta kalit so'z, aynan o'sha yozilishda), say — aynan 4 gap.\n"+
		"3) kind=bullets: title, items (3–5 ta qisqa qoida yoki qadam, har biri 8 so'zgacha), say — items soniga teng gap, har biri o'z bandini tushuntiradi.\n"+
		"4) kind=checkpoint: question (bitta oddiy savol), options (aniq 3 ta qisqa variant), answer (to'g'ri variant matni, options dan biri aynan), "+
		"explain (2 gap: to'g'ri javob va nega), say — 1 gap (o'quvchini javob berishga chaqiradi).\n"+
		"5) kind=summary: title, items (3 ta xulosa fikri), say — 3 gap.\n"+
		"Har bir say gapi 6–18 so'zdan iborat bo'lsin, sonlarni raqam bilan yoz, LaTeX va $ belgisi ishlatma.",
		in.Subject, in.Grade, in.Topic)
	return p, schema
}

// buildLesson Gemini javobini Oqish Lesson shartnomasiga o'giradi va tekshiradi.
func buildLesson(g genLesson, in videoRequest) (VLesson, error) {
	clean := func(s string) string { return strings.TrimSpace(strings.ReplaceAll(s, "$", "")) }
	cleanAll := func(xs []string, max int) []string {
		var out []string
		for _, x := range xs {
			if x = clean(x); x != "" {
				out = append(out, x)
			}
		}
		if len(out) > max {
			out = out[:max]
		}
		return out
	}
	beats := func(says []string, steps int) []VBeat {
		var b []VBeat
		for i, s := range cleanAll(says, 9) {
			vb := VBeat{Say: s}
			if i < steps {
				vb.Show = i
			}
			b = append(b, vb)
		}
		return b
	}
	l := VLesson{ID: "ai-" + time.Now().UTC().Format("20060102150405"), SubjectID: in.Subject, TopicID: in.Topic,
		Title: clean(g.Title), Level: "core", SourceRefs: []any{}}
	if l.Title == "" {
		l.Title = in.Topic
	}
	for i, s := range g.Scenes {
		sc := VScene{ID: fmt.Sprintf("s%d", i+1), Kind: s.Kind}
		switch s.Kind {
		case "title":
			sc.Data = map[string]any{"title": clean(s.Title), "subtitle": clean(s.Subtitle)}
			sc.Beats = beats(s.Say, 2)
		case "definition":
			if clean(s.Term) == "" || clean(s.Text) == "" {
				return l, fmt.Errorf("%d-sahna: ta'rif bo'sh", i+1)
			}
			sc.Data = map[string]any{"title": "Ta'rif", "term": clean(s.Term), "text": clean(s.Text), "keys": cleanAll(s.Keys, 4), "limit": 25}
			sc.Beats = beats(s.Say, 4)
		case "bullets", "summary":
			items := cleanAll(s.Items, 5)
			if len(items) == 0 {
				return l, fmt.Errorf("%d-sahna: bandlar yo'q", i+1)
			}
			list := make([]map[string]any, len(items))
			for k, t := range items {
				list[k] = map[string]any{"text": t}
			}
			title := clean(s.Title)
			if s.Kind == "bullets" {
				sc.Data = map[string]any{"title": title, "items": list}
			} else {
				if title == "" {
					title = "Xulosa"
				}
				sc.Data = map[string]any{"title": title, "points": list}
			}
			sc.Beats = beats(s.Say, len(items))
		case "checkpoint":
			opts := cleanAll(s.Options, 4)
			ans := clean(s.Answer)
			found := false
			for _, o := range opts {
				if strings.EqualFold(o, ans) {
					ans, found = o, true
				}
			}
			if clean(s.Question) == "" || len(opts) < 2 || !found {
				return l, fmt.Errorf("%d-sahna: savol yoki javob noto'g'ri", i+1)
			}
			ex := cleanAll(s.Explain, 3)
			explain := make([]VBeat, len(ex))
			for k, t := range ex {
				explain[k] = VBeat{Say: t}
			}
			if len(explain) > 0 {
				explain[0].Show = "answer"
			}
			sc.Data = map[string]any{"title": "Navbat sizda", "question": clean(s.Question), "options": opts, "answer": ans, "explain": explain}
			sc.Beats = beats(s.Say, 0)
			if len(sc.Beats) > 0 {
				sc.Beats[0].Show = "question"
			}
		default:
			continue // noma'lum turdagi sahnani tashlab ketamiz
		}
		if len(sc.Beats) == 0 {
			return l, fmt.Errorf("%d-sahna: ovoz matni yo'q", i+1)
		}
		l.Scenes = append(l.Scenes, sc)
	}
	if len(l.Scenes) < 3 {
		return l, fmt.Errorf("sahnalar juda kam (%d)", len(l.Scenes))
	}
	return l, nil
}

func (s *Server) aiVideo(w http.ResponseWriter, r *http.Request) {
	var in videoRequest
	if !decode(w, r, &in) {
		return
	}
	in.Subject, in.Topic = strings.TrimSpace(in.Subject), strings.TrimSpace(in.Topic)
	if in.Topic == "" || utf8.RuneCountInString(in.Topic) > 200 || in.Grade < 1 || in.Grade > 11 {
		writeErr(w, 400, "bad_request", "Mavzu (200 belgigacha) va sinf (1–11) kerak")
		return
	}
	if in.Subject == "" {
		in.Subject = "Umumiy"
	}
	key, model, ok := aiKey(w)
	if !ok {
		return
	}
	prompt, schema := videoPrompt(in)
	ctx, cancel := context.WithTimeout(r.Context(), 60*time.Second)
	defer cancel()
	var lastErr error
	for attempt := 0; attempt < 2; attempt++ {
		t, err := geminiCall(ctx, key, model, videoSystem,
			[]geminiContent{{Role: "user", Parts: []geminiPart{{Text: prompt}}}},
			map[string]any{"responseMimeType": "application/json", "responseSchema": schema, "temperature": 0.7})
		if err != nil {
			lastErr = err
			break
		}
		t = strings.TrimSpace(strings.TrimSuffix(strings.TrimPrefix(strings.TrimPrefix(t, "```json"), "```"), "```"))
		var g genLesson
		if err := json.Unmarshal([]byte(t), &g); err != nil {
			lastErr = fmt.Errorf("gemini JSON yaroqsiz: %w", err)
			continue
		}
		l, err := buildLesson(g, in)
		if err != nil {
			lastErr = err
			continue
		}
		writeJSON(w, 200, videoResponse{Source: "gemini", Model: model, Lesson: l})
		return
	}
	writeErr(w, 502, "ai_failed", "AI video dars tuza olmadi: "+lastErr.Error())
}

// ---- TTS: Microsoft Edge neyron ovozlari (edge-tts CLI), UPLOAD_DIR/tts/ ga keshlanadi ----

var ttsVoices = map[string]bool{"uz-UZ-MadinaNeural": true, "uz-UZ-SardorNeural": true}

// edgeTTSBin edge-tts dasturining yo'li (env EDGE_TTS_BIN yoki PATH dagi "edge-tts").
func edgeTTSBin() string {
	if b := os.Getenv("EDGE_TTS_BIN"); b != "" {
		return b
	}
	if p, err := exec.LookPath("edge-tts"); err == nil {
		return p
	}
	return ""
}

var runEdgeTTS = func(ctx context.Context, bin, voice, text, out string) error {
	return exec.CommandContext(ctx, bin, "--voice", voice, "--text", text, "--write-media", out).Run()
}

func (s *Server) aiTTS(w http.ResponseWriter, r *http.Request) {
	text := strings.TrimSpace(r.URL.Query().Get("text"))
	voice := r.URL.Query().Get("voice")
	if voice == "" {
		voice = "uz-UZ-MadinaNeural"
	}
	if text == "" || utf8.RuneCountInString(text) > 400 || !ttsVoices[voice] {
		writeErr(w, 400, "bad_request", "Matn (400 belgigacha) va ovoz (uz-UZ-MadinaNeural yoki uz-UZ-SardorNeural) kerak")
		return
	}
	sum := sha256.Sum256([]byte(voice + "\x00" + text))
	dir := filepath.Join(s.cfg.UploadDir, "tts")
	file := filepath.Join(dir, hex.EncodeToString(sum[:16])+".mp3")
	if st, err := os.Stat(file); err != nil || st.Size() == 0 {
		bin := edgeTTSBin()
		if bin == "" {
			writeErr(w, 503, "tts_off", "Ovoz dasturi (edge-tts) o'rnatilmagan")
			return
		}
		if err := os.MkdirAll(dir, 0o755); err != nil {
			internalErr(w, err)
			return
		}
		ctx, cancel := context.WithTimeout(r.Context(), 30*time.Second)
		defer cancel()
		tmp := fmt.Sprintf("%s.%d.tmp.mp3", file, time.Now().UnixNano())
		if err := runEdgeTTS(ctx, bin, voice, text, tmp); err != nil {
			_ = os.Remove(tmp)
			writeErr(w, 502, "tts_failed", "Ovoz yaratilmadi")
			return
		}
		if st, err := os.Stat(tmp); err != nil || st.Size() == 0 {
			_ = os.Remove(tmp)
			writeErr(w, 502, "tts_failed", "Ovoz bo'sh chiqdi")
			return
		}
		if err := os.Rename(tmp, file); err != nil {
			internalErr(w, err)
			return
		}
	}
	w.Header().Set("Content-Type", "audio/mpeg")
	w.Header().Set("Cache-Control", "private, max-age=86400")
	http.ServeFile(w, r, file)
}
