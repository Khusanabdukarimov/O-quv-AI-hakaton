package api

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"
	"strings"
	"time"
	"unicode/utf8"
)

// ---- AI yordamchi: dars rejasi, test savollari, sodda tushuntirish (Gemini) ----

// geminiBase — Gemini REST manzili. Testlar soxta server manziliga almashtiradi.
var geminiBase = "https://generativelanguage.googleapis.com"

const defaultGeminiModel = "gemini-3.8-flash"

var aiHTTP = &http.Client{Timeout: 30 * time.Second}

type aiRequest struct {
	Tool    string `json:"tool"` // lesson_plan | quiz | explain
	Subject string `json:"subject"`
	Grade   int    `json:"grade"` // 1–11
	Topic   string `json:"topic"`
	Count   int    `json:"count,omitempty"` // quiz: 5 yoki 10
}

type LessonStage struct {
	Name     string `json:"name"`
	Minutes  int    `json:"minutes"`
	Activity string `json:"activity"`
}

type LessonPlan struct {
	Title     string        `json:"title"`
	Goal      string        `json:"goal"`
	Materials []string      `json:"materials"`
	Stages    []LessonStage `json:"stages"`
	Homework  string        `json:"homework"`
}

type QuizQuestion struct {
	Question    string   `json:"question"`
	Options     []string `json:"options"` // 4 ta variant
	Answer      int      `json:"answer"`  // to'g'ri variant indeksi, 0–3
	Explanation string   `json:"explanation"`
}

type Quiz struct {
	Title     string         `json:"title"`
	Questions []QuizQuestion `json:"questions"`
}

type Explanation struct {
	Title     string   `json:"title"`
	Text      string   `json:"text"`
	Example   string   `json:"example"`
	KeyPoints []string `json:"key_points"`
}

type aiResponse struct {
	Tool        string       `json:"tool"`
	Source      string       `json:"source"` // "gemini"
	Model       string       `json:"model"`
	LessonPlan  *LessonPlan  `json:"lesson_plan,omitempty"`
	Quiz        *Quiz        `json:"quiz,omitempty"`
	Explanation *Explanation `json:"explanation,omitempty"`
}

func (s *Server) aiAssist(w http.ResponseWriter, r *http.Request) {
	var in aiRequest
	if !decode(w, r, &in) {
		return
	}
	in.Subject = strings.TrimSpace(in.Subject)
	in.Topic = strings.TrimSpace(in.Topic)
	switch in.Tool {
	case "lesson_plan", "quiz", "explain":
	default:
		writeErr(w, 422, "validation", "tool: lesson_plan, quiz yoki explain bo'lsin")
		return
	}
	if in.Topic == "" || utf8.RuneCountInString(in.Topic) > 200 {
		writeErr(w, 422, "validation", "Mavzu 1–200 belgi bo'lsin")
		return
	}
	if utf8.RuneCountInString(in.Subject) > 60 {
		writeErr(w, 422, "validation", "Fan nomi juda uzun")
		return
	}
	if in.Grade < 1 || in.Grade > 11 {
		writeErr(w, 422, "validation", "Sinf 1–11 oralig'ida bo'lsin")
		return
	}
	if in.Tool == "quiz" {
		if in.Count == 0 {
			in.Count = 5
		}
		if in.Count != 5 && in.Count != 10 {
			writeErr(w, 422, "validation", "Savollar soni 5 yoki 10 bo'lsin")
			return
		}
	}

	key, model, ok := aiKey(w)
	if !ok {
		return
	}

	prompt, schema := aiPrompt(in)
	out := aiResponse{Tool: in.Tool, Source: "gemini", Model: model}
	var target any
	switch in.Tool {
	case "lesson_plan":
		out.LessonPlan = &LessonPlan{}
		target = out.LessonPlan
	case "quiz":
		out.Quiz = &Quiz{}
		target = out.Quiz
	case "explain":
		out.Explanation = &Explanation{}
		target = out.Explanation
	}
	if err := geminiJSON(r.Context(), key, model, prompt, schema, target); err != nil {
		log.Printf("ai: %s: %v", in.Tool, err) // kalit hech qachon logga tushmaydi
		writeErr(w, 502, "ai_error", aiErrMsg(err, "AI javob bermadi, birozdan keyin qayta urinib ko'ring"))
		return
	}
	if msg := aiCheck(&out, in); msg != "" {
		log.Printf("ai: %s: yaroqsiz javob: %s", in.Tool, msg)
		writeErr(w, 502, "ai_error", "AI javobi to'liq emas, qayta urinib ko'ring")
		return
	}
	writeJSON(w, 200, out)
}

// aiKey tanlangan provayder kaliti va modelini env dan oladi; kalit bo'lmasa 503 ai_off yozadi.
func aiKey(w http.ResponseWriter) (key, model string, ok bool) {
	key, model = aiCreds() // OpenRouter yoki Gemini — ai_openrouter.go dagi aiProvider tanlaydi
	if key == "" {
		writeErr(w, 503, "ai_off", "AI kaliti o'rnatilmagan")
		return "", "", false
	}
	return key, model, true
}

const aiSystem = "Sen O'zbekistondagi maktab o'qituvchilariga yordam beradigan tajribali metodistsan. " +
	"Faqat o'zbek tilida (lotin yozuvida) yoz. Matn aniq, qisqa va sinf yoshiga mos bo'lsin. " +
	"Faqat so'ralgan JSON tuzilmasini qaytar, boshqa hech narsa qo'shma."

func aiPrompt(in aiRequest) (string, map[string]any) {
	str := map[string]any{"type": "STRING"}
	arr := func(items map[string]any) map[string]any { return map[string]any{"type": "ARRAY", "items": items} }
	obj := func(props map[string]any, req ...string) map[string]any {
		return map[string]any{"type": "OBJECT", "properties": props, "required": req}
	}
	subj := in.Subject
	if subj == "" {
		subj = "umumiy"
	}
	switch in.Tool {
	case "lesson_plan":
		return fmt.Sprintf("Fan: %s. Sinf: %d. Mavzu: %q.\n"+
				"45 daqiqalik dars rejasini tuz: title (dars nomi), goal (dars maqsadi, 1–2 gap), materials (kerakli jihozlar, 2–5 ta), "+
				"stages (4–6 bosqich: name, minutes, activity — o'qituvchi va o'quvchilar nima qiladi, 1–2 gap), homework (uyga vazifa). "+
				"Bosqichlar daqiqalari yig'indisi aniq 45 bo'lsin.", subj, in.Grade, in.Topic),
			obj(map[string]any{
				"title": str, "goal": str, "materials": arr(str), "homework": str,
				"stages": arr(obj(map[string]any{"name": str, "minutes": map[string]any{"type": "INTEGER"}, "activity": str}, "name", "minutes", "activity")),
			}, "title", "goal", "materials", "stages", "homework")
	case "quiz":
		return fmt.Sprintf("Fan: %s. Sinf: %d. Mavzu: %q.\n"+
				"Aynan %d ta test savoli tuz: title, questions (har biri: question, options — aniq 4 ta variant, "+
				"answer — to'g'ri variant indeksi 0 dan 3 gacha, explanation — nega to'g'riligi haqida 1 gap). "+
				"To'g'ri javoblar o'rni turlicha bo'lsin.", subj, in.Grade, in.Topic, in.Count),
			obj(map[string]any{
				"title": str,
				"questions": arr(obj(map[string]any{
					"question": str, "options": arr(str), "answer": map[string]any{"type": "INTEGER"}, "explanation": str,
				}, "question", "options", "answer", "explanation")),
			}, "title", "questions")
	default:
		return fmt.Sprintf("Fan: %s. Sinf: %d. Mavzu: %q.\n"+
				"Shu mavzuni %d-sinf o'quvchisiga sodda tushuntir: title, text (2–4 qisqa xatboshi, oddiy so'zlar bilan, xatboshilar orasida bo'sh qator), "+
				"example (kundalik hayotdan bitta misol), key_points (3–4 ta asosiy fikr, har biri bir gap).", subj, in.Grade, in.Topic, in.Grade),
			obj(map[string]any{"title": str, "text": str, "example": str, "key_points": arr(str)}, "title", "text", "example", "key_points")
	}
}

// aiCheck AI javobining asosiy tuzilishini tekshiradi; muammo bo'lsa tavsif qaytaradi.
func aiCheck(out *aiResponse, in aiRequest) string {
	switch {
	case out.LessonPlan != nil:
		if len(out.LessonPlan.Stages) == 0 {
			return "bosqichlar yo'q"
		}
	case out.Quiz != nil:
		if len(out.Quiz.Questions) == 0 {
			return "savollar yo'q"
		}
		if len(out.Quiz.Questions) > in.Count {
			out.Quiz.Questions = out.Quiz.Questions[:in.Count]
		}
		for i, q := range out.Quiz.Questions {
			if len(q.Options) != 4 || q.Answer < 0 || q.Answer > 3 {
				return fmt.Sprintf("%d-savol noto'g'ri", i+1)
			}
		}
	case out.Explanation != nil:
		if strings.TrimSpace(out.Explanation.Text) == "" {
			return "tushuntirish bo'sh"
		}
	}
	return ""
}

// geminiJSON Gemini generateContent ni JSON rejimida chaqiradi va javobni out ga yozadi.
func geminiJSON(ctx context.Context, key, model, prompt string, schema map[string]any, out any) error {
	t, err := geminiCall(ctx, key, model, aiSystem,
		[]geminiContent{{Role: "user", Parts: []geminiPart{{Text: prompt}}}},
		map[string]any{"responseMimeType": "application/json", "responseSchema": schema, "temperature": 0.7})
	if err != nil {
		return err
	}
	t = strings.TrimPrefix(strings.TrimPrefix(t, "```json"), "```")
	t = strings.TrimSpace(strings.TrimSuffix(t, "```"))
	if err := json.Unmarshal([]byte(t), out); err != nil {
		return fmt.Errorf("gemini JSON yaroqsiz: %w", err)
	}
	return nil
}

type geminiPart struct {
	Text string `json:"text"`
}

type geminiContent struct {
	Role  string       `json:"role"` // user | model
	Parts []geminiPart `json:"parts"`
}

// geminiCall generateContent ni chaqiradi va javob matnini (fikrlash qismlarisiz) qaytaradi.
// OpenRouter tanlangan bo'lsa (aiProvider) so'rov o'sha yerga ketadi — chaqiruvchilar o'zgarmaydi.
func geminiCall(ctx context.Context, key, model, system string, contents []geminiContent, genCfg map[string]any) (string, error) {
	if aiProvider() == "openrouter" {
		return openrouterCall(ctx, key, model, system, contents, genCfg)
	}
	body, _ := json.Marshal(map[string]any{
		"systemInstruction": map[string]any{"parts": []geminiPart{{Text: system}}},
		"contents":          contents,
		"generationConfig":  genCfg,
	})
	url := geminiBase + "/v1beta/models/" + model + ":generateContent"
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(body))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("x-goog-api-key", key) // kalit URL da emas, sarlavhada — xato matnlariga tushmaydi
	res, err := aiHTTP.Do(req)
	if err != nil {
		return "", errors.New("so'rov bajarilmadi (tarmoq yoki 30s vaqt tugadi)")
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(res.Body, 2<<20))
	if res.StatusCode != http.StatusOK {
		return "", fmt.Errorf("gemini HTTP %d", res.StatusCode)
	}
	var g struct {
		Candidates []struct {
			Content struct {
				Parts []struct {
					Text    string `json:"text"`
					Thought bool   `json:"thought"`
				} `json:"parts"`
			} `json:"content"`
		} `json:"candidates"`
	}
	if err := json.Unmarshal(raw, &g); err != nil {
		return "", fmt.Errorf("gemini javobi o'qilmadi: %w", err)
	}
	var text strings.Builder
	if len(g.Candidates) > 0 {
		for _, p := range g.Candidates[0].Content.Parts {
			if !p.Thought {
				text.WriteString(p.Text)
			}
		}
	}
	t := strings.TrimSpace(text.String())
	if t == "" {
		return "", errors.New("gemini bo'sh javob qaytardi")
	}
	return t, nil
}
