package api

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"math"
	"net/http"
	"strconv"
	"strings"
	"time"
)

type anTotals struct {
	Users              int     `json:"users"`
	NewUsers           int     `json:"new_users"`
	ActiveUsers7d      int     `json:"active_users_7d"`
	ActiveUsers30d     int     `json:"active_users_30d"`
	DAUToday           int     `json:"dau_today"`
	Posts              int     `json:"posts"`
	Comments           int     `json:"comments"`
	Likes              int     `json:"likes"`
	Videos             int     `json:"videos"`
	PaidVideos         int     `json:"paid_videos"`
	Views              int     `json:"views"`
	AIRequests         int     `json:"ai_requests"`
	Purchases          int     `json:"purchases"`
	RevenueUZS         int     `json:"revenue_uzs"`
	PayingUsers        int     `json:"paying_users"`
	ARPPUUZS           int     `json:"arppu_uzs"`
	ConversionToPaying float64 `json:"conversion_to_paying"`
}

type anDay struct {
	Date        string `json:"date"`
	Signups     int    `json:"signups"`
	ActiveUsers int    `json:"active_users"`
	Logins      int    `json:"logins"`
	Posts       int    `json:"posts"`
	Views       int    `json:"views"`
	AIRequests  int    `json:"ai_requests"`
	Purchases   int    `json:"purchases"`
	RevenueUZS  int    `json:"revenue_uzs"`
}

type anVideo struct {
	ID         string `json:"id"`
	Title      string `json:"title"`
	Author     string `json:"author"`
	Views      int    `json:"views"`
	Purchases  int    `json:"purchases"`
	RevenueUZS int    `json:"revenue_uzs"`
}

type anTeacher struct {
	Username    string `json:"username"`
	FullName    string `json:"full_name"`
	Followers   int    `json:"followers"`
	Posts       int    `json:"posts"`
	Videos      int    `json:"videos"`
	EarningsUZS int    `json:"earnings_uzs"`
}

type anInsight struct {
	Kind string `json:"kind"` // up | down | info | warn
	Text string `json:"text"`
}

type analytics struct {
	Range struct {
		From string `json:"from"`
		To   string `json:"to"`
		Days int    `json:"days"`
	} `json:"range"`
	IncludeDemo        bool           `json:"include_demo"`
	Totals             anTotals       `json:"totals"`
	Series             []anDay        `json:"series"`
	AIByTool           map[string]int `json:"ai_by_tool"`
	TopVideos          []anVideo      `json:"top_videos"`
	TopTeachers        []anTeacher    `json:"top_teachers"`
	Funnel             map[string]int `json:"funnel"`
	Roles              map[string]int `json:"roles"`
	KnowledgeGapsCount int            `json:"knowledge_gaps_count"`
	Insights           []anInsight    `json:"insights"`
}

func includeDemo(r *http.Request) bool {
	v := r.URL.Query().Get("include_demo")
	return v == "" || v == "1" || v == "true"
}

func dayStart(t time.Time) string { return t.Format("2006-01-02") + "T00:00:00Z" }

// fmtUZS: 1250000 → "1 250 000".
func fmtUZS(n int) string {
	s := strconv.Itoa(n)
	var b strings.Builder
	for i, c := range s {
		if i > 0 && (len(s)-i)%3 == 0 {
			b.WriteByte(' ')
		}
		b.WriteRune(c)
	}
	return b.String()
}

func (s *Server) adminAnalytics(w http.ResponseWriter, r *http.Request) {
	days := 30
	if d, err := strconv.Atoi(r.URL.Query().Get("days")); err == nil {
		days = min(max(d, 1), 365)
	}
	demo := includeDemo(r)
	ev := "" // events/purchases uchun demo filtri
	if !demo {
		ev = " AND is_demo=0"
	}
	allUsers := `SELECT id, role, created_at FROM users`
	if demo {
		allUsers += ` UNION ALL SELECT id, role, created_at FROM demo_users`
	}

	today := time.Now().UTC().Truncate(24 * time.Hour)
	from := today.AddDate(0, 0, -(days - 1))
	fromTS := dayStart(from)
	var out analytics
	out.Range.From, out.Range.To, out.Range.Days = from.Format("2006-01-02"), today.Format("2006-01-02"), days
	out.IncludeDemo = demo

	var qerr error
	one := func(q string, args ...any) int {
		var n sql.NullInt64
		if err := s.db.QueryRow(q, args...).Scan(&n); err != nil && qerr == nil {
			qerr = fmt.Errorf("%w: %s", err, q)
		}
		return int(n.Int64)
	}
	// faol = davr ichida event yozgan yoki last_seen_at yangilangan foydalanuvchilar
	activeSince := func(ts string) int {
		return one(`SELECT COUNT(*) FROM (SELECT user_id FROM events WHERE user_id<>'' AND created_at>=?`+ev+`
			UNION SELECT id FROM users WHERE last_seen_at>=?)`, ts, ts)
	}

	t := &out.Totals
	t.Users = one(`SELECT COUNT(*) FROM (` + allUsers + `)`)
	t.NewUsers = one(`SELECT COUNT(*) FROM (`+allUsers+`) WHERE created_at>=?`, fromTS)
	t.ActiveUsers7d = activeSince(dayStart(today.AddDate(0, 0, -6)))
	t.ActiveUsers30d = activeSince(dayStart(today.AddDate(0, 0, -29)))
	t.DAUToday = activeSince(dayStart(today))
	t.Posts = one(`SELECT COUNT(*) FROM posts`)
	t.Comments = one(`SELECT COUNT(*) FROM comments`)
	t.Likes = one(`SELECT COUNT(*) FROM likes`)
	t.Videos = one(`SELECT COUNT(*) FROM videos`)
	t.PaidVideos = one(`SELECT COUNT(*) FROM videos WHERE price_uzs>0`)
	t.Views = one(`SELECT COALESCE(SUM(views),0) FROM videos`)
	t.AIRequests = one(`SELECT COUNT(*) FROM events WHERE type IN ('ai_chat','ai_assist','ai_video') AND created_at>=?`+ev, fromTS)
	t.Purchases = one(`SELECT COUNT(*) FROM purchases WHERE created_at>=?`+ev, fromTS)
	t.RevenueUZS = one(`SELECT COALESCE(SUM(price_uzs),0) FROM purchases WHERE created_at>=?`+ev, fromTS)
	t.PayingUsers = one(`SELECT COUNT(DISTINCT user_id) FROM purchases WHERE created_at>=?`+ev, fromTS)
	if t.PayingUsers > 0 {
		t.ARPPUUZS = t.RevenueUZS / t.PayingUsers
	}
	activeRange := activeSince(fromTS)
	if activeRange > 0 {
		t.ConversionToPaying = math.Round(float64(t.PayingUsers)/float64(activeRange)*1000) / 1000
	}

	// ---- kunlik qator (har kun, nollar bilan) ----
	idx := map[string]int{}
	for d := from; !d.After(today); d = d.AddDate(0, 0, 1) {
		idx[d.Format("2006-01-02")] = len(out.Series)
		out.Series = append(out.Series, anDay{Date: d.Format("2006-01-02")})
	}
	each := func(q string, args []any, f func(day *anDay, k string, a, b int)) {
		if qerr != nil {
			return
		}
		rows, err := s.db.Query(q, args...)
		if err != nil {
			qerr = err
			return
		}
		defer rows.Close()
		for rows.Next() {
			var d, k string
			var a, b int
			if err := rows.Scan(&d, &k, &a, &b); err != nil {
				qerr = err
				return
			}
			if i, ok := idx[d]; ok {
				f(&out.Series[i], k, a, b)
			}
		}
	}
	each(`SELECT substr(created_at,1,10) d, '', COUNT(*), 0 FROM (`+allUsers+`) WHERE created_at>=? GROUP BY d`, []any{fromTS},
		func(x *anDay, _ string, a, _ int) { x.Signups = a })
	each(`SELECT substr(created_at,1,10) d, type, COUNT(*), 0 FROM events WHERE created_at>=?`+ev+` GROUP BY d, type`, []any{fromTS},
		func(x *anDay, k string, a, _ int) {
			switch k {
			case "login", "google_login":
				x.Logins += a
			case "post_create":
				x.Posts += a
			case "video_view", "short_view":
				x.Views += a
			case "ai_chat", "ai_assist", "ai_video":
				x.AIRequests += a
			}
		})
	each(`SELECT substr(created_at,1,10) d, '', COUNT(DISTINCT user_id), 0 FROM events WHERE user_id<>'' AND created_at>=?`+ev+` GROUP BY d`, []any{fromTS},
		func(x *anDay, _ string, a, _ int) { x.ActiveUsers = a })
	each(`SELECT substr(created_at,1,10) d, '', COUNT(*), COALESCE(SUM(price_uzs),0) FROM purchases WHERE created_at>=?`+ev+` GROUP BY d`, []any{fromTS},
		func(x *anDay, _ string, a, b int) { x.Purchases, x.RevenueUZS = a, b })

	// ---- AI asboblar bo'yicha ----
	out.AIByTool = map[string]int{"chat": 0, "lesson_plan": 0, "quiz": 0, "explain": 0, "video": 0}
	if qerr == nil {
		rows, err := s.db.Query(`SELECT type, target_id, COUNT(*) FROM events WHERE type IN ('ai_chat','ai_assist','ai_video') AND created_at>=?`+ev+` GROUP BY type, target_id`, fromTS)
		if err != nil {
			qerr = err
		} else {
			for rows.Next() {
				var typ, tool string
				var n int
				if rows.Scan(&typ, &tool, &n) == nil {
					switch typ {
					case "ai_chat":
						out.AIByTool["chat"] += n
					case "ai_video":
						out.AIByTool["video"] += n
					default:
						if _, ok := out.AIByTool[tool]; ok {
							out.AIByTool[tool] += n
						}
					}
				}
			}
			rows.Close()
		}
	}

	// ---- top videolar (davr ichidagi daromad, keyin ko'rishlar) ----
	out.TopVideos = []anVideo{}
	if qerr == nil {
		rows, err := s.db.Query(`SELECT v.id, v.title, u.username, v.views,
			(SELECT COUNT(*) FROM purchases p WHERE p.video_id=v.id AND p.created_at>=?`+strings.ReplaceAll(ev, "is_demo", "p.is_demo")+`),
			(SELECT COALESCE(SUM(p.price_uzs),0) FROM purchases p WHERE p.video_id=v.id AND p.created_at>=?`+strings.ReplaceAll(ev, "is_demo", "p.is_demo")+`) rev
			FROM videos v JOIN users u ON u.id=v.author_id ORDER BY rev DESC, v.views DESC LIMIT 5`, fromTS, fromTS)
		if err != nil {
			qerr = err
		} else {
			for rows.Next() {
				var x anVideo
				if rows.Scan(&x.ID, &x.Title, &x.Author, &x.Views, &x.Purchases, &x.RevenueUZS) == nil {
					out.TopVideos = append(out.TopVideos, x)
				}
			}
			rows.Close()
		}
	}

	// ---- top o'qituvchilar (haqiqiy foydalanuvchilar; daromad — barcha vaqt) ----
	out.TopTeachers = []anTeacher{}
	if qerr == nil {
		pe := strings.ReplaceAll(ev, "is_demo", "p.is_demo")
		rows, err := s.db.Query(`SELECT u.username, u.full_name,
			(SELECT COUNT(*) FROM follows f WHERE f.followee_id=u.id),
			(SELECT COUNT(*) FROM posts p WHERE p.author_id=u.id),
			(SELECT COUNT(*) FROM videos v WHERE v.author_id=u.id),
			(SELECT COALESCE(SUM(p.price_uzs),0) FROM purchases p JOIN videos v ON v.id=p.video_id WHERE v.author_id=u.id` + pe + `) earn
			FROM users u WHERE u.role='teacher' ORDER BY earn DESC, 3 DESC LIMIT 5`)
		if err != nil {
			qerr = err
		} else {
			for rows.Next() {
				var x anTeacher
				if rows.Scan(&x.Username, &x.FullName, &x.Followers, &x.Posts, &x.Videos, &x.EarningsUZS) == nil {
					out.TopTeachers = append(out.TopTeachers, x)
				}
			}
			rows.Close()
		}
	}

	// ---- voronka (davr ichida) ----
	evUsers := func(types string) int {
		return one(`SELECT COUNT(DISTINCT user_id) FROM events WHERE user_id<>'' AND type IN (`+types+`) AND created_at>=?`+ev, fromTS)
	}
	usedAI := evUsers(`'ai_chat','ai_assist','ai_video'`)
	out.Funnel = map[string]int{
		"registered":      t.Users,
		"active":          activeRange,
		"created_content": evUsers(`'post_create','video_create','comment_create'`),
		"used_ai":         usedAI,
		"purchased":       t.PayingUsers,
	}

	out.Roles = map[string]int{"teacher": 0, "student": 0, "admin": 0}
	for _, role := range []string{"teacher", "student", "admin"} {
		out.Roles[role] = one(`SELECT COUNT(*) FROM (`+allUsers+`) WHERE role=?`, role)
	}

	_ = s.ensureAITables()
	out.KnowledgeGapsCount = one(`SELECT COUNT(*) FROM advisor_gaps`)

	if qerr != nil {
		internalErr(w, qerr)
		return
	}

	// ---- xulosalar: faqat raqamlardan ----
	w7, p7 := dayStart(today.AddDate(0, 0, -6)), dayStart(today.AddDate(0, 0, -13))
	pair := func(q string) (int, int) {
		cur := one(q+` AND created_at>=?`, w7)
		prev := one(q+` AND created_at>=? AND created_at<?`, p7, w7)
		return cur, prev
	}
	compare := func(label string, cur, prev int, unit string) anInsight {
		val := func(n int) string {
			if unit == "so'm" {
				return fmtUZS(n) + " so'm"
			}
			return strconv.Itoa(n)
		}
		switch {
		case prev == 0 && cur == 0:
			return anInsight{"info", fmt.Sprintf("%s: oxirgi 14 kunda ma'lumot yo'q", label)}
		case prev == 0:
			return anInsight{"up", fmt.Sprintf("%s oxirgi 7 kunda %s (oldingi haftada 0)", label, val(cur))}
		}
		pct := int(math.Round(float64(cur-prev) / float64(prev) * 100))
		switch {
		case pct > 0:
			return anInsight{"up", fmt.Sprintf("%s o'tgan haftaga nisbatan %d%% oshdi (%s → %s)", label, pct, val(prev), val(cur))}
		case pct < 0:
			return anInsight{"down", fmt.Sprintf("%s o'tgan haftaga nisbatan %d%% kamaydi (%s → %s)", label, -pct, val(prev), val(cur))}
		}
		return anInsight{"info", fmt.Sprintf("%s o'tgan hafta darajasida (%s)", label, val(cur))}
	}
	out.Insights = []anInsight{}
	c, p := pair(`SELECT COUNT(*) FROM (` + allUsers + `) WHERE 1=1`)
	out.Insights = append(out.Insights, compare("Yangi ro'yxatdan o'tganlar", c, p, ""))
	ac := t.ActiveUsers7d
	ap := one(`SELECT COUNT(DISTINCT user_id) FROM events WHERE user_id<>'' AND created_at>=? AND created_at<?`+ev, p7, w7)
	out.Insights = append(out.Insights, compare("Faol foydalanuvchilar", ac, ap, ""))
	c, p = pair(`SELECT COALESCE(SUM(price_uzs),0) FROM purchases WHERE 1=1` + ev)
	out.Insights = append(out.Insights, compare("Daromad", c, p, "so'm"))
	if len(out.TopVideos) > 0 && out.TopVideos[0].RevenueUZS > 0 {
		v := out.TopVideos[0]
		out.Insights = append(out.Insights, anInsight{"info", fmt.Sprintf("Eng ko'p daromad keltirgan video: «%s» (@%s) — %s so'm, %d ta xarid", v.Title, v.Author, fmtUZS(v.RevenueUZS), v.Purchases)})
	}
	if activeRange > 0 {
		out.Insights = append(out.Insights, anInsight{"info", fmt.Sprintf("Faol foydalanuvchilarning %d%% qismi AI yordamchidan foydalandi (%d / %d)", int(math.Round(float64(usedAI)/float64(activeRange)*100)), usedAI, activeRange)})
		out.Insights = append(out.Insights, anInsight{"info", fmt.Sprintf("Faol foydalanuvchilarning %.1f%% qismi kamida bitta video sotib oldi (%d kishi, o'rtacha %s so'm)", t.ConversionToPaying*100, t.PayingUsers, fmtUZS(t.ARPPUUZS))})
	}
	if out.KnowledgeGapsCount > 0 {
		out.Insights = append(out.Insights, anInsight{"warn", fmt.Sprintf("Maslahatchi %d ta savolga bilim bazasidan javob topa olmadi — bilim bazasini to'ldirish kerak", out.KnowledgeGapsCount)})
	}
	if demo {
		if n := one(`SELECT COUNT(*) FROM demo_users`); n > 0 {
			out.Insights = append(out.Insights, anInsight{"warn", fmt.Sprintf("Ko'rsatkichlarga %d ta demo foydalanuvchining sintetik faolligi kiritilgan; faqat haqiqiy ma'lumot uchun include_demo=0", n)})
		}
	}
	writeJSON(w, 200, out)
}

// ---- admin: xaridlar ro'yxati ----

type adminPurchase struct {
	ID   string `json:"id"`
	User struct {
		ID       string `json:"id"`
		Username string `json:"username"`
		FullName string `json:"full_name"`
	} `json:"user"`
	Video struct {
		ID     string `json:"id"`
		Title  string `json:"title"`
		Author string `json:"author"`
	} `json:"video"`
	PriceUZS  int    `json:"price_uzs"`
	Status    string `json:"status"`
	Provider  string `json:"provider"`
	IsDemo    bool   `json:"is_demo"`
	CreatedAt string `json:"created_at"`
}

const userNameJoin = `LEFT JOIN users u ON u.id=%[1]s LEFT JOIN demo_users du ON du.id=%[1]s`

func (s *Server) adminPurchases(w http.ResponseWriter, r *http.Request) {
	pg := parsePage(r)
	q := `SELECT p.seq, p.id, p.user_id, COALESCE(u.username, du.username, ''), COALESCE(u.full_name, du.full_name, ''),
		p.video_id, COALESCE(v.title,''), COALESCE(au.username,''), p.price_uzs, p.status, p.provider, p.is_demo, p.created_at
		FROM purchases p ` + fmt.Sprintf(userNameJoin, "p.user_id") + `
		LEFT JOIN videos v ON v.id=p.video_id LEFT JOIN users au ON au.id=v.author_id WHERE 1=1`
	args := []any{}
	if !includeDemo(r) {
		q += " AND p.is_demo=0"
	}
	if pg.after > 0 {
		q += " AND p.seq < ?"
		args = append(args, pg.after)
	}
	q += " ORDER BY p.seq DESC LIMIT ?"
	args = append(args, pg.limit+1)
	rows, err := s.db.Query(q, args...)
	if err != nil {
		internalErr(w, err)
		return
	}
	defer rows.Close()
	var items []adminPurchase
	var seqs []int64
	for rows.Next() {
		var x adminPurchase
		var seq int64
		if err := rows.Scan(&seq, &x.ID, &x.User.ID, &x.User.Username, &x.User.FullName, &x.Video.ID, &x.Video.Title, &x.Video.Author,
			&x.PriceUZS, &x.Status, &x.Provider, &x.IsDemo, &x.CreatedAt); err != nil {
			internalErr(w, err)
			return
		}
		items, seqs = append(items, x), append(seqs, seq)
	}
	writeJSON(w, 200, paginate(items, seqs, pg.limit))
}

// ---- admin: faollik lentasi ----

type adminEvent struct {
	ID   int64  `json:"id"`
	Type string `json:"type"`
	User struct {
		ID       string `json:"id"`
		Username string `json:"username"`
		FullName string `json:"full_name"`
	} `json:"user"`
	TargetType string         `json:"target_type"`
	TargetID   string         `json:"target_id"`
	AmountUZS  int            `json:"amount_uzs"`
	Meta       map[string]any `json:"meta"`
	IsDemo     bool           `json:"is_demo"`
	CreatedAt  string         `json:"created_at"`
}

func (s *Server) adminEvents(w http.ResponseWriter, r *http.Request) {
	limit := 50
	if l, err := strconv.Atoi(r.URL.Query().Get("limit")); err == nil {
		limit = min(max(l, 1), 200)
	}
	q := `SELECT e.id, e.type, e.user_id, COALESCE(u.username, du.username, ''), COALESCE(u.full_name, du.full_name, ''),
		e.target_type, e.target_id, e.amount_uzs, e.meta, e.is_demo, e.created_at
		FROM events e ` + fmt.Sprintf(userNameJoin, "e.user_id") + ` WHERE 1=1`
	args := []any{}
	if v := r.URL.Query().Get("type"); v != "" {
		q += " AND e.type=?"
		args = append(args, v)
	}
	if !includeDemo(r) {
		q += " AND e.is_demo=0"
	}
	q += " ORDER BY e.created_at DESC, e.id DESC LIMIT ?"
	args = append(args, limit)
	rows, err := s.db.Query(q, args...)
	if err != nil {
		internalErr(w, err)
		return
	}
	defer rows.Close()
	items := []adminEvent{}
	for rows.Next() {
		var x adminEvent
		var meta string
		if err := rows.Scan(&x.ID, &x.Type, &x.User.ID, &x.User.Username, &x.User.FullName, &x.TargetType, &x.TargetID, &x.AmountUZS, &meta, &x.IsDemo, &x.CreatedAt); err != nil {
			internalErr(w, err)
			return
		}
		x.Meta = map[string]any{}
		_ = json.Unmarshal([]byte(meta), &x.Meta)
		items = append(items, x)
	}
	writeJSON(w, 200, map[string]any{"items": items})
}
