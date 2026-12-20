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

type Post struct {
	ID           string    `json:"id"`
	Author       UserBrief `json:"author"`
	Text         string    `json:"text"`
	ImageURL     string    `json:"image_url"`
	Subject      string    `json:"subject"`
	Tags         []string  `json:"tags"`
	LikeCount    int       `json:"like_count"`
	CommentCount int       `json:"comment_count"`
	Liked        bool      `json:"liked"`
	CreatedAt    string    `json:"created_at"`
}

const postSelect = `SELECT p.seq,p.id,p.text,p.image_url,p.subject,p.tags,p.created_at,` + briefCols + `,
	(SELECT COUNT(*) FROM likes l WHERE l.target_type='post' AND l.target_id=p.id),
	(SELECT COUNT(*) FROM comments c WHERE c.target_type='post' AND c.target_id=p.id),
	EXISTS(SELECT 1 FROM likes l WHERE l.target_type='post' AND l.target_id=p.id AND l.user_id=?)
	FROM posts p JOIN users u ON u.id=p.author_id`

func scanPost(sc interface{ Scan(...any) error }) (Post, int64, error) {
	var p Post
	var seq int64
	var tags string
	dest := []any{&seq, &p.ID, &p.Text, &p.ImageURL, &p.Subject, &tags, &p.CreatedAt}
	dest = append(dest, p.Author.dest()...)
	dest = append(dest, &p.LikeCount, &p.CommentCount, &p.Liked)
	err := sc.Scan(dest...)
	p.Tags = jsonStrings(tags)
	return p, seq, err
}

func (s *Server) queryPosts(w http.ResponseWriter, r *http.Request, where string, args ...any) {
	pg := parsePage(r)
	q := postSelect + " WHERE " + where
	all := append([]any{viewerID(r)}, args...)
	if pg.after > 0 {
		q += " AND p.seq < ?"
		all = append(all, pg.after)
	}
	q += " ORDER BY p.seq DESC LIMIT ?"
	all = append(all, pg.limit+1)
	rows, err := s.db.Query(q, all...)
	if err != nil {
		internalErr(w, err)
		return
	}
	defer rows.Close()
	var items []Post
	var seqs []int64
	for rows.Next() {
		p, seq, err := scanPost(rows)
		if err != nil {
			internalErr(w, err)
			return
		}
		items, seqs = append(items, p), append(seqs, seq)
	}
	if err := rows.Err(); err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, paginate(items, seqs, pg.limit))
}

func (s *Server) listPosts(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	where, args := "1=1", []any{}
	if q.Get("feed") == "following" {
		if viewerID(r) == "" {
			writeErr(w, 401, "unauthorized", "feed=following uchun avtorizatsiya kerak")
			return
		}
		where += " AND p.author_id IN (SELECT followee_id FROM follows WHERE follower_id=?)"
		args = append(args, viewerID(r))
	}
	if t := strings.ToLower(strings.TrimPrefix(q.Get("tag"), "#")); t != "" {
		where += ` AND p.tags LIKE ?`
		args = append(args, `%"`+t+`"%`)
	}
	if v := q.Get("subject"); v != "" {
		where += " AND p.subject = ?"
		args = append(args, v)
	}
	s.queryPosts(w, r, where, args...)
}

func (s *Server) userPosts(w http.ResponseWriter, r *http.Request) {
	if id, ok := s.userIDByName(w, r); ok {
		s.queryPosts(w, r, "p.author_id=?", id)
	}
}

func (s *Server) postByID(viewer, id string) (Post, error) {
	p, _, err := scanPost(s.db.QueryRow(postSelect+" WHERE p.id=?", viewer, id))
	return p, err
}

func (s *Server) getPost(w http.ResponseWriter, r *http.Request) {
	p, err := s.postByID(viewerID(r), r.PathValue("id"))
	if errors.Is(err, sql.ErrNoRows) {
		writeErr(w, 404, "not_found", "Post topilmadi")
		return
	}
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, p)
}

func (s *Server) createPost(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Text     string `json:"text"`
		Subject  string `json:"subject"`
		ImageURL string `json:"image_url"`
	}
	if !decode(w, r, &in) {
		return
	}
	in.Text = strings.TrimSpace(in.Text)
	if n := utf8.RuneCountInString(in.Text); n == 0 || n > 1000 {
		writeErr(w, 422, "validation", "text 1–1000 belgi bo'lsin")
		return
	}
	me := viewerID(r)
	if in.Subject == "" {
		_ = s.db.QueryRow(`SELECT subject FROM users WHERE id=?`, me).Scan(&in.Subject)
	}
	tags, _ := json.Marshal(ExtractTags(in.Text))
	id := db.NewID("p")
	if _, err := s.db.Exec(`INSERT INTO posts (id,author_id,text,image_url,subject,tags,created_at) VALUES (?,?,?,?,?,?,?)`,
		id, me, in.Text, in.ImageURL, in.Subject, string(tags), now()); err != nil {
		internalErr(w, err)
		return
	}
	p, err := s.postByID(me, id)
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 201, p)
}

func (s *Server) deletePost(w http.ResponseWriter, r *http.Request) {
	s.deleteOwned(w, r, "posts", "post", "Post topilmadi")
}

// deleteOwned: faqat muallif o'chira oladi; bog'liq like va izohlar ham o'chadi.
func (s *Server) deleteOwned(w http.ResponseWriter, r *http.Request, table, target, notFound string) {
	id := r.PathValue("id")
	var author string
	err := s.db.QueryRow(`SELECT author_id FROM `+table+` WHERE id=?`, id).Scan(&author)
	if errors.Is(err, sql.ErrNoRows) {
		writeErr(w, 404, "not_found", notFound)
		return
	}
	if err != nil {
		internalErr(w, err)
		return
	}
	if author != viewerID(r) && !s.isAdmin(viewerID(r)) {
		writeErr(w, 403, "forbidden", "Faqat muallif o'chira oladi")
		return
	}
	tx, err := s.db.Begin()
	if err != nil {
		internalErr(w, err)
		return
	}
	defer tx.Rollback()
	for _, q := range []string{
		`DELETE FROM ` + table + ` WHERE id=?`,
		`DELETE FROM likes WHERE target_type='` + target + `' AND target_id=?`,
		`DELETE FROM comments WHERE target_type='` + target + `' AND target_id=?`,
	} {
		if _, err := tx.Exec(q, id); err != nil {
			internalErr(w, err)
			return
		}
	}
	if err := tx.Commit(); err != nil {
		internalErr(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}

// ---- likes ----

func (s *Server) targetExists(target, id string) (bool, error) {
	table := map[string]string{"post": "posts", "video": "videos"}[target]
	var ok bool
	err := s.db.QueryRow(`SELECT EXISTS(SELECT 1 FROM `+table+` WHERE id=?)`, id).Scan(&ok)
	return ok, err
}

func (s *Server) likeHandler(target string, on bool) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id := r.PathValue("id")
		ok, err := s.targetExists(target, id)
		if err != nil {
			internalErr(w, err)
			return
		}
		if !ok {
			writeErr(w, 404, "not_found", "Topilmadi")
			return
		}
		if on {
			_, err = s.db.Exec(`INSERT OR IGNORE INTO likes VALUES (?,?,?,?)`, target, id, viewerID(r), now())
		} else {
			_, err = s.db.Exec(`DELETE FROM likes WHERE target_type=? AND target_id=? AND user_id=?`, target, id, viewerID(r))
		}
		if err != nil {
			internalErr(w, err)
			return
		}
		var n int
		if err := s.db.QueryRow(`SELECT COUNT(*) FROM likes WHERE target_type=? AND target_id=?`, target, id).Scan(&n); err != nil {
			internalErr(w, err)
			return
		}
		writeJSON(w, 200, map[string]any{"liked": on, "like_count": n})
	}
}

// ---- comments ----

type Comment struct {
	ID        string    `json:"id"`
	Author    UserBrief `json:"author"`
	Text      string    `json:"text"`
	CreatedAt string    `json:"created_at"`
}

const commentSelect = `SELECT c.seq,c.id,c.text,c.created_at,` + briefCols + ` FROM comments c JOIN users u ON u.id=c.author_id`

func scanComment(sc interface{ Scan(...any) error }) (Comment, int64, error) {
	var c Comment
	var seq int64
	dest := append([]any{&seq, &c.ID, &c.Text, &c.CreatedAt}, c.Author.dest()...)
	err := sc.Scan(dest...)
	return c, seq, err
}

func (s *Server) listComments(target string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id := r.PathValue("id")
		ok, err := s.targetExists(target, id)
		if err != nil {
			internalErr(w, err)
			return
		}
		if !ok {
			writeErr(w, 404, "not_found", "Topilmadi")
			return
		}
		pg := parsePage(r)
		q := commentSelect + " WHERE c.target_type=? AND c.target_id=?"
		args := []any{target, id}
		if pg.after > 0 { // izohlar eskisi birinchi: cursor = oxirgi ko'rilgan seq
			q += " AND c.seq > ?"
			args = append(args, pg.after)
		}
		q += " ORDER BY c.seq ASC LIMIT ?"
		args = append(args, pg.limit+1)
		rows, err := s.db.Query(q, args...)
		if err != nil {
			internalErr(w, err)
			return
		}
		defer rows.Close()
		var items []Comment
		var seqs []int64
		for rows.Next() {
			c, seq, err := scanComment(rows)
			if err != nil {
				internalErr(w, err)
				return
			}
			items, seqs = append(items, c), append(seqs, seq)
		}
		if err := rows.Err(); err != nil {
			internalErr(w, err)
			return
		}
		writeJSON(w, 200, paginate(items, seqs, pg.limit))
	}
}

func (s *Server) createComment(target string) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		id := r.PathValue("id")
		var in struct {
			Text string `json:"text"`
		}
		if !decode(w, r, &in) {
			return
		}
		in.Text = strings.TrimSpace(in.Text)
		if n := utf8.RuneCountInString(in.Text); n == 0 || n > 500 {
			writeErr(w, 422, "validation", "text 1–500 belgi bo'lsin")
			return
		}
		ok, err := s.targetExists(target, id)
		if err != nil {
			internalErr(w, err)
			return
		}
		if !ok {
			writeErr(w, 404, "not_found", "Topilmadi")
			return
		}
		cid := db.NewID("c")
		if _, err := s.db.Exec(`INSERT INTO comments (id,target_type,target_id,author_id,text,created_at) VALUES (?,?,?,?,?,?)`,
			cid, target, id, viewerID(r), in.Text, now()); err != nil {
			internalErr(w, err)
			return
		}
		c, _, err := scanComment(s.db.QueryRow(commentSelect+" WHERE c.id=?", cid))
		if err != nil {
			internalErr(w, err)
			return
		}
		writeJSON(w, 201, c)
	}
}

func (s *Server) deleteComment(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	var author string
	err := s.db.QueryRow(`SELECT author_id FROM comments WHERE id=?`, id).Scan(&author)
	if errors.Is(err, sql.ErrNoRows) {
		writeErr(w, 404, "not_found", "Izoh topilmadi")
		return
	}
	if err != nil {
		internalErr(w, err)
		return
	}
	if author != viewerID(r) && !s.isAdmin(viewerID(r)) {
		writeErr(w, 403, "forbidden", "Faqat muallif o'chira oladi")
		return
	}
	if _, err := s.db.Exec(`DELETE FROM comments WHERE id=?`, id); err != nil {
		internalErr(w, err)
		return
	}
	w.WriteHeader(http.StatusNoContent)
}
