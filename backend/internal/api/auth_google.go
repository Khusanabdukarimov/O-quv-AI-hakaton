package api

import (
	"crypto/rand"
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"math/big"
	"net/http"
	"net/url"
	"os"
	"regexp"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/auth"
	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

const defaultTokenInfoURL = "https://oauth2.googleapis.com/tokeninfo"

var emailRe = regexp.MustCompile(`^[^@\s]+@[^@\s]+\.[^@\s]+$`)

// accountsDefaults: Config bo'sh bo'lsa env'dan to'ldiradi.
func accountsDefaults(cfg *Config) {
	if cfg.GoogleClientID == "" {
		cfg.GoogleClientID = strings.TrimSpace(os.Getenv("GOOGLE_CLIENT_ID"))
	}
	if cfg.TokenInfoURL == "" {
		cfg.TokenInfoURL = defaultTokenInfoURL
	}
	if cfg.AdminEmails == nil {
		for _, e := range strings.Split(os.Getenv("ADMIN_EMAILS"), ",") {
			if e = strings.ToLower(strings.TrimSpace(e)); e != "" {
				cfg.AdminEmails = append(cfg.AdminEmails, e)
			}
		}
	}
}

func (s *Server) routesAccounts(m *http.ServeMux, p string) {
	m.HandleFunc("POST "+p+"/auth/google", s.googleLogin)
	m.HandleFunc("POST "+p+"/users/me/password", s.requireAuth(s.changePassword))

	m.HandleFunc("GET "+p+"/admin/stats", s.requireAdmin(s.adminStats))
	m.HandleFunc("GET "+p+"/admin/users", s.requireAdmin(s.adminUsers))
	m.HandleFunc("POST "+p+"/admin/users", s.requireAdmin(s.adminCreateUser))
	m.HandleFunc("PATCH "+p+"/admin/users/{id}", s.requireAdmin(s.adminPatchUser))
	m.HandleFunc("POST "+p+"/admin/users/{id}/reset-password", s.requireAdmin(s.adminResetPassword))
	m.HandleFunc("GET "+p+"/admin/videos", s.requireAdmin(s.adminVideos))
	m.HandleFunc("PATCH "+p+"/admin/videos/{id}", s.requireAdmin(s.adminPatchVideo))
	m.HandleFunc("DELETE "+p+"/admin/videos/{id}", s.requireAdmin(s.adminDeleteVideo))
}

func (s *Server) roleOf(id string) string {
	var role string
	_ = s.db.QueryRow(`SELECT role FROM users WHERE id=?`, id).Scan(&role)
	return role
}

func (s *Server) isAdmin(id string) bool { return id != "" && s.roleOf(id) == "admin" }

func (s *Server) requireAdmin(h http.HandlerFunc) http.HandlerFunc {
	return s.requireAuth(func(w http.ResponseWriter, r *http.Request) {
		if !s.isAdmin(viewerID(r)) {
			writeErr(w, 403, "forbidden", "Faqat admin uchun")
			return
		}
		h(w, r)
	})
}

// promoteAdmin: email ADMIN_EMAILS ro'yxatida bo'lsa roli admin bo'ladi.
func (s *Server) promoteAdmin(id string) {
	if len(s.cfg.AdminEmails) == 0 {
		return
	}
	var email sql.NullString
	if err := s.db.QueryRow(`SELECT email FROM users WHERE id=?`, id).Scan(&email); err != nil || !email.Valid {
		return
	}
	for _, e := range s.cfg.AdminEmails {
		if e == strings.ToLower(email.String) {
			_, _ = s.db.Exec(`UPDATE users SET role='admin' WHERE id=?`, id)
			return
		}
	}
}

// withPrivate: faqat egasiga ko'rinadigan maydonlar (email, has_password).
func (s *Server) withPrivate(u *User) {
	var email sql.NullString
	var pw bool
	if err := s.db.QueryRow(`SELECT email,password_set FROM users WHERE id=?`, u.ID).Scan(&email, &pw); err == nil {
		u.Email = email.String
		u.HasPassword = &pw
	}
}

func nullStr(v string) any {
	if v == "" {
		return nil
	}
	return v
}

// ---- Google ----

type googleInfo struct {
	Aud, Sub, Email, Iss, Name, Picture string
	Verified                            bool
}

// verifyGoogle ID tokenni Google tokeninfo orqali tekshiradi (faqat stdlib).
func (s *Server) verifyGoogle(idToken string) (googleInfo, error) {
	var g googleInfo
	c := &http.Client{Timeout: 8 * time.Second}
	res, err := c.Get(s.cfg.TokenInfoURL + "?id_token=" + url.QueryEscape(idToken))
	if err != nil {
		return g, err
	}
	defer res.Body.Close()
	if res.StatusCode != 200 {
		return g, fmt.Errorf("tokeninfo %d", res.StatusCode)
	}
	var raw map[string]any
	if err := json.NewDecoder(res.Body).Decode(&raw); err != nil {
		return g, err
	}
	str := func(k string) string { v, _ := raw[k].(string); return v }
	g = googleInfo{Aud: str("aud"), Sub: str("sub"), Email: strings.ToLower(str("email")), Iss: str("iss"), Name: str("name"), Picture: str("picture")}
	switch v := raw["email_verified"].(type) {
	case bool:
		g.Verified = v
	case string:
		g.Verified = v == "true"
	}
	if g.Aud != s.cfg.GoogleClientID {
		return g, errors.New("aud mos emas")
	}
	if g.Iss != "accounts.google.com" && g.Iss != "https://accounts.google.com" {
		return g, errors.New("iss noto'g'ri")
	}
	if !g.Verified || g.Email == "" || g.Sub == "" {
		return g, errors.New("email tasdiqlanmagan")
	}
	return g, nil
}

func (s *Server) googleLogin(w http.ResponseWriter, r *http.Request) {
	if s.cfg.GoogleClientID == "" {
		writeErr(w, 503, "google_off", "Google kirish hali sozlanmagan")
		return
	}
	var in struct {
		IDToken string `json:"id_token"`
	}
	if !decode(w, r, &in) {
		return
	}
	if strings.TrimSpace(in.IDToken) == "" {
		writeErr(w, 422, "validation", "id_token kerak")
		return
	}
	g, err := s.verifyGoogle(in.IDToken)
	if err != nil {
		writeErr(w, 401, "unauthorized", "Google tokeni tasdiqlanmadi")
		return
	}
	var id string
	var blocked bool
	err = s.db.QueryRow(`SELECT id,blocked FROM users WHERE google_sub=?`, g.Sub).Scan(&id, &blocked)
	if errors.Is(err, sql.ErrNoRows) {
		err = s.db.QueryRow(`SELECT id,blocked FROM users WHERE email=?`, g.Email).Scan(&id, &blocked)
		if err == nil {
			_, err = s.db.Exec(`UPDATE users SET google_sub=? WHERE id=?`, g.Sub, id)
		}
	}
	status := 200
	if errors.Is(err, sql.ErrNoRows) {
		name := strings.TrimSpace(g.Name)
		if name == "" {
			name = strings.Split(g.Email, "@")[0]
		}
		id, err = s.createAccount(name, g.Email, g.Sub, "teacher", "", "")
		status = 201
	}
	if err != nil {
		internalErr(w, err)
		return
	}
	if blocked {
		writeErr(w, 403, "blocked", "Hisobingiz bloklangan")
		return
	}
	s.promoteAdmin(id)
	s.respondAuth(w, status, id)
}

// createAccount: username email yoki ismdan yasaladi. password bo'sh bo'lsa — tasodifiy hash, password_set=0.
func (s *Server) createAccount(fullName, email, googleSub, role, subject, password string) (string, error) {
	base := strings.Split(email, "@")[0]
	if base == "" {
		base = fullName
	}
	username, err := s.uniqueUsername(base)
	if err != nil {
		return "", err
	}
	pwSet := 1
	if password == "" {
		password, pwSet = genPassword(24), 0
	}
	hash, err := auth.HashPassword(password)
	if err != nil {
		return "", err
	}
	if utf8.RuneCountInString(fullName) > 80 {
		fullName = string([]rune(fullName)[:80])
	}
	colors := []string{"#F59E0B", "#3B82F6", "#EC4899", "#10B981", "#8B5CF6", "#EF4444", "#06B6D4"}
	id := db.NewID("u")
	_, err = s.db.Exec(`INSERT INTO users (id,username,password_hash,full_name,role,subject,avatar_color,email,google_sub,password_set,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
		id, username, hash, fullName, role, subject, colors[len(username)%len(colors)], nullStr(email), nullStr(googleSub), pwSet, now())
	return id, err
}

var translit = strings.NewReplacer("o'", "o", "g'", "g", "sh", "sh", "ch", "ch", "'", "", "ʻ", "", "ʼ", "", "’", "")

func (s *Server) uniqueUsername(base string) (string, error) {
	base = translit.Replace(strings.ToLower(strings.TrimSpace(base)))
	var b strings.Builder
	for _, c := range base {
		switch {
		case c >= 'a' && c <= 'z', c >= '0' && c <= '9', c == '_':
			b.WriteRune(c)
		case c == ' ' || c == '.' || c == '-':
			b.WriteRune('_')
		}
	}
	name := strings.Trim(b.String(), "_")
	if len(name) > 24 {
		name = name[:24]
	}
	for len(name) < 3 {
		name += "x"
	}
	cand := name
	for i := 2; i < 1000; i++ {
		var exists bool
		if err := s.db.QueryRow(`SELECT EXISTS(SELECT 1 FROM users WHERE username=?)`, cand).Scan(&exists); err != nil {
			return "", err
		}
		if !exists {
			return cand, nil
		}
		cand = fmt.Sprintf("%s%d", name, i)
	}
	return name + "_" + strings.ToLower(db.NewID("x")[2:]), nil
}

// genPassword: chalkashtiradigan belgilarsiz (0/O, 1/l/I) tasodifiy parol.
func genPassword(n int) string {
	const abc = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789"
	out := make([]byte, n)
	for i := range out {
		k, _ := rand.Int(rand.Reader, big.NewInt(int64(len(abc))))
		out[i] = abc[k.Int64()]
	}
	return string(out)
}

func (s *Server) changePassword(w http.ResponseWriter, r *http.Request) {
	var in struct {
		OldPassword string `json:"old_password"`
		NewPassword string `json:"new_password"`
	}
	if !decode(w, r, &in) {
		return
	}
	if utf8.RuneCountInString(in.NewPassword) < 6 {
		writeErr(w, 422, "validation", "Parol kamida 6 belgi bo'lsin")
		return
	}
	me := viewerID(r)
	var hash string
	var pwSet bool
	if err := s.db.QueryRow(`SELECT password_hash,password_set FROM users WHERE id=?`, me).Scan(&hash, &pwSet); err != nil {
		internalErr(w, err)
		return
	}
	if pwSet && !auth.CheckPassword(hash, in.OldPassword) {
		writeErr(w, 422, "wrong_password", "Joriy parol noto'g'ri")
		return
	}
	nh, err := auth.HashPassword(in.NewPassword)
	if err != nil {
		internalErr(w, err)
		return
	}
	if _, err := s.db.Exec(`UPDATE users SET password_hash=?, password_set=1 WHERE id=?`, nh, me); err != nil {
		internalErr(w, err)
		return
	}
	s.me(w, r)
}
