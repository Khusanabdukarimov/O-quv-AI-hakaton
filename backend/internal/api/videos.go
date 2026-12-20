package api

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

type Chapter struct {
	Start  int      `json:"start"`
	Title  string   `json:"title"`
	Points []string `json:"points"`
}

type Video struct {
	ID             string    `json:"id"`
	Kind           string    `json:"kind"`
	Author         UserBrief `json:"author"`
	Title          string    `json:"title"`
	Description    string    `json:"description"`
	VideoURL       string    `json:"video_url"`
	PosterURL      string    `json:"poster_url"`
	PosterGradient string    `json:"poster_gradient"`
	DurationSec    int       `json:"duration_sec"`
	Subject        string    `json:"subject"`
	Category       string    `json:"category"` // metod turi: "O'yin-metodlar", "Energayzerlar"…
	Grade          string    `json:"grade"`
	Tags           []string  `json:"tags"`
	Chapters       []Chapter `json:"chapters"`
	Views          int       `json:"views"`
	LikeCount      int       `json:"like_count"`
	CommentCount   int       `json:"comment_count"`
	Liked          bool      `json:"liked"`
	PriceUZS       int       `json:"price_uzs"`
	Purchased      bool      `json:"purchased"` // purchases.go: ko'ruvchi sotib olganmi
	CanWatch       bool      `json:"can_watch"` // payments.go: bepul / sotib olingan / muallif / admin
	Locked         bool      `json:"locked"`    // payments.go: true bo'lsa video_url bo'sh
	CreatedAt      string    `json:"created_at"`
}

const videoSelect = `SELECT v.seq,v.id,v.kind,v.title,v.description,v.video_url,v.poster_url,v.poster_gradient,v.duration_sec,v.subject,v.grade,v.tags,v.chapters,v.views,v.created_at,v.price_uzs,v.category,` + briefCols + `,
	(SELECT COUNT(*) FROM likes l WHERE l.target_type='video' AND l.target_id=v.id),
	(SELECT COUNT(*) FROM comments c WHERE c.target_type='video' AND c.target_id=v.id),
	EXISTS(SELECT 1 FROM likes l WHERE l.target_type='video' AND l.target_id=v.id AND l.user_id=?)
	FROM videos v JOIN users u ON u.id=v.author_id`

func scanVideo(sc interface{ Scan(...any) error }) (Video, int64, error) {
	var v Video
	var seq int64
	var tags, chapters string
	dest := []any{&seq, &v.ID, &v.Kind, &v.Title, &v.Description, &v.VideoURL, &v.PosterURL, &v.PosterGradient, &v.DurationSec, &v.Subject, &v.Grade, &tags, &chapters, &v.Views, &v.CreatedAt, &v.PriceUZS, &v.Category}
	dest = append(dest, v.Author.dest()...)
	dest = append(dest, &v.LikeCount, &v.CommentCount, &v.Liked)
	err := sc.Scan(dest...)
	v.Tags = jsonStrings(tags)
	v.Chapters = []Chapter{}
	_ = json.Unmarshal([]byte(chapters), &v.Chapters)
	for i := range v.Chapters {
		if v.Chapters[i].Points == nil {
			v.Chapters[i].Points = []string{}
		}
	}
	return v, seq, err
}

func (s *Server) queryVideos(w http.ResponseWriter, r *http.Request, where string, args ...any) {
	pg := parsePage(r)
	q := videoSelect + " WHERE " + where
	all := append([]any{viewerID(r)}, args...)
	if pg.after > 0 {
		q += " AND v.seq < ?"
		all = append(all, pg.after)
	}
	q += " ORDER BY v.seq DESC LIMIT ?"
	all = append(all, pg.limit+1)
	rows, err := s.db.Query(q, all...)
	if err != nil {
		internalErr(w, err)
		return
	}
	defer rows.Close()
	var items []Video
	var seqs []int64
	for rows.Next() {
		v, seq, err := scanVideo(rows)
		if err != nil {
			internalErr(w, err)
			return
		}
		items, seqs = append(items, v), append(seqs, seq)
	}
	if err := rows.Err(); err != nil {
		internalErr(w, err)
		return
	}
	s.fillPurchased(viewerID(r), items)
	s.applyLock(viewerID(r), items) // payments.go
	writeJSON(w, 200, paginate(items, seqs, pg.limit))
}

func kindFilter(w http.ResponseWriter, r *http.Request, where *string, args *[]any) bool {
	k := r.URL.Query().Get("kind")
	if k == "" {
		return true
	}
	if k != "short" && k != "long" {
		writeErr(w, 422, "validation", "kind: short yoki long")
		return false
	}
	*where += " AND v.kind=?"
	*args = append(*args, k)
	return true
}

func (s *Server) listVideos(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	where, args := "1=1", []any{}
	if !kindFilter(w, r, &where, &args) {
		return
	}
	if v := q.Get("subject"); v != "" {
		where += " AND v.subject=?"
		args = append(args, v)
	}
	if v := strings.TrimSpace(q.Get("category")); v != "" {
		where += " AND v.category=?"
		args = append(args, v)
	}
	if v := strings.TrimSpace(q.Get("q")); v != "" {
		where += " AND (v.title LIKE ? OR v.description LIKE ? OR v.tags LIKE ?)"
		args = append(args, "%"+v+"%", "%"+v+"%", "%"+strings.ToLower(v)+"%")
	}
	if q.Get("feed") == "following" {
		if viewerID(r) == "" {
			writeErr(w, 401, "unauthorized", "feed=following uchun avtorizatsiya kerak")
			return
		}
		where += " AND v.author_id IN (SELECT followee_id FROM follows WHERE follower_id=?)"
		args = append(args, viewerID(r))
	}
	s.queryVideos(w, r, where, args...)
}

// videoCategories: GET /videos/categories — bo'sh bo'lmagan kategoriyalar va ulardagi videolar soni (?kind= ixtiyoriy).
func (s *Server) videoCategories(w http.ResponseWriter, r *http.Request) {
	where, args := "category<>''", []any{}
	if k := r.URL.Query().Get("kind"); k != "" {
		if k != "short" && k != "long" {
			writeErr(w, 422, "validation", "kind: short yoki long")
			return
		}
		where += " AND kind=?"
		args = append(args, k)
	}
	rows, err := s.db.Query(`SELECT category, COUNT(*) FROM videos WHERE `+where+` GROUP BY category ORDER BY COUNT(*) DESC, category`, args...)
	if err != nil {
		internalErr(w, err)
		return
	}
	defer rows.Close()
	type cat struct {
		Name  string `json:"name"`
		Count int    `json:"count"`
	}
	items := []cat{}
	for rows.Next() {
		var c cat
		if err := rows.Scan(&c.Name, &c.Count); err != nil {
			internalErr(w, err)
			return
		}
		items = append(items, c)
	}
	writeJSON(w, 200, map[string]any{"items": items})
}

func (s *Server) userVideos(w http.ResponseWriter, r *http.Request) {
	id, ok := s.userIDByName(w, r)
	if !ok {
		return
	}
	where, args := "v.author_id=?", []any{id}
	if !kindFilter(w, r, &where, &args) {
		return
	}
	s.queryVideos(w, r, where, args...)
}

func (s *Server) videoByID(viewer, id string) (Video, error) {
	v, _, err := scanVideo(s.db.QueryRow(videoSelect+" WHERE v.id=?", viewer, id))
	if err == nil {
		vs := []Video{v}
		s.fillPurchased(viewer, vs)
		s.applyLock(viewer, vs) // payments.go
		v = vs[0]
	}
	return v, err
}

func (s *Server) getVideo(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	if _, err := s.db.Exec(`UPDATE videos SET views=views+1 WHERE id=?`, id); err != nil {
		internalErr(w, err)
		return
	}
	v, err := s.videoByID(viewerID(r), id)
	if errors.Is(err, sql.ErrNoRows) {
		writeErr(w, 404, "not_found", "Video topilmadi")
		return
	}
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, v)
}

var gradients = []string{
	"linear-gradient(135deg,#F59E0B,#EF4444)",
	"linear-gradient(135deg,#3B82F6,#8B5CF6)",
	"linear-gradient(135deg,#EC4899,#F97316)",
	"linear-gradient(135deg,#10B981,#06B6D4)",
	"linear-gradient(135deg,#1E3A8A,#3B82F6)",
}

func (s *Server) createVideo(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Kind        string    `json:"kind"`
		Title       string    `json:"title"`
		Description string    `json:"description"`
		VideoURL    string    `json:"video_url"`
		PosterURL   string    `json:"poster_url"`
		DurationSec int       `json:"duration_sec"`
		Subject     string    `json:"subject"`
		Category    string    `json:"category"`
		Grade       string    `json:"grade"`
		Tags        []string  `json:"tags"`
		Chapters    []Chapter `json:"chapters"`
		PriceUZS    int       `json:"price_uzs"`
	}
	if !decode(w, r, &in) {
		return
	}
	// Har bir kirgan foydalanuvchi (o'quvchi, o'qituvchi, admin) o'z profiliga video joylay oladi:
	// muallif har doim so'rov egasi (viewerID), boshqa profilga joylab bo'lmaydi.
	if in.PriceUZS < 0 || in.PriceUZS > 100_000_000 {
		writeErr(w, 422, "validation", "price_uzs 0–100 000 000 oralig'ida bo'lsin")
		return
	}
	in.Title = strings.TrimSpace(in.Title)
	in.Category = strings.TrimSpace(in.Category)
	switch {
	case in.Kind != "short" && in.Kind != "long":
		writeErr(w, 422, "validation", "kind: short yoki long")
		return
	case in.Title == "" || utf8.RuneCountInString(in.Title) > 150:
		writeErr(w, 422, "validation", "title 1–150 belgi bo'lsin")
		return
	case utf8.RuneCountInString(in.Category) > 60:
		writeErr(w, 422, "validation", "category 60 belgidan oshmasin")
		return
	case utf8.RuneCountInString(in.Description) > 5000:
		writeErr(w, 422, "validation", "description 5000 belgidan oshmasin")
		return
	case in.DurationSec < 0:
		writeErr(w, 422, "validation", "duration_sec manfiy bo'lmasin")
		return
	case in.Kind == "short" && in.DurationSec > 90:
		writeErr(w, 422, "validation", "Shorts 90 soniyadan oshmasin")
		return
	}
	me := viewerID(r)
	if in.Subject == "" {
		_ = s.db.QueryRow(`SELECT subject FROM users WHERE id=?`, me).Scan(&in.Subject)
	}
	tags := ExtractTags(in.Title + " " + in.Description)
	for _, t := range in.Tags {
		if t = strings.ToLower(strings.TrimPrefix(strings.TrimSpace(t), "#")); t != "" {
			tags = append(tags, t)
		}
	}
	tags = dedupe(tags)
	if in.Kind == "short" || in.Chapters == nil {
		in.Chapters = []Chapter{}
	}
	tagsJSON, _ := json.Marshal(tags)
	chJSON, _ := json.Marshal(in.Chapters)
	id := db.NewID("v")
	grad := gradients[len(in.Title)%len(gradients)]
	if _, err := s.db.Exec(`INSERT INTO videos (id,author_id,kind,title,description,video_url,poster_url,poster_gradient,duration_sec,subject,grade,tags,chapters,price_uzs,category,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
		id, me, in.Kind, in.Title, in.Description, in.VideoURL, in.PosterURL, grad, in.DurationSec, in.Subject, in.Grade, string(tagsJSON), string(chJSON), in.PriceUZS, in.Category, now()); err != nil {
		internalErr(w, err)
		return
	}
	v, err := s.videoByID(me, id)
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 201, v)
}

func (s *Server) deleteVideo(w http.ResponseWriter, r *http.Request) {
	s.deleteOwned(w, r, "videos", "video", "Video topilmadi")
}

func dedupe(in []string) []string {
	seen := map[string]bool{}
	out := []string{}
	for _, s := range in {
		if !seen[s] {
			seen[s] = true
			out = append(out, s)
		}
	}
	return out
}
