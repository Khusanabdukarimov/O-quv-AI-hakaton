package api

import (
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"
	"time"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/auth"
	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

// fake tokeninfo: id_token qiymatiga qarab javob beradi.
func fakeTokenInfo(t *testing.T) *httptest.Server {
	ts := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		base := map[string]any{"aud": "cid", "sub": "g-123", "email": "Nodira@Example.com", "email_verified": "true", "iss": "https://accounts.google.com", "name": "Nodira Aliyeva"}
		switch r.URL.Query().Get("id_token") {
		case "good":
		case "dilnoza":
			base["sub"], base["email"] = "g-dil", "dilnoza@example.com"
		case "otheraud":
			base["aud"] = "someone-else"
		case "unverified":
			base["email_verified"] = "false"
		default:
			w.WriteHeader(400)
			return
		}
		_ = json.NewEncoder(w).Encode(base)
	}))
	t.Cleanup(ts.Close)
	return ts
}

func setupCfg(t *testing.T, cfg Config) *httptest.Server {
	t.Helper()
	dir := t.TempDir()
	d, err := db.Open(filepath.Join(dir, "t.db"))
	if err != nil {
		t.Fatal(err)
	}
	t.Cleanup(func() { d.Close() })
	if _, err := db.SeedIfEmpty(d, ExtractTags); err != nil {
		t.Fatal(err)
	}
	cfg.UploadDir = filepath.Join(dir, "up")
	ts := httptest.NewServer(New(d, auth.NewSigner("test", time.Hour), cfg).Handler())
	t.Cleanup(ts.Close)
	return ts
}

func loginAs(t *testing.T, ts *httptest.Server, login, pw string) authResp {
	t.Helper()
	var a authResp
	if c := call(t, ts, "POST", "/auth/login", "", map[string]string{"login": login, "password": pw}, &a); c != 200 {
		t.Fatalf("login %s: %d", login, c)
	}
	return a
}

func TestGoogleLogin(t *testing.T) {
	ti := fakeTokenInfo(t)
	ts := setupCfg(t, Config{GoogleClientID: "cid", TokenInfoURL: ti.URL, AdminEmails: []string{"nodira@example.com"}})

	var a authResp
	if c := call(t, ts, "POST", "/auth/google", "", map[string]string{"id_token": "good"}, &a); c != 201 {
		t.Fatalf("google new: %d", c)
	}
	if a.User.Username != "nodira" || a.User.Email != "nodira@example.com" || a.User.Role != "admin" {
		t.Fatalf("user: %+v", a.User)
	}
	if a.User.HasPassword == nil || *a.User.HasPassword {
		t.Fatal("google user has_password false bo'lishi kerak")
	}
	// ikkinchi marta — o'sha akkaunt
	var b authResp
	if c := call(t, ts, "POST", "/auth/google", "", map[string]string{"id_token": "good"}, &b); c != 200 || b.User.ID != a.User.ID {
		t.Fatalf("google again: %d", c)
	}
	// parolni o'rnatish (eski parolsiz), keyin email bilan kirish
	if c := call(t, ts, "POST", "/users/me/password", a.Token, map[string]string{"new_password": "yangi123"}, nil); c != 200 {
		t.Fatalf("set password: %d", c)
	}
	loginAs(t, ts, "nodira@example.com", "yangi123")
	if c := call(t, ts, "POST", "/users/me/password", a.Token, map[string]string{"new_password": "boshqa123"}, nil); c != 422 {
		t.Fatalf("old password required: %d", c)
	}

	for tok, want := range map[string]int{"otheraud": 401, "unverified": 401, "bad": 401} {
		if c := call(t, ts, "POST", "/auth/google", "", map[string]string{"id_token": tok}, nil); c != want {
			t.Fatalf("%s: %d, want %d", tok, c, want)
		}
	}
}

func TestGoogleOff(t *testing.T) {
	ts := setupCfg(t, Config{GoogleClientID: "", TokenInfoURL: "http://127.0.0.1:1"})
	var e struct{ Error struct{ Code string } }
	if c := call(t, ts, "POST", "/auth/google", "", map[string]string{"id_token": "x"}, &e); c != 503 || e.Error.Code != "google_off" {
		t.Fatalf("google off: %d %s", c, e.Error.Code)
	}
}

func TestAdminPanel(t *testing.T) {
	ts := setupCfg(t, Config{AdminEmails: []string{}})
	dil := loginAs(t, ts, "dilnoza", "parol123")
	if c := call(t, ts, "GET", "/admin/users", dil.Token, nil, nil); c != 403 {
		t.Fatalf("non-admin: %d", c)
	}
	if c := call(t, ts, "GET", "/admin/stats", "", nil, nil); c != 401 {
		t.Fatalf("anon: %d", c)
	}
	adm := loginAs(t, ts, "admin", "parol123")
	if adm.User.Role != "admin" {
		t.Fatal("admin role")
	}
	var users list[AdminUser]
	if c := call(t, ts, "GET", "/admin/users?q=dil", adm.Token, nil, &users); c != 200 || len(users.Items) != 1 {
		t.Fatalf("users: %d %d", c, len(users.Items))
	}
	// o'zini bloklay olmaydi
	if c := call(t, ts, "PATCH", "/admin/users/"+adm.User.ID, adm.Token, map[string]any{"blocked": true}, nil); c != 422 {
		t.Fatalf("self block: %d", c)
	}
	// yangi foydalanuvchi: parol bir marta qaytadi va u bilan kirish mumkin
	var cr adminPasswordResp
	if c := call(t, ts, "POST", "/admin/users", adm.Token, map[string]string{"full_name": "Aziz O'quvchi", "role": "student"}, &cr); c != 201 || len(cr.Password) != 10 {
		t.Fatalf("create: %d %q", c, cr.Password)
	}
	st := loginAs(t, ts, cr.User.Username, cr.Password)
	// o'quvchi ham o'z profiliga video joylay oladi (narx bilan), muallif = o'zi
	var sv struct {
		Author struct {
			ID string `json:"id"`
		} `json:"author"`
		PriceUZS int `json:"price_uzs"`
	}
	if c := call(t, ts, "POST", "/videos", st.Token, map[string]any{"kind": "short", "title": "X", "duration_sec": 30, "price_uzs": 5000}, &sv); c != 201 {
		t.Fatalf("student video: %d", c)
	}
	if sv.Author.ID != cr.User.ID || sv.PriceUZS != 5000 {
		t.Fatalf("student video owner/price: %+v", sv)
	}
	// parolni tiklash
	var rp adminPasswordResp
	if c := call(t, ts, "POST", "/admin/users/"+cr.User.ID+"/reset-password", adm.Token, nil, &rp); c != 200 || rp.Password == cr.Password {
		t.Fatalf("reset: %d", c)
	}
	loginAs(t, ts, cr.User.Username, rp.Password)
	// bloklash: kira olmaydi va eski tokeni ishlamaydi
	if c := call(t, ts, "PATCH", "/admin/users/"+cr.User.ID, adm.Token, map[string]any{"blocked": true}, nil); c != 200 {
		t.Fatalf("block: %d", c)
	}
	if c := call(t, ts, "POST", "/auth/login", "", map[string]string{"username": cr.User.Username, "password": rp.Password}, nil); c != 403 {
		t.Fatalf("blocked login: %d", c)
	}
	if c := call(t, ts, "GET", "/auth/me", st.Token, nil, nil); c != 403 {
		t.Fatalf("blocked me: %d", c)
	}
	// rol o'zgartirish
	var au AdminUser
	if c := call(t, ts, "PATCH", "/admin/users/"+dil.User.ID, adm.Token, map[string]any{"role": "student"}, &au); c != 200 || au.Role != "student" {
		t.Fatalf("role: %d %s", c, au.Role)
	}

	// narx
	var vids list[Video]
	call(t, ts, "GET", "/admin/videos?kind=long", adm.Token, nil, &vids)
	paid := 0
	for _, v := range vids.Items {
		if v.PriceUZS > 0 {
			paid++
		}
	}
	if paid != 3 {
		t.Fatalf("seed paid videos: %d", paid)
	}
	vid := vids.Items[0].ID
	var v Video
	if c := call(t, ts, "PATCH", "/admin/videos/"+vid, adm.Token, map[string]int{"price_uzs": 45000}, &v); c != 200 || v.PriceUZS != 45000 {
		t.Fatalf("price: %d %d", c, v.PriceUZS)
	}
	if c := call(t, ts, "PATCH", "/admin/videos/"+vid, adm.Token, map[string]int{"price_uzs": -5}, nil); c != 422 {
		t.Fatalf("neg price: %d", c)
	}
	call(t, ts, "GET", "/videos/"+vid, "", nil, &v)
	if v.PriceUZS != 45000 {
		t.Fatal("public price")
	}
	var stats map[string]int
	if c := call(t, ts, "GET", "/admin/stats", adm.Token, nil, &stats); c != 200 || stats["admins"] != 1 || stats["videos"] == 0 {
		t.Fatalf("stats: %d %v", c, stats)
	}
	if c := call(t, ts, "DELETE", "/admin/videos/"+vid, adm.Token, nil, nil); c != 204 {
		t.Fatalf("delete: %d", c)
	}
	// muallif narx bilan video yaratadi
	bek := loginAs(t, ts, "bekzod", "parol123")
	if c := call(t, ts, "POST", "/videos", bek.Token, map[string]any{"kind": "long", "title": "Pullik dars", "price_uzs": 15000}, &v); c != 201 || v.PriceUZS != 15000 {
		t.Fatalf("create priced: %d %d", c, v.PriceUZS)
	}
}

func TestEnsureAdminPassword(t *testing.T) {
	dir := t.TempDir()
	d, err := db.Open(filepath.Join(dir, "t.db"))
	if err != nil {
		t.Fatal(err)
	}
	defer d.Close()
	if err := db.EnsureAdmin(d, ""); err != nil { // bo'sh baza: parol123 bilan yaratiladi
		t.Fatal(err)
	}
	if err := db.EnsureAdmin(d, "Maxfiy-2026"); err != nil {
		t.Fatal(err)
	}
	ts := httptest.NewServer(New(d, auth.NewSigner("t", time.Hour), Config{UploadDir: dir}).Handler())
	defer ts.Close()
	if a := loginAs(t, ts, "admin", "Maxfiy-2026"); a.User.Role != "admin" {
		t.Fatal("role")
	}
	if c := call(t, ts, "POST", "/auth/login", "", map[string]string{"login": "admin", "password": "parol123"}, nil); c != 401 {
		t.Fatalf("old password: %d", c)
	}
}

func TestLoginByEmailAndLegacyUsername(t *testing.T) {
	ts := setupCfg(t, Config{})
	loginAs(t, ts, "admin@oquvai.uz", "parol123")
	var a authResp
	if c := call(t, ts, "POST", "/auth/login", "", map[string]string{"username": "dilnoza", "password": "parol123"}, &a); c != 200 {
		t.Fatalf("legacy: %d", c)
	}
	if c := call(t, ts, "POST", "/auth/register", "", map[string]string{"username": "yangi_ustoz", "password": "parol123", "full_name": "Yangi", "email": "admin@oquvai.uz"}, nil); c != 409 {
		t.Fatalf("dup email: %d", c)
	}
}
