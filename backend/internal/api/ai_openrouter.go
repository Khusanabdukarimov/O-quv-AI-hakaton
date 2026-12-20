package api

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"sort"
	"strings"
	"time"
)

// ---- AI provayderi: OpenRouter (OpenAI-mos chat/completions) yoki Gemini ----
//
// Tanlov: AI_PROVIDER=gemini|openrouter majburlaydi; bo'lmasa OPENROUTER_API_KEY bor bo'lsa OpenRouter,
// aks holda GEMINI_API_KEY bo'lsa Gemini; hech biri bo'lmasa aiKey 503 ai_off yozadi.
// Barcha chaqiruvchilar geminiCall/geminiJSON orqali o'tadi — provayder shu yerda almashtiriladi.

// openrouterBase — OpenRouter API manzili. Testlar soxta server manziliga almashtiradi.
var openrouterBase = "https://openrouter.ai/api/v1"

const defaultOpenRouterModel = "openai/gpt-6-luna"

// errAINoCredit — OpenRouter 402: hisobda mablag' qolmagan. Foydalanuvchiga aynan shu matn ko'rsatiladi.
var errAINoCredit = errors.New("AI hisobida mablag' tugagan")

// orHTTP — fikrlaydigan modellar sekinroq javob beradi, shuning uchun 60 s.
var orHTTP = &http.Client{Timeout: 60 * time.Second}

// aiProvider qaysi provayder ishlatilishini aytadi: "openrouter", "gemini" yoki "" (AI o'chiq).
func aiProvider() string {
	switch strings.ToLower(strings.TrimSpace(os.Getenv("AI_PROVIDER"))) {
	case "openrouter":
		return "openrouter"
	case "gemini":
		return "gemini"
	}
	if os.Getenv("OPENROUTER_API_KEY") != "" {
		return "openrouter"
	}
	if os.Getenv("GEMINI_API_KEY") != "" {
		return "gemini"
	}
	return ""
}

// aiCreds tanlangan provayder kaliti va asosiy modelini qaytaradi (kalit bo'sh bo'lishi mumkin).
func aiCreds() (key, model string) {
	if aiProvider() == "openrouter" {
		key, model = os.Getenv("OPENROUTER_API_KEY"), os.Getenv("OPENROUTER_MODEL")
		if model == "" {
			model = defaultOpenRouterModel
		}
		return key, model
	}
	key, model = os.Getenv("GEMINI_API_KEY"), os.Getenv("GEMINI_MODEL")
	if model == "" {
		model = defaultGeminiModel
	}
	return key, model
}

// aiHardModel — ikki modelli zaxira uchun kuchli model (OPENROUTER_HARD_MODEL yoki GEMINI_HARD_MODEL), ixtiyoriy.
func aiHardModel() string {
	if aiProvider() == "openrouter" {
		return os.Getenv("OPENROUTER_HARD_MODEL")
	}
	return os.Getenv("GEMINI_HARD_MODEL")
}

// aiErrMsg xato uchun foydalanuvchiga ko'rsatiladigan matn: mablag' tugagan bo'lsa shuni, aks holda def.
func aiErrMsg(err error, def string) string {
	if errors.Is(err, errAINoCredit) {
		return errAINoCredit.Error()
	}
	return def
}

// toJSONSchema Gemini responseSchema (OBJECT/STRING…, nullable) ni JSON Schema ga aylantiradi.
// strict rejim uchun: har obyektda additionalProperties=false va barcha xususiyatlar required;
// Gemini da majburiy bo'lmagan xususiyat null ham bo'la oladigan qilinadi.
func toJSONSchema(s map[string]any) map[string]any {
	out := map[string]any{}
	typ := strings.ToLower(fmt.Sprint(s["type"]))
	if s["type"] == nil {
		typ = ""
	}
	nullable, _ := s["nullable"].(bool)
	for k, v := range s {
		switch k {
		case "type", "nullable", "properties", "items", "required", "propertyOrdering":
		default:
			out[k] = v
		}
	}
	switch typ {
	case "object":
		props, _ := s["properties"].(map[string]any)
		req := map[string]bool{}
		switch r := s["required"].(type) {
		case []string:
			for _, n := range r {
				req[n] = true
			}
		case []any:
			for _, n := range r {
				req[fmt.Sprint(n)] = true
			}
		}
		np := map[string]any{}
		names := make([]string, 0, len(props))
		for name, p := range props {
			pm, _ := p.(map[string]any)
			if pm == nil {
				pm = map[string]any{}
			}
			if !req[name] {
				pm = withNullable(pm)
			}
			np[name] = toJSONSchema(pm)
			names = append(names, name)
		}
		sort.Strings(names)
		out["properties"] = np
		out["required"] = names
		out["additionalProperties"] = false
	case "array":
		if it, ok := s["items"].(map[string]any); ok {
			out["items"] = toJSONSchema(it)
		}
	}
	if typ != "" {
		if nullable {
			out["type"] = []string{typ, "null"}
		} else {
			out["type"] = typ
		}
	}
	return out
}

func withNullable(m map[string]any) map[string]any {
	c := make(map[string]any, len(m)+1)
	for k, v := range m {
		c[k] = v
	}
	c["nullable"] = true
	return c
}


// orHTTPError — OpenRouter HTTP xatosi (kalit yoki javob matni xato ichiga kirmaydi).
type orHTTPError struct{ code int }

func (e orHTTPError) Error() string { return fmt.Sprintf("openrouter HTTP %d", e.code) }

// openrouterCall — geminiCall ning OpenRouter varianti: tizim matni + tarix (user/assistant),
// JSON rejimida json_schema (strict); model rad etsa json_object + sxema tizim matnida.
func openrouterCall(ctx context.Context, key, model, system string, contents []geminiContent, genCfg map[string]any) (string, error) {
	msgs := []map[string]string{}
	jsonMode := genCfg["responseMimeType"] == "application/json"
	schema, _ := genCfg["responseSchema"].(map[string]any)
	var js map[string]any
	if schema != nil {
		js = toJSONSchema(schema)
	}
	build := func(strict bool) map[string]any {
		sys := system
		if jsonMode && js != nil && !strict {
			b, _ := json.Marshal(js)
			sys += "\n\nJavobni faqat quyidagi JSON Schema ga mos bitta JSON obyekt sifatida qaytar, boshqa hech narsa yozma:\n" + string(b)
		}
		m := append(msgs[:0:0], map[string]string{"role": "system", "content": sys})
		for _, c := range contents {
			role := "user"
			if c.Role == "model" || c.Role == "assistant" {
				role = "assistant"
			}
			var t strings.Builder
			for _, p := range c.Parts {
				t.WriteString(p.Text)
			}
			m = append(m, map[string]string{"role": role, "content": t.String()})
		}
		body := map[string]any{"model": model, "messages": m}
		if v, ok := genCfg["temperature"]; ok {
			body["temperature"] = v
		}
		if jsonMode {
			if strict && js != nil {
				body["response_format"] = map[string]any{"type": "json_schema",
					"json_schema": map[string]any{"name": "javob", "strict": true, "schema": js}}
				body["reasoning"] = map[string]any{"effort": "low"}
			} else {
				body["response_format"] = map[string]any{"type": "json_object"}
			}
		} else {
			body["reasoning"] = map[string]any{"effort": "low"}
		}
		return body
	}
	strict := jsonMode && js != nil
	t, err := openrouterDo(ctx, key, build(strict))
	var he orHTTPError
	if strict && errors.As(err, &he) && (he.code == http.StatusBadRequest || he.code == http.StatusUnprocessableEntity) {
		// model json_schema (yoki reasoning) ni qabul qilmadi — oddiy JSON rejimiga tushamiz
		t, err = openrouterDo(ctx, key, build(false))
	}
	return t, err
}

func openrouterDo(ctx context.Context, key string, body map[string]any) (string, error) {
	b, _ := json.Marshal(body)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, openrouterBase+"/chat/completions", bytes.NewReader(b))
	if err != nil {
		return "", err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("Authorization", "Bearer "+key)
	req.Header.Set("HTTP-Referer", "https://oquvai.data365dashboard.uz")
	req.Header.Set("X-Title", "OquvAI")
	res, err := orHTTP.Do(req)
	if err != nil {
		return "", errors.New("so'rov bajarilmadi (tarmoq yoki vaqt tugadi)")
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(io.LimitReader(res.Body, 2<<20))
	if res.StatusCode == http.StatusPaymentRequired {
		return "", errAINoCredit
	}
	if res.StatusCode != http.StatusOK {
		return "", orHTTPError{res.StatusCode}
	}
	var g struct {
		Choices []struct {
			Message struct {
				Content string `json:"content"`
			} `json:"message"`
		} `json:"choices"`
		Error *struct {
			Code    any    `json:"code"`
			Message string `json:"message"`
		} `json:"error"`
	}
	if err := json.Unmarshal(raw, &g); err != nil {
		return "", fmt.Errorf("openrouter javobi o'qilmadi: %w", err)
	}
	if g.Error != nil && len(g.Choices) == 0 {
		if fmt.Sprint(g.Error.Code) == "402" {
			return "", errAINoCredit
		}
		return "", fmt.Errorf("openrouter xatosi: %v", g.Error.Code)
	}
	t := ""
	if len(g.Choices) > 0 {
		t = strings.TrimSpace(g.Choices[0].Message.Content)
	}
	if t == "" {
		return "", errors.New("openrouter bo'sh javob qaytardi")
	}
	return t, nil
}
