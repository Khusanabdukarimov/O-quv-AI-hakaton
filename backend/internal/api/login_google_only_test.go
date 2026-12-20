package api

import "testing"

// Google bilan ochilgan (parolsiz) hisob: email+parol bilan kirishda google_only xatosi,
// parol o'rnatilgach email bilan ham kira oladi.
func TestGoogleOnlyThenPassword(t *testing.T) {
	ti := fakeTokenInfo(t)
	ts := setupCfg(t, Config{GoogleClientID: "cid", TokenInfoURL: ti.URL})

	var a authResp
	if c := call(t, ts, "POST", "/auth/google", "", map[string]string{"id_token": "good"}, &a); c != 201 {
		t.Fatalf("google: %d", c)
	}
	if a.User.HasPassword == nil || *a.User.HasPassword {
		t.Fatal("has_password false bo'lishi kerak")
	}

	var e struct{ Error struct{ Code, Message string } }
	if c := call(t, ts, "POST", "/auth/login", "", map[string]string{"login": "nodira@example.com", "password": "nimadir123"}, &e); c != 401 || e.Error.Code != "google_only" {
		t.Fatalf("google_only kutilgan: %d %s", c, e.Error.Code)
	}
	// boshqa (mavjud bo'lmagan) email uchun umumiy xato
	e.Error.Code = ""
	if c := call(t, ts, "POST", "/auth/login", "", map[string]string{"login": "yoq@example.com", "password": "nimadir123"}, &e); c != 401 || e.Error.Code != "unauthorized" {
		t.Fatalf("unknown email: %d %s", c, e.Error.Code)
	}

	if c := call(t, ts, "POST", "/users/me/password", a.Token, map[string]string{"new_password": "yangiParol1"}, nil); c != 200 {
		t.Fatalf("set password: %d", c)
	}
	var me struct {
		HasPassword *bool `json:"has_password"`
	}
	if c := call(t, ts, "GET", "/auth/me", a.Token, nil, &me); c != 200 || me.HasPassword == nil || !*me.HasPassword {
		t.Fatalf("me after set: %d", c)
	}
	b := loginAs(t, ts, "nodira@example.com", "yangiParol1")
	if b.User.ID != a.User.ID {
		t.Fatal("boshqa hisob")
	}
	e.Error.Code = ""
	if c := call(t, ts, "POST", "/auth/login", "", map[string]string{"login": "nodira@example.com", "password": "xato12345"}, &e); c != 401 || e.Error.Code != "unauthorized" {
		t.Fatalf("wrong pw: %d %s", c, e.Error.Code)
	}
}
