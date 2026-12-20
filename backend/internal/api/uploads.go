package api

import (
	"errors"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

var allowedExt = map[string]bool{
	".jpg": true, ".jpeg": true, ".png": true, ".webp": true, ".gif": true,
	".mp4": true, ".webm": true, ".mov": true,
}

func (s *Server) upload(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, s.cfg.MaxUpload)
	f, hdr, err := r.FormFile("file")
	if err != nil {
		var mbe *http.MaxBytesError
		if errors.As(err, &mbe) {
			writeErr(w, 422, "validation", "Fayl hajmi juda katta")
			return
		}
		writeErr(w, 400, "bad_request", "multipart/form-data, 'file' maydoni kerak")
		return
	}
	defer f.Close()
	ext := strings.ToLower(filepath.Ext(hdr.Filename))
	if !allowedExt[ext] {
		writeErr(w, 422, "validation", "Ruxsat etilgan turlar: jpg, png, webp, gif, mp4, webm, mov")
		return
	}
	if err := os.MkdirAll(s.cfg.UploadDir, 0o755); err != nil {
		internalErr(w, err)
		return
	}
	name := db.NewID("f") + db.NewID("")[1:] + ext
	dst, err := os.Create(filepath.Join(s.cfg.UploadDir, name))
	if err != nil {
		internalErr(w, err)
		return
	}
	if _, err := io.Copy(dst, f); err != nil {
		dst.Close()
		os.Remove(dst.Name())
		internalErr(w, err)
		return
	}
	if err := dst.Close(); err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 201, map[string]string{"url": "/uploads/" + name})
}
