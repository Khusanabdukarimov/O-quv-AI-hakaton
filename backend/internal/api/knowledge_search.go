package api

import (
	"sort"
	"strings"
	"unicode"
	"unicode/utf8"
)

// ---- Kitoblar qidiruvi: yozuvlararo (kirill ↔ lotin) FTS5 + bm25 + ishonch chegarasi ----
//
// Har bo'lakning matni "kanonik lotin" ko'rinishida ham saqlanadi (body_alt, head_alt): kichik harf,
// o'zbek kirill → lotin, apostroflar (o' g' ʻ ’) olib tashlangan. So'rov ham shu ko'rinishga keltiriladi —
// shuning uchun lotincha savol kirill kitobni topadi va aksincha. Rus matni ham lotinlashadi (rus savol rus kitobni topadi).

var cyrToLat = map[rune]string{
	'а': "a", 'б': "b", 'в': "v", 'г': "g", 'д': "d", 'е': "e", 'ё': "yo", 'ж': "j", 'з': "z", 'и': "i",
	'й': "y", 'к': "k", 'л': "l", 'м': "m", 'н': "n", 'о': "o", 'п': "p", 'р': "r", 'с': "s", 'т': "t",
	'у': "u", 'ф': "f", 'х': "x", 'ц': "s", 'ч': "ch", 'ш': "sh", 'щ': "sh", 'ъ': "", 'ы': "i", 'ь': "",
	'э': "e", 'ю': "yu", 'я': "ya", 'ў': "o", 'қ': "q", 'ғ': "g", 'ҳ': "h", 'і': "i", 'ї': "yi", 'є': "ye",
}

func isApostrophe(r rune) bool {
	switch r {
	case '\'', '`', '´', 'ʻ', 'ʼ', '‘', '’', 'ʹ':
		return true
	}
	return false
}

func isVowelLat(b byte) bool { return strings.IndexByte("aeiou", b) >= 0 }

// canonLatin — qidiruv uchun kanonik lotin shakli: "Ўқитувчи" → "oqituvchi", "O'qituvchi" → "oqituvchi".
func canonLatin(s string) string {
	var b strings.Builder
	b.Grow(len(s))
	prevLetter, lastVowel := false, false
	for _, r := range strings.ToLower(s) {
		if isApostrophe(r) {
			continue
		}
		if r == 'е' { // so'z boshida yoki unlidan keyin "ye" (ер → yer, оила emas)
			if !prevLetter || lastVowel {
				b.WriteString("ye")
			} else {
				b.WriteByte('e')
			}
			prevLetter, lastVowel = true, true
			continue
		}
		if l, ok := cyrToLat[r]; ok {
			b.WriteString(l)
			prevLetter = true
			lastVowel = l != "" && isVowelLat(l[len(l)-1])
			continue
		}
		b.WriteRune(r)
		prevLetter = unicode.IsLetter(r)
		lastVowel = r < 128 && isVowelLat(byte(r))
	}
	return b.String()
}

func canonWords(s string) []string {
	return strings.FieldsFunc(canonLatin(s), func(r rune) bool { return !unicode.IsLetter(r) && !unicode.IsDigit(r) })
}

// ftsStop — savoldagi umumiy so'zlar (o'zbek lotin/kirill, rus, ingliz); kanonik shaklda solishtiriladi.
var ftsStop = func() map[string]bool {
	m := map[string]bool{}
	for _, w := range strings.Fields(`va bu bir uchun bilan ham esa yoki qanday nima men biz siz da ga ni qilib kerak bo lsa
		qanaqa qaysi nega nimaga qachon qayerda bormi bor yoq emas mumkin shu ushbu kabi haqida boladi qilsam qilaman
		menga bizga sizga iltimos ayting aytib bering kerakmi kop koproq qilay qilsa qilish qiling yaxshi juda
		как что это для или при его она они так где чем мне меня почему нужно можно какой какие если надо
		the and of to in how what why when is are can do does should with for about`) {
		m[canonLatin(w)] = true
	}
	return m
}()

// uzSuffixes — so'rovdagi so'zdan olib tashlanadigan o'zbekcha qo'shimchalar (kanonik shaklda, uzunidan qisqasiga).
var uzSuffixes = []string{"larimizda", "laringizda", "larimiz", "laringiz", "lardagi", "larning", "lardan", "larni", "larga", "larda",
	"imizda", "ingizda", "imizni", "ingizni", "idagi", "sidagi", "imiz", "ingiz", "imda", "ingda", "ning", "dagi", "lar", "dan", "ni", "ga", "da", "im"}

// stemUz — oddiy qo'shimcha kesish: "sinfimda" → "sinf", "o'quvchilarga" → "oquvchi". O'zak kamida 4 harf qoladi.
func stemUz(w string) string {
	for changed := true; changed; {
		changed = false
		for _, suf := range uzSuffixes {
			if strings.HasSuffix(w, suf) && utf8.RuneCountInString(w)-len(suf) >= 4 {
				w, changed = strings.TrimSuffix(w, suf), true
				break
			}
		}
	}
	return w
}

// enStop — inglizcha kalit so'zlar qidiruvidagi bo'sh so'zlar (tarjima va lug'at natijasi uchun).
var enStop = func() map[string]bool {
	m := map[string]bool{}
	for _, w := range strings.Fields(`i me my we our you your they them their it its this that these those be been was were have has had
		not no did get got make made use using way ways more most very also just than then there here which who whom will would could
		might must may into from on at by as an a or so if but all any some each every one two other such only own same too out up
		over under again once help tips good best better new teacher teachers student students pupil pupils school schools`) {
		m[w] = true
	}
	return m
}()

// genericStems — har savolda uchraydigan, mavzuni bildirmaydigan so'z boshlari (dars, o'quvchi, урок, ученик...).
// Bazadagi inglizcha matnlarda ular kam uchraydi (df tekshiruvi ularni ushlamaydi), lekin mavzu emas.
var genericStems = []string{"dars", "oquvchi", "oqituvchi", "sinf", "maktab", "bola", "urok", "uchenik", "uchitel", "uchash", "klass", "shkol", "rebyon", "rebenok", "deti", "detey"}

func isGenericStem(w string) bool {
	for _, g := range genericStems {
		if strings.HasPrefix(w, g) && utf8.RuneCountInString(w) <= utf8.RuneCountInString(g)+4 {
			return true
		}
	}
	return false
}

// ftsTerms — so'rovning kanonik so'z boshlari (6 harf: o'zbekcha qo'shimchalar uchun prefiks qidiruvi), ko'pi bilan 24 ta.
func ftsTerms(q string) []string { return ftsTermsLang(q, false) }

// ftsTermsLang — english=true: inglizcha kalit so'zlar (o'zbekcha qo'shimcha kesilmaydi, inglizcha bo'sh so'zlar tashlanadi).
func ftsTermsLang(q string, english bool) []string {
	seen := map[string]bool{}
	var out []string
	if english { // "cold call" kabi qo'shtirnoqdagi ibora — bitta atama (FTS ibora qidiruvi)
		for {
			i := strings.IndexByte(q, '"')
			if i < 0 {
				break
			}
			j := strings.IndexByte(q[i+1:], '"')
			if j < 0 {
				break
			}
			if ph := strings.Join(canonWords(q[i+1:i+1+j]), " "); strings.Contains(ph, " ") && !seen[ph] {
				seen[ph] = true
				out = append(out, ph)
			}
			q = q[:i] + " " + q[i+2+j:]
		}
	}
	for _, w := range canonWords(q) {
		if utf8.RuneCountInString(w) < 3 || ftsStop[w] || (english && enStop[w]) {
			continue
		}
		if !english {
			w = stemUz(w)
			if isGenericStem(w) {
				continue
			}
		}
		if r := []rune(w); len(r) > 6 {
			w = string(r[:6])
		}
		if !seen[w] {
			seen[w] = true
			out = append(out, w)
		}
		if len(out) == 24 {
			break
		}
	}
	return out
}

// ftsQuery so'rovni FTS5 ifodasiga aylantiradi: "bahola"* OR "shovqi"* ...
func ftsQuery(q string) string {
	terms := ftsTerms(q)
	parts := make([]string, len(terms))
	for i, t := range terms {
		parts[i] = `"` + t + `"*`
	}
	return strings.Join(parts, " OR ")
}

const (
	searchCandidates = 48 // bm25 bo'yicha olinadigan nomzodlar
	perBookCap       = 3  // bitta kitobdan ko'pi bilan
	relScoreMin      = 0.3
)

type scoredChunk struct {
	c       bookChunk
	score   float64 // -bm25: kattasi yaxshi
	matched int     // nechta "ma'noli" so'rov so'zi uchradi
}

// searchBooks — eng mos k ta bo'lak (bitta kitobdan ko'pi bilan 3 ta). Ishonch chegarasidan past bo'laklar tashlanadi:
// mos parcha bo'lmasa bo'sh ro'yxat qaytadi va model "kitoblarda yo'q" deb halol aytadi.
func (s *Server) searchBooks(query string, k int) ([]bookChunk, error) {
	return s.searchBooksLang(query, k, false)
}

// searchBooksLang — english=true: inglizcha kalit so'zlar bo'yicha qidiruv (tarjima yoki lug'atdan). Bu yo'lda kamida
// 2 ta ma'noli so'z mos kelishi shart (2+ so'zli so'rovda): bitta umumiy inglizcha so'z tasodifiy maqolani olib kelmasin.
//
// enNeed — o'zbek/rus savolning o'zi bilan qidirganda inglizcha bo'lakka kamida shuncha ma'noli so'z mos kelsin:
// o'zbekcha so'z boshi inglizcha so'zga tasodifan to'g'ri kelishi mumkin ("havo" → "havoc").
func (s *Server) searchBooksLang(query string, k int, english bool) ([]bookChunk, error) {
	enNeed := 0
	if !english && scriptOf(query) != "english" {
		enNeed = 2
	}
	terms := ftsTermsLang(query, english)
	if len(terms) == 0 {
		return nil, nil
	}
	parts := make([]string, len(terms))
	for i, t := range terms {
		parts[i] = ftsTerm(t)
	}
	match := "{head_alt body_alt} : (" + strings.Join(parts, " OR ") + ")"

	// Juda umumiy so'zlar (bo'laklarning yarmidan ko'pida uchraydi: "dars", "o'quvchi"...) mavzuni bildirmaydi.
	var total int
	_ = s.db.QueryRow(`SELECT count(*) FROM book_chunks`).Scan(&total)
	informative := map[string]bool{}
	for _, t := range terms {
		informative[t] = true
		if total >= 20 {
			var df int
			if err := s.db.QueryRow(`SELECT count(*) FROM book_chunks WHERE book_chunks MATCH ?`, `{head_alt body_alt} : `+ftsTerm(t)).Scan(&df); err == nil && df*2 > total {
				informative[t] = false
			}
		}
	}
	nInf := 0
	for t, v := range informative {
		if v {
			nInf += termWeight(t)
		}
	}

	rows, err := s.db.Query(`SELECT book, section, page, lang, body, url, head_alt || ' ' || body_alt, -bm25(book_chunks, 0, 0, 0, 0, 0, 0, 2.0, 1.0)
		FROM book_chunks WHERE book_chunks MATCH ? ORDER BY bm25(book_chunks, 0, 0, 0, 0, 0, 0, 2.0, 1.0) LIMIT ?`, match, searchCandidates)
	if err != nil {
		return nil, err
	}
	defer rows.Close()
	var cands []scoredChunk
	best, bestMatched := 0.0, 0
	for rows.Next() {
		var sc scoredChunk
		var alt string
		if err := rows.Scan(&sc.c.Book, &sc.c.Section, &sc.c.Page, &sc.c.Lang, &sc.c.Text, &sc.c.URL, &alt, &sc.score); err != nil {
			return nil, err
		}
		words := strings.FieldsFunc(alt, func(r rune) bool { return !unicode.IsLetter(r) && !unicode.IsDigit(r) })
		joined := " " + strings.Join(words, " ") + " "
		for _, t := range terms {
			if !informative[t] {
				continue
			}
			if strings.Contains(t, " ") { // ibora: so'zlari soni bo'yicha hisoblanadi
				if strings.Contains(joined, " "+t+" ") {
					sc.matched += termWeight(t)
				}
				continue
			}
			for _, w := range words {
				if strings.HasPrefix(w, t) {
					sc.matched++
					break
				}
			}
		}
		if sc.score > best {
			best = sc.score
		}
		if sc.matched > bestMatched {
			bestMatched = sc.matched
		}
		cands = append(cands, sc)
	}
	if err := rows.Err(); err != nil {
		return nil, err
	}
	minNeed := 1
	if english && nInf >= 2 {
		minNeed = 2
	}
	return pickChunks(cands, nInf, best, bestMatched, k, minNeed, enNeed), nil
}

// ftsTerm — FTS5 ifodasi: so'z boshi ("bahola"*) yoki ibora ("cold call").
func ftsTerm(t string) string {
	if strings.Contains(t, " ") {
		return `"` + t + `"`
	}
	return `"` + t + `"*`
}

// termWeight — iboraning so'zlari soni (bitta so'z — 1).
func termWeight(t string) int { return strings.Count(t, " ") + 1 }

// searchKnowledge — savol o'z tilida VA inglizcha kalit so'zlar bilan (en: tarjima + lug'at) qidiriladi, natijalar
// navbatma-navbat birlashtiriladi (takrorsiz, bitta kitobdan ko'pi bilan perBookCap). Manbalarning ko'pi inglizcha,
// savollar esa o'zbek/rus tilida: inglizcha yo'l shu bo'shliqni yopadi.
func (s *Server) searchKnowledge(query, en string, k int) ([]bookChunk, error) {
	a, err := s.searchBooksLang(query, k, false)
	if err != nil {
		return nil, err
	}
	var b []bookChunk
	if strings.TrimSpace(en) != "" {
		if b, err = s.searchBooksLang(en, k, true); err != nil {
			return a, err
		}
	}
	return mergeChunks(k, b, a), nil
}

// mergeChunks — ro'yxatlarni navbatma-navbat birlashtiradi (birinchisidan boshlab), takror va kitob chegarasi bilan.
func mergeChunks(k int, lists ...[]bookChunk) []bookChunk {
	seen := map[string]bool{}
	perBook := map[string]int{}
	var out []bookChunk
	for i := 0; len(out) < k; i++ {
		more := false
		for _, l := range lists {
			if i >= len(l) {
				continue
			}
			more = true
			c := l[i]
			key := c.Book + "\x00" + c.Section + "\x00" + c.Page + "\x00" + snippet(c.Text, 80)
			if seen[key] || perBook[c.Book] >= perBookCap {
				continue
			}
			seen[key] = true
			perBook[c.Book]++
			out = append(out, c)
			if len(out) == k {
				break
			}
		}
		if !more {
			break
		}
	}
	return out
}

// pickChunks — ishonch chegarasi va kitob bo'yicha cheklov. Nomzodlar bm25 tartibida keladi.
func pickChunks(cands []scoredChunk, nInf int, best float64, bestMatched, k, minNeed, enNeed int) []bookChunk {
	// Kamida nechta ma'noli so'z mos kelishi kerak: 1–3 so'zli savolda 1 ta, uzunroqda 2 ta,
	// va eng yaxshi bo'lakning yarmidan kam bo'lmasin.
	need := minNeed
	if nInf >= 4 && need < 2 {
		need = 2
	}
	if h := (bestMatched + 1) / 2; h > need {
		need = h
	}
	// Ko'proq ma'noli so'z mos kelgan bo'lak oldinga; teng bo'lsa bm25 tartibi saqlanadi.
	sort.SliceStable(cands, func(i, j int) bool { return cands[i].matched > cands[j].matched })
	perBook := map[string]int{}
	var out []bookChunk
	for _, sc := range cands {
		if sc.matched < need || (sc.matched < enNeed && strings.HasPrefix(sc.c.Lang, "en")) {
			continue
		}
		if best > 1e-3 && sc.score < best*relScoreMin {
			continue
		}
		if perBook[sc.c.Book] >= perBookCap {
			continue
		}
		perBook[sc.c.Book]++
		out = append(out, sc.c)
		if len(out) == k {
			break
		}
	}
	return out
}
