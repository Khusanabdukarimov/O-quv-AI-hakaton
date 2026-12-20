package api

import (
	"strings"
	"unicode/utf8"
)

// ---- O'zbek/rus → ingliz pedagogik lug'at (Gemini kaliti bo'lmasa ham ishlaydi) ----
//
// Bazadagi manbalarning ko'pi inglizcha (Lemov, Hattie, Edutopia, maqolalar), o'qituvchi esa o'zbek (lotin/kirill)
// yoki rus tilida so'raydi. FTS kalit so'z bo'yicha qidiradi, shuning uchun savoldagi pedagogik atamalar shu lug'at
// orqali inglizcha kalit so'zlarga aylantiriladi va alohida qidiriladi (searchKnowledge).
//
// Har qator: "o'zak1, o'zak2, ... | inglizcha kalit so'zlar". O'zaklar istalgan yozuvda yoziladi (lotin, kirill, rus):
// solishtirish canonLatin shaklida, savoldagi so'z o'zak bilan BOSHLANSA mos keladi ("shovqin" → "shovqinni").
// Bir necha so'zli o'zak ("uy vazifa") ketma-ket so'zlarga mos keladi. Oxirida "=" — faqat butun so'z ("baho=").
// 4 harfdan qisqa bitta so'zli o'zak faqat "=" bilan ishlaydi (tasodifiy moslik bo'lmasin).
const glossaryText = `
sinf boshqar, sinfni boshqar, sinf boshqaruv, boshqaruv, управлени класс, управлять класс, classroom manag | "classroom management" routines
shovqin, shovqinli, gapiradi, gaplashadi, tinchlan, tinchit, jim tur, шум, шумн, болтают, болтовн, galdir | noise noisy talking attention signal
intizom, tartib buz, tartibsiz, интизом, дисциплин, нарушени порядк, нарушает, xulq, хулқ, поведени, odob | discipline behavior behaviour expectations
tartib qoida, qoidalar, qoida=, правила=, правило=, правил=, правилам | rules expectations procedures
odat, rutina, rutin, tartib-qoida, рутин, привычк, режим | routines procedures habits
diqqat, e'tibor, диққат, эътибор, внимани, внимательн, chalg'i, отвлека, sochilib | attention focus distraction
zerik, qiziqmay, qiziqtir, qiziqish, зерик, қизиқ, скучн, скучают, интерес, заинтересов | engagement boredom interest
motivats, motivatsiya, мотивац, мотивир, rag'bat, рағбат, istak, xohish, хоҳиш, желани | motivation engagement
maqtov, maqta, мақтов, похвал, хвалит | praise positive framing
mukofot, rag'batlantir, поощр, наград, бонус, ball ber | rewards incentives praise
jazo, jazola, жазо, наказан, наказыв, oqibat, последстви | consequences punishment
qo'pol, qo'pollik, hurmatsiz, беспардон, грубост, груб, дерзит, хамит, хамств | disrespect defiance consequences
janjal, nizo=, nizolar, mojaro, конфликт, ссор, драк, urish | conflict de-escalation
bezori, bulling, bullying, тазйиқ, буллинг, травл, издева, masxara | bullying
ota-ona, ota ona, ota-onalar, ota onalar, ота-она, ота она, родител, мама, папа, oila=, oilasi, oilaviy, семь | parents families home
uy vazifa, uyga vazifa, уй вазифа, домашн задан, домашк, домашнее | homework
baholash, baholay, bahola, bahosi, baho=, baholar, баҳолаш, баҳо=, баҳоси, оценив, оценк, оценок, grading | assessment grading
formativ, формати, формирующ, joriy baholash, текущ оцен | formative "formative assessment" feedback
summativ, суммати, итогов, yakuniy nazorat | summative assessment test
nazorat ish, test=, testlar, testla, тест, контрольн, imtihon, имтиҳон, экзамен, sinov | tests quizzes exams
fikr-mulohaza, fikr mulohaza, mulohaza, фикр-мулоҳаза, обратн связ, отзыв, izoh ber, feedback | feedback
xato, xatolar, хато, ошибк, ошибает, xatola | mistakes errors "culture of error"
savol ber, savol so'ra, savollar, savol=, савол, вопрос, спрашива | questioning questions
cold call, sovuq chaqiruv, qo'l ko'tarmagan, кто не поднимал, без поднятой руки, не поднима рук, не поднимают рук | "cold call" questioning
qo'l ko'tar, қўл кўтар, поднима рук, поднятой рук | "hand raising" participation "cold call"
faollik, faol=, faolla, faollashtir, фаол, активн, ishtirok, иштирок, участи, вовлеч | participation engagement active
tortinchoq, uyatchan, jim o'quvchi, kamgap, застенчив, стеснит, тихий, тихих, молчит | quiet shy students participation
zaif, sust=, past o'zlashtir, o'zlashtira olmay, orqada qol, tushunmay, ўзлаштир, отстающ, слабы, слабого, слабых, не успева, не понима | struggling students support intervention
o'zlashtirish, o'zlashtir, успеваемост, natija, натиж | achievement learning outcomes
iqtidorli, kuchli o'quvchi, одарён, одарен, сильн учени | gifted advanced students
differensial, differentsial, tabaqalashtir, дифференц, индивидуальн подход, individual yondash | differentiation
inklyuziv, inkluziv, инклюзи, alohida ehtiyoj, ОВЗ, особ потребност, nogiron | inclusion special needs
disleksiya, дислекси, dyslexia | dyslexia reading difficulties
autizm, аутизм, giperaktiv, СДВГ, гиперактив | autism ADHD special needs
birinchi dars, ilk dars, birinchi kun, первый урок, первый день, перв урок, первого урока, yangi sinf, новый класс, новым класс, новом класс | "first day" "first week" routines relationships
dars reja, dars ishlanma, reja tuz, rejalashtir, режалаштир, план урок, планировани, конспект урок | lesson planning lesson plan
dars tuzilish, dars bosqich, структур урок, этап урок | lesson structure
dars boshi, darsni boshla, начало урок, разминк, do now, dars boshida, darsning boshida, boshida | "do now" opening
dars oxiri, darsni yakunla, yakunla, конец урок, итог урок, рефлекси, refleksiya | "exit ticket" closing reflection
chiqish chipta, exit ticket, выходн билет | "exit ticket" "check for understanding"
tushunganini tekshir, tushunishini tekshir, tushunish tekshir, проверка понимани, понял ли, поняли ли, tushundimi, tushunganmi | "check for understanding" "exit ticket"
maqsad, мақсад, цел урок, целей, учебн цел, ta'lim maqsad | learning objectives goals
mezon, rubrika, мезон, критери, рубрик | rubric success criteria
namuna, misol ko'rsat, образец, пример решени, ishlangan misol | worked examples models
tushuntir, тушунтир, объясн, izohla, ma'ruza, лекци | explanation direct instruction
mustaqil ish, mustaqil, самостоятельн, independent | independent practice
mashq, машқ, упражнен, тренир, takrorla, такрорла, повторен | practice "retrieval practice"
xotira, yodda, yod ol, eslab qol, хотира, памят, запомина, заучива | memory "retrieval practice"
yodla, yodlash, ёдла, зубрёж, зубреж | memorization
guruh ish, guruhda, guruhli, juftlik, juft ish, гуруҳ, групп работ, в группах, парн работ, групповую работ, групповой работ, групповая работ | "group work" collaborative
muhokama, munozara, bahs, мунозара, муҳокама, обсужден, дискусси, дебат | discussion
o'qish ko'nikma, kitob o'qi, matn o'qi, o'qishni, чтени, читать, читает, kitobxon | reading
yozish, insho, иншо, письм, сочинени, эссе | writing
lug'at, so'z boylig, атама, термин, словар, лексик | vocabulary
tanqidiy fikr, tanqidiy, критическ мышлени, критическ | critical thinking
ijodkor, kreativ, ижодкор, творчеств, креатив | creativity
muammoli ta'lim, muammo yech, проблемн обучени, решени задач | problem solving inquiry
loyiha, лойиҳа, проект | project-based learning projects
o'yin, didaktik o'yin, ўйин, игр, геймифик, gamifik | games game-based learning
metakognit, метакогнит, o'rganishni o'rgan, учиться учиться | metacognition learning to learn
o'zini baholash, o'z-o'zini baholash, o'zini o'zi baholash, самооценк, самоанализ | self-assessment metacognition
mustaqil o'rganish, avtonomiya, автономи, самостоятельн обучени | learner autonomy self-regulation
tezlik, temp=, вақт, vaqt yetmay, vaqtni, темп урок, нехватк времен, тайм | pacing time
o'tish, переход между | transitions routines
skaffold, qo'llab-quvvatla, қўллаб-қувватла, поддержк, опора | scaffolding support
munosabat, aloqa o'rnat, ishonch, муносабат, ишонч, отношени, довери, контакт | relationships trust
hurmat, ҳурмат, уважени | respect relationships
sinf muhit, muhit=, атмосфер, климат класс, psixologik muhit | classroom culture climate
hissiyot, emotsiya, ҳиссиёт, эмоци, чувств | emotions social emotional learning
ijtimoiy-emotsional, ijtimoiy emotsional, социальн-эмоциональн, социально-эмоциональн | social emotional learning
xavotir, qo'rquv, stress=, хавотир, тревог, страх, стресс | anxiety stress
charcha, toliq, kuyib, выгоран, устал, burnout | burnout wellbeing stress
telefon, gadjet, smartfon, телефон, гаджет | cell phones devices distraction
texnologiya, технолог, kompyuter, компьютер, planshet | technology edtech
sun'iy intellekt, suniy intellekt, нейросет, искусствен интеллект, chatgpt, ИИ= | artificial intelligence AI
onlayn, masofaviy, онлайн, дистанц, удалён | online remote learning
davomat, dars qoldir, kelmay, прогул, пропуск, посещаем | attendance absence
kechik, кечик, опаздыв | tardiness late
yosh o'qituvchi, yangi o'qituvchi, начинающ учител, молод учител, молодой учител | new teachers beginning teachers
hamkasb, kasbiy rivoj, malaka oshir, коллег, повышени квалификац, профессиональн развити | professional development coaching colleagues
dars kuzat, kuzatuv, наблюдени урок, посещени урок | observation coaching feedback
boshlang'ich sinf, boshlang'ich, kichik sinf, начальн класс, начальн школ, младш | elementary primary
o'smir, o'smirlar, подрост, yuqori sinf, старшеклассн, старш класс | adolescents secondary students
maktabgacha, bog'cha, дошкол, детск сад | early childhood
sinf hajmi, katta sinf, наполняемост, большой класс | class size
o'quv dastur, dastur=, программ, curriculum | curriculum
darslik, учебник | textbook
ko'rgazmali, vizual, наглядн, rasm, схема | visuals
taqdimot, slayd, презентац, слайд | presentation slides
matematika, математик, algebra, геометр | math mathematics
tarix, тарих, истори | history
ona tili, adabiyot, литератур, родн язык | literacy literature
ingliz tili, chet tili, иностранн язык, английск | language learners English learners
fizika, kimyo, biologiya, физик, хими, биологи, tabiiy fan | science
adolat, tenglik, адолат, справедлив, равенств | equity fairness
yetakchi, direktor, rahbariyat, директор, администрац, руководств | school leadership principal
yuqori talab, yuqori kutish, высок ожидани, требовательн | high expectations
o'zgaruvchan fikr, o'sish tafakkur, growth mindset, мышлени роста | "growth mindset"
samaradorlik, samarali, самарали, эффективн, effekt | effective effect size
tadqiqot, isbot, dalil, исследовани, доказательн | research evidence
o'qituvchi ovoz, ovoz=, ovozini, голос | teacher voice presence
eslatma, konspekt, daftar, тетрад, конспект | note-taking notebooks
o'qishga undash, kitob sevg, любов к чтени | reading motivation
ta'lim sifati, sifat=, качеств образовани | teaching quality
`

type glossEntry struct {
	keys  [][]string // har kalit: kanonik so'z o'zaklari
	exact [][]bool   // o'zak butun so'z bo'lishi shartmi
	en    string
}

var glossary = func() []glossEntry {
	var out []glossEntry
	for _, line := range strings.Split(glossaryText, "\n") {
		left, en, ok := strings.Cut(line, "|")
		if !ok {
			continue
		}
		e := glossEntry{en: strings.TrimSpace(en)}
		for _, k := range strings.Split(left, ",") {
			k = strings.TrimSpace(k)
			if k == "" {
				continue
			}
			whole := strings.HasSuffix(k, "=")
			k = strings.TrimSuffix(k, "=")
			ws := canonWords(k)
			if len(ws) == 0 {
				continue
			}
			ex := make([]bool, len(ws))
			ex[len(ws)-1] = whole
			if len(ws) == 1 && !whole && utf8.RuneCountInString(ws[0]) < 4 {
				ex[0] = true
			}
			e.keys = append(e.keys, ws)
			e.exact = append(e.exact, ex)
		}
		if len(e.keys) > 0 && e.en != "" {
			out = append(out, e)
		}
	}
	return out
}()

// glossaryEnglish — savoldagi o'zbek/rus pedagogik atamalarning inglizcha kalit so'zlari (takrorsiz, savoldagi tartibda).
// Hech narsa topilmasa "" qaytadi.
func glossaryEnglish(q string) string {
	words := canonWords(q)
	type hit struct {
		pos int
		en  string
	}
	var hits []hit
	for _, e := range glossary {
		best := -1
		for ki, key := range e.keys {
			for i := 0; i+len(key) <= len(words); i++ {
				okk := true
				for j, stem := range key {
					w := words[i+j]
					if e.exact[ki][j] {
						okk = w == stem
					} else {
						okk = strings.HasPrefix(w, stem)
					}
					if !okk {
						break
					}
				}
				if okk && (best < 0 || i < best) {
					best = i
				}
			}
		}
		if best >= 0 {
			hits = append(hits, hit{best, e.en})
		}
	}
	// savoldagi o'rni bo'yicha (insertion sort: ro'yxat qisqa)
	for i := 1; i < len(hits); i++ {
		for j := i; j > 0 && hits[j].pos < hits[j-1].pos; j-- {
			hits[j], hits[j-1] = hits[j-1], hits[j]
		}
	}
	seen := map[string]bool{}
	var out []string
	for _, h := range hits {
		for _, w := range enTokens(h.en) {
			lw := strings.ToLower(w)
			if !seen[lw] {
				seen[lw] = true
				out = append(out, w)
			}
		}
	}
	return strings.Join(out, " ")
}

// enTokens — inglizcha kalit so'zlar: qo'shtirnoqdagi ibora bitta bo'lak bo'lib qoladi (`"cold call" questioning`).
func enTokens(s string) []string {
	var out []string
	for s = strings.TrimSpace(s); s != ""; s = strings.TrimSpace(s) {
		if s[0] == '"' {
			if j := strings.IndexByte(s[1:], '"'); j >= 0 {
				out = append(out, s[:j+2])
				s = s[j+2:]
				continue
			}
			s = s[1:]
			continue
		}
		i := strings.IndexAny(s, " \t\n\"")
		if i < 0 {
			out = append(out, s)
			break
		}
		out = append(out, s[:i])
		s = s[i:]
	}
	return out
}
