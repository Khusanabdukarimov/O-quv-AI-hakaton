// Xabarlar: 1:1 suhbatlar va real vaqt oqimi (SSE). Kontrakt: docs/api.md "Xabarlar".
package api

import (
	"database/sql"
	"encoding/json"
	"errors"
	"fmt"
	"net/http"
	"strings"
	"sync"
	"time"
	"unicode/utf8"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/db"
)

const dmSchema = `
CREATE TABLE IF NOT EXISTS conversations (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  a_id TEXT NOT NULL,
  b_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  last_message_at TEXT NOT NULL DEFAULT '',
  UNIQUE(a_id, b_id),
  CHECK (a_id < b_id)
);
CREATE INDEX IF NOT EXISTS conversations_a ON conversations(a_id);
CREATE INDEX IF NOT EXISTS conversations_b ON conversations(b_id);
CREATE TABLE IF NOT EXISTS messages (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  id TEXT NOT NULL UNIQUE,
  conversation_id TEXT NOT NULL,
  sender_id TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TEXT NOT NULL,
  read_at TEXT NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS messages_conv ON messages(conversation_id, seq);
`

// ---- hub: userID -> ochiq oqimlar ----

type chatHub struct {
	mu   sync.Mutex
	subs map[string]map[chan []byte]struct{}
}

func (h *chatHub) sub(uid string) chan []byte {
	ch := make(chan []byte, 64)
	h.mu.Lock()
	if h.subs[uid] == nil {
		h.subs[uid] = map[chan []byte]struct{}{}
	}
	h.subs[uid][ch] = struct{}{}
	h.mu.Unlock()
	return ch
}

func (h *chatHub) unsub(uid string, ch chan []byte) {
	h.mu.Lock()
	delete(h.subs[uid], ch)
	if len(h.subs[uid]) == 0 {
		delete(h.subs, uid)
	}
	h.mu.Unlock()
}

// publish SSE hodisasini foydalanuvchilarning barcha oqimlariga yuboradi (bloklamaydi).
func (h *chatHub) publish(event string, data any, uids ...string) {
	b, err := json.Marshal(data)
	if err != nil {
		return
	}
	frame := []byte(fmt.Sprintf("event: %s\ndata: %s\n\n", event, b))
	h.mu.Lock()
	defer h.mu.Unlock()
	for _, uid := range uids {
		for ch := range h.subs[uid] {
			select {
			case ch <- frame:
			default: // sekin mijoz: tashlab yuboriladi, u qayta ulanganda ro'yxatni yangilaydi
			}
		}
	}
}

var (
	hubs       sync.Map // *Server -> *chatHub
	chatInitMu sync.Mutex
	chatInited = map[*sql.DB]bool{}
)

func (s *Server) hub() *chatHub {
	if h, ok := hubs.Load(s); ok {
		return h.(*chatHub)
	}
	h, _ := hubs.LoadOrStore(s, &chatHub{subs: map[string]map[chan []byte]struct{}{}})
	return h.(*chatHub)
}

func (s *Server) ensureChat() error {
	chatInitMu.Lock()
	defer chatInitMu.Unlock()
	if chatInited[s.db] {
		return nil
	}
	if _, err := s.db.Exec(dmSchema); err != nil {
		return err
	}
	chatInited[s.db] = true
	return nil
}

// routesChat: server.go Handler() ichidan chaqiriladi.
func (s *Server) routesChat(m *http.ServeMux, p string) {
	if err := s.ensureChat(); err != nil {
		panic("xabarlar sxemasi: " + err.Error())
	}
	s.hub()
	m.HandleFunc("POST "+p+"/conversations", s.requireAuth(s.openConversation))
	m.HandleFunc("GET "+p+"/conversations", s.requireAuth(s.listConversations))
	m.HandleFunc("GET "+p+"/conversations/{id}/messages", s.requireAuth(s.listMessages))
	m.HandleFunc("POST "+p+"/conversations/{id}/messages", s.requireAuth(s.sendMessage))
	m.HandleFunc("POST "+p+"/conversations/{id}/read", s.requireAuth(s.readConversation))
	m.HandleFunc("POST "+p+"/conversations/{id}/typing", s.requireAuth(s.typing))
	m.HandleFunc("GET "+p+"/messages/unread", s.requireAuth(s.unreadTotal))
	m.HandleFunc("GET "+p+"/stream", s.stream)
}

// ---- turlar ----

type Message struct {
	ID             string  `json:"id"`
	ClientID       string  `json:"client_id,omitempty"`
	ConversationID string  `json:"conversation_id"`
	SenderID       string  `json:"sender_id"`
	Text           string  `json:"text"`
	CreatedAt      string  `json:"created_at"`
	ReadAt         *string `json:"read_at"`
}

type Conversation struct {
	ID            string    `json:"id"`
	Peer          UserBrief `json:"peer"`
	LastMessage   *Message  `json:"last_message"`
	UnreadCount   int       `json:"unread_count"`
	LastMessageAt string    `json:"last_message_at"`
	CreatedAt     string    `json:"created_at"`
}

const msgCols = `seq,id,conversation_id,sender_id,text,created_at,read_at`

func scanMessage(sc interface{ Scan(...any) error }) (Message, int64, error) {
	var m Message
	var seq int64
	var read string
	err := sc.Scan(&seq, &m.ID, &m.ConversationID, &m.SenderID, &m.Text, &m.CreatedAt, &read)
	if read != "" {
		m.ReadAt = &read
	}
	return m, seq, err
}

func (s *Server) brief(id string) (UserBrief, error) {
	var b UserBrief
	err := s.db.QueryRow(`SELECT `+briefCols+` FROM users u WHERE u.id=?`, id).Scan(b.dest()...)
	return b, err
}

// participants suhbat a'zolarini qaytaradi; me a'zo bo'lmasa ok=false.
func (s *Server) participants(w http.ResponseWriter, convID, me string) (a, b string, ok bool) {
	err := s.db.QueryRow(`SELECT a_id,b_id FROM conversations WHERE id=?`, convID).Scan(&a, &b)
	if errors.Is(err, sql.ErrNoRows) {
		writeErr(w, 404, "not_found", "Suhbat topilmadi")
		return "", "", false
	}
	if err != nil {
		internalErr(w, err)
		return "", "", false
	}
	if me != a && me != b {
		writeErr(w, 403, "forbidden", "Bu suhbat sizniki emas")
		return "", "", false
	}
	return a, b, true
}

func peerOf(a, b, me string) string {
	if a == me {
		return b
	}
	return a
}

func (s *Server) conversation(id, me string) (Conversation, error) {
	var c Conversation
	var a, b string
	if err := s.db.QueryRow(`SELECT id,a_id,b_id,created_at,last_message_at FROM conversations WHERE id=?`, id).
		Scan(&c.ID, &a, &b, &c.CreatedAt, &c.LastMessageAt); err != nil {
		return c, err
	}
	return c, s.fillConversation(&c, peerOf(a, b, me), me)
}

func (s *Server) fillConversation(c *Conversation, peerID, me string) error {
	var err error
	if c.Peer, err = s.brief(peerID); err != nil {
		return err
	}
	m, _, err := scanMessage(s.db.QueryRow(`SELECT `+msgCols+` FROM messages WHERE conversation_id=? ORDER BY seq DESC LIMIT 1`, c.ID))
	if err == nil {
		c.LastMessage = &m
	} else if !errors.Is(err, sql.ErrNoRows) {
		return err
	}
	return s.db.QueryRow(`SELECT COUNT(*) FROM messages WHERE conversation_id=? AND sender_id<>? AND read_at=''`, c.ID, me).Scan(&c.UnreadCount)
}

// ---- handlerlar ----

func (s *Server) openConversation(w http.ResponseWriter, r *http.Request) {
	me := viewerID(r)
	var in struct {
		Username string `json:"username"`
	}
	if !decode(w, r, &in) {
		return
	}
	var peer string
	var blocked bool
	err := s.db.QueryRow(`SELECT id,blocked FROM users WHERE username=?`, strings.TrimPrefix(strings.TrimSpace(in.Username), "@")).Scan(&peer, &blocked)
	if errors.Is(err, sql.ErrNoRows) {
		writeErr(w, 404, "not_found", "Foydalanuvchi topilmadi")
		return
	}
	if err != nil {
		internalErr(w, err)
		return
	}
	if peer == me {
		writeErr(w, 422, "validation", "O'zingizga xabar yozib bo'lmaydi")
		return
	}
	if blocked {
		writeErr(w, 403, "blocked", "Bu foydalanuvchi bloklangan")
		return
	}
	a, b := me, peer
	if b < a {
		a, b = b, a
	}
	id := db.NewID("cv")
	if _, err := s.db.Exec(`INSERT OR IGNORE INTO conversations(id,a_id,b_id,created_at) VALUES(?,?,?,?)`, id, a, b, now()); err != nil {
		internalErr(w, err)
		return
	}
	if err := s.db.QueryRow(`SELECT id FROM conversations WHERE a_id=? AND b_id=?`, a, b).Scan(&id); err != nil {
		internalErr(w, err)
		return
	}
	c, err := s.conversation(id, me)
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, c)
}

func (s *Server) listConversations(w http.ResponseWriter, r *http.Request) {
	me := viewerID(r)
	rows, err := s.db.Query(`SELECT id,a_id,b_id,created_at,last_message_at FROM conversations
		WHERE a_id=? OR b_id=? ORDER BY CASE WHEN last_message_at='' THEN created_at ELSE last_message_at END DESC, seq DESC LIMIT 200`, me, me)
	if err != nil {
		internalErr(w, err)
		return
	}
	type raw struct {
		c    Conversation
		peer string
	}
	var all []raw
	for rows.Next() {
		var x raw
		var a, b string
		if err := rows.Scan(&x.c.ID, &a, &b, &x.c.CreatedAt, &x.c.LastMessageAt); err != nil {
			rows.Close()
			internalErr(w, err)
			return
		}
		x.peer = peerOf(a, b, me)
		all = append(all, x)
	}
	rows.Close()
	out := []Conversation{}
	for _, x := range all {
		if err := s.fillConversation(&x.c, x.peer, me); err != nil {
			continue // o'chirilgan foydalanuvchi
		}
		out = append(out, x.c)
	}
	writeJSON(w, 200, map[string]any{"items": out})
}

func (s *Server) listMessages(w http.ResponseWriter, r *http.Request) {
	me := viewerID(r)
	id := r.PathValue("id")
	if _, _, ok := s.participants(w, id, me); !ok {
		return
	}
	pg := parsePage(r)
	if r.URL.Query().Get("limit") == "" {
		pg.limit = 50
	}
	q := `SELECT ` + msgCols + ` FROM messages WHERE conversation_id=?`
	args := []any{id}
	if pg.after > 0 {
		q += ` AND seq < ?`
		args = append(args, pg.after)
	}
	q += ` ORDER BY seq DESC LIMIT ?`
	args = append(args, pg.limit+1)
	rows, err := s.db.Query(q, args...)
	if err != nil {
		internalErr(w, err)
		return
	}
	defer rows.Close()
	var items []Message
	var seqs []int64
	for rows.Next() {
		m, seq, err := scanMessage(rows)
		if err != nil {
			internalErr(w, err)
			return
		}
		items = append(items, m)
		seqs = append(seqs, seq)
	}
	out := paginate(items, seqs, pg.limit)
	// eskidan yangiga
	for i, j := 0, len(out.Items)-1; i < j; i, j = i+1, j-1 {
		out.Items[i], out.Items[j] = out.Items[j], out.Items[i]
	}
	writeJSON(w, 200, out)
}

func (s *Server) sendMessage(w http.ResponseWriter, r *http.Request) {
	me := viewerID(r)
	id := r.PathValue("id")
	a, b, ok := s.participants(w, id, me)
	if !ok {
		return
	}
	var in struct {
		Text     string `json:"text"`
		ClientID string `json:"client_id"`
	}
	if !decode(w, r, &in) {
		return
	}
	text := strings.TrimSpace(in.Text)
	if n := utf8.RuneCountInString(text); n < 1 || n > 2000 {
		writeErr(w, 422, "validation", "Xabar 1–2000 belgidan iborat bo'lishi kerak")
		return
	}
	if len(in.ClientID) > 64 {
		in.ClientID = in.ClientID[:64]
	}
	m := Message{ID: db.NewID("m"), ClientID: in.ClientID, ConversationID: id, SenderID: me, Text: text, CreatedAt: time.Now().UTC().Format(time.RFC3339Nano)}
	tx, err := s.db.Begin()
	if err != nil {
		internalErr(w, err)
		return
	}
	if _, err := tx.Exec(`INSERT INTO messages(id,conversation_id,sender_id,text,created_at) VALUES(?,?,?,?,?)`, m.ID, id, me, text, m.CreatedAt); err != nil {
		tx.Rollback()
		internalErr(w, err)
		return
	}
	if _, err := tx.Exec(`UPDATE conversations SET last_message_at=? WHERE id=?`, m.CreatedAt, id); err != nil {
		tx.Rollback()
		internalErr(w, err)
		return
	}
	if err := tx.Commit(); err != nil {
		internalErr(w, err)
		return
	}
	s.hub().publish("message", map[string]any{"conversation_id": id, "message": m}, a, b)
	go s.recordEvent(me, "message_send", "conversation", id, 0, nil) // analitika (purchases.go)
	writeJSON(w, 201, m)
}

func (s *Server) readConversation(w http.ResponseWriter, r *http.Request) {
	me := viewerID(r)
	id := r.PathValue("id")
	a, b, ok := s.participants(w, id, me)
	if !ok {
		return
	}
	at := time.Now().UTC().Format(time.RFC3339Nano)
	res, err := s.db.Exec(`UPDATE messages SET read_at=? WHERE conversation_id=? AND sender_id<>? AND read_at=''`, at, id, me)
	if err != nil {
		internalErr(w, err)
		return
	}
	if n, _ := res.RowsAffected(); n > 0 {
		s.hub().publish("read", map[string]any{"conversation_id": id, "reader_id": me, "read_at": at}, a, b)
	}
	writeJSON(w, 200, map[string]any{"read_at": at})
}

func (s *Server) typing(w http.ResponseWriter, r *http.Request) {
	me := viewerID(r)
	id := r.PathValue("id")
	a, b, ok := s.participants(w, id, me)
	if !ok {
		return
	}
	s.hub().publish("typing", map[string]any{"conversation_id": id, "user_id": me}, peerOf(a, b, me))
	w.WriteHeader(http.StatusNoContent)
}

func (s *Server) unreadTotal(w http.ResponseWriter, r *http.Request) {
	me := viewerID(r)
	var n int
	err := s.db.QueryRow(`SELECT COUNT(*) FROM messages m JOIN conversations c ON c.id=m.conversation_id
		WHERE (c.a_id=? OR c.b_id=?) AND m.sender_id<>? AND m.read_at=''`, me, me, me).Scan(&n)
	if err != nil {
		internalErr(w, err)
		return
	}
	writeJSON(w, 200, map[string]int{"count": n})
}

// stream: GET /stream?token=<jwt> — Server-Sent Events (EventSource sarlavha yubora olmaydi).
func (s *Server) stream(w http.ResponseWriter, r *http.Request) {
	me := viewerID(r)
	if tok := r.URL.Query().Get("token"); tok != "" {
		if c, err := s.signer.Verify(strings.TrimSpace(tok)); err == nil {
			me = c.Sub
		}
	}
	if me == "" {
		writeErr(w, 401, "unauthorized", "Avtorizatsiya talab qilinadi")
		return
	}
	var blocked bool
	if err := s.db.QueryRow(`SELECT blocked FROM users WHERE id=?`, me).Scan(&blocked); err != nil || blocked {
		writeErr(w, 403, "forbidden", "Ruxsat yo'q")
		return
	}
	rc := http.NewResponseController(w)
	_ = rc.SetWriteDeadline(time.Time{})
	h := w.Header()
	h.Set("Content-Type", "text/event-stream")
	h.Set("Cache-Control", "no-cache")
	h.Set("Connection", "keep-alive")
	h.Set("X-Accel-Buffering", "no")
	w.WriteHeader(200)
	ch := s.hub().sub(me)
	defer s.hub().unsub(me, ch)
	if _, err := fmt.Fprintf(w, "retry: 2000\nevent: ready\ndata: {\"user_id\":%q}\n\n", me); err != nil {
		return
	}
	if rc.Flush() != nil {
		return
	}
	ping := time.NewTicker(20 * time.Second)
	defer ping.Stop()
	for {
		select {
		case <-r.Context().Done():
			return
		case frame := <-ch:
			if _, err := w.Write(frame); err != nil {
				return
			}
		case <-ping.C:
			if _, err := w.Write([]byte(": ping\n\n")); err != nil {
				return
			}
		}
		if rc.Flush() != nil {
			return
		}
	}
}

// statusWriter (server.go) oqim uchun Flush'ni o'tkazib yuborsin.
func (w *statusWriter) Flush() {
	if f, ok := w.ResponseWriter.(http.Flusher); ok {
		f.Flush()
	}
}

func (w *statusWriter) Unwrap() http.ResponseWriter { return w.ResponseWriter }

// teeWriter (purchases.go, analitika) ham oqimni to'smasin: ResponseController Unwrap orqali Flush topadi.
func (w *teeWriter) Unwrap() http.ResponseWriter { return w.ResponseWriter }
