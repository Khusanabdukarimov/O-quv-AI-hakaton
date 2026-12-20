package api

import (
	"archive/zip"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"html"
	"io"
	"log"
	"net/http"
	"os"
	"os/exec"
	"path"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"
	"unicode"
	"unicode/utf8"
)

// ---- Admin: yangi kitob yuklash (pdf/txt/md/docx/epub → bo'laklar → KNOWLEDGE_DIR/upload-<slug>.jsonl) ----

const (
	uploadMaxBytes   = 50 << 20
	uploadFilePrefix = "upload-"
	chunkTarget      = 1200
)

var uploadSlugRe = regexp.MustCompile(`^[a-z0-9][a-z0-9-]{0,80}$`)

type uploadResult struct {
	Book   string          `json:"book"`
	Slug   string          `json:"slug"`
	Chunks int             `json:"chunks"`
	Status knowledgeStatus `json:"status"`
}

// slugify — kitob nomidan fayl nomi uchun xavfsiz qism (lotin harflar, raqamlar, "-").
func slugify(s string) string {
	repl := strings.NewReplacer("ʻ", "", "ʼ", "", "'", "", "`", "", "‘", "", "’", "", "o‘", "o", "g‘", "g")
	s = strings.ToLower(repl.Replace(canonLatin(s)))
	var b strings.Builder
	dash := false
	for _, r := range s {
		if r < 128 && (unicode.IsLetter(r) || unicode.IsDigit(r)) {
			b.WriteRune(r)
			dash = false
		} else if !dash && b.Len() > 0 {
			b.WriteByte('-')
			dash = true
		}
	}
	out := strings.Trim(b.String(), "-")
	if len(out) > 60 {
		out = strings.Trim(out[:60], "-")
	}
	if out == "" {
		out = fmt.Sprintf("kitob-%d", time.Now().Unix())
	}
	return out
}

// textPage — bir betning matni (page "" — bet raqami noma'lum).
type textPage struct {
	Page string
	Text string
}

var xmlTagRe = regexp.MustCompile(`(?s)<[^>]*>`)
var blockTagRe = regexp.MustCompile(`(?i)</(p|div|h[1-6]|li|tr|br|w:p)\s*>|<br\s*/?>|<w:br\s*/?>`)
var headTagRe = regexp.MustCompile(`(?is)<h[1-6][^>]*>(.*?)</h[1-6]>`)

// stripXML — XML/XHTML dan matn: blok teglari yangi qatorga, sarlavhalar "# " bilan belgilanadi.
func stripXML(s string) string {
	s = regexp.MustCompile(`(?is)<(script|style|head)[^>]*>.*?</(script|style|head)>`).ReplaceAllString(s, "")
	s = headTagRe.ReplaceAllStringFunc(s, func(m string) string {
		inner := headTagRe.FindStringSubmatch(m)[1]
		return "\n\n# " + strings.TrimSpace(xmlTagRe.ReplaceAllString(inner, " ")) + "\n\n"
	})
	s = blockTagRe.ReplaceAllString(s, "\n\n")
	s = xmlTagRe.ReplaceAllString(s, "")
	return html.UnescapeString(s)
}

func readZipFile(f *zip.File) (string, error) {
	rc, err := f.Open()
	if err != nil {
		return "", err
	}
	defer rc.Close()
	b, err := io.ReadAll(io.LimitReader(rc, 200<<20))
	return string(b), err
}

// extractText — fayl turiga qarab matnni betlar bo'yicha qaytaradi.
func extractText(ctx context.Context, name string, data []byte) ([]textPage, error) {
	switch strings.ToLower(filepath.Ext(name)) {
	case ".txt", ".md", ".markdown":
		if !utf8.Valid(data) {
			return nil, errors.New("Matn UTF-8 kodlashda emas")
		}
		return []textPage{{Text: string(data)}}, nil
	case ".pdf":
		bin, err := exec.LookPath("pdftotext")
		if err != nil {
			return nil, errors.New("PDF o'qish uchun serverda pdftotext yo'q")
		}
		tmp, err := os.CreateTemp("", "kitob-*.pdf")
		if err != nil {
			return nil, err
		}
		defer os.Remove(tmp.Name())
		if _, err := tmp.Write(data); err != nil {
			tmp.Close()
			return nil, err
		}
		tmp.Close()
		ctx, cancel := context.WithTimeout(ctx, 2*time.Minute)
		defer cancel()
		out, err := exec.CommandContext(ctx, bin, "-enc", "UTF-8", tmp.Name(), "-").Output()
		if err != nil {
			return nil, errors.New("PDF dan matn olinmadi")
		}
		var pages []textPage
		for i, p := range strings.Split(string(out), "\f") {
			if strings.TrimSpace(p) != "" {
				pages = append(pages, textPage{Page: fmt.Sprint(i + 1), Text: p})
			}
		}
		return pages, nil
	case ".docx":
		zr, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
		if err != nil {
			return nil, errors.New("DOCX fayl buzilgan")
		}
		for _, f := range zr.File {
			if f.Name == "word/document.xml" {
				x, err := readZipFile(f)
				if err != nil {
					return nil, err
				}
				// Word sarlavha uslublari (Heading1, Title) → "# "
				x = regexp.MustCompile(`(?s)<w:p[ >].*?</w:p>`).ReplaceAllStringFunc(x, func(p string) string {
					if regexp.MustCompile(`<w:pStyle w:val="(Heading\d|Title|Sarlavha\d?)"`).MatchString(p) {
						return "\n\n# " + strings.TrimSpace(xmlTagRe.ReplaceAllString(p, "")) + "\n\n"
					}
					return p
				})
				return []textPage{{Text: stripXML(x)}}, nil
			}
		}
		return nil, errors.New("DOCX ichida matn topilmadi")
	case ".epub":
		zr, err := zip.NewReader(bytes.NewReader(data), int64(len(data)))
		if err != nil {
			return nil, errors.New("EPUB fayl buzilgan")
		}
		var files []*zip.File
		for _, f := range zr.File {
			ext := strings.ToLower(path.Ext(f.Name))
			if ext == ".xhtml" || ext == ".html" || ext == ".htm" {
				files = append(files, f)
			}
		}
		sort.Slice(files, func(i, j int) bool { return files[i].Name < files[j].Name })
		var b strings.Builder
		for _, f := range files {
			x, err := readZipFile(f)
			if err != nil {
				return nil, err
			}
			b.WriteString(stripXML(x))
			b.WriteString("\n\n")
		}
		return []textPage{{Text: b.String()}}, nil
	}
	return nil, errors.New("Faqat .pdf, .txt, .md, .docx, .epub fayllar qabul qilinadi")
}

// isHeading — qisqa, nuqta bilan tugamaydigan alohida qator (yoki "# ..." markdown sarlavha).
func isHeading(p string) (string, bool) {
	if strings.HasPrefix(p, "#") {
		h := strings.TrimSpace(strings.TrimLeft(p, "#"))
		return h, h != "" && !strings.Contains(h, "\n")
	}
	if strings.Contains(p, "\n") || utf8.RuneCountInString(p) > 80 || utf8.RuneCountInString(p) < 3 {
		return "", false
	}
	last, _ := utf8.DecodeLastRuneInString(p)
	if strings.ContainsRune(".,;:!?…»\")", last) {
		return "", false
	}
	return p, true
}

var spaceRe = regexp.MustCompile(`[ \t\r]+`)
var paraSplitRe = regexp.MustCompile(`\n\s*\n`)

// chunkText — matnni ~1 200 belgili bo'laklarga paragraf chegarasida bo'ladi.
// section = eng yaqin sarlavha yoki "Bo'lim N", page = bet(lar) ("3" yoki "3-4").
func chunkText(book, lang string, pages []textPage) []bookChunk {
	var out []bookChunk
	var buf []string
	size := 0
	head := ""
	firstPage, lastPage := "", ""
	flush := func() {
		if size == 0 {
			return
		}
		sec := head
		if sec == "" {
			sec = fmt.Sprintf("Bo'lim %d", len(out)+1)
		}
		pg := firstPage
		if lastPage != "" && lastPage != firstPage {
			pg = firstPage + "-" + lastPage
		}
		out = append(out, bookChunk{Book: book, Section: sec, Page: pg, Text: strings.Join(buf, "\n\n"), Lang: lang})
		buf, size, firstPage, lastPage = nil, 0, "", ""
	}
	add := func(p, page string) {
		if size > 0 && size+len(p) > chunkTarget {
			flush()
		}
		if size == 0 {
			firstPage = page
		}
		lastPage = page
		buf = append(buf, p)
		size += len(p) + 2
	}
	for _, pg := range pages {
		text := strings.ReplaceAll(pg.Text, "\r\n", "\n")
		for _, raw := range paraSplitRe.Split(text, -1) {
			lines := strings.Split(raw, "\n")
			for i := range lines {
				lines[i] = strings.TrimSpace(spaceRe.ReplaceAllString(lines[i], " "))
			}
			p := strings.TrimSpace(strings.Join(lines, "\n"))
			if p == "" {
				continue
			}
			if h, ok := isHeading(p); ok {
				flush()
				head = h
				continue
			}
			// Bir paragraf juda uzun bo'lsa (masalan, PDF qatorlari) — gaplar bo'yicha bo'linadi.
			p = strings.ReplaceAll(p, "\n", " ")
			for len(p) > chunkTarget*3/2 {
				cut := strings.LastIndexAny(p[:chunkTarget], ".!?")
				if cut < chunkTarget/3 {
					cut = strings.LastIndex(p[:chunkTarget], " ")
				}
				if cut <= 0 {
					cut = chunkTarget
				}
				add(strings.TrimSpace(p[:cut+1]), pg.Page)
				p = strings.TrimSpace(p[cut+1:])
			}
			if p != "" {
				add(p, pg.Page)
			}
		}
	}
	flush()
	return out
}

// guessLang — kirill harflari ko'p bo'lsa "uz-cyrl"/"ru-cyrl", aks holda "uz-latn".
func guessLang(pages []textPage) (string, string) {
	cyr, lat := 0, 0
	sample := ""
	for _, p := range pages {
		sample += p.Text
		if len(sample) > 20000 {
			break
		}
	}
	for _, r := range sample {
		if unicode.Is(unicode.Cyrillic, r) {
			cyr++
		} else if r < 128 && unicode.IsLetter(r) {
			lat++
		}
	}
	if cyr > lat {
		if strings.ContainsAny(sample, "ўқғҳЎҚҒҲ") {
			return "uz", "cyrl"
		}
		return "ru", "cyrl"
	}
	return "uz", "latn"
}

// POST /admin/knowledge/upload — multipart: file, title, author. Javob: {book, slug, chunks, status}.
func (s *Server) adminKnowledgeUpload(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, uploadMaxBytes+1<<20)
	if err := r.ParseMultipartForm(32 << 20); err != nil {
		writeErr(w, 413, "too_large", "Fayl 50 MB dan katta yoki noto'g'ri yuborilgan")
		return
	}
	defer r.MultipartForm.RemoveAll()
	f, fh, err := r.FormFile("file")
	if err != nil {
		writeErr(w, 400, "bad_request", "Fayl tanlanmagan")
		return
	}
	defer f.Close()
	if fh.Size > uploadMaxBytes {
		writeErr(w, 413, "too_large", "Fayl 50 MB dan katta")
		return
	}
	data, err := io.ReadAll(f)
	if err != nil {
		internalErr(w, err)
		return
	}
	title := strings.TrimSpace(r.FormValue("title"))
	if title == "" {
		title = strings.TrimSuffix(filepath.Base(fh.Filename), filepath.Ext(fh.Filename))
	}
	author := strings.TrimSpace(r.FormValue("author"))
	book := title
	if author != "" {
		book = title + " (" + author + ")"
	}
	pages, err := extractText(r.Context(), fh.Filename, data)
	if err != nil {
		writeErr(w, 400, "bad_file", err.Error())
		return
	}
	lang, script := guessLang(pages)
	chunks := chunkText(book, lang, pages)
	for i := range chunks {
		chunks[i].Script = script
	}
	if len(chunks) == 0 {
		writeErr(w, 400, "empty", "Fayldan matn topilmadi (skaner PDF bo'lsa, tools/ingest.py bilan OCR qiling)")
		return
	}
	dir := KnowledgeDir()
	if err := os.MkdirAll(dir, 0o755); err != nil {
		internalErr(w, err)
		return
	}
	slug := slugify(title)
	var b bytes.Buffer
	enc := json.NewEncoder(&b)
	enc.SetEscapeHTML(false)
	for _, c := range chunks {
		if err := enc.Encode(c); err != nil {
			internalErr(w, err)
			return
		}
	}
	dst := filepath.Join(dir, uploadFilePrefix+slug+".jsonl")
	tmp := dst + ".tmp"
	if err := os.WriteFile(tmp, b.Bytes(), 0o644); err != nil {
		internalErr(w, err)
		return
	}
	if err := os.Rename(tmp, dst); err != nil {
		os.Remove(tmp)
		internalErr(w, err)
		return
	}
	if _, err := s.LoadKnowledge(dir); err != nil {
		internalErr(w, err)
		return
	}
	log.Printf("knowledge: kitob yuklandi %q, %d bo'lak (admin %s)", book, len(chunks), viewerID(r))
	st, err := s.knowledgeStatus()
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 201, uploadResult{Book: book, Slug: slug, Chunks: len(chunks), Status: st})
}

// DELETE /admin/knowledge/upload/{slug} — faqat yuklash orqali yaratilgan upload-<slug>.jsonl ni o'chiradi.
func (s *Server) adminKnowledgeUploadDelete(w http.ResponseWriter, r *http.Request) {
	slug := r.PathValue("slug")
	if !uploadSlugRe.MatchString(slug) {
		writeErr(w, 400, "bad_request", "Noto'g'ri nom")
		return
	}
	dir := KnowledgeDir()
	p := filepath.Join(dir, uploadFilePrefix+slug+".jsonl")
	if err := os.Remove(p); err != nil {
		if errors.Is(err, os.ErrNotExist) {
			writeErr(w, 404, "not_found", "Bunday yuklangan kitob yo'q")
			return
		}
		internalErr(w, err)
		return
	}
	if _, err := s.LoadKnowledge(dir); err != nil {
		internalErr(w, err)
		return
	}
	st, err := s.knowledgeStatus()
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, st)
}
