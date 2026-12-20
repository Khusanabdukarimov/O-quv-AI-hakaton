// OquvAI backend serveri.
package main

import (
	"context"
	"errors"
	"log"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/api"
	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/auth"
	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

func env(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}

func main() {
	addr := ":" + env("PORT", "8080")
	dbPath := env("DB_PATH", "data/oquvai.db")
	uploadDir := env("UPLOAD_DIR", "uploads")
	secret := os.Getenv("JWT_SECRET")
	if secret == "" {
		secret = "dev-secret-o'zgartiring"
		log.Println("OGOHLANTIRISH: JWT_SECRET o'rnatilmagan, dev kaliti ishlatilmoqda")
	}
	var origins []string
	if v := env("CORS_ORIGINS", "*"); v != "" {
		origins = strings.Split(v, ",")
	}

	d, err := db.Open(dbPath)
	if err != nil {
		log.Fatalf("baza: %v", err)
	}
	defer d.Close()
	if seeded, err := db.SeedIfEmpty(d, api.ExtractTags); err != nil {
		log.Fatalf("seed: %v", err)
	} else if seeded {
		log.Println("namunaviy ma'lumotlar qo'shildi (parol: parol123)")
	}
	if n, err := db.CopySeedMedia(env("SEED_MEDIA_DIR", "seed-media"), uploadDir); err != nil {
		log.Printf("seed media ko'chirilmadi: %v", err)
	} else if n > 0 {
		log.Printf("seed media: %d ta fayl %s/seed ga ko'chirildi", n, uploadDir)
	}
	if err := db.EnsureAdmin(d, os.Getenv("ADMIN_PASSWORD")); err != nil {
		log.Fatalf("admin: %v", err)
	}

	srv := api.New(d, auth.NewSigner(secret, 30*24*time.Hour), api.Config{UploadDir: uploadDir, CORSOrigins: origins})
	if n, err := srv.LoadKnowledge(api.KnowledgeDir()); err != nil {
		log.Printf("bilim bazasi o'qilmadi: %v", err)
	} else {
		log.Printf("bilim bazasi: %d ta bo'lak (%s)", n, api.KnowledgeDir())
	}

	hs := &http.Server{Addr: addr, Handler: srv.Handler(), ReadHeaderTimeout: 10 * time.Second}

	go func() {
		log.Printf("OquvAI API %s da ishlamoqda", addr)
		if err := hs.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			log.Fatal(err)
		}
	}()
	stop := make(chan os.Signal, 1)
	signal.Notify(stop, os.Interrupt, syscall.SIGTERM)
	<-stop
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	_ = hs.Shutdown(ctx)
}
