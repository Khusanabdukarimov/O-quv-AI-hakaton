package api

import (
	"database/sql"
	"errors"
	"net/http"
	"strings"
	"unicode/utf8"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/auth"
)

type AdminUser struct {
	UserBrief
	Email       string `json:"email"`
	Blocked     bool   `json:"blocked"`
	HasPassword bool   `json:"has_password"`
	PostsCount  int    `json:"posts_count"`
	VideosCount int    `json:"videos_count"`
	CreatedAt   string `json:"created_at"`
}

const adminUserSelect = `SELECT u.seq,` + briefCols + `,COALESCE(u.email,''),u.blocked,u.password_set,u.created_at,
	(SELECT COUNT(*) FROM posts p WHERE p.author_id=u.id),
	(SELECT COUNT(*) FROM videos v WHERE v.author_id=u.id)
	FROM users u`

func scanAdminUser(sc interface{ Scan(...any) error }) (AdminUser, int64, error) {
	var a AdminUser
	var seq int64
	dest := append([]any{&seq}, a.UserBrief.dest()...)
	dest = append(dest, &a.Email, &a.Blocked, &a.HasPassword, &a.CreatedAt, &a.PostsCount, &a.VideosCount)
	err := sc.Scan(dest...)
	return a, seq, err
}

func (s *Server) adminUserByID(id string) (AdminUser, error) {
	a, _, err := scanAdminUser(s.db.QueryRow(adminUserSelect+" WHERE u.id=?", id))
	return a, err
}

var validRoles = map[string]bool{"teacher": true, "student": true, "admin": true}

func (s *Server) adminUsers(w http.ResponseWriter, r *http.Request) {
	pg := parsePage(r)
	q := adminUserSelect + " WHERE 1=1"
	args := []any{}
	if v := strings.TrimSpace(r.URL.Query().Get("q")); v != "" {
		q += " AND (u.full_name LIKE ? OR u.username LIKE ? OR u.email LIKE ?)"
		args = append(args, "%"+v+"%", "%"+v+"%", "%"+strings.ToLower(v)+"%")
	}
	if v := r.URL.Query().Get("role"); v != "" {
		q += " AND u.role=?"
		args = append(args, v)
	}
	if pg.after > 0 {
		q += " AND u.seq < ?"
		args = append(args, pg.after)
	}
	q += " ORDER BY u.seq DESC LIMIT ?"
	args = append(args, pg.limit+1)
	rows, err := s.db.Query(q, args...)
	if err != nil {
		internalErr(w, err)
		return
	}
	defer rows.Close()
	var items []AdminUser
	var seqs []int64
	for rows.Next() {
		a, seq, err := scanAdminUser(rows)
		if err != nil {
			internalErr(w, err)
			return
		}
		items, seqs = append(items, a), append(seqs, seq)
	}
	if err := rows.Err(); err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, paginate(items, seqs, pg.limit))
}

func (s *Server) adminPatchUser(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Role    *string `json:"role"`
		Blocked *bool   `json:"blocked"`
	}
	if !decode(w, r, &in) {
		return
	}
	id := r.PathValue("id")
	if _, err := s.adminUserByID(id); errors.Is(err, sql.ErrNoRows) {
		writeErr(w, 404, "not_found", "Foydalanuvchi topilmadi")
		return
	}
	if in.Role != nil && !validRoles[*in.Role] {
		writeErr(w, 422, "validation", "role: teacher, student yoki admin")
		return
	}
	if id == viewerID(r) && ((in.Role != nil && *in.Role != "admin") || (in.Blocked != nil && *in.Blocked)) {
		writeErr(w, 422, "self", "O'zingizni bloklay yoki adminlikdan chiqara olmaysiz")
		return
	}
	if in.Role != nil {
		if _, err := s.db.Exec(`UPDATE users SET role=? WHERE id=?`, *in.Role, id); err != nil {
			internalErr(w, err)
			return
		}
	}
	if in.Blocked != nil {
		if _, err := s.db.Exec(`UPDATE users SET blocked=? WHERE id=?`, *in.Blocked, id); err != nil {
			internalErr(w, err)
			return
		}
	}
	a, err := s.adminUserByID(id)
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, a)
}

type adminPasswordResp struct {
	User     AdminUser `json:"user"`
	Password string    `json:"password"`
}

func (s *Server) adminCreateUser(w http.ResponseWriter, r *http.Request) {
	var in struct {
		FullName string `json:"full_name"`
		Email    string `json:"email"`
		Role     string `json:"role"`
		Subject  string `json:"subject"`
	}
	if !decode(w, r, &in) {
		return
	}
	in.FullName = strings.TrimSpace(in.FullName)
	in.Email = strings.ToLower(strings.TrimSpace(in.Email))
	if in.Role == "" {
		in.Role = "teacher"
	}
	switch {
	case in.FullName == "" || utf8.RuneCountInString(in.FullName) > 80:
		writeErr(w, 422, "validation", "full_name 1–80 belgi bo'lsin")
		return
	case in.Email != "" && !emailRe.MatchString(in.Email):
		writeErr(w, 422, "validation", "Email noto'g'ri")
		return
	case !validRoles[in.Role]:
		writeErr(w, 422, "validation", "role: teacher, student yoki admin")
		return
	}
	pw := genPassword(10)
	id, err := s.createAccount(in.FullName, in.Email, "", in.Role, strings.TrimSpace(in.Subject), pw)
	if err != nil {
		if strings.Contains(err.Error(), "UNIQUE") {
			writeErr(w, 409, "conflict", "Bu email band")
			return
		}
		internalErr(w, err)
		return
	}
	a, err := s.adminUserByID(id)
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 201, adminPasswordResp{User: a, Password: pw})
}

func (s *Server) adminResetPassword(w http.ResponseWriter, r *http.Request) {
	id := r.PathValue("id")
	pw := genPassword(10)
	hash, err := auth.HashPassword(pw)
	if err != nil {
		internalErr(w, err)
		return
	}
	res, err := s.db.Exec(`UPDATE users SET password_hash=?, password_set=1 WHERE id=?`, hash, id)
	if err != nil {
		internalErr(w, err)
		return
	}
	if n, _ := res.RowsAffected(); n == 0 {
		writeErr(w, 404, "not_found", "Foydalanuvchi topilmadi")
		return
	}
	a, err := s.adminUserByID(id)
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, adminPasswordResp{User: a, Password: pw})
}

func (s *Server) adminVideos(w http.ResponseWriter, r *http.Request) {
	where, args := "1=1", []any{}
	if !kindFilter(w, r, &where, &args) {
		return
	}
	if v := strings.TrimSpace(r.URL.Query().Get("q")); v != "" {
		where += " AND (v.title LIKE ? OR u.full_name LIKE ? OR u.username LIKE ?)"
		args = append(args, "%"+v+"%", "%"+v+"%", "%"+v+"%")
	}
	s.queryVideos(w, r, where, args...)
}

func (s *Server) adminPatchVideo(w http.ResponseWriter, r *http.Request) {
	var in struct {
		PriceUZS *int `json:"price_uzs"`
	}
	if !decode(w, r, &in) {
		return
	}
	id := r.PathValue("id")
	if in.PriceUZS != nil {
		if *in.PriceUZS < 0 || *in.PriceUZS > 100_000_000 {
			writeErr(w, 422, "validation", "price_uzs 0–100 000 000 oralig'ida bo'lsin")
			return
		}
		if _, err := s.db.Exec(`UPDATE videos SET price_uzs=? WHERE id=?`, *in.PriceUZS, id); err != nil {
			internalErr(w, err)
			return
		}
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

func (s *Server) adminDeleteVideo(w http.ResponseWriter, r *http.Request) {
	// deleteOwned admin uchun ham ishlaydi (muallif bo'lmasa ham)
	s.deleteOwned(w, r, "videos", "video", "Video topilmadi")
}

func (s *Server) adminStats(w http.ResponseWriter, r *http.Request) {
	out := map[string]int{}
	for k, q := range map[string]string{
		"users":       `SELECT COUNT(*) FROM users`,
		"teachers":    `SELECT COUNT(*) FROM users WHERE role='teacher'`,
		"students":    `SELECT COUNT(*) FROM users WHERE role='student'`,
		"admins":      `SELECT COUNT(*) FROM users WHERE role='admin'`,
		"blocked":     `SELECT COUNT(*) FROM users WHERE blocked=1`,
		"posts":       `SELECT COUNT(*) FROM posts`,
		"videos":      `SELECT COUNT(*) FROM videos`,
		"paid_videos": `SELECT COUNT(*) FROM videos WHERE price_uzs>0`,
	} {
		var n int
		if err := s.db.QueryRow(q).Scan(&n); err != nil {
			internalErr(w, err)
			return
		}
		out[k] = n
	}
	writeJSON(w, 200, out)
}
