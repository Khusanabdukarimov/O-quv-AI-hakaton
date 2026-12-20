package api

import (
	"strings"
	"testing"
	"time"
)

func TestTurnKind(t *testing.T) {
	small := []string{"Salom", "salom!", "Assalomu alaykum", "assalomu alaykum, domla", "A.a", "привет", "Здравствуйте!", "rahmat", "Katta rahmat!",
		"спасибо", "Спасибо большое", "kimsan?", "Siz kimsiz?", "hi", "Hello there", "Thanks!", "Nima qila olasan?", "Что ты умеешь?",
		"what can you do?", "Салом", "Раҳмат", "Salom, qalaysiz?", "ok rahmat", "xayr"}
	for _, s := range small {
		if k := turnKind(s); k != kindSmallTalk {
			t.Errorf("%q: %s, smalltalk kutilgan", s, k)
		}
	}
	questions := []string{"cold call nima?", "Cold call nima?", "sinfda shovqin", "Sinfimda shovqin ko'p, nima qilay?", "Salom, cold call nima?",
		"Rahmat, endi test tuzib bering", "Bugun ob-havo qanday?", "Как оценивать учеников?", "What is formative assessment?", "yaxshi, 7-sinf uchun-chi?"}
	for _, s := range questions {
		if k := turnKind(s); k != kindQuestion {
			t.Errorf("%q: %s, question kutilgan", s, k)
		}
	}
	if !greetedIn("Salom, cold call nima?") || greetedIn("Cold call nima?") {
		t.Error("greetedIn")
	}
}

func TestSmallTalkNote(t *testing.T) {
	c := chatContext{Script: "latin", Small: smallTalkOf("Salom"), Greeted: true}
	n := noteOf(c, nil, timeNowForTest())
	if strings.Contains(n, "NOTHING") || strings.Contains(n, "<manbalar>") || !strings.Contains(n, "small talk") {
		t.Fatalf("kichik suhbat izohi:\n%s", n)
	}
	q := noteOf(chatContext{Script: "latin", AIReplies: 1}, nil, timeNowForTest())
	if !strings.Contains(q, "Do not open with a greeting") || !strings.Contains(q, "NOTHING") {
		t.Fatalf("savol izohi:\n%s", q)
	}
	cap := smallTalkNote(smallTalkOf("Nima qila olasan?"), false)
	if !strings.Contains(cap, "example questions") {
		t.Fatal(cap)
	}
}

func timeNowForTest() time.Time { return time.Date(2026, 12, 20, 10, 0, 0, 0, time.UTC) }
