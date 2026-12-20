package api

import "testing"

func TestPurchaseFlow(t *testing.T) {
	ts := setup(t)
	stu := loginAs(t, ts, "madina", "parol123")
	adm := loginAs(t, ts, "admin", "parol123")

	var vids list[Video]
	call(t, ts, "GET", "/videos?kind=long&limit=50", stu.Token, nil, &vids)
	var paid, free Video
	for _, v := range vids.Items {
		if v.PriceUZS > 0 && v.Author.Username != "admin" && paid.ID == "" {
			paid = v
		}
		if v.PriceUZS == 0 && free.ID == "" {
			free = v
		}
	}
	if paid.ID == "" || free.ID == "" || paid.Purchased {
		t.Fatalf("seed videos: %+v %+v", paid, free)
	}
	// to'lovsiz tezkor ochish faqat admin uchun: oddiy foydalanuvchi 403, anonim 401
	if c := call(t, ts, "POST", "/videos/"+paid.ID+"/purchase", stu.Token, nil, nil); c != 403 {
		t.Fatalf("non-admin: %d", c)
	}
	if c := call(t, ts, "POST", "/videos/"+paid.ID+"/purchase", "", nil, nil); c != 401 {
		t.Fatalf("anon: %d", c)
	}
	if c := call(t, ts, "POST", "/videos/"+free.ID+"/purchase", adm.Token, nil, nil); c != 422 {
		t.Fatalf("free: %d", c)
	}
	var pr struct {
		Purchase Purchase `json:"purchase"`
		Payment  string   `json:"payment"`
	}
	if c := call(t, ts, "POST", "/videos/"+paid.ID+"/purchase", adm.Token, nil, &pr); c != 201 || pr.Payment != "demo" || pr.Purchase.Provider != "demo" || pr.Purchase.PriceUZS != paid.PriceUZS {
		t.Fatalf("buy: %d %+v", c, pr)
	}
	first := pr.Purchase.ID
	if c := call(t, ts, "POST", "/videos/"+paid.ID+"/purchase", adm.Token, nil, &pr); c != 200 || pr.Purchase.ID != first {
		t.Fatalf("idempotent: %d %+v", c, pr)
	}
	var v Video
	call(t, ts, "GET", "/videos/"+paid.ID, adm.Token, nil, &v)
	if !v.Purchased {
		t.Fatal("purchased flag (get)")
	}
	call(t, ts, "GET", "/videos?kind=long&limit=50", adm.Token, nil, &vids)
	for _, x := range vids.Items {
		if x.ID == paid.ID && !x.Purchased {
			t.Fatal("purchased flag (list)")
		}
	}
	call(t, ts, "GET", "/videos/"+paid.ID, stu.Token, nil, &v)
	if v.Purchased {
		t.Fatal("purchased leaked to other viewer")
	}

	// faqat haqiqiy ma'lumot: 1 xarid
	var an analytics
	if c := call(t, ts, "GET", "/admin/analytics?include_demo=0", adm.Token, nil, &an); c != 200 {
		t.Fatalf("analytics: %d", c)
	}
	if an.Totals.Purchases != 1 || an.Totals.RevenueUZS != paid.PriceUZS || an.Totals.PayingUsers != 1 {
		t.Fatalf("real totals: %+v", an.Totals)
	}
	var pl list[adminPurchase]
	call(t, ts, "GET", "/admin/purchases?include_demo=0", adm.Token, nil, &pl)
	if len(pl.Items) != 1 || pl.Items[0].User.Username != "admin" || pl.Items[0].Video.Title != paid.Title {
		t.Fatalf("admin purchases: %+v", pl)
	}
	var earn map[string]int
	author := loginAs(t, ts, paid.Author.Username, "parol123")
	call(t, ts, "GET", "/users/me/earnings", author.Token, nil, &earn)
	if earn["earnings_uzs"] != paid.PriceUZS {
		t.Fatalf("earnings: %+v", earn)
	}
}

func TestAnalytics(t *testing.T) {
	ts := setup(t)
	dil := loginAs(t, ts, "dilnoza", "parol123")
	if c := call(t, ts, "GET", "/admin/analytics", dil.Token, nil, nil); c != 403 {
		t.Fatalf("non-admin analytics: %d", c)
	}
	if c := call(t, ts, "GET", "/admin/events", "", nil, nil); c != 401 {
		t.Fatalf("anon events: %d", c)
	}
	adm := loginAs(t, ts, "admin", "parol123")

	var an analytics
	if c := call(t, ts, "GET", "/admin/analytics?days=30", adm.Token, nil, &an); c != 200 {
		t.Fatalf("analytics: %d", c)
	}
	if len(an.Series) != 30 || an.Series[0].Date != an.Range.From || an.Series[29].Date != an.Range.To {
		t.Fatalf("series: %d %s..%s", len(an.Series), an.Range.From, an.Range.To)
	}
	if !an.IncludeDemo || an.Totals.Users < 120 || an.Totals.Purchases == 0 || an.Totals.RevenueUZS == 0 || an.Totals.ActiveUsers7d == 0 || an.Totals.AIRequests == 0 {
		t.Fatalf("demo totals: %+v", an.Totals)
	}
	if an.Funnel["registered"] < an.Funnel["active"] || an.Funnel["active"] < an.Funnel["purchased"] || len(an.Insights) < 3 || len(an.TopVideos) == 0 || an.TopVideos[0].RevenueUZS == 0 {
		t.Fatalf("funnel/insights: %+v %+v", an.Funnel, an.Insights)
	}
	sum := 0
	for _, d := range an.Series {
		sum += d.RevenueUZS
	}
	if sum != an.Totals.RevenueUZS {
		t.Fatalf("series revenue %d != total %d", sum, an.Totals.RevenueUZS)
	}

	var real analytics
	call(t, ts, "GET", "/admin/analytics?days=7&include_demo=0", adm.Token, nil, &real)
	if len(real.Series) != 7 || real.Totals.Purchases != 0 || real.Totals.Users >= an.Totals.Users || real.IncludeDemo {
		t.Fatalf("include_demo=0: %+v", real.Totals)
	}
	// login eventlari (dilnoza + admin) yozilgan
	if real.Series[6].Logins < 2 || real.Totals.ActiveUsers7d < 2 {
		t.Fatalf("login events: %+v", real.Series[6])
	}

	var evs struct{ Items []adminEvent }
	call(t, ts, "GET", "/admin/events?type=login&include_demo=0", adm.Token, nil, &evs)
	if len(evs.Items) < 2 || evs.Items[0].IsDemo || evs.Items[0].User.Username == "" {
		t.Fatalf("events feed: %+v", evs.Items)
	}
	call(t, ts, "GET", "/admin/events?limit=5", adm.Token, nil, &evs)
	if len(evs.Items) != 5 {
		t.Fatalf("events limit: %d", len(evs.Items))
	}
}
