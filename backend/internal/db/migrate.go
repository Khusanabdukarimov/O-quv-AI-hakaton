package db

import (
	"database/sql"
	"fmt"
	"time"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/auth"
)

// migrate eski bazaga yangi ustunlarni qo'shadi (CREATE TABLE IF NOT EXISTS ustun qo'shmaydi).
func migrate(d *sql.DB) error {
	add := []struct{ table, col, def string }{
		{"users", "email", "TEXT"},
		{"users", "google_sub", "TEXT"},
		{"users", "blocked", "INTEGER NOT NULL DEFAULT 0"},
		{"users", "password_set", "INTEGER NOT NULL DEFAULT 1"},
		{"videos", "price_uzs", "INTEGER NOT NULL DEFAULT 0"},
		{"videos", "category", "TEXT NOT NULL DEFAULT ''"},
	}
	for _, a := range add {
		has, err := hasColumn(d, a.table, a.col)
		if err != nil {
			return err
		}
		if !has {
			if _, err := d.Exec(fmt.Sprintf("ALTER TABLE %s ADD COLUMN %s %s", a.table, a.col, a.def)); err != nil {
				return fmt.Errorf("%s.%s: %w", a.table, a.col, err)
			}
		}
	}
	for _, q := range []string{
		`CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users(email) WHERE email IS NOT NULL`,
		`CREATE UNIQUE INDEX IF NOT EXISTS users_google_sub ON users(google_sub) WHERE google_sub IS NOT NULL`,
	} {
		if _, err := d.Exec(q); err != nil {
			return err
		}
	}
	return backfillRealCategories(d) // seed_real.go
}

func hasColumn(d *sql.DB, table, col string) (bool, error) {
	rows, err := d.Query("PRAGMA table_info(" + table + ")")
	if err != nil {
		return false, err
	}
	defer rows.Close()
	for rows.Next() {
		var cid, notnull, pk int
		var name, typ string
		var dflt sql.NullString
		if err := rows.Scan(&cid, &name, &typ, &notnull, &dflt, &pk); err != nil {
			return false, err
		}
		if name == col {
			return true, nil
		}
	}
	return false, rows.Err()
}

// seedExtras: demo admin va pullik videolar (faqat bo'sh bazaga seed paytida).
func seedExtras(tx *sql.Tx, hash, createdAt string) error {
	if _, err := tx.Exec(`INSERT INTO users (id,username,password_hash,full_name,role,subject,region,bio,avatar_color,email,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
		"u_admin", "admin", hash, "Platforma admini", "admin", "", "Toshkent", "OquvAI platformasi administratori.", "#1d1d1f", "admin@oquvai.uz", createdAt); err != nil {
		return err
	}
	for title, price := range map[string]int{
		"Tenglamalar: 7-sinf uchun to'liq dars":              25000,
		"Olimpiadaga tayyorlov: mexanika":                    45000,
		"Boshlang'ich sinfda ingliz tili: o'yinlar to'plami": 30000,
	} {
		if _, err := tx.Exec(`UPDATE videos SET price_uzs=? WHERE title=?`, price, title); err != nil {
			return err
		}
	}
	return nil
}

// EnsureAdmin: har ishga tushganda `admin` foydalanuvchisi borligini va roli admin ekanini ta'minlaydi.
// password bo'sh bo'lmasa (ADMIN_PASSWORD) — parol har safar shunga o'rnatiladi; bo'sh bo'lsa faqat yo'q bo'lganda parol123 bilan yaratiladi.
func EnsureAdmin(d *sql.DB, password string) error {
	var exists bool
	if err := d.QueryRow(`SELECT EXISTS(SELECT 1 FROM users WHERE username='admin')`).Scan(&exists); err != nil {
		return err
	}
	if !exists || password != "" {
		pw := password
		if pw == "" {
			pw = "parol123"
		}
		hash, err := auth.HashPassword(pw)
		if err != nil {
			return err
		}
		if !exists {
			_, err = d.Exec(`INSERT INTO users (id,username,password_hash,full_name,role,region,bio,avatar_color,email,created_at) VALUES ('u_admin','admin',?,'Platforma admini','admin','Toshkent','OquvAI platformasi administratori.','#1d1d1f',?,?)`,
				hash, adminEmailIfFree(d), time.Now().UTC().Format(time.RFC3339))
			return err
		}
		if _, err := d.Exec(`UPDATE users SET password_hash=?, password_set=1 WHERE username='admin'`, hash); err != nil {
			return err
		}
	}
	_, err := d.Exec(`UPDATE users SET role='admin', blocked=0 WHERE username='admin'`)
	return err
}

func adminEmailIfFree(d *sql.DB) any {
	var taken bool
	_ = d.QueryRow(`SELECT EXISTS(SELECT 1 FROM users WHERE email='admin@oquvai.uz')`).Scan(&taken)
	if taken {
		return nil
	}
	return "admin@oquvai.uz"
}
