package api

import (
	"bytes"
	"database/sql"
	"encoding/json"
	"errors"
	"io"
	"log"
	"net/http"
	"regexp"
	"strings"
	"sync"
	"time"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

// ---- faollik yozuvi (events) ----

// recordEvent hech qachon so'rovni buzmaydi: xato faqat logga yoziladi.
func (s *Server) recordEvent(userID, typ, targetType, targetID string, amount int, meta map[string]any) {
	m := "{}"
	if meta != nil {
		if b, err := json.Marshal(meta); err == nil {
			m = string(b)
		}
	}
	if _, err := s.db.Exec(`INSERT INTO events (user_id,type,target_type,target_id,amount_uzs,meta,is_demo,created_at) VALUES (?,?,?,?,?,?,0,?)`,
		userID, typ, targetType, targetID, amount, m, now()); err != nil {
		log.Printf("event %s: %v", typ, err)
	}
}

var (
	lastSeenMu sync.Mutex
	lastSeen   = map[string]time.Time{}
)

// touchLastSeen users.last_seen_at ni har foydalanuvchi uchun ko'pi bilan 5 daqiqada bir marta yangilaydi.
func (s *Server) touchLastSeen(id string) {
	if id == "" {
		return
	}
	t := time.Now()
	lastSeenMu.Lock()
	prev, ok := lastSeen[id]
	if ok && t.Sub(prev) < 5*time.Minute {
		lastSeenMu.Unlock()
		return
	}
	lastSeen[id] = t
	lastSeenMu.Unlock()
	if _, err := s.db.Exec(`UPDATE users SET last_seen_at=? WHERE id=?`, now(), id); err != nil {
		log.Printf("last_seen: %v", err)
	}
}

// teeWriter javob statusini va (kerak bo'lsa) tanasini yozib oladi.
type teeWriter struct {
	http.ResponseWriter
	status  int
	capture bool
	buf     bytes.Buffer
}

func (w *teeWriter) WriteHeader(c int) { w.status = c; w.ResponseWriter.WriteHeader(c) }
func (w *teeWriter) Write(b []byte) (int, error) {
	if w.capture && w.buf.Len() < 64<<10 {
		w.buf.Write(b)
	}
	return w.ResponseWriter.Write(b)
}

// Flush: SSE uchun (Unwrap chat.go da).
func (w *teeWriter) Flush() {
	if f, ok := w.ResponseWriter.(http.Flusher); ok {
		f.Flush()
	}
}

var (
	reTargetAction = regexp.MustCompile(`^/api/v1/(posts|videos)/([^/]+)/(like|comments)$`)
	reFollow       = regexp.MustCompile(`^/api/v1/users/([^/]+)/follow$`)
	reVideoGet     = regexp.MustCompile(`^/api/v1/videos/([^/]+)$`)
)

// track muvaffaqiyatli (2xx) so'rovlardan events yozadi va last_seen_at ni yangilaydi.
// Handlerlarga tegmaydi: yo'l va metodga qarab ishlaydi.
func (s *Server) track(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		viewer := viewerID(r)
		s.touchLastSeen(viewer)
		path, method := r.URL.Path, r.Method
		const p = "/api/v1"
		capture := method == "POST" && (path == p+"/auth/register" || path == p+"/auth/login" || path == p+"/auth/google" || path == p+"/posts" || path == p+"/videos")
		var tool string
		if method == "POST" && path == p+"/ai/assist" && r.Body != nil {
			body, _ := io.ReadAll(io.LimitReader(r.Body, 1<<20))
			r.Body = io.NopCloser(bytes.NewReader(body))
			var in struct {
				Tool string `json:"tool"`
			}
			_ = json.Unmarshal(body, &in)
			tool = in.Tool
		}
		tw := &teeWriter{ResponseWriter: w, status: 200, capture: capture}
		next.ServeHTTP(tw, r)
		if tw.status < 200 || tw.status > 299 {
			return
		}
		var resp struct {
			ID   string `json:"id"`
			User struct {
				ID string `json:"id"`
			} `json:"user"`
		}
		if capture {
			_ = json.Unmarshal(tw.buf.Bytes(), &resp)
		}
		switch {
		case method == "POST" && path == p+"/auth/register":
			s.recordEvent(resp.User.ID, "register", "", "", 0, nil)
			s.touchLastSeen(resp.User.ID)
		case method == "POST" && path == p+"/auth/login":
			s.recordEvent(resp.User.ID, "login", "", "", 0, nil)
			s.touchLastSeen(resp.User.ID)
		case method == "POST" && path == p+"/auth/google":
			s.recordEvent(resp.User.ID, "google_login", "", "", 0, nil)
			s.touchLastSeen(resp.User.ID)
		case method == "POST" && path == p+"/posts":
			s.recordEvent(viewer, "post_create", "post", resp.ID, 0, nil)
		case method == "POST" && path == p+"/videos":
			s.recordEvent(viewer, "video_create", "video", resp.ID, 0, nil)
		case method == "POST" && path == p+"/ai/chat":
			s.recordEvent(viewer, "ai_chat", "", "", 0, nil)
		case method == "POST" && path == p+"/ai/assist":
			s.recordEvent(viewer, "ai_assist", "tool", tool, 0, map[string]any{"tool": tool})
		case method == "POST" && path == p+"/ai/video":
			s.recordEvent(viewer, "ai_video", "", "", 0, nil)
		case method == "POST":
			if m := reTargetAction.FindStringSubmatch(path); m != nil {
				typ := "like"
				if m[3] == "comments" {
					typ = "comment_create"
				}
				s.recordEvent(viewer, typ, strings.TrimSuffix(m[1], "s"), m[2], 0, nil)
			} else if m := reFollow.FindStringSubmatch(path); m != nil {
				s.recordEvent(viewer, "follow", "user", m[1], 0, nil)
			}
		case method == "GET":
			if m := reVideoGet.FindStringSubmatch(path); m != nil {
				var kind string
				_ = s.db.QueryRow(`SELECT kind FROM videos WHERE id=?`, m[1]).Scan(&kind)
				typ := "video_view"
				if kind == "short" {
					typ = "short_view"
				}
				s.recordEvent(viewer, typ, "video", m[1], 0, nil)
			}
		}
	})
}

// ---- xaridlar ----

type Purchase struct {
	ID        string `json:"id"`
	UserID    string `json:"user_id"`
	VideoID   string `json:"video_id"`
	PriceUZS  int    `json:"price_uzs"`
	Status    string `json:"status"`
	Provider  string `json:"provider"`
	IsDemo    bool   `json:"is_demo"`
	CreatedAt string `json:"created_at"`
}

func (s *Server) routesAnalytics(m *http.ServeMux, p string) {
	m.HandleFunc("POST "+p+"/videos/{id}/purchase", s.requireAdmin(s.purchaseVideo))
	m.HandleFunc("GET "+p+"/users/me/earnings", s.requireAuth(s.myEarnings))
	m.HandleFunc("GET "+p+"/admin/analytics", s.requireAdmin(s.adminAnalytics))
	m.HandleFunc("GET "+p+"/admin/purchases", s.requireAdmin(s.adminPurchases))
	m.HandleFunc("GET "+p+"/admin/events", s.requireAdmin(s.adminEvents))
}

func (s *Server) purchaseVideo(w http.ResponseWriter, r *http.Request) {
	vid, uid := r.PathValue("id"), viewerID(r)
	var price int
	var author string
	err := s.db.QueryRow(`SELECT price_uzs, author_id FROM videos WHERE id=?`, vid).Scan(&price, &author)
	if errors.Is(err, sql.ErrNoRows) {
		writeErr(w, 404, "not_found", "Video topilmadi")
		return
	}
	if err != nil {
		internalErr(w, err)
		return
	}
	if price <= 0 {
		writeErr(w, 422, "free", "Bu video bepul — sotib olish shart emas")
		return
	}
	if author == uid {
		writeErr(w, 422, "own_video", "O'z videongizni sotib ololmaysiz")
		return
	}
	status := 200
	p, err := s.purchaseOf(uid, vid)
	if errors.Is(err, sql.ErrNoRows) {
		p = Purchase{ID: db.NewID("pur"), UserID: uid, VideoID: vid, PriceUZS: price, Status: "paid", Provider: "demo", CreatedAt: now()}
		if _, err := s.db.Exec(`INSERT INTO purchases (id,user_id,video_id,price_uzs,status,provider,is_demo,created_at) VALUES (?,?,?,?,?,?,0,?)`,
			p.ID, p.UserID, p.VideoID, p.PriceUZS, p.Status, p.Provider, p.CreatedAt); err != nil {
			internalErr(w, err)
			return
		}
		s.recordEvent(uid, "purchase", "video", vid, price, map[string]any{"provider": "demo", "purchase_id": p.ID})
		status = 201
	} else if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, status, map[string]any{"purchase": p, "payment": "demo"})
}

func (s *Server) purchaseOf(uid, vid string) (Purchase, error) {
	var p Purchase
	err := s.db.QueryRow(`SELECT id,user_id,video_id,price_uzs,status,provider,is_demo,created_at FROM purchases WHERE user_id=? AND video_id=?`, uid, vid).
		Scan(&p.ID, &p.UserID, &p.VideoID, &p.PriceUZS, &p.Status, &p.Provider, &p.IsDemo, &p.CreatedAt)
	return p, err
}

// fillPurchased Video.Purchased ni ko'ruvchi uchun to'ldiradi.
func (s *Server) fillPurchased(viewer string, vs []Video) {
	if viewer == "" || len(vs) == 0 {
		return
	}
	ids := make([]any, 0, len(vs)+1)
	ids = append(ids, viewer)
	for _, v := range vs {
		ids = append(ids, v.ID)
	}
	rows, err := s.db.Query(`SELECT video_id FROM purchases WHERE user_id=? AND video_id IN (?`+strings.Repeat(",?", len(vs)-1)+`)`, ids...)
	if err != nil {
		log.Printf("purchased: %v", err)
		return
	}
	defer rows.Close()
	got := map[string]bool{}
	for rows.Next() {
		var id string
		if rows.Scan(&id) == nil {
			got[id] = true
		}
	}
	for i := range vs {
		vs[i].Purchased = got[vs[i].ID]
	}
}

func (s *Server) myEarnings(w http.ResponseWriter, r *http.Request) {
	var n, sum int
	if err := s.db.QueryRow(`SELECT COUNT(*), COALESCE(SUM(p.price_uzs),0) FROM purchases p JOIN videos v ON v.id=p.video_id WHERE v.author_id=? AND p.is_demo=0`, viewerID(r)).Scan(&n, &sum); err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, map[string]any{"purchases": n, "earnings_uzs": sum, "payment": "demo"})
}
