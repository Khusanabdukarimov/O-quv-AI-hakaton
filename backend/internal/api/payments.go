package api

// To'lovlar (TEST REJIM): karta (Uzcard/Humo/Visa) + SMS kod, Click/Payme QR.
// Haqiqiy pul yechilmaydi: faqat e'lon qilingan test kartalar qabul qilinadi.
// Haqiqiy Payme/Click uchun merchant ID va kalitlar kerak (keyinroq).

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"errors"
	"log"
	"net/http"
	"net/url"
	"os"
	"strconv"
	"strings"
	"time"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

const paymentsSchema = `
CREATE TABLE IF NOT EXISTS payments (
	seq INTEGER PRIMARY KEY AUTOINCREMENT,
	id TEXT NOT NULL UNIQUE,
	user_id TEXT NOT NULL,
	video_id TEXT NOT NULL,
	amount_uzs INTEGER NOT NULL,
	method TEXT NOT NULL,
	status TEXT NOT NULL DEFAULT 'pending',
	card_mask TEXT NOT NULL DEFAULT '',
	card_brand TEXT NOT NULL DEFAULT '',
	qr_token TEXT NOT NULL DEFAULT '',
	otp_attempts INTEGER NOT NULL DEFAULT 0,
	purchase_id TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL,
	paid_at TEXT NOT NULL DEFAULT '',
	is_test INTEGER NOT NULL DEFAULT 1
);
CREATE INDEX IF NOT EXISTS payments_user ON payments(user_id);
CREATE INDEX IF NOT EXISTS payments_qr ON payments(qr_token);
`

// Test rejimda faqat shu kartalar ishlaydi (UI'da ham ko'rsatiladi).
var testCards = map[string]string{
	"8600123456789012": "12/30",
	"9860123456789015": "12/30",
	"4111111111111111": "12/30",
}

const (
	testOTP       = "123456"
	paymentTTL    = 10 * time.Minute
	maxOTPAttempt = 3
	merchantName  = "OquvAI"
)

type Payment struct {
	ID         string `json:"id"`
	UserID     string `json:"user_id"`
	VideoID    string `json:"video_id"`
	VideoTitle string `json:"video_title"`
	AmountUZS  int    `json:"amount_uzs"`
	Method     string `json:"method"`
	Status     string `json:"status"`
	CardMask   string `json:"card_mask"`
	CardBrand  string `json:"card_brand"`
	QRToken    string `json:"qr_token,omitempty"`
	QRURL      string `json:"qr_url,omitempty"`
	PurchaseID string `json:"purchase_id,omitempty"`
	CreatedAt  string `json:"created_at"`
	PaidAt     string `json:"paid_at"`
	ExpiresAt  string `json:"expires_at"`
	IsTest     bool   `json:"is_test"`
}

func (s *Server) routesPayments(m *http.ServeMux, p string) {
	if _, err := s.db.Exec(paymentsSchema); err != nil {
		log.Printf("payments schema: %v", err)
	}
	m.HandleFunc("POST "+p+"/payments", s.requireAuth(s.createPayment))
	m.HandleFunc("GET "+p+"/payments/{id}", s.requireAuth(s.getPayment))
	m.HandleFunc("POST "+p+"/payments/{id}/card", s.requireAuth(s.paymentCard))
	m.HandleFunc("POST "+p+"/payments/{id}/confirm", s.requireAuth(s.paymentConfirm))
	m.HandleFunc("GET "+p+"/pay/{token}", s.payInfo)
	m.HandleFunc("POST "+p+"/pay/{token}", s.payByQR)
	m.HandleFunc("GET "+p+"/admin/payments", s.requireAdmin(s.adminPayments))
}

const paymentCols = `p.id,p.user_id,p.video_id,COALESCE(v.title,''),p.amount_uzs,p.method,p.status,p.card_mask,p.card_brand,p.qr_token,p.purchase_id,p.created_at,p.paid_at,p.is_test`

func scanPayment(sc interface{ Scan(...any) error }) (Payment, error) {
	var x Payment
	err := sc.Scan(&x.ID, &x.UserID, &x.VideoID, &x.VideoTitle, &x.AmountUZS, &x.Method, &x.Status, &x.CardMask, &x.CardBrand, &x.QRToken, &x.PurchaseID, &x.CreatedAt, &x.PaidAt, &x.IsTest)
	if err == nil {
		if t, e := time.Parse(time.RFC3339, x.CreatedAt); e == nil {
			x.ExpiresAt = t.Add(paymentTTL).UTC().Format(time.RFC3339)
		}
	}
	return x, err
}

func (s *Server) paymentBy(where string, arg any) (Payment, error) {
	x, err := scanPayment(s.db.QueryRow(`SELECT `+paymentCols+` FROM payments p LEFT JOIN videos v ON v.id=p.video_id WHERE `+where, arg))
	if err != nil {
		return x, err
	}
	return s.expireIfNeeded(x), nil
}

func (s *Server) expireIfNeeded(x Payment) Payment {
	if x.Status == "paid" || x.Status == "failed" || x.Status == "expired" {
		return x
	}
	if t, err := time.Parse(time.RFC3339, x.CreatedAt); err == nil && time.Since(t) > paymentTTL {
		s.db.Exec(`UPDATE payments SET status='expired' WHERE id=? AND status NOT IN ('paid','failed')`, x.ID)
		x.Status = "expired"
	}
	return x
}

// webOrigin: QR havola uchun veb manzil (PUBLIC_WEB_URL yoki so'rov manbai).
func webOrigin(r *http.Request) string {
	if u := strings.TrimRight(os.Getenv("PUBLIC_WEB_URL"), "/"); u != "" {
		return u
	}
	if o := r.Header.Get("Origin"); o != "" && o != "null" {
		return strings.TrimRight(o, "/")
	}
	if ref, err := url.Parse(r.Header.Get("Referer")); err == nil && ref.Host != "" {
		return ref.Scheme + "://" + ref.Host
	}
	scheme := "http"
	if r.TLS != nil || r.Header.Get("X-Forwarded-Proto") == "https" {
		scheme = "https"
	}
	host := r.Host
	if h := r.Header.Get("X-Forwarded-Host"); h != "" {
		host = h
	}
	return scheme + "://" + host
}

func withQR(r *http.Request, x Payment) Payment {
	if x.QRToken != "" {
		x.QRURL = webOrigin(r) + "/tolov/" + x.QRToken
	}
	return x
}

func randToken(n int) string {
	b := make([]byte, n)
	_, _ = rand.Read(b)
	return hex.EncodeToString(b)
}

func (s *Server) createPayment(w http.ResponseWriter, r *http.Request) {
	var in struct {
		VideoID string `json:"video_id"`
		Method  string `json:"method"`
	}
	if !decode(w, r, &in) {
		return
	}
	if in.Method != "card" && in.Method != "click" && in.Method != "payme" {
		writeErr(w, 422, "validation", "method: card, click yoki payme")
		return
	}
	uid := viewerID(r)
	var price int
	var author string
	err := s.db.QueryRow(`SELECT price_uzs, author_id FROM videos WHERE id=?`, in.VideoID).Scan(&price, &author)
	if errors.Is(err, sql.ErrNoRows) {
		writeErr(w, 404, "not_found", "Video topilmadi")
		return
	}
	if err != nil {
		internalErr(w, err)
		return
	}
	if price <= 0 {
		writeErr(w, 422, "free", "Bu video bepul — sotib olish shart emas")
		return
	}
	if author == uid {
		writeErr(w, 422, "own_video", "O'z videongizni sotib ololmaysiz")
		return
	}
	if _, err := s.purchaseOf(uid, in.VideoID); err == nil {
		writeErr(w, 422, "already_purchased", "Bu video allaqachon sotib olingan")
		return
	}
	tok := ""
	if in.Method != "card" {
		tok = randToken(12)
	}
	id := db.NewID("pay")
	if _, err := s.db.Exec(`INSERT INTO payments (id,user_id,video_id,amount_uzs,method,status,qr_token,created_at,is_test) VALUES (?,?,?,?,?,'pending',?,?,1)`,
		id, uid, in.VideoID, price, in.Method, tok, now()); err != nil {
		internalErr(w, err)
		return
	}
	x, err := s.paymentBy("p.id=?", id)
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 201, withQR(r, x))
}

// ownPayment to'lovni oladi va egasini tekshiradi.
func (s *Server) ownPayment(w http.ResponseWriter, r *http.Request) (Payment, bool) {
	x, err := s.paymentBy("p.id=?", r.PathValue("id"))
	if errors.Is(err, sql.ErrNoRows) || (err == nil && x.UserID != viewerID(r)) {
		writeErr(w, 404, "not_found", "To'lov topilmadi")
		return x, false
	}
	if err != nil {
		internalErr(w, err)
		return x, false
	}
	return x, true
}

func (s *Server) getPayment(w http.ResponseWriter, r *http.Request) {
	x, ok := s.ownPayment(w, r)
	if !ok {
		return
	}
	writeJSON(w, 200, withQR(r, x))
}

func digitsOnly(s string) string {
	var b strings.Builder
	for _, c := range s {
		if c >= '0' && c <= '9' {
			b.WriteRune(c)
		}
	}
	return b.String()
}

func luhnOK(n string) bool {
	if len(n) < 12 || len(n) > 19 {
		return false
	}
	sum, dbl := 0, false
	for i := len(n) - 1; i >= 0; i-- {
		d := int(n[i] - '0')
		if dbl {
			d *= 2
			if d > 9 {
				d -= 9
			}
		}
		sum += d
		dbl = !dbl
	}
	return sum%10 == 0
}

func cardBrand(n string) string {
	switch {
	case strings.HasPrefix(n, "8600"), strings.HasPrefix(n, "5614"):
		return "Uzcard"
	case strings.HasPrefix(n, "9860"):
		return "Humo"
	case strings.HasPrefix(n, "4"):
		return "Visa"
	}
	return ""
}

func cardMask(n string) string { return n[:4] + " •••• •••• " + n[len(n)-4:] }

// expiryOK: "MM/YY", o'tib ketmagan.
func expiryOK(e string) (string, bool) {
	d := digitsOnly(e)
	if len(d) != 4 {
		return "", false
	}
	mm, _ := strconv.Atoi(d[:2])
	yy, _ := strconv.Atoi(d[2:])
	if mm < 1 || mm > 12 {
		return "", false
	}
	if time.Now().After(time.Date(2000+yy, time.Month(mm)+1, 1, 0, 0, 0, 0, time.UTC)) {
		return "", false
	}
	return d[:2] + "/" + d[2:], true
}

func activeOr422(w http.ResponseWriter, x Payment) bool {
	switch x.Status {
	case "paid":
		writeErr(w, 422, "already_paid", "To'lov allaqachon amalga oshirilgan")
	case "expired":
		writeErr(w, 422, "expired", "To'lov muddati tugadi — qaytadan boshlang")
	case "failed":
		writeErr(w, 422, "failed", "To'lov bekor qilindi — qaytadan boshlang")
	default:
		return true
	}
	return false
}

func (s *Server) paymentCard(w http.ResponseWriter, r *http.Request) {
	x, ok := s.ownPayment(w, r)
	if !ok {
		return
	}
	var in struct {
		Number string `json:"number"`
		Expiry string `json:"expiry"`
	}
	if !decode(w, r, &in) {
		return
	}
	if x.Method != "card" {
		writeErr(w, 422, "validation", "Bu to'lov karta orqali emas")
		return
	}
	if !activeOr422(w, x) {
		return
	}
	n := digitsOnly(in.Number)
	if !luhnOK(n) || cardBrand(n) == "" {
		writeErr(w, 422, "invalid_card", "Karta raqami noto'g'ri")
		return
	}
	exp, okExp := expiryOK(in.Expiry)
	if !okExp {
		writeErr(w, 422, "invalid_expiry", "Amal qilish muddati noto'g'ri yoki o'tib ketgan")
		return
	}
	if want, isTest := testCards[n]; !isTest || want != exp {
		writeErr(w, 422, "test_card_only", "Test rejimda faqat test kartalar ishlaydi")
		return
	}
	// To'liq raqam hech qachon saqlanmaydi va logga yozilmaydi: faqat niqob.
	if _, err := s.db.Exec(`UPDATE payments SET status='otp_sent', card_mask=?, card_brand=?, otp_attempts=0 WHERE id=?`, cardMask(n), cardBrand(n), x.ID); err != nil {
		internalErr(w, err)
		return
	}
	x, _ = s.paymentBy("p.id=?", x.ID)
	writeJSON(w, 200, x)
}

func (s *Server) paymentConfirm(w http.ResponseWriter, r *http.Request) {
	x, ok := s.ownPayment(w, r)
	if !ok {
		return
	}
	var in struct {
		OTP string `json:"otp"`
	}
	if !decode(w, r, &in) {
		return
	}
	if x.Status == "paid" {
		writeJSON(w, 200, x)
		return
	}
	if !activeOr422(w, x) {
		return
	}
	if x.Status != "otp_sent" {
		writeErr(w, 422, "card_required", "Avval karta ma'lumotlarini kiriting")
		return
	}
	if strings.TrimSpace(in.OTP) != testOTP {
		if _, err := s.db.Exec(`UPDATE payments SET otp_attempts=otp_attempts+1 WHERE id=?`, x.ID); err != nil {
			internalErr(w, err)
			return
		}
		var n int
		s.db.QueryRow(`SELECT otp_attempts FROM payments WHERE id=?`, x.ID).Scan(&n)
		if n >= maxOTPAttempt {
			s.db.Exec(`UPDATE payments SET status='failed' WHERE id=?`, x.ID)
			writeErr(w, 422, "otp_failed", "SMS kod 3 marta noto'g'ri kiritildi — to'lov bekor qilindi")
			return
		}
		writeErr(w, 422, "wrong_otp", "SMS kod noto'g'ri. Qolgan urinishlar: "+strconv.Itoa(maxOTPAttempt-n))
		return
	}
	x, err := s.markPaid(x)
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, x)
}

// markPaid to'lovni "paid" qiladi, xaridni (purchases, is_demo=0, provider=method) yaratadi
// va "purchase" hodisasini summasi bilan yozadi — admin analitikasi daromadni shundan oladi. Idempotent.
func (s *Server) markPaid(x Payment) (Payment, error) {
	res, err := s.db.Exec(`UPDATE payments SET status='paid', paid_at=? WHERE id=? AND status IN ('pending','otp_sent')`, now(), x.ID)
	if err != nil {
		return x, err
	}
	if n, _ := res.RowsAffected(); n == 1 {
		var pid string
		if p, err := s.purchaseOf(x.UserID, x.VideoID); err == nil {
			pid = p.ID
		} else {
			pid = db.NewID("pur")
			if _, err := s.db.Exec(`INSERT OR IGNORE INTO purchases (id,user_id,video_id,price_uzs,status,provider,is_demo,created_at) VALUES (?,?,?,?,'paid',?,0,?)`,
				pid, x.UserID, x.VideoID, x.AmountUZS, x.Method, now()); err != nil {
				return x, err
			}
			s.recordEvent(x.UserID, "purchase", "video", x.VideoID, x.AmountUZS, map[string]any{"provider": x.Method, "purchase_id": pid, "payment_id": x.ID, "test": true})
		}
		s.db.Exec(`UPDATE payments SET purchase_id=? WHERE id=?`, pid, x.ID)
	}
	return s.paymentBy("p.id=?", x.ID)
}

func (s *Server) qrPayment(w http.ResponseWriter, r *http.Request) (Payment, bool) {
	tok := r.PathValue("token")
	x, err := s.paymentBy("p.qr_token=?", tok)
	if tok == "" || errors.Is(err, sql.ErrNoRows) {
		writeErr(w, 404, "not_found", "To'lov topilmadi")
		return x, false
	}
	if err != nil {
		internalErr(w, err)
		return x, false
	}
	return x, true
}

func qrPublic(x Payment) map[string]any {
	return map[string]any{
		"merchant": merchantName, "amount_uzs": x.AmountUZS, "video_id": x.VideoID, "video_title": x.VideoTitle,
		"method": x.Method, "status": x.Status, "expires_at": x.ExpiresAt, "is_test": true,
	}
}

func (s *Server) payInfo(w http.ResponseWriter, r *http.Request) {
	x, ok := s.qrPayment(w, r)
	if !ok {
		return
	}
	writeJSON(w, 200, qrPublic(x))
}

// payByQR: Click/Payme ilovasida to'lovchi tasdiqlaganini simulyatsiya qiladi (test rejim).
func (s *Server) payByQR(w http.ResponseWriter, r *http.Request) {
	x, ok := s.qrPayment(w, r)
	if !ok {
		return
	}
	if x.Status == "paid" {
		writeJSON(w, 200, qrPublic(x))
		return
	}
	if !activeOr422(w, x) {
		return
	}
	x, err := s.markPaid(x)
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, qrPublic(x))
}

func (s *Server) adminPayments(w http.ResponseWriter, r *http.Request) {
	q := r.URL.Query()
	where, args := "1=1", []any{}
	if v := q.Get("status"); v != "" {
		where += " AND p.status=?"
		args = append(args, v)
	}
	if v := q.Get("method"); v != "" {
		where += " AND p.method=?"
		args = append(args, v)
	}
	limit, _ := strconv.Atoi(q.Get("limit"))
	if limit <= 0 || limit > 100 {
		limit = 30
	}
	if v, _ := strconv.ParseInt(q.Get("cursor"), 10, 64); v > 0 {
		where += " AND p.seq<?"
		args = append(args, v)
	}
	args = append(args, limit+1)
	rows, err := s.db.Query(`SELECT p.seq,`+paymentCols+`,COALESCE(u.username,'') FROM payments p LEFT JOIN videos v ON v.id=p.video_id LEFT JOIN users u ON u.id=p.user_id WHERE `+where+` ORDER BY p.seq DESC LIMIT ?`, args...)
	if err != nil {
		internalErr(w, err)
		return
	}
	defer rows.Close()
	type row struct {
		Payment
		Username string `json:"username"`
	}
	items := []row{}
	var seqs []int64
	for rows.Next() {
		var x row
		var seq int64
		if err := rows.Scan(&seq, &x.ID, &x.UserID, &x.VideoID, &x.VideoTitle, &x.AmountUZS, &x.Method, &x.Status, &x.CardMask, &x.CardBrand, &x.QRToken, &x.PurchaseID, &x.CreatedAt, &x.PaidAt, &x.IsTest, &x.Username); err != nil {
			internalErr(w, err)
			return
		}
		x.QRToken = ""
		items, seqs = append(items, x), append(seqs, seq)
	}
	next := ""
	if len(items) > limit {
		items = items[:limit]
		next = strconv.FormatInt(seqs[limit-1], 10)
	}
	var paidN, paidSum int
	s.db.QueryRow(`SELECT COUNT(*), COALESCE(SUM(amount_uzs),0) FROM payments WHERE status='paid'`).Scan(&paidN, &paidSum)
	writeJSON(w, 200, map[string]any{"items": items, "next_cursor": next, "totals": map[string]any{"paid": paidN, "paid_uzs": paidSum}, "test_mode": true})
}

// applyLock: pullik videoni sotib olmagan ko'ruvchidan video_url yashiriladi (locked=true).
// Muallif va admin har doim ko'ra oladi.
func (s *Server) applyLock(viewer string, vs []Video) {
	admin := s.isAdmin(viewer)
	for i := range vs {
		v := &vs[i]
		v.CanWatch = v.PriceUZS <= 0 || v.Purchased || admin || (viewer != "" && v.Author.ID == viewer)
		v.Locked = !v.CanWatch
		if v.Locked {
			v.VideoURL = ""
		}
	}
}
