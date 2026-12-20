package db

import (
	"database/sql"
	"encoding/json"
	"fmt"
	"math/rand"
	"time"
)

// Analitika jadvallari: events (faollik), purchases (xaridlar), demo_users (sintetik, is_demo=1).
const analyticsSchema = `
CREATE TABLE IF NOT EXISTS events (
	id INTEGER PRIMARY KEY AUTOINCREMENT,
	user_id TEXT NOT NULL DEFAULT '',
	type TEXT NOT NULL,
	target_type TEXT NOT NULL DEFAULT '',
	target_id TEXT NOT NULL DEFAULT '',
	amount_uzs INTEGER NOT NULL DEFAULT 0,
	meta TEXT NOT NULL DEFAULT '{}',
	is_demo INTEGER NOT NULL DEFAULT 0,
	created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS events_type_time ON events(type, created_at);
CREATE INDEX IF NOT EXISTS events_user_time ON events(user_id, created_at);
CREATE INDEX IF NOT EXISTS events_time ON events(created_at);
CREATE TABLE IF NOT EXISTS purchases (
	seq INTEGER PRIMARY KEY AUTOINCREMENT,
	id TEXT NOT NULL UNIQUE,
	user_id TEXT NOT NULL,
	video_id TEXT NOT NULL,
	price_uzs INTEGER NOT NULL,
	status TEXT NOT NULL DEFAULT 'paid',
	provider TEXT NOT NULL DEFAULT 'demo',
	is_demo INTEGER NOT NULL DEFAULT 0,
	created_at TEXT NOT NULL,
	UNIQUE(user_id, video_id)
);
CREATE INDEX IF NOT EXISTS purchases_video ON purchases(video_id);
CREATE INDEX IF NOT EXISTS purchases_time ON purchases(created_at);
CREATE TABLE IF NOT EXISTS demo_users (
	id TEXT PRIMARY KEY,
	username TEXT NOT NULL UNIQUE,
	full_name TEXT NOT NULL,
	role TEXT NOT NULL,
	created_at TEXT NOT NULL
);
`

// ensureAnalytics jadvallarni va users.last_seen_at ustunini yaratadi.
func ensureAnalytics(d *sql.DB) error {
	if _, err := d.Exec(analyticsSchema); err != nil {
		return err
	}
	has, err := hasColumn(d, "users", "last_seen_at")
	if err != nil {
		return err
	}
	if !has {
		if _, err := d.Exec(`ALTER TABLE users ADD COLUMN last_seen_at TEXT`); err != nil {
			return fmt.Errorf("users.last_seen_at: %w", err)
		}
	}
	return nil
}

// SeedDemoActivity ~60 kunlik sintetik faollik yaratadi: 120 demo foydalanuvchi (demo_users jadvalida,
// haqiqiy users jadvaliga tushmaydi), ularning events va purchases yozuvlari — barchasi is_demo=1.
// RNG urug'i qat'iy: raqamlar har safar bir xil. Faqat demo ma'lumot hali yo'q bo'lsa ishlaydi.
func SeedDemoActivity(d *sql.DB) error {
	var n int
	if err := d.QueryRow(`SELECT COUNT(*) FROM demo_users`).Scan(&n); err != nil || n > 0 {
		return err
	}
	type vid struct {
		id, kind string
		price    int
	}
	var vids []vid
	rows, err := d.Query(`SELECT id, kind, price_uzs FROM videos ORDER BY seq`)
	if err != nil {
		return err
	}
	for rows.Next() {
		var v vid
		if err := rows.Scan(&v.id, &v.kind, &v.price); err != nil {
			rows.Close()
			return err
		}
		vids = append(vids, v)
	}
	rows.Close()
	var posts, teachers []string
	if rows, err = d.Query(`SELECT id FROM posts ORDER BY seq`); err != nil {
		return err
	}
	for rows.Next() {
		var id string
		_ = rows.Scan(&id)
		posts = append(posts, id)
	}
	rows.Close()
	if rows, err = d.Query(`SELECT username FROM users WHERE role='teacher' ORDER BY seq`); err != nil {
		return err
	}
	for rows.Next() {
		var u string
		_ = rows.Scan(&u)
		teachers = append(teachers, u)
	}
	rows.Close()
	if len(vids) == 0 {
		return nil
	}
	var shorts, longs, paid []vid
	for _, v := range vids {
		if v.kind == "short" {
			shorts = append(shorts, v)
		} else {
			longs = append(longs, v)
		}
		if v.price > 0 {
			paid = append(paid, v)
		}
	}
	if len(shorts) == 0 {
		shorts = vids
	}
	if len(longs) == 0 {
		longs = vids
	}

	tx, err := d.Begin()
	if err != nil {
		return err
	}
	defer tx.Rollback()
	insU, err := tx.Prepare(`INSERT INTO demo_users (id,username,full_name,role,created_at) VALUES (?,?,?,?,?)`)
	if err != nil {
		return err
	}
	insE, err := tx.Prepare(`INSERT INTO events (user_id,type,target_type,target_id,amount_uzs,meta,is_demo,created_at) VALUES (?,?,?,?,?,?,1,?)`)
	if err != nil {
		return err
	}
	insP, err := tx.Prepare(`INSERT OR IGNORE INTO purchases (id,user_id,video_id,price_uzs,status,provider,is_demo,created_at) VALUES (?,?,?,?,'paid','demo',1,?)`)
	if err != nil {
		return err
	}

	rng := rand.New(rand.NewSource(20261220))
	const days, users = 60, 120
	today := time.Now().UTC().Truncate(24 * time.Hour)
	start := today.AddDate(0, 0, -(days - 1))
	at := func(day int) time.Time {
		t := start.AddDate(0, 0, day).Add(time.Duration(7*3600+rng.Intn(15*3600)) * time.Second)
		if n := time.Now().UTC(); t.After(n) {
			t = n.Add(-30 * time.Minute) // kelajakdagi vaqt bo'lmasin (RNG ketma-ketligi o'zgarmaydi)
		}
		return t
	}
	ts := func(t time.Time) string { return t.Format(time.RFC3339) }
	ev := func(uid, typ, tt, tid string, amount int, meta string, t time.Time) error {
		if meta == "" {
			meta = "{}"
		}
		_, err := insE.Exec(uid, typ, tt, tid, amount, meta, ts(t))
		return err
	}
	tools := []string{"lesson_plan", "quiz", "explain"}

	for i := 1; i <= users; i++ {
		role, label := "student", "Demo o'quvchi"
		if rng.Float64() < 0.17 {
			role, label = "teacher", "Demo o'qituvchi"
		}
		// O'sish: ro'yxatdan o'tish oxirgi kunlarga ko'proq to'g'ri keladi (sqrt taqsimot).
		signDay := int(float64(days) * (1 - rng.Float64()*rng.Float64()))
		if signDay >= days {
			signDay = days - 1
		}
		id := fmt.Sprintf("demo_%03d", i)
		created := at(signDay)
		if _, err := insU.Exec(id, fmt.Sprintf("demo_user_%03d", i), fmt.Sprintf("%s %03d", label, i), role, ts(created)); err != nil {
			return err
		}
		if err := ev(id, "register", "", "", 0, "", created); err != nil {
			return err
		}
		engagement := 0.15 + rng.Float64()*0.55 // kunlik faollik ehtimoli
		buyer := rng.Float64() < 0.35
		for day := signDay; day < days; day++ {
			if day > signDay && rng.Float64() > engagement {
				continue
			}
			if err := ev(id, "login", "", "", 0, "", at(day)); err != nil {
				return err
			}
			for k := rng.Intn(5); k > 0; k-- {
				v := shorts[rng.Intn(len(shorts))]
				if err := ev(id, "short_view", "video", v.id, 0, "", at(day)); err != nil {
					return err
				}
			}
			if rng.Float64() < 0.45 {
				v := longs[rng.Intn(len(longs))]
				if err := ev(id, "video_view", "video", v.id, 0, "", at(day)); err != nil {
					return err
				}
			}
			if rng.Float64() < 0.35 {
				v := vids[rng.Intn(len(vids))]
				if err := ev(id, "like", "video", v.id, 0, "", at(day)); err != nil {
					return err
				}
			}
			if rng.Float64() < 0.12 && len(posts) > 0 {
				if err := ev(id, "comment_create", "post", posts[rng.Intn(len(posts))], 0, "", at(day)); err != nil {
					return err
				}
			}
			if rng.Float64() < 0.05 && len(teachers) > 0 {
				if err := ev(id, "follow", "user", teachers[rng.Intn(len(teachers))], 0, "", at(day)); err != nil {
					return err
				}
			}
			aiP := 0.18
			if role == "teacher" {
				aiP = 0.5
				if rng.Float64() < 0.15 {
					if err := ev(id, "post_create", "post", "", 0, "", at(day)); err != nil {
						return err
					}
				}
				if rng.Float64() < 0.03 {
					if err := ev(id, "video_create", "video", "", 0, "", at(day)); err != nil {
						return err
					}
				}
			}
			if rng.Float64() < aiP {
				if rng.Float64() < 0.55 {
					if err := ev(id, "ai_chat", "", "", 0, "", at(day)); err != nil {
						return err
					}
				} else {
					tool := tools[rng.Intn(len(tools))]
					meta, _ := json.Marshal(map[string]string{"tool": tool})
					if err := ev(id, "ai_assist", "tool", tool, 0, string(meta), at(day)); err != nil {
						return err
					}
				}
			}
			if rng.Float64() < aiP*0.08 {
				if err := ev(id, "ai_video", "", "", 0, "", at(day)); err != nil {
					return err
				}
			}
			if buyer && len(paid) > 0 && rng.Float64() < 0.06 {
				v := paid[rng.Intn(len(paid))]
				t := at(day)
				res, err := insP.Exec(fmt.Sprintf("pur_demo_%03d_%s", i, v.id), id, v.id, v.price, ts(t))
				if err != nil {
					return err
				}
				if k, _ := res.RowsAffected(); k == 1 {
					if err := ev(id, "purchase", "video", v.id, v.price, `{"provider":"demo"}`, t); err != nil {
						return err
					}
				}
			}
		}
	}
	return tx.Commit()
}
