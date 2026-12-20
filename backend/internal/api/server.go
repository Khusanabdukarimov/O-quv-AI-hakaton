// Package api: OquvAI REST API (kontrakt: docs/api.md).
package api

import (
	"context"
	"database/sql"
	"encoding/base64"
	"encoding/json"
	"log"
	"net/http"
	"os"
	"regexp"
	"strconv"
	"strings"
	"time"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/auth"
)

type Config struct {
	UploadDir   string
	CORSOrigins []string // "*" — hammasi
	MaxUpload   int64
	// Google kirish va adminlar (bo'sh bo'lsa env'dan: GOOGLE_CLIENT_ID, ADMIN_EMAILS)
	GoogleClientID string
	TokenInfoURL   string
	AdminEmails    []string
}

type Server struct {
	db     *sql.DB
	signer *auth.Signer
	cfg    Config
}

func New(db *sql.DB, signer *auth.Signer, cfg Config) *Server {
	if cfg.MaxUpload == 0 {
		cfg.MaxUpload = 200 << 20
	}
	accountsDefaults(&cfg)
	return &Server{db: db, signer: signer, cfg: cfg}
}

func (s *Server) Handler() http.Handler {
	m := http.NewServeMux()
	const p = "/api/v1"

	m.HandleFunc("GET /healthz", func(w http.ResponseWriter, r *http.Request) {
		writeJSON(w, 200, map[string]string{"status": "ok"})
	})

	m.HandleFunc("POST "+p+"/auth/register", s.register)
	m.HandleFunc("POST "+p+"/auth/login", s.login)
	m.HandleFunc("GET "+p+"/auth/me", s.requireAuth(s.me))
	s.routesAccounts(m, p)  // auth_google.go, admin.go
	s.routesChat(m, p)      // chat.go: xabarlar + SSE
	s.routesAnalytics(m, p) // purchases.go, analytics.go
	s.routesPayments(m, p)  // payments.go: karta/Click/Payme (test rejim)
	s.routesKnowledge(m, p) // knowledge_admin.go: kitoblar bazasi holati / qayta yuklash

	m.HandleFunc("GET "+p+"/users", s.listUsers)
	m.HandleFunc("PATCH "+p+"/users/me", s.requireAuth(s.updateMe))
	m.HandleFunc("GET "+p+"/users/{username}", s.getUser)
	m.HandleFunc("POST "+p+"/users/{username}/follow", s.requireAuth(s.follow))
	m.HandleFunc("DELETE "+p+"/users/{username}/follow", s.requireAuth(s.unfollow))
	m.HandleFunc("GET "+p+"/users/{username}/followers", s.listFollowers)
	m.HandleFunc("GET "+p+"/users/{username}/following", s.listFollowing)
	m.HandleFunc("GET "+p+"/users/{username}/posts", s.userPosts)
	m.HandleFunc("GET "+p+"/users/{username}/videos", s.userVideos)

	m.HandleFunc("GET "+p+"/posts", s.listPosts)
	m.HandleFunc("POST "+p+"/posts", s.requireAuth(s.createPost))
	m.HandleFunc("GET "+p+"/posts/{id}", s.getPost)
	m.HandleFunc("DELETE "+p+"/posts/{id}", s.requireAuth(s.deletePost))
	m.HandleFunc("POST "+p+"/posts/{id}/like", s.requireAuth(s.likeHandler("post", true)))
	m.HandleFunc("DELETE "+p+"/posts/{id}/like", s.requireAuth(s.likeHandler("post", false)))
	m.HandleFunc("GET "+p+"/posts/{id}/comments", s.listComments("post"))
	m.HandleFunc("POST "+p+"/posts/{id}/comments", s.requireAuth(s.createComment("post")))

	m.HandleFunc("GET "+p+"/videos", s.listVideos)
	m.HandleFunc("POST "+p+"/videos", s.requireAuth(s.createVideo))
	m.HandleFunc("GET "+p+"/videos/categories", s.videoCategories)
	m.HandleFunc("GET "+p+"/videos/{id}", s.getVideo)
	m.HandleFunc("DELETE "+p+"/videos/{id}", s.requireAuth(s.deleteVideo))
	m.HandleFunc("POST "+p+"/videos/{id}/like", s.requireAuth(s.likeHandler("video", true)))
	m.HandleFunc("DELETE "+p+"/videos/{id}/like", s.requireAuth(s.likeHandler("video", false)))
	m.HandleFunc("GET "+p+"/videos/{id}/comments", s.listComments("video"))
	m.HandleFunc("POST "+p+"/videos/{id}/comments", s.requireAuth(s.createComment("video")))

	m.HandleFunc("DELETE "+p+"/comments/{id}", s.requireAuth(s.deleteComment))

	m.HandleFunc("POST "+p+"/uploads", s.requireAuth(s.upload))

	m.HandleFunc("POST "+p+"/ai/assist", s.requireAuth(s.aiAssist))
	m.HandleFunc("POST "+p+"/ai/chat", s.requireAuth(s.aiChat))
	m.HandleFunc("POST "+p+"/ai/video", s.requireAuth(s.aiVideo))
	m.HandleFunc("GET "+p+"/ai/tts", s.requireAuth(s.aiTTS))
	m.HandleFunc("GET "+p+"/ai/gaps", s.requireAuth(s.aiGaps))
	m.HandleFunc("POST "+p+"/ai/montage/script", s.requireAuth(s.aiMontageScript))
	m.HandleFunc("POST "+p+"/ai/montage", s.requireAuth(s.aiMontageStart))
	m.HandleFunc("GET "+p+"/ai/montage", s.requireAuth(s.aiMontageList))
	m.HandleFunc("GET "+p+"/ai/montage/{id}", s.requireAuth(s.aiMontageGet))
	m.Handle("GET /uploads/", http.StripPrefix("/uploads/", http.FileServer(noDirFS{http.Dir(s.cfg.UploadDir)})))

	m.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		writeErr(w, 404, "not_found", "Yo'l topilmadi")
	})

	return s.logging(s.cors(s.optionalAuth(s.track(m)))) // track: purchases.go
}

// ---- middleware ----

type ctxKey struct{}

func (s *Server) optionalAuth(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		h := r.Header.Get("Authorization")
		if tok, ok := strings.CutPrefix(h, "Bearer "); ok {
			if c, err := s.signer.Verify(strings.TrimSpace(tok)); err == nil {
				r = r.WithContext(context.WithValue(r.Context(), ctxKey{}, c.Sub))
			}
		}
		next.ServeHTTP(w, r)
	})
}

func viewerID(r *http.Request) string {
	v, _ := r.Context().Value(ctxKey{}).(string)
	return v
}

func (s *Server) requireAuth(h http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id := viewerID(r)
		if id == "" {
			writeErr(w, 401, "unauthorized", "Avtorizatsiya talab qilinadi")
			return
		}
		var blocked bool
		if err := s.db.QueryRow(`SELECT blocked FROM users WHERE id=?`, id).Scan(&blocked); err != nil {
			writeErr(w, 401, "unauthorized", "Foydalanuvchi topilmadi")
			return
		}
		if blocked {
			writeErr(w, 403, "blocked", "Hisobingiz bloklangan")
			return
		}
		h(w, r)
	}
}

func (s *Server) cors(next http.Handler) http.Handler {
	allowAll := len(s.cfg.CORSOrigins) == 0
	allowed := map[string]bool{}
	for _, o := range s.cfg.CORSOrigins {
		if o == "*" {
			allowAll = true
		}
		allowed[o] = true
	}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")
		if allowAll {
			w.Header().Set("Access-Control-Allow-Origin", "*")
		} else if allowed[origin] {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Add("Vary", "Origin")
		}
		w.Header().Set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS")
		w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
		w.Header().Set("Access-Control-Max-Age", "86400")
		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}
		next.ServeHTTP(w, r)
	})
}

type statusWriter struct {
	http.ResponseWriter
	status int
}

func (w *statusWriter) WriteHeader(c int) { w.status = c; w.ResponseWriter.WriteHeader(c) }

func (s *Server) logging(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		start := time.Now()
		sw := &statusWriter{ResponseWriter: w, status: 200}
		next.ServeHTTP(sw, r)
		log.Printf("%s %s %d %s", r.Method, r.URL.Path, sw.status, time.Since(start).Round(time.Millisecond))
	})
}

// ---- helpers ----

func writeJSON(w http.ResponseWriter, status int, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(status)
	_ = json.NewEncoder(w).Encode(v)
}

func writeErr(w http.ResponseWriter, status int, code, msg string) {
	writeJSON(w, status, map[string]any{"error": map[string]string{"code": code, "message": msg}})
}

func internalErr(w http.ResponseWriter, err error) {
	log.Printf("ichki xato: %v", err)
	writeErr(w, 500, "internal", "Server xatosi")
}

func decode(w http.ResponseWriter, r *http.Request, v any) bool {
	r.Body = http.MaxBytesReader(w, r.Body, 1<<20)
	if err := json.NewDecoder(r.Body).Decode(v); err != nil {
		writeErr(w, 400, "bad_request", "JSON noto'g'ri: "+err.Error())
		return false
	}
	return true
}

func now() string { return time.Now().UTC().Format(time.RFC3339) }

type page struct {
	limit int
	after int64 // seq < after; 0 — boshidan
}

func parsePage(r *http.Request) page {
	p := page{limit: 20}
	if l, err := strconv.Atoi(r.URL.Query().Get("limit")); err == nil {
		p.limit = min(max(l, 1), 50)
	}
	if c := r.URL.Query().Get("cursor"); c != "" {
		if b, err := base64.RawURLEncoding.DecodeString(c); err == nil {
			p.after, _ = strconv.ParseInt(string(b), 10, 64)
		}
	}
	return p
}

func encodeCursor(seq int64) string {
	return base64.RawURLEncoding.EncodeToString([]byte(strconv.FormatInt(seq, 10)))
}

type list[T any] struct {
	Items      []T    `json:"items"`
	NextCursor string `json:"next_cursor"`
}

// paginate: so'rov limit+1 qator qaytargan bo'lishi kerak.
func paginate[T any](items []T, seqs []int64, limit int) list[T] {
	out := list[T]{Items: items}
	if len(items) > limit {
		out.Items = items[:limit]
		out.NextCursor = encodeCursor(seqs[limit-1])
	}
	if out.Items == nil {
		out.Items = []T{}
	}
	return out
}

var tagRe = regexp.MustCompile(`#([\p{L}\p{N}_']+)`)

// ExtractTags matndagi #teglarni (kichik harfda, takrorsiz) qaytaradi.
func ExtractTags(text string) []string {
	seen := map[string]bool{}
	tags := []string{}
	for _, m := range tagRe.FindAllStringSubmatch(text, -1) {
		t := strings.ToLower(m[1])
		if !seen[t] {
			seen[t] = true
			tags = append(tags, t)
		}
	}
	return tags
}

func jsonStrings(raw string) []string {
	out := []string{}
	_ = json.Unmarshal([]byte(raw), &out)
	return out
}

type noDirFS struct{ fs http.FileSystem }

func (n noDirFS) Open(name string) (http.File, error) {
	f, err := n.fs.Open(name)
	if err != nil {
		return nil, err
	}
	if st, err := f.Stat(); err == nil && st.IsDir() {
		f.Close()
		return nil, os.ErrNotExist
	}
	return f, nil
}
