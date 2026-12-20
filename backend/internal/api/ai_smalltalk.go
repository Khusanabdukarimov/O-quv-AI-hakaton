package api

import (
	"regexp"
	"strings"
	"unicode/utf8"
)

// ---- Maslahatchi: kichik suhbat (salom, rahmat, "kimsan?", "nima qila olasan?") ----
// Bunday xabar kitoblardan qidirilmaydi va "kitoblarda topilmadi" deb javob berilmaydi.

const (
	kindSmallTalk = "smalltalk"
	kindQuestion  = "question"
)

// smallTalkKinds — tartib muhim emas; har biri o'zbek (lotin/kirill), rus va ingliz shakllari.
var smallTalkKinds = []struct{ name, re string }{
	{"greeting", `assalomu? ?alaykum|assalomu? ?aleykum|assalom|as-salomu alaykum|salomlar|salom|slm|va ?alaykum ?(?:assalom)?|` +
		`xayrli (?:tong|kun|kech)|hayrli (?:tong|kun|kech)|qalaysiz|qalesiz|qalaysan|yaxshimisiz|ishlar qalay|nima gap|` +
		`ассалому? ?алайкум|ассалом|салом|слм|ва ?алайкум ?(?:ассалом)?|хайрли (?:тонг|кун|кеч)|қалайсиз|яхшимисиз|нима гап|` +
		`привет(?:ствую)?|здравствуй(?:те)?|добр(?:ый|ое|ого) (?:день|утро|вечер|дня|утра)|как дела|как вы|` +
		`hi|hello|hey|hiya|good (?:morning|afternoon|evening|day)|how are you`},
	{"thanks", `katta rahmat|rahmat|raxmat|tashakkur|minnatdorman|` +
		`катта раҳмат|раҳмат|рахмат|ташаккур|миннатдорман|` +
		`большое спасибо|спасибо большое|спасибо|благодарю|` +
		`thank you(?: so much| very much)?|thanks(?: a lot)?|thx|ty`},
	{"bye", `xayr|hayr|ko'rishguncha|хайр|кўришгунча|до свидания|пока|bye|goodbye|see you`},
	{"ack", `tushundim|tushunarli|yaxshi|zo'r|ajoyib|mayli|ok|okay|тушундим|тушунарли|яхши|зўр|ажойиб|майли|` +
		`понятно|хорошо|отлично|ясно|ладно|great|cool|got it|nice`},
	{"identity", `sen kimsan|siz kimsiz|kimsan|kimsiz|ismingiz nima|isming nima|odammisiz|odammisan|botmisiz|botmisan|` +
		`сен кимсан|сиз кимсиз|кимсан|кимсиз|исмингиз нима|одаммисиз|ботмисиз|` +
		`кто ты|кто вы|ты кто|вы кто|как тебя зовут|как вас зовут|ты бот|вы бот|ты человек|вы человек|` +
		`who are you|what are you|what is your name|what's your name|are you a bot|are you human|are you a human`},
	{"capability", `nima(?:lar)? qila olasan|nima(?:lar)? qila olasiz|nima(?:lar)? qilasan|nima(?:lar)? qilasiz|` +
		`qanday yordam bera olasan|qanday yordam bera olasiz|nimaga yordam bera olasan|nimaga yordam bera olasiz|nimalarda yordam bera olasiz|` +
		`нима(?:лар)? қила оласан|нима(?:лар)? қила оласиз|қандай ёрдам бера оласиз|нимага ёрдам бера оласиз|` +
		`что ты умеешь|что вы умеете|чем (?:ты )?можешь помочь|чем (?:вы )?можете помочь|что ты можешь|что вы можете|` +
		`what can you do|how can you help(?: me)?|what do you do|what can you help with`},
}

// smallTalkFiller — yolg'iz qolsa xabarni savolga aylantirmaydigan so'zlar (murojaat, bog'lovchi, "sizga").
var smallTalkFiller = map[string]bool{
	"va": true, "ham": true, "sizga": true, "senga": true, "sizni": true, "juda": true, "ko'p": true, "katta": true,
	"domla": true, "ustoz": true, "aka": true, "opa": true, "bro": true, "do'stim": true, "maslahatchi": true, "ai": true,
	"сизга": true, "жуда": true, "кўп": true, "домла": true, "устоз": true, "ва": true, "ҳам": true,
	"и": true, "вам": true, "тебе": true, "очень": true, "большое": true, "друг": true, "а": true,
	"and": true, "you": true, "there": true, "very": true, "much": true, "so": true, "a": true, "lot": true, "friend": true,
	"bot": true, "бот": true, "чат": true, "chat": true,
}

var (
	reSmallTalk    []*regexp.Regexp
	reApostrophes  = regexp.MustCompile("[‘’ʻʼ`´]")
	reAssalomShort = regexp.MustCompile(`(?i)(?:^|\s)(?:a\.a|а\.а)\.?(?:\s|$)`)
	reNonWord      = regexp.MustCompile(`[^\p{L}\p{N}'\s]+`)
	reSpaces       = regexp.MustCompile(`\s+`)
)

func init() {
	for _, k := range smallTalkKinds {
		// bo'sh joy bilan o'ralgan to'liq ibora: (?:^|\s)…(?:\s|$) — Go regexp'da kirill uchun \b ishonchsiz
		reSmallTalk = append(reSmallTalk, regexp.MustCompile(`(?:^| )(?:`+k.re+`)(?: |$)`))
	}
}

// normSmallTalk — kichik harf, tutuq belgilar bitta "'" ga, tinish belgilari bo'sh joyga.
func normSmallTalk(t string) string {
	t = strings.ToLower(strings.TrimSpace(t))
	t = reApostrophes.ReplaceAllString(t, "'")
	t = reAssalomShort.ReplaceAllString(t, " assalomu alaykum ")
	t = reNonWord.ReplaceAllString(t, " ")
	return strings.TrimSpace(reSpaces.ReplaceAllString(t, " "))
}

// smallTalkOf — xabar faqat kichik suhbatdan iborat bo'lsa, uning turlari (greeting, thanks, bye, ack, identity,
// capability); aks holda nil. Savol yoki mazmun qo'shilgan bo'lsa ("Salom, cold call nima?") — nil.
func smallTalkOf(text string) []string {
	if utf8.RuneCountInString(text) > 80 {
		return nil
	}
	t := normSmallTalk(text)
	if t == "" {
		return nil
	}
	var kinds []string
	for i, re := range reSmallTalk {
		hit := false
		for re.MatchString(t) { // qo'shni iboralar bo'sh joyni bo'lishadi: to tugaguncha takrorlanadi
			t = strings.TrimSpace(re.ReplaceAllString(t, "  "))
			t = reSpaces.ReplaceAllString(t, " ")
			hit = true
		}
		if hit {
			kinds = append(kinds, smallTalkKinds[i].name)
		}
	}
	if len(kinds) == 0 {
		return nil
	}
	for _, w := range strings.Fields(t) {
		if !smallTalkFiller[w] {
			return nil
		}
	}
	return kinds
}

// turnKind — "smalltalk" yoki "question".
func turnKind(text string) string {
	if smallTalkOf(text) != nil {
		return kindSmallTalk
	}
	return kindQuestion
}

// greetedIn — o'qituvchi shu xabarda salomlashdimi ("Salom, cold call nima?" ham).
func greetedIn(text string) bool {
	return reSmallTalk[0].MatchString(normSmallTalk(text))
}

func hasKind(kinds []string, k string) bool {
	for _, x := range kinds {
		if x == k {
			return true
		}
	}
	return false
}

// smallTalkNote — kichik suhbat navbati uchun izoh: kitoblar haqida gap yo'q, qisqa va iliq.
func smallTalkNote(kinds []string, first bool) string {
	var b strings.Builder
	b.WriteString("The teacher's newest message is small talk (" + strings.Join(kinds, ", ") + "), not a teaching question. " +
		"Reply warmly and naturally in one or two short sentences. Do NOT mention the books, the library or whether anything was found, " +
		"do not write \"Umumiy tajribadan\", cite no sources, set covered to true, clarify to null and needs_expert to false.")
	switch {
	case hasKind(kinds, "capability"):
		b.WriteString(" They ask what you can do: say in one sentence that you help with lesson planning, teaching methods, classroom management " +
			"and assessment, relying on the platform's methodology books, then offer two or three short example questions they could ask " +
			"(for example about cold call, noise in class, or checking understanding at the end of a lesson), each on its own line.")
	case hasKind(kinds, "identity"):
		b.WriteString(" They ask who you are: say you are the O'quv AI platform's AI methodology advisor (sun'iy intellekt maslahatchisi), not a human, " +
			"and ask in a few words how you can help.")
	case hasKind(kinds, "greeting") && first:
		b.WriteString(" Greet back; you may add in a few words that you are the platform's AI advisor, then ask how you can help.")
	case hasKind(kinds, "greeting"):
		b.WriteString(" Greet back briefly and ask how you can help; do not introduce yourself again.")
	case hasKind(kinds, "thanks"), hasKind(kinds, "bye"):
		b.WriteString(" Say you are glad to help and that they can write any time; do not greet and do not introduce yourself.")
	default:
		b.WriteString(" Acknowledge briefly and offer further help in a few words; do not greet and do not introduce yourself.")
	}
	b.WriteString("\n")
	return b.String()
}
