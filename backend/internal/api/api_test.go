package api

import (
	"bytes"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"path/filepath"
	"testing"
	"time"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/auth"
	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

func setup(t *testing.T) *httptest.Server {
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
	ts := httptest.NewServer(New(d, auth.NewSigner("test", time.Hour), Config{UploadDir: filepath.Join(dir, "up")}).Handler())
	t.Cleanup(ts.Close)
	return ts
}

func call(t *testing.T, ts *httptest.Server, method, path, token string, body any, out any) int {
	t.Helper()
	var rd *bytes.Reader
	if body != nil {
		b, _ := json.Marshal(body)
		rd = bytes.NewReader(b)
	} else {
		rd = bytes.NewReader(nil)
	}
	req, _ := http.NewRequest(method, ts.URL+"/api/v1"+path, rd)
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	if out != nil {
		_ = json.NewDecoder(res.Body).Decode(out)
	}
	return res.StatusCode
}

func TestFlow(t *testing.T) {
	ts := setup(t)

	var a authResp
	if c := call(t, ts, "POST", "/auth/login", "", map[string]string{"username": "dilnoza", "password": "parol123"}, &a); c != 200 || a.Token == "" {
		t.Fatalf("login: %d", c)
	}
	if c := call(t, ts, "POST", "/auth/login", "", map[string]string{"username": "dilnoza", "password": "xato"}, nil); c != 401 {
		t.Fatalf("bad login: %d", c)
	}

	var p Post
	if c := call(t, ts, "POST", "/posts", a.Token, map[string]string{"text": "Salom #Test"}, &p); c != 201 || p.Subject != "Matematika" || len(p.Tags) != 1 || p.Tags[0] != "test" {
		t.Fatalf("create post: %d %+v", c, p)
	}
	if c := call(t, ts, "POST", "/posts", "", map[string]string{"text": "x"}, nil); c != 401 {
		t.Fatalf("anon post: %d", c)
	}

	var like struct {
		Liked     bool `json:"liked"`
		LikeCount int  `json:"like_count"`
	}
	call(t, ts, "POST", "/posts/"+p.ID+"/like", a.Token, nil, &like)
	call(t, ts, "POST", "/posts/"+p.ID+"/like", a.Token, nil, &like)
	if !like.Liked || like.LikeCount != 1 {
		t.Fatalf("like: %+v", like)
	}
	var got Post
	call(t, ts, "GET", "/posts/"+p.ID, a.Token, nil, &got)
	if !got.Liked || got.LikeCount != 1 {
		t.Fatalf("liked flag: %+v", got)
	}

	var cm Comment
	if c := call(t, ts, "POST", "/posts/"+p.ID+"/comments", a.Token, map[string]string{"text": "izoh"}, &cm); c != 201 {
		t.Fatalf("comment: %d", c)
	}
	var cl list[Comment]
	call(t, ts, "GET", "/posts/"+p.ID+"/comments", "", nil, &cl)
	if len(cl.Items) != 1 {
		t.Fatalf("comments: %+v", cl)
	}

	var b authResp
	call(t, ts, "POST", "/auth/login", "", map[string]string{"username": "bekzod", "password": "parol123"}, &b)
	if c := call(t, ts, "DELETE", "/posts/"+p.ID, b.Token, nil, nil); c != 403 {
		t.Fatalf("foreign delete: %d", c)
	}
	if c := call(t, ts, "DELETE", "/posts/"+p.ID, a.Token, nil, nil); c != 204 {
		t.Fatalf("delete: %d", c)
	}

	var shorts list[Video]
	call(t, ts, "GET", "/videos?kind=short", "", nil, &shorts)
	if len(shorts.Items) != 9 { // 4 namunaviy + 5 ta haqiqiy vertikal metod videosi (db/real_videos.json)
		t.Fatalf("shorts: %d", len(shorts.Items))
	}
	if c := call(t, ts, "POST", "/videos", a.Token, map[string]any{"kind": "short", "title": "uzun", "duration_sec": 300}, nil); c != 422 {
		t.Fatalf("long short: %d", c)
	}

	var u User
	call(t, ts, "GET", "/users/madina", a.Token, nil, &u)
	if !u.IsFollowing || u.FollowersCount != 2 {
		t.Fatalf("user: %+v", u)
	}
	if c := call(t, ts, "POST", "/users/dilnoza/follow", a.Token, nil, nil); c != 422 {
		t.Fatalf("self follow: %d", c)
	}
}

func TestPagination(t *testing.T) {
	ts := setup(t)
	var p1, p2 list[Post]
	call(t, ts, "GET", "/posts?limit=3", "", nil, &p1)
	if len(p1.Items) != 3 || p1.NextCursor == "" {
		t.Fatalf("page1: %d %q", len(p1.Items), p1.NextCursor)
	}
	call(t, ts, "GET", "/posts?limit=3&cursor="+p1.NextCursor, "", nil, &p2)
	if len(p2.Items) != 2 || p2.NextCursor != "" || p2.Items[0].ID == p1.Items[2].ID {
		t.Fatalf("page2: %d %q", len(p2.Items), p2.NextCursor)
	}
}

func TestJWT(t *testing.T) {
	s := auth.NewSigner("k", time.Hour)
	tok, _ := s.Sign("u_1")
	if c, err := s.Verify(tok); err != nil || c.Sub != "u_1" {
		t.Fatal(err)
	}
	if _, err := auth.NewSigner("boshqa", time.Hour).Verify(tok); err == nil {
		t.Fatal("boshqa kalit bilan o'tmasligi kerak")
	}
}
