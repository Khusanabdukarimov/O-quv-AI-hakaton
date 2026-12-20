package api

import (
	"archive/zip"
	"bytes"
	"encoding/json"
	"mime/multipart"
	"net/http"
	"net/http/httptest"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestChunkText(t *testing.T) {
	para := strings.Repeat("Loyiha usuli o'quvchini izlanishga undaydi. ", 12) // ~530 belgi
	text := "# Kirish\n\n" + para + "\n\n" + para + "\n\n" + para + "\n\nIkkinchi bob\n\n" + para
	cs := chunkText("Kitob", "uz", []textPage{{Text: text}})
	if len(cs) < 3 {
		t.Fatalf("bo'laklar kam: %d", len(cs))
	}
	for _, c := range cs {
		if len(c.Text) > chunkTarget+200 {
			t.Fatalf("bo'lak juda katta: %d", len(c.Text))
		}
		if c.Book != "Kitob" || c.Lang != "uz" {
			t.Fatalf("maydonlar: %+v", c)
		}
	}
	if cs[0].Section != "Kirish" || cs[len(cs)-1].Section != "Ikkinchi bob" {
		t.Fatalf("sarlavhalar: %q … %q", cs[0].Section, cs[len(cs)-1].Section)
	}
	// Sarlavhasiz matn → "Bo'lim N", betlar saqlanadi
	cs = chunkText("K", "uz", []textPage{{Page: "1", Text: para}, {Page: "2", Text: para}, {Page: "3", Text: para}})
	if cs[0].Section != "Bo'lim 1" || cs[0].Page != "1-2" || cs[1].Page != "3" {
		t.Fatalf("bet/bo'lim: %+v", cs)
	}
	// Juda uzun paragraf gaplar bo'yicha bo'linadi
	cs = chunkText("K", "uz", []textPage{{Text: strings.Repeat("Bu gap. ", 1000)}})
	if len(cs) < 5 {
		t.Fatalf("uzun paragraf bo'linmadi: %d", len(cs))
	}
}

func TestExtractDocxEpub(t *testing.T) {
	mk := func(files map[string]string) []byte {
		var b bytes.Buffer
		zw := zip.NewWriter(&b)
		for n, c := range files {
			w, _ := zw.Create(n)
			_, _ = w.Write([]byte(c))
		}
		_ = zw.Close()
		return b.Bytes()
	}
	docx := mk(map[string]string{"word/document.xml": `<w:document><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>Bob nomi</w:t></w:r></w:p><w:p><w:r><w:t>Birinchi paragraf &amp; matn.</w:t></w:r></w:p></w:body></w:document>`})
	pages, err := extractText(t.Context(), "a.docx", docx)
	if err != nil || !strings.Contains(pages[0].Text, "# Bob nomi") || !strings.Contains(pages[0].Text, "Birinchi paragraf & matn.") {
		t.Fatalf("docx: %v %q", err, pages)
	}
	epub := mk(map[string]string{"OEBPS/ch1.xhtml": `<html><body><h1>Bob</h1><p>EPUB matni.</p></body></html>`})
	pages, err = extractText(t.Context(), "a.epub", epub)
	if err != nil || !strings.Contains(pages[0].Text, "# Bob") || !strings.Contains(pages[0].Text, "EPUB matni.") {
		t.Fatalf("epub: %v %q", err, pages)
	}
	if _, err := extractText(t.Context(), "a.exe", []byte("x")); err == nil {
		t.Fatal("noma'lum tur qabul qilinmasligi kerak")
	}
}

func TestKnowledgeUpload(t *testing.T) {
	srv, kdir := knowledgeServer(t, sampleKnowledge)
	t.Setenv("KNOWLEDGE_DIR", kdir)
	ts := httptest.NewServer(srv.Handler())
	defer ts.Close()
	adm := loginAs(t, ts, "admin", "parol123")

	post := func(tok, name, content, title, author string) (*http.Response, uploadResult) {
		var b bytes.Buffer
		mw := multipart.NewWriter(&b)
		_ = mw.WriteField("title", title)
		_ = mw.WriteField("author", author)
		fw, _ := mw.CreateFormFile("file", name)
		_, _ = fw.Write([]byte(content))
		_ = mw.Close()
		req, _ := http.NewRequest("POST", ts.URL+"/api/v1/admin/knowledge/upload", &b)
		req.Header.Set("Content-Type", mw.FormDataContentType())
		if tok != "" {
			req.Header.Set("Authorization", "Bearer "+tok)
		}
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		var out uploadResult
		_ = json.NewDecoder(res.Body).Decode(&out)
		return res, out
	}
	book := "# Zilola usuli\n\nZilola usuli — har bir darsni uchta savol bilan boshlash: nimani bilamiz, nimani bilmoqchimiz, qanday bilamiz.\n\n## Qo'llash\n\nO'qituvchi savollarni doskaga yozadi va o'quvchilar juftlikda javob beradi."
	if res, _ := post(login(t, ts), "k.txt", book, "X", ""); res.StatusCode != 403 {
		t.Fatalf("oddiy foydalanuvchi: %d", res.StatusCode)
	}
	if res, _ := post(adm.Token, "k.exe", "x", "X", ""); res.StatusCode != 400 {
		t.Fatalf("noto'g'ri tur: %d", res.StatusCode)
	}
	res, out := post(adm.Token, "zilola.txt", book, "Zilola metodikasi", "A. Karimov")
	if res.StatusCode != 201 || out.Chunks != 2 || out.Book != "Zilola metodikasi (A. Karimov)" || out.Slug != "zilola-metodikasi" {
		t.Fatalf("upload: %d %+v", res.StatusCode, out)
	}
	if _, err := os.Stat(filepath.Join(kdir, "upload-zilola-metodikasi.jsonl")); err != nil {
		t.Fatal(err)
	}
	found := false
	for _, b := range out.Status.Books {
		found = found || b.Book == out.Book
	}
	if !found || out.Status.TotalChunks != 5 {
		t.Fatalf("holat: %+v", out.Status)
	}
	if hits, _ := srv.searchBooks("Zilola usuli darsni uchta savol", 8); len(hits) == 0 || hits[0].Book != out.Book {
		t.Fatalf("qidiruvda yo'q: %+v", hits)
	}
	// O'chirish: faqat upload-*.jsonl, boshqa fayllarga tegmaydi
	if c := call(t, ts, "DELETE", "/admin/knowledge/upload/..%2Fchunks", adm.Token, nil, nil); c != 400 && c != 404 {
		t.Fatalf("yo'l hujumi: %d", c)
	}
	var st knowledgeStatus
	if c := call(t, ts, "DELETE", "/admin/knowledge/upload/zilola-metodikasi", adm.Token, nil, &st); c != 200 || st.TotalChunks != 3 {
		t.Fatalf("delete: %d %+v", c, st)
	}
	if _, err := os.Stat(filepath.Join(kdir, "chunks.jsonl")); err != nil {
		t.Fatal("chunks.jsonl o'chmasligi kerak")
	}
}
