package db

import (
	"database/sql"
	_ "embed"
	"encoding/json"
	"io"
	"os"
	"path/filepath"
	"strings"
)

// Haqiqiy o'qituvchi-metod videolari (2026-12-20). Media fayllar backend/seed-media/ da,
// konteynerda /app/seed-media (SEED_MEDIA_DIR). Ishga tushganda CopySeedMedia ularni
// UPLOAD_DIR/seed/ ga ko'chiradi, video_url esa /uploads/seed/<fayl>.mp4.
//
//go:embed real_videos.json
var realVideosJSON []byte

// RealVideo — real_videos.json dagi bitta yozuv (yuklash skripti ham shu faylni o'qiydi).
type RealVideo struct {
	File        string   `json:"file"`
	Kind        string   `json:"kind"`
	Title       string   `json:"title"`
	Description string   `json:"description"`
	Subject     string   `json:"subject"`
	Category    string   `json:"category"`
	Grade       string   `json:"grade"`
	Tags        []string `json:"tags"`
	DurationSec int      `json:"duration_sec"`
}

// realVideoAuthor — videolarni joylagan seed o'qituvchi.
const realVideoAuthor = "u_dilnoza"

func RealVideos() ([]RealVideo, error) {
	var out []RealVideo
	err := json.Unmarshal(realVideosJSON, &out)
	return out, err
}

func seedRealVideos(tx *sql.Tx, ts func() string) error {
	vids, err := RealVideos()
	if err != nil {
		return err
	}
	for _, v := range vids {
		tags, _ := json.Marshal(v.Tags)
		if _, err := tx.Exec(`INSERT INTO videos (id,author_id,kind,title,description,video_url,poster_url,poster_gradient,duration_sec,subject,grade,tags,chapters,category,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
			NewID("v"), realVideoAuthor, v.Kind, v.Title, v.Description,
			"/uploads/seed/"+v.File+".mp4", "/uploads/seed/"+v.File+".jpg", "linear-gradient(135deg,#3e63dd,#1e2f6b)",
			v.DurationSec, v.Subject, v.Grade, string(tags), "[]", v.Category, ts()); err != nil {
			return err
		}
	}
	return nil
}

// CopySeedMedia srcDir dagi .mp4/.jpg fayllarni uploadDir/seed/ ga ko'chiradi (bor fayllarga tegmaydi).
// srcDir yo'q bo'lsa hech narsa qilmaydi.
func CopySeedMedia(srcDir, uploadDir string) (int, error) {
	entries, err := os.ReadDir(srcDir)
	if os.IsNotExist(err) {
		return 0, nil
	}
	if err != nil {
		return 0, err
	}
	dst := filepath.Join(uploadDir, "seed")
	if err := os.MkdirAll(dst, 0o755); err != nil {
		return 0, err
	}
	n := 0
	for _, e := range entries {
		ext := strings.ToLower(filepath.Ext(e.Name()))
		if e.IsDir() || (ext != ".mp4" && ext != ".jpg") {
			continue
		}
		to := filepath.Join(dst, e.Name())
		if _, err := os.Stat(to); err == nil {
			continue
		}
		if err := copyFile(filepath.Join(srcDir, e.Name()), to); err != nil {
			return n, err
		}
		n++
	}
	return n, nil
}

func copyFile(from, to string) error {
	in, err := os.Open(from)
	if err != nil {
		return err
	}
	defer in.Close()
	tmp := to + ".part"
	out, err := os.Create(tmp)
	if err != nil {
		return err
	}
	if _, err := io.Copy(out, in); err != nil {
		out.Close()
		os.Remove(tmp)
		return err
	}
	if err := out.Close(); err != nil {
		os.Remove(tmp)
		return err
	}
	return os.Rename(tmp, to)
}

// backfillRealCategories: haqiqiy videolar eski (category maydonisiz) API orqali yuklangan bo'lsa,
// kategoriyani nomi bo'yicha to'ldiradi. Faqat bo'sh category'ga tegadi; idempotent.
func backfillRealCategories(d *sql.DB) error {
	vids, err := RealVideos()
	if err != nil {
		return err
	}
	for _, v := range vids {
		if _, err := d.Exec(`UPDATE videos SET category=? WHERE category='' AND title=?`, v.Category, v.Title); err != nil {
			return err
		}
	}
	return nil
}
