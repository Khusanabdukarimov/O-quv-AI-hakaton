package api

import (
	"log"
	"net/http"
	"sort"
	"strings"
)

// ---- Admin: kitoblar bazasi holati va qayta yuklash (serverni qayta ishga tushirmasdan) ----

func (s *Server) routesKnowledge(m *http.ServeMux, p string) {
	m.HandleFunc("GET "+p+"/admin/knowledge", s.requireAdmin(s.adminKnowledge))
	m.HandleFunc("POST "+p+"/admin/knowledge/reload", s.requireAdmin(s.adminKnowledgeReload))
	m.HandleFunc("POST "+p+"/admin/knowledge/upload", s.requireAdmin(s.adminKnowledgeUpload))
	m.HandleFunc("DELETE "+p+"/admin/knowledge/upload/{slug}", s.requireAdmin(s.adminKnowledgeUploadDelete))
}

type knowledgeBook struct {
	Book   string `json:"book"`
	Chunks int    `json:"chunks"`
	Pages  int    `json:"pages"`
	Lang   string `json:"lang"`
}

type knowledgeStatus struct {
	Books       []knowledgeBook `json:"books"`
	TotalChunks int             `json:"total_chunks"`
	LoadedAt    string          `json:"loaded_at"`
}

func (s *Server) knowledgeStatus() (knowledgeStatus, error) {
	st := knowledgeStatus{Books: []knowledgeBook{}}
	if err := s.ensureAITables(); err != nil {
		return st, err
	}
	_ = s.db.QueryRow(`SELECT v FROM knowledge_meta WHERE k='loaded_at'`).Scan(&st.LoadedAt)
	rows, err := s.db.Query(`SELECT book, page, lang FROM book_chunks`)
	if err != nil {
		return st, err
	}
	defer rows.Close()
	type agg struct {
		chunks int
		pages  map[string]bool
		langs  map[string]int
	}
	by := map[string]*agg{}
	for rows.Next() {
		var book, page, lang string
		if err := rows.Scan(&book, &page, &lang); err != nil {
			return st, err
		}
		a := by[book]
		if a == nil {
			a = &agg{pages: map[string]bool{}, langs: map[string]int{}}
			by[book] = a
		}
		a.chunks++
		for _, pg := range strings.Split(page, "-") { // "12-13" — ikki bet
			if pg = strings.TrimSpace(pg); pg != "" {
				a.pages[pg] = true
			}
		}
		if lang != "" {
			a.langs[lang]++
		}
		st.TotalChunks++
	}
	if err := rows.Err(); err != nil {
		return st, err
	}
	for book, a := range by {
		lang, n := "", 0
		for l, c := range a.langs {
			if c > n || (c == n && l < lang) {
				lang, n = l, c
			}
		}
		st.Books = append(st.Books, knowledgeBook{Book: book, Chunks: a.chunks, Pages: len(a.pages), Lang: lang})
	}
	sort.Slice(st.Books, func(i, j int) bool { return st.Books[i].Book < st.Books[j].Book })
	return st, nil
}

// GET /admin/knowledge — {books:[{book, chunks, pages, lang}], total_chunks, loaded_at}
func (s *Server) adminKnowledge(w http.ResponseWriter, r *http.Request) {
	st, err := s.knowledgeStatus()
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, st)
}

// POST /admin/knowledge/reload — KNOWLEDGE_DIR/chunks.jsonl ni qayta o'qiydi va yangi holatni qaytaradi.
func (s *Server) adminKnowledgeReload(w http.ResponseWriter, r *http.Request) {
	n, err := s.LoadKnowledge(KnowledgeDir())
	if err != nil {
		internalErr(w, err)
		return
	}
	log.Printf("knowledge: qayta yuklandi, %d bo'lak (admin %s)", n, viewerID(r))
	st, err := s.knowledgeStatus()
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, st)
}
