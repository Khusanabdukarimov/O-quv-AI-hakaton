package api

import (
	"context"
	"encoding/json"
	"log"
	"os"
	"strings"
	"sync"
	"time"
)

// ---- Savolni inglizcha kalit so'zlarga o'girish (bitta tez chaqiruv, keshlanadi) ----
//
// Manbalarning ko'pi inglizcha. Kalit bo'lsa savol inglizcha qidiruv so'zlariga o'giriladi va lug'at
// (glossaryEnglish) natijasi bilan birga qidiriladi. Model savol ta'lim/pedagogikaga oid emas desa,
// inglizcha qidiruv qilinmaydi (bazadan tasodifiy maqola chiqmasin). Xato yoki vaqt tugasa — faqat lug'at.

const translateSystem = `You turn a school teacher's question (Uzbek in Latin or Cyrillic script, Russian or English) into English search keywords for a library of teaching books and articles (Teach Like a Champion, Visible Learning, Edutopia, Cult of Pedagogy, EEF...).
Return JSON: {"education": true|false, "keywords": "..."}.
- education: false when the question is not about teaching, learning, students, parents, school or a teacher's work (for example cooking, cars, weather, politics, a celebrity). Then keywords is "".
- keywords: 3 to 8 specific English terms a teaching book would use for this problem, most important first, space separated, lowercase, no punctuation. Use established names where they fit (cold call, exit ticket, formative assessment, retrieval practice, classroom management, no opt out, wait time, check for understanding, homework, parents, feedback, motivation). No generic words like teacher, student, school, class, lesson, help, tips. Put a multi-word established name in double quotes, for example "cold call" or "exit ticket".`

var translateSchema = map[string]any{
	"type": "OBJECT",
	"properties": map[string]any{
		"education": map[string]any{"type": "BOOLEAN"},
		"keywords":  map[string]any{"type": "STRING"},
	},
	"required": []string{"education", "keywords"},
}

type translation struct {
	Education bool   `json:"education"`
	Keywords  string `json:"keywords"`
}

const translateCacheMax = 2000

var (
	translateMu    sync.Mutex
	translateCache = map[string]translation{}
)

// translateFn — testlarda almashtiriladi.
var translateFn = func(ctx context.Context, key, model, q string) (translation, error) {
	t, err := geminiCall(ctx, key, model, translateSystem,
		[]geminiContent{{Role: "user", Parts: []geminiPart{{Text: q}}}},
		map[string]any{"responseMimeType": "application/json", "responseSchema": translateSchema, "temperature": 0})
	if err != nil {
		return translation{}, err
	}
	var tr translation
	if err := json.Unmarshal([]byte(stripFences(t)), &tr); err != nil {
		return translation{}, err
	}
	tr.Keywords = strings.ToLower(strings.Join(strings.Fields(tr.Keywords), " "))
	return tr, nil
}

// translateQuery — keshlangan tarjima. ok=false: tarjima yo'q (kalit yo'q, xato yoki vaqt tugadi).
func translateQuery(ctx context.Context, key, model, q string) (translation, bool) {
	q = strings.TrimSpace(q)
	if key == "" || q == "" {
		return translation{}, false
	}
	ck := strings.ToLower(strings.Join(strings.Fields(q), " "))
	translateMu.Lock()
	tr, hit := translateCache[ck]
	translateMu.Unlock()
	if hit {
		return tr, true
	}
	if m := os.Getenv("GEMINI_FAST_MODEL"); m != "" {
		model = m
	}
	ctx, cancel := context.WithTimeout(ctx, 6*time.Second)
	defer cancel()
	tr, err := translateFn(ctx, key, model, q)
	if err != nil {
		log.Printf("ai chat: savol tarjimasi: %v", err) // kalit logga tushmaydi
		return translation{}, false
	}
	translateMu.Lock()
	if len(translateCache) >= translateCacheMax {
		translateCache = map[string]translation{}
	}
	translateCache[ck] = tr
	translateMu.Unlock()
	return tr, true
}

// englishQuery — inglizcha qidiruv so'zlari: tarjima (bo'lsa) + lug'at. Tarjima savolni ta'limga oid emas desa — "".
// script == "english" bo'lsa savolning o'zi yetadi (asl qidiruv uni qamraydi), faqat lug'at qo'shiladi.
func englishQuery(ctx context.Context, key, model, question, query, script string) string {
	gl := glossaryEnglish(query)
	// Lug'at 3+ inglizcha so'z bergan bo'lsa (savol aniq pedagogik atamali) tarjima chaqirilmaydi: ~1–2 s tejaladi.
	if script == "english" || len(strings.Fields(gl)) >= 3 {
		return gl
	}
	if tr, ok := translateQuery(ctx, key, model, question); ok {
		if !tr.Education {
			return ""
		}
		return strings.TrimSpace(tr.Keywords + " " + gl)
	}
	return gl
}
