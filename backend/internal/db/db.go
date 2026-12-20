// Package db: SQLite ulanishi va sxema.
package db

import (
	"crypto/rand"
	"database/sql"
	"encoding/hex"
	"fmt"
	"os"
	"path/filepath"

	_ "modernc.org/sqlite"
)

const schema = `
CREATE TABLE IF NOT EXISTS users (
	seq INTEGER PRIMARY KEY AUTOINCREMENT,
	id TEXT NOT NULL UNIQUE,
	username TEXT NOT NULL UNIQUE,
	password_hash TEXT NOT NULL,
	full_name TEXT NOT NULL,
	role TEXT NOT NULL DEFAULT 'teacher',
	subject TEXT NOT NULL DEFAULT '',
	grades TEXT NOT NULL DEFAULT '',
	region TEXT NOT NULL DEFAULT '',
	bio TEXT NOT NULL DEFAULT '',
	avatar_color TEXT NOT NULL DEFAULT '#2563EB',
	avatar_url TEXT NOT NULL DEFAULT '',
	created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS follows (
	follower_id TEXT NOT NULL,
	followee_id TEXT NOT NULL,
	created_at TEXT NOT NULL,
	PRIMARY KEY (follower_id, followee_id)
);
CREATE INDEX IF NOT EXISTS follows_followee ON follows(followee_id);
CREATE TABLE IF NOT EXISTS posts (
	seq INTEGER PRIMARY KEY AUTOINCREMENT,
	id TEXT NOT NULL UNIQUE,
	author_id TEXT NOT NULL,
	text TEXT NOT NULL,
	image_url TEXT NOT NULL DEFAULT '',
	subject TEXT NOT NULL DEFAULT '',
	tags TEXT NOT NULL DEFAULT '[]',
	created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS posts_author ON posts(author_id);
CREATE TABLE IF NOT EXISTS videos (
	seq INTEGER PRIMARY KEY AUTOINCREMENT,
	id TEXT NOT NULL UNIQUE,
	author_id TEXT NOT NULL,
	kind TEXT NOT NULL,
	title TEXT NOT NULL,
	description TEXT NOT NULL DEFAULT '',
	video_url TEXT NOT NULL DEFAULT '',
	poster_url TEXT NOT NULL DEFAULT '',
	poster_gradient TEXT NOT NULL DEFAULT '',
	duration_sec INTEGER NOT NULL DEFAULT 0,
	subject TEXT NOT NULL DEFAULT '',
	grade TEXT NOT NULL DEFAULT '',
	tags TEXT NOT NULL DEFAULT '[]',
	chapters TEXT NOT NULL DEFAULT '[]',
	views INTEGER NOT NULL DEFAULT 0,
	created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS videos_author ON videos(author_id);
CREATE INDEX IF NOT EXISTS videos_kind ON videos(kind);
CREATE TABLE IF NOT EXISTS likes (
	target_type TEXT NOT NULL,
	target_id TEXT NOT NULL,
	user_id TEXT NOT NULL,
	created_at TEXT NOT NULL,
	PRIMARY KEY (target_type, target_id, user_id)
);
CREATE TABLE IF NOT EXISTS comments (
	seq INTEGER PRIMARY KEY AUTOINCREMENT,
	id TEXT NOT NULL UNIQUE,
	target_type TEXT NOT NULL,
	target_id TEXT NOT NULL,
	author_id TEXT NOT NULL,
	text TEXT NOT NULL,
	created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS comments_target ON comments(target_type, target_id);
`

// Open bazani ochadi (kerak bo'lsa papka yaratadi) va sxemani qo'llaydi.
func Open(path string) (*sql.DB, error) {
	if dir := filepath.Dir(path); dir != "" {
		if err := os.MkdirAll(dir, 0o755); err != nil {
			return nil, err
		}
	}
	dsn := fmt.Sprintf("file:%s?_pragma=foreign_keys(1)&_pragma=journal_mode(WAL)&_pragma=busy_timeout(5000)", path)
	d, err := sql.Open("sqlite", dsn)
	if err != nil {
		return nil, err
	}
	d.SetMaxOpenConns(1) // SQLite: bitta yozuvchi, "database is locked" bo'lmasligi uchun
	if _, err := d.Exec(schema); err != nil {
		d.Close()
		return nil, fmt.Errorf("sxema: %w", err)
	}
	if err := migrate(d); err != nil {
		d.Close()
		return nil, fmt.Errorf("migratsiya: %w", err)
	}
	if err := ensureAnalytics(d); err != nil { // events.go
		d.Close()
		return nil, fmt.Errorf("analitika: %w", err)
	}
	return d, nil
}

// NewID "p_3f9a1c2b" ko'rinishidagi ID yaratadi.
func NewID(prefix string) string {
	b := make([]byte, 5)
	_, _ = rand.Read(b)
	return prefix + "_" + hex.EncodeToString(b)
}
