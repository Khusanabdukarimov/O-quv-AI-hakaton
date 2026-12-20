package api

import (
	"database/sql"
	"net/http/httptest"
	"path/filepath"
	"strings"
	"testing"
	"time"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/auth"
	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

func setupDB(t *testing.T) (*httptest.Server, *sql.DB) {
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
	return ts, d
}

func paidAndFree(t *testing.T, vids []Video, me string) (Video, Video, Video) {
	var p1, p2, free Video
	for _, v := range vids {
		if v.PriceUZS > 0 && v.Author.Username != me {
			if p1.ID == "" {
				p1 = v
			} else if p2.ID == "" {
				p2 = v
			}
		}
		if v.PriceUZS == 0 && free.ID == "" {
			free = v
		}
	}
	if p1.ID == "" || p2.ID == "" || free.ID == "" {
		t.Fatalf("seed: need 2 paid + 1 free videos")
	}
	return p1, p2, free
}

func TestPayments(t *testing.T) {
	ts, d := setupDB(t)
	stu := loginAs(t, ts, "madina", "parol123")
	adm := loginAs(t, ts, "admin", "parol123")
	var vids list[Video]
	call(t, ts, "GET", "/videos?kind=long&limit=50", stu.Token, nil, &vids)
	p1, p2, free := paidAndFree(t, vids.Items, "madina")

	// qulf: sotib olinmagan pullik video — video_url bo'sh, locked
	if !p1.Locked || p1.CanWatch || p1.VideoURL != "" {
		t.Fatalf("lock: %+v", p1)
	}
	var av Video
	call(t, ts, "GET", "/videos/"+p1.ID, adm.Token, nil, &av)
	if av.Locked || !av.CanWatch {
		t.Fatalf("admin must see unlocked: %+v", av)
	}

	if c := call(t, ts, "POST", "/payments", stu.Token, map[string]any{"video_id": free.ID, "method": "card"}, nil); c != 422 {
		t.Fatalf("free: %d", c)
	}
	if c := call(t, ts, "POST", "/payments", "", map[string]any{"video_id": p1.ID, "method": "card"}, nil); c != 401 {
		t.Fatalf("anon: %d", c)
	}

	// karta
	var pay Payment
	if c := call(t, ts, "POST", "/payments", stu.Token, map[string]any{"video_id": p1.ID, "method": "card"}, &pay); c != 201 || pay.AmountUZS != p1.PriceUZS || pay.Status != "pending" {
		t.Fatalf("create: %d %+v", c, pay)
	}
	// Luhn-to'g'ri, lekin test bo'lmagan karta
	if c := call(t, ts, "POST", "/payments/"+pay.ID+"/card", stu.Token, map[string]any{"number": "4242 4242 4242 4242", "expiry": "12/30"}, nil); c != 422 {
		t.Fatalf("non-test card: %d", c)
	}
	if c := call(t, ts, "POST", "/payments/"+pay.ID+"/card", stu.Token, map[string]any{"number": "8600 1234 5678 9013", "expiry": "12/30"}, nil); c != 422 {
		t.Fatalf("bad luhn: %d", c)
	}
	if c := call(t, ts, "POST", "/payments/"+pay.ID+"/card", stu.Token, map[string]any{"number": "8600 1234 5678 9012", "expiry": "12/30"}, &pay); c != 200 || pay.Status != "otp_sent" || pay.CardBrand != "Uzcard" || pay.CardMask != "8600 •••• •••• 9012" {
		t.Fatalf("card: %d %+v", c, pay)
	}
	if c := call(t, ts, "POST", "/payments/"+pay.ID+"/confirm", stu.Token, map[string]any{"otp": "000000"}, nil); c != 422 {
		t.Fatalf("wrong otp: %d", c)
	}
	// boshqa foydalanuvchi to'lovni ko'rolmaydi
	if c := call(t, ts, "GET", "/payments/"+pay.ID, adm.Token, nil, nil); c != 404 {
		t.Fatalf("foreign: %d", c)
	}
	if c := call(t, ts, "POST", "/payments/"+pay.ID+"/confirm", stu.Token, map[string]any{"otp": "123456"}, &pay); c != 200 || pay.Status != "paid" || pay.PurchaseID == "" {
		t.Fatalf("confirm: %d %+v", c, pay)
	}
	// idempotent
	var again Payment
	if c := call(t, ts, "POST", "/payments/"+pay.ID+"/confirm", stu.Token, map[string]any{"otp": "123456"}, &again); c != 200 || again.PurchaseID != pay.PurchaseID {
		t.Fatalf("double: %d %+v", c, again)
	}
	var v Video
	call(t, ts, "GET", "/videos/"+p1.ID, stu.Token, nil, &v)
	if !v.Purchased || !v.CanWatch || v.Locked {
		t.Fatalf("unlocked: %+v", v)
	}
	if c := call(t, ts, "POST", "/payments", stu.Token, map[string]any{"video_id": p1.ID, "method": "click"}, nil); c != 422 {
		t.Fatalf("already purchased: %d", c)
	}

	// 3 marta noto'g'ri OTP -> failed
	var p3 Payment
	call(t, ts, "POST", "/payments", stu.Token, map[string]any{"video_id": p2.ID, "method": "card"}, &p3)
	call(t, ts, "POST", "/payments/"+p3.ID+"/card", stu.Token, map[string]any{"number": "9860123456789015", "expiry": "1230"}, &p3)
	if p3.CardBrand != "Humo" {
		t.Fatalf("humo: %+v", p3)
	}
	for i := 0; i < 3; i++ {
		call(t, ts, "POST", "/payments/"+p3.ID+"/confirm", stu.Token, map[string]any{"otp": "111111"}, nil)
	}
	call(t, ts, "GET", "/payments/"+p3.ID, stu.Token, nil, &p3)
	if p3.Status != "failed" {
		t.Fatalf("3 attempts: %+v", p3)
	}

	// QR (Click)
	var q Payment
	if c := call(t, ts, "POST", "/payments", stu.Token, map[string]any{"video_id": p2.ID, "method": "click"}, &q); c != 201 || q.QRToken == "" || !strings.Contains(q.QRURL, "/tolov/"+q.QRToken) {
		t.Fatalf("qr create: %d %+v", c, q)
	}
	var info map[string]any
	if c := call(t, ts, "GET", "/pay/"+q.QRToken, "", nil, &info); c != 200 || info["merchant"] != "OquvAI" || info["status"] != "pending" {
		t.Fatalf("qr info: %d %v", c, info)
	}
	if c := call(t, ts, "POST", "/pay/"+q.QRToken, "", nil, &info); c != 200 || info["status"] != "paid" {
		t.Fatalf("qr pay: %d %v", c, info)
	}
	if c := call(t, ts, "POST", "/pay/"+q.QRToken, "", nil, &info); c != 200 || info["status"] != "paid" {
		t.Fatalf("qr pay twice: %d %v", c, info)
	}
	call(t, ts, "GET", "/payments/"+q.ID, stu.Token, nil, &q)
	if q.Status != "paid" {
		t.Fatalf("poll: %+v", q)
	}
	call(t, ts, "GET", "/videos/"+p2.ID, stu.Token, nil, &v)
	if !v.Purchased || v.Locked {
		t.Fatalf("qr unlocked: %+v", v)
	}
	if c := call(t, ts, "GET", "/pay/nope", "", nil, nil); c != 404 {
		t.Fatalf("bad token: %d", c)
	}

	// admin ro'yxati va analitika
	var ap struct {
		Items  []Payment      `json:"items"`
		Totals map[string]int `json:"totals"`
	}
	if c := call(t, ts, "GET", "/admin/payments?status=paid", adm.Token, nil, &ap); c != 200 || len(ap.Items) != 2 || ap.Totals["paid_uzs"] != p1.PriceUZS+p2.PriceUZS {
		t.Fatalf("admin payments: %d %+v", c, ap)
	}
	if c := call(t, ts, "GET", "/admin/payments", stu.Token, nil, nil); c != 403 {
		t.Fatalf("non-admin: %d", c)
	}
	var an analytics
	call(t, ts, "GET", "/admin/analytics?include_demo=0", adm.Token, nil, &an)
	if an.Totals.Purchases != 2 || an.Totals.RevenueUZS != p1.PriceUZS+p2.PriceUZS {
		t.Fatalf("analytics: %+v", an.Totals)
	}

	// to'liq karta raqami bazada yo'q
	for _, tbl := range []string{"payments", "purchases", "events"} {
		rows, err := d.Query(`SELECT * FROM ` + tbl)
		if err != nil {
			t.Fatal(err)
		}
		cols, _ := rows.Columns()
		for rows.Next() {
			vals := make([]sql.NullString, len(cols))
			ptrs := make([]any, len(cols))
			for i := range vals {
				ptrs[i] = &vals[i]
			}
			rows.Scan(ptrs...)
			for _, v := range vals {
				if strings.Contains(v.String, "8600123456789012") || strings.Contains(v.String, "9860123456789015") || strings.Contains(v.String, "1234 5678") {
					t.Fatalf("full card number stored in %s: %q", tbl, v.String)
				}
			}
		}
		rows.Close()
	}
}
