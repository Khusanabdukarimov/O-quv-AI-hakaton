package api

import (
	"bufio"
	"net/http"
	"strings"
	"testing"
	"time"
)

func TestChat(t *testing.T) {
	ts := setup(t)
	tok := func(u string) string {
		var a authResp
		if c := call(t, ts, "POST", "/auth/login", "", map[string]string{"username": u, "password": "parol123"}, &a); c != 200 {
			t.Fatalf("login %s: %d", u, c)
		}
		return a.Token
	}
	dil, bek, mad := tok("dilnoza"), tok("bekzod"), tok("madina")

	if c := call(t, ts, "POST", "/conversations", dil, map[string]string{"username": "dilnoza"}, nil); c != 422 {
		t.Fatalf("self: %d", c)
	}
	if c := call(t, ts, "POST", "/conversations", dil, map[string]string{"username": "yoq_odam"}, nil); c != 404 {
		t.Fatalf("unknown: %d", c)
	}
	var cv Conversation
	if c := call(t, ts, "POST", "/conversations", dil, map[string]string{"username": "bekzod"}, &cv); c != 200 || cv.ID == "" || cv.Peer.Username != "bekzod" {
		t.Fatalf("open: %d %+v", c, cv)
	}
	var cv2 Conversation
	call(t, ts, "POST", "/conversations", bek, map[string]string{"username": "dilnoza"}, &cv2)
	if cv2.ID != cv.ID {
		t.Fatalf("get-or-create: %s != %s", cv2.ID, cv.ID)
	}
	if c := call(t, ts, "GET", "/conversations/"+cv.ID+"/messages", mad, nil, nil); c != 403 {
		t.Fatalf("outsider read: %d", c)
	}
	if c := call(t, ts, "POST", "/conversations/"+cv.ID+"/messages", mad, map[string]string{"text": "x"}, nil); c != 403 {
		t.Fatalf("outsider send: %d", c)
	}

	// bekzod oqimga ulanadi (token query'da)
	req, _ := http.NewRequest("GET", ts.URL+"/api/v1/stream?token="+bek, nil)
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	if res.StatusCode != 200 || !strings.HasPrefix(res.Header.Get("Content-Type"), "text/event-stream") {
		t.Fatalf("stream: %d %s", res.StatusCode, res.Header.Get("Content-Type"))
	}
	events := make(chan string, 16)
	go func() {
		sc := bufio.NewScanner(res.Body)
		var ev string
		for sc.Scan() {
			l := sc.Text()
			if e, ok := strings.CutPrefix(l, "event: "); ok {
				ev = e
			} else if d, ok := strings.CutPrefix(l, "data: "); ok {
				events <- ev + " " + d
			}
		}
	}()
	waitEv := func(kind string) string {
		t.Helper()
		deadline := time.After(time.Second)
		for {
			select {
			case e := <-events:
				if strings.HasPrefix(e, kind+" ") {
					return e
				}
			case <-deadline:
				t.Fatalf("SSE %q 1s ichida kelmadi", kind)
			}
		}
	}
	waitEv("ready")

	if c := call(t, ts, "POST", "/conversations/"+cv.ID+"/messages", dil, map[string]string{"text": " "}, nil); c != 422 {
		t.Fatalf("empty: %d", c)
	}
	start := time.Now()
	var m Message
	if c := call(t, ts, "POST", "/conversations/"+cv.ID+"/messages", dil, map[string]string{"text": "Salom, Bekzod!", "client_id": "c1"}, &m); c != 201 || m.ClientID != "c1" || m.ReadAt != nil {
		t.Fatalf("send: %d %+v", c, m)
	}
	if e := waitEv("message"); !strings.Contains(e, "Salom, Bekzod!") {
		t.Fatalf("event: %s", e)
	}
	t.Logf("SSE kechikish: %s", time.Since(start))

	call(t, ts, "POST", "/conversations/"+cv.ID+"/typing", dil, nil, nil)
	waitEv("typing")

	var lst struct{ Items []Conversation }
	call(t, ts, "GET", "/conversations", bek, nil, &lst)
	if len(lst.Items) != 1 || lst.Items[0].UnreadCount != 1 || lst.Items[0].LastMessage == nil || lst.Items[0].LastMessage.Text != "Salom, Bekzod!" {
		t.Fatalf("list: %+v", lst)
	}
	var un struct{ Count int }
	call(t, ts, "GET", "/messages/unread", bek, nil, &un)
	if un.Count != 1 {
		t.Fatalf("unread: %d", un.Count)
	}
	if c := call(t, ts, "POST", "/conversations/"+cv.ID+"/read", bek, nil, nil); c != 200 {
		t.Fatalf("read: %d", c)
	}
	waitEv("read")
	call(t, ts, "GET", "/messages/unread", bek, nil, &un)
	if un.Count != 0 {
		t.Fatalf("unread after read: %d", un.Count)
	}
	var page struct{ Items []Message }
	call(t, ts, "GET", "/conversations/"+cv.ID+"/messages", dil, nil, &page)
	if len(page.Items) != 1 || page.Items[0].ReadAt == nil {
		t.Fatalf("messages: %+v", page)
	}
	if c := call(t, ts, "GET", "/stream", "", nil, nil); c != 401 {
		t.Fatalf("anon stream: %d", c)
	}
}
