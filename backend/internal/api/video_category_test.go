package api

import "testing"

func TestVideoCategories(t *testing.T) {
	ts := setup(t)
	var cats struct {
		Items []struct {
			Name  string `json:"name"`
			Count int    `json:"count"`
		} `json:"items"`
	}
	if c := call(t, ts, "GET", "/videos/categories", "", nil, &cats); c != 200 || len(cats.Items) == 0 {
		t.Fatalf("categories: %d %+v", c, cats)
	}
	got := map[string]int{}
	for _, c := range cats.Items {
		got[c.Name] = c.Count
	}
	if got["Energayzerlar"] != 2 || got["Metodik qo'llanmalar"] != 2 {
		t.Fatalf("category counts: %+v", got)
	}

	var en list[Video]
	call(t, ts, "GET", "/videos?category=Energayzerlar", "", nil, &en)
	if len(en.Items) != 2 {
		t.Fatalf("filter: %d", len(en.Items))
	}
	for _, v := range en.Items {
		if v.Category != "Energayzerlar" || v.VideoURL == "" || v.PosterURL == "" {
			t.Fatalf("video: %+v", v)
		}
	}

	var a authResp
	call(t, ts, "POST", "/auth/login", "", map[string]string{"username": "dilnoza", "password": "parol123"}, &a)
	var v Video
	if c := call(t, ts, "POST", "/videos", a.Token, map[string]any{"kind": "short", "title": "Test", "duration_sec": 20, "category": " Sinf soati "}, &v); c != 201 || v.Category != "Sinf soati" {
		t.Fatalf("create: %d %+v", c, v)
	}
}
