package api

import (
	"database/sql"
	"errors"
	"net/http"
	"regexp"
	"strings"
	"unicode/utf8"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/auth"
	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

type User struct {
	ID             string `json:"id"`
	Username       string `json:"username"`
	FullName       string `json:"full_name"`
	Role           string `json:"role"`
	Subject        string `json:"subject"`
	Grades         string `json:"grades"`
	Region         string `json:"region"`
	Bio            string `json:"bio"`
	AvatarColor    string `json:"avatar_color"`
	AvatarURL      string `json:"avatar_url"`
	FollowersCount int    `json:"followers_count"`
	FollowingCount int    `json:"following_count"`
	PostsCount     int    `json:"posts_count"`
	VideosCount    int    `json:"videos_count"`
	IsFollowing    bool   `json:"is_following"`
	CreatedAt      string `json:"created_at"`
	// faqat o'z profilida (/auth/me, login) va admin panelda
	Email       string `json:"email,omitempty"`
	HasPassword *bool  `json:"has_password,omitempty"`
}

type UserBrief struct {
	ID          string `json:"id"`
	Username    string `json:"username"`
	FullName    string `json:"full_name"`
	Role        string `json:"role"`
	Subject     string `json:"subject"`
	AvatarColor string `json:"avatar_color"`
	AvatarURL   string `json:"avatar_url"`
}

// briefCols — UserBrief uchun ustunlar (u jadval taxallusi bilan).
const briefCols = `u.id,u.username,u.full_name,u.role,u.subject,u.avatar_color,u.avatar_url`

func (b *UserBrief) dest() []any {
	return []any{&b.ID, &b.Username, &b.FullName, &b.Role, &b.Subject, &b.AvatarColor, &b.AvatarURL}
}

const userSelect = `SELECT u.seq,u.id,u.username,u.full_name,u.role,u.subject,u.grades,u.region,u.bio,u.avatar_color,u.avatar_url,u.created_at,
	(SELECT COUNT(*) FROM follows f WHERE f.followee_id=u.id),
	(SELECT COUNT(*) FROM follows f WHERE f.follower_id=u.id),
	(SELECT COUNT(*) FROM posts p WHERE p.author_id=u.id),
	(SELECT COUNT(*) FROM videos v WHERE v.author_id=u.id),
	EXISTS(SELECT 1 FROM follows f WHERE f.follower_id=? AND f.followee_id=u.id)
	FROM users u`

func scanUser(sc interface{ Scan(...any) error }) (User, int64, error) {
	var u User
	var seq int64
	err := sc.Scan(&seq, &u.ID, &u.Username, &u.FullName, &u.Role, &u.Subject, &u.Grades, &u.Region, &u.Bio, &u.AvatarColor, &u.AvatarURL, &u.CreatedAt,
		&u.FollowersCount, &u.FollowingCount, &u.PostsCount, &u.VideosCount, &u.IsFollowing)
	return u, seq, err
}

func (s *Server) userBy(viewer, where string, arg any) (User, error) {
	u, _, err := scanUser(s.db.QueryRow(userSelect+" WHERE "+where, viewer, arg))
	return u, err
}

func (s *Server) queryUsers(w http.ResponseWriter, r *http.Request, where string, args ...any) {
	pg := parsePage(r)
	q := userSelect + " WHERE " + where
	all := append([]any{viewerID(r)}, args...)
	if pg.after > 0 {
		q += " AND u.seq < ?"
		all = append(all, pg.after)
	}
	q += " ORDER BY u.seq DESC LIMIT ?"
	all = append(all, pg.limit+1)
	rows, err := s.db.Query(q, all...)
	if err != nil {
		internalErr(w, err)
		return
	}
	defer rows.Close()
	var items []User
	var seqs []int64
	for rows.Next() {
		u, seq, err := scanUser(rows)
		if err != nil {
			internalErr(w, err)
			return
		}
		items, seqs = append(items, u), append(seqs, seq)
	}
	if err := rows.Err(); err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, paginate(items, seqs, pg.limit))
}

// ---- auth ----

var usernameRe = regexp.MustCompile(`^[a-z0-9_]{3,30}$`)

type authResp struct {
	Token string `json:"token"`
	User  User   `json:"user"`
}

func (s *Server) register(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Username string `json:"username"`
		Password string `json:"password"`
		FullName string `json:"full_name"`
		Role     string `json:"role"`
		Subject  string `json:"subject"`
		Grades   string `json:"grades"`
		Region   string `json:"region"`
		Email    string `json:"email"`
	}
	if !decode(w, r, &in) {
		return
	}
	in.Email = strings.ToLower(strings.TrimSpace(in.Email))
	if in.Email != "" && !emailRe.MatchString(in.Email) {
		writeErr(w, 422, "validation", "Email noto'g'ri")
		return
	}
	in.Username = strings.ToLower(strings.TrimSpace(in.Username))
	in.FullName = strings.TrimSpace(in.FullName)
	if in.Role == "" {
		in.Role = "teacher"
	}
	switch {
	case !usernameRe.MatchString(in.Username):
		writeErr(w, 422, "validation", "username 3–30 belgi bo'lsin: a-z, 0-9, _")
		return
	case utf8.RuneCountInString(in.Password) < 6:
		writeErr(w, 422, "validation", "Parol kamida 6 belgi bo'lsin")
		return
	case in.FullName == "" || utf8.RuneCountInString(in.FullName) > 80:
		writeErr(w, 422, "validation", "full_name 1–80 belgi bo'lsin")
		return
	case in.Role != "teacher" && in.Role != "student":
		writeErr(w, 422, "validation", "role: teacher yoki student")
		return
	}
	hash, err := auth.HashPassword(in.Password)
	if err != nil {
		internalErr(w, err)
		return
	}
	colors := []string{"#F59E0B", "#3B82F6", "#EC4899", "#10B981", "#8B5CF6", "#EF4444", "#06B6D4"}
	color := colors[len(in.Username)%len(colors)]
	id := db.NewID("u")
	_, err = s.db.Exec(`INSERT INTO users (id,username,password_hash,full_name,role,subject,grades,region,avatar_color,email,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
		id, in.Username, hash, in.FullName, in.Role, in.Subject, in.Grades, in.Region, color, nullStr(in.Email), now())
	if err != nil {
		if strings.Contains(err.Error(), "UNIQUE") {
			msg := "Bu username band"
			if strings.Contains(err.Error(), "email") {
				msg = "Bu email band"
			}
			writeErr(w, 409, "conflict", msg)
			return
		}
		internalErr(w, err)
		return
	}
	s.respondAuth(w, 201, id)
}

func (s *Server) login(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Login    string `json:"login"`    // username yoki email
		Username string `json:"username"` // eski mijozlar (mobil ilova)
		Password string `json:"password"`
	}
	if !decode(w, r, &in) {
		return
	}
	login := strings.ToLower(strings.TrimSpace(in.Login))
	if login == "" {
		login = strings.ToLower(strings.TrimSpace(in.Username))
	}
	col := "username"
	if strings.Contains(login, "@") {
		col = "email"
	}
	var id, hash string
	var blocked, pwSet bool
	err := s.db.QueryRow(`SELECT id,password_hash,blocked,password_set FROM users WHERE `+col+`=?`, login).Scan(&id, &hash, &blocked, &pwSet)
	if err == nil && !pwSet {
		// Google orqali ochilgan, parol hali o'rnatilmagan hisob
		writeErr(w, 401, "google_only", "Bu hisob Google orqali ochilgan. Google bilan kiring — keyin parol o'rnatishingiz mumkin.")
		return
	}
	if err != nil || !auth.CheckPassword(hash, in.Password) {
		if err != nil && !errors.Is(err, sql.ErrNoRows) {
			internalErr(w, err)
			return
		}
		writeErr(w, 401, "unauthorized", "Login yoki parol noto'g'ri")
		return
	}
	if blocked {
		writeErr(w, 403, "blocked", "Hisobingiz bloklangan")
		return
	}
	s.promoteAdmin(id)
	s.respondAuth(w, 200, id)
}

func (s *Server) respondAuth(w http.ResponseWriter, status int, id string) {
	tok, err := s.signer.Sign(id)
	if err != nil {
		internalErr(w, err)
		return
	}
	u, err := s.userBy(id, "u.id=?", id)
	if err != nil {
		internalErr(w, err)
		return
	}
	s.withPrivate(&u)
	writeJSON(w, status, authResp{Token: tok, User: u})
}

func (s *Server) me(w http.ResponseWriter, r *http.Request) {
	u, err := s.userBy(viewerID(r), "u.id=?", viewerID(r))
	if err != nil {
		internalErr(w, err)
		return
	}
	s.withPrivate(&u)
	writeJSON(w, 200, u)
}

// ---- users ----

func (s *Server) listUsers(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	where, args := "1=1", []any{}
	if v := strings.TrimSpace(q.Get("q")); v != "" {
		where += " AND (u.full_name LIKE ? OR u.username LIKE ?)"
		args = append(args, "%"+v+"%", "%"+v+"%")
	}
	if v := q.Get("subject"); v != "" {
		where += " AND u.subject = ?"
		args = append(args, v)
	}
	if v := q.Get("role"); v != "" {
		where += " AND u.role = ?"
		args = append(args, v)
	}
	s.queryUsers(w, r, where, args...)
}

func (s *Server) getUser(w http.ResponseWriter, r *http.Request) {
	u, err := s.userBy(viewerID(r), "u.username=?", strings.ToLower(r.PathValue("username")))
	if errors.Is(err, sql.ErrNoRows) {
		writeErr(w, 404, "not_found", "Foydalanuvchi topilmadi")
		return
	}
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, u)
}

func (s *Server) updateMe(w http.ResponseWriter, r *http.Request) {
	var in struct {
		FullName    *string `json:"full_name"`
		Subject     *string `json:"subject"`
		Grades      *string `json:"grades"`
		Region      *string `json:"region"`
		Bio         *string `json:"bio"`
		AvatarColor *string `json:"avatar_color"`
		AvatarURL   *string `json:"avatar_url"`
	}
	if !decode(w, r, &in) {
		return
	}
	if in.FullName != nil {
		*in.FullName = strings.TrimSpace(*in.FullName)
		if *in.FullName == "" || utf8.RuneCountInString(*in.FullName) > 80 {
			writeErr(w, 422, "validation", "full_name 1–80 belgi bo'lsin")
			return
		}
	}
	if in.Bio != nil && utf8.RuneCountInString(*in.Bio) > 500 {
		writeErr(w, 422, "validation", "bio 500 belgidan oshmasin")
		return
	}
	sets, args := []string{}, []any{}
	add := func(col string, v *string) {
		if v != nil {
			sets = append(sets, col+"=?")
			args = append(args, *v)
		}
	}
	add("full_name", in.FullName)
	add("subject", in.Subject)
	add("grades", in.Grades)
	add("region", in.Region)
	add("bio", in.Bio)
	add("avatar_color", in.AvatarColor)
	add("avatar_url", in.AvatarURL)
	if len(sets) > 0 {
		args = append(args, viewerID(r))
		if _, err := s.db.Exec("UPDATE users SET "+strings.Join(sets, ",")+" WHERE id=?", args...); err != nil {
			internalErr(w, err)
			return
		}
	}
	s.me(w, r)
}

func (s *Server) userIDByName(w http.ResponseWriter, r *http.Request) (string, bool) {
	var id string
	err := s.db.QueryRow(`SELECT id FROM users WHERE username=?`, strings.ToLower(r.PathValue("username"))).Scan(&id)
	if errors.Is(err, sql.ErrNoRows) {
		writeErr(w, 404, "not_found", "Foydalanuvchi topilmadi")
		return "", false
	}
	if err != nil {
		internalErr(w, err)
		return "", false
	}
	return id, true
}

func (s *Server) follow(w http.ResponseWriter, r *http.Request)   { s.setFollow(w, r, true) }
func (s *Server) unfollow(w http.ResponseWriter, r *http.Request) { s.setFollow(w, r, false) }

func (s *Server) setFollow(w http.ResponseWriter, r *http.Request, on bool) {
	target, ok := s.userIDByName(w, r)
	if !ok {
		return
	}
	me := viewerID(r)
	if target == me {
		writeErr(w, 422, "validation", "O'zingizga obuna bo'lolmaysiz")
		return
	}
	var err error
	if on {
		_, err = s.db.Exec(`INSERT OR IGNORE INTO follows VALUES (?,?,?)`, me, target, now())
	} else {
		_, err = s.db.Exec(`DELETE FROM follows WHERE follower_id=? AND followee_id=?`, me, target)
	}
	if err != nil {
		internalErr(w, err)
		return
	}
	var n int
	if err := s.db.QueryRow(`SELECT COUNT(*) FROM follows WHERE followee_id=?`, target).Scan(&n); err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, map[string]any{"following": on, "followers_count": n})
}

func (s *Server) listFollowers(w http.ResponseWriter, r *http.Request) {
	if id, ok := s.userIDByName(w, r); ok {
		s.queryUsers(w, r, "u.id IN (SELECT follower_id FROM follows WHERE followee_id=?)", id)
	}
}

func (s *Server) listFollowing(w http.ResponseWriter, r *http.Request) {
	if id, ok := s.userIDByName(w, r); ok {
		s.queryUsers(w, r, "u.id IN (SELECT followee_id FROM follows WHERE follower_id=?)", id)
	}
}
