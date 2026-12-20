package db

import (
	"database/sql"
	"encoding/json"
	"time"

	"github.com/khusanabdukarimov/o-quv-ai-hakaton/backend/internal/auth"
)

type seedUser struct {
	username, fullName, subject, grades, region, color, bio string
}

var seedUsers = []seedUser{
	{"dilnoza", "Dilnoza Karimova", "Matematika", "5–9-sinf", "Toshkent", "#F59E0B", "Matematika o'qituvchisi, 15 yillik tajriba. Murakkab mavzularni oddiy misollar bilan tushuntiraman."},
	{"bekzod", "Bekzod Rahimov", "Fizika", "9–11-sinf", "Samarqand", "#3B82F6", "Fizikani tajribalar orqali o'rgataman. Olimpiadaga tayyorlov."},
	{"madina", "Madina Yusupova", "Ona tili va adabiyot", "5–7-sinf", "Farg'ona", "#EC4899", "Kitob o'qishni sevdirish — asosiy maqsadim."},
	{"sardor", "Sardor Tursunov", "Ingliz tili", "1–4-sinf", "Buxoro", "#10B981", "Boshlang'ich sinflarda o'yin orqali ingliz tili."},
}

type seedPost struct {
	author, text string
	likes        []string
	comments     [][2]string // {author, text}
}

var seedPosts = []seedPost{
	{"dilnoza", "Kasrlarni pitsa bo'laklari bilan tushuntirib ko'ring — 5-sinf o'quvchilari 10 daqiqada tushunib olishdi! 🍕 #metodika #matematika",
		[]string{"bekzod", "madina", "sardor"}, [][2]string{{"sardor", "Zo'r g'oya, ingliz tilida ham sanashni shunday o'rgatsa bo'ladi!"}}},
	{"bekzod", "Bugun 9-sinfda Nyutonning uchinchi qonunini havo shari va ip bilan ko'rsatdim. Darslikdagi rasmdan ko'ra 100 barobar ta'sirli. #fizika #tajriba",
		[]string{"dilnoza"}, [][2]string{{"dilnoza", "Videoga olib, Shorts'ga joylang!"}}},
	{"madina", "Har dars boshida 5 daqiqa \"erkin o'qish\" qilyapmiz. Bir oyda sinfda kitob o'qiydiganlar soni ikki baravar oshdi. #adabiyot #odatlar",
		[]string{"dilnoza", "bekzod", "sardor"}, nil},
	{"sardor", "1-sinflar uchun \"Simon says\" o'yini — buyruq fe'llarini yodlashning eng qiziqarli usuli. Kim sinab ko'rgan? #inglizTili #oyin",
		[]string{"madina"}, [][2]string{{"madina", "Biz ham o'ynaymiz, bolalar juda yaxshi ko'rishadi."}}},
	{"dilnoza", "Savol hamkasblarga: nazorat ishidan keyin xatolar ustida qanday ishlaysiz? Men \"xato daftari\" yuritishni boshladim. #metodika",
		[]string{"bekzod"}, nil},
}

type seedVideo struct {
	author, kind, title, desc, subject, grade, gradient string
	dur, views                                          int
	tags                                                []string
	chapters                                            []map[string]any
	likes                                               []string
}

var seedVideos = []seedVideo{
	{"dilnoza", "short", "Kasrlarni 30 soniyada tushuntirish", "5-sinf uchun oddiy usul", "Matematika", "5-sinf", "linear-gradient(135deg,#F59E0B,#EF4444)", 30, 1520, []string{"kasrlar"}, nil, []string{"bekzod", "sardor"}},
	{"bekzod", "short", "Havo shari va reaktiv harakat", "Nyutonning 3-qonuni amalda", "Fizika", "9-sinf", "linear-gradient(135deg,#3B82F6,#8B5CF6)", 45, 2310, []string{"tajriba", "nyuton"}, nil, []string{"dilnoza", "madina"}},
	{"madina", "short", "Alisher Navoiydan 1 ta g'azal — 1 daqiqada", "G'azalni tahlil qilishning tezkor usuli", "Ona tili va adabiyot", "7-sinf", "linear-gradient(135deg,#EC4899,#F97316)", 60, 980, []string{"navoiy"}, nil, []string{"dilnoza"}},
	{"sardor", "short", "Ranglar qo'shig'i — 1-sinf", "Ingliz tilida ranglarni qo'shiq bilan yodlaymiz", "Ingliz tili", "1-sinf", "linear-gradient(135deg,#10B981,#06B6D4)", 40, 3100, []string{"ranglar", "qoshiq"}, nil, []string{"madina", "bekzod"}},
	{"dilnoza", "long", "Tenglamalar: 7-sinf uchun to'liq dars", "Chiziqli tenglamalarni yechishning bosqichma-bosqich usuli va sinfda ishlatish uchun mashqlar.", "Matematika", "7-sinf", "linear-gradient(135deg,#F59E0B,#FCD34D)", 1260, 4820, []string{"tenglama", "dars"},
		[]map[string]any{{"start": 0, "title": "Kirish", "points": []string{"Tenglama nima?"}}, {"start": 240, "title": "Bir noma'lumli tenglama", "points": []string{"Ikki tomonga bir xil amal", "Tekshirish"}}, {"start": 780, "title": "Mashqlar", "points": []string{"Sinf uchun 5 ta topshiriq"}}}, []string{"bekzod", "madina", "sardor"}},
	{"bekzod", "long", "Olimpiadaga tayyorlov: mexanika", "Viloyat olimpiadasi masalalarini birga yechamiz.", "Fizika", "10–11-sinf", "linear-gradient(135deg,#1E3A8A,#3B82F6)", 2400, 3150, []string{"olimpiada", "mexanika"},
		[]map[string]any{{"start": 0, "title": "Masala shartini tahlil qilish", "points": []string{"Chizma chizish"}}, {"start": 900, "title": "Energiya saqlanishi", "points": []string{"Qachon qo'llash mumkin"}}}, []string{"dilnoza"}},
	{"madina", "long", "O'quvchini kitobga qanday qiziqtirish mumkin?", "Ota-onalar va o'qituvchilar uchun amaliy maslahatlar.", "Ona tili va adabiyot", "5–7-sinf", "linear-gradient(135deg,#BE185D,#EC4899)", 1500, 2600, []string{"metodika", "kitobxonlik"},
		[]map[string]any{{"start": 0, "title": "Muammo", "points": []string{"Nega bolalar o'qimaydi"}}, {"start": 600, "title": "5 ta usul", "points": []string{"Erkin o'qish", "Kitob klubi"}}}, []string{"sardor", "dilnoza"}},
	{"sardor", "long", "Boshlang'ich sinfda ingliz tili: o'yinlar to'plami", "10 ta sinfda sinalgan o'yin, har biri uchun ko'rsatma.", "Ingliz tili", "1–4-sinf", "linear-gradient(135deg,#047857,#10B981)", 1800, 1900, []string{"oyin", "metodika"},
		[]map[string]any{{"start": 0, "title": "Nega o'yin?", "points": []string{"Motivatsiya"}}, {"start": 420, "title": "Simon says", "points": []string{"Buyruq fe'llari"}}}, []string{"madina"}},
}

var seedFollows = [][2]string{
	{"bekzod", "dilnoza"}, {"madina", "dilnoza"}, {"sardor", "dilnoza"},
	{"dilnoza", "bekzod"}, {"madina", "bekzod"},
	{"dilnoza", "madina"}, {"sardor", "madina"},
	{"madina", "sardor"},
}

// SeedIfEmpty baza bo'sh bo'lsa namunaviy ma'lumotlarni qo'shadi. Barcha parollar: parol123.
func SeedIfEmpty(d *sql.DB, tagsOf func(string) []string) (bool, error) {
	var n int
	if err := d.QueryRow(`SELECT COUNT(*) FROM users`).Scan(&n); err != nil {
		return false, err
	}
	if n > 0 {
		return false, nil
	}
	hash, err := auth.HashPassword("parol123")
	if err != nil {
		return false, err
	}
	tx, err := d.Begin()
	if err != nil {
		return false, err
	}
	defer tx.Rollback()

	base := time.Now().UTC().Add(-48 * time.Hour)
	tick := 0
	ts := func() string { tick++; return base.Add(time.Duration(tick) * 37 * time.Minute).Format(time.RFC3339) }
	uid := func(u string) string { return "u_" + u }

	for _, u := range seedUsers {
		if _, err := tx.Exec(`INSERT INTO users (id,username,password_hash,full_name,role,subject,grades,region,bio,avatar_color,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`,
			uid(u.username), u.username, hash, u.fullName, "teacher", u.subject, u.grades, u.region, u.bio, u.color, ts()); err != nil {
			return false, err
		}
	}
	for _, f := range seedFollows {
		if _, err := tx.Exec(`INSERT INTO follows VALUES (?,?,?)`, uid(f[0]), uid(f[1]), ts()); err != nil {
			return false, err
		}
	}
	subjectOf := map[string]string{}
	for _, u := range seedUsers {
		subjectOf[u.username] = u.subject
	}
	for _, v := range seedVideos {
		id := NewID("v")
		tags, _ := json.Marshal(v.tags)
		ch := v.chapters
		if ch == nil {
			ch = []map[string]any{}
		}
		chJSON, _ := json.Marshal(ch)
		if _, err := tx.Exec(`INSERT INTO videos (id,author_id,kind,title,description,poster_gradient,duration_sec,subject,grade,tags,chapters,views,created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`,
			id, uid(v.author), v.kind, v.title, v.desc, v.gradient, v.dur, v.subject, v.grade, string(tags), string(chJSON), v.views, ts()); err != nil {
			return false, err
		}
		for _, l := range v.likes {
			if _, err := tx.Exec(`INSERT INTO likes VALUES ('video',?,?,?)`, id, uid(l), ts()); err != nil {
				return false, err
			}
		}
	}
	if err := seedRealVideos(tx, ts); err != nil { // seed_real.go: haqiqiy metod videolari
		return false, err
	}
	if err := seedExtras(tx, hash, ts()); err != nil {
		return false, err
	}
	for _, p := range seedPosts {
		id := NewID("p")
		tags, _ := json.Marshal(tagsOf(p.text))
		if _, err := tx.Exec(`INSERT INTO posts (id,author_id,text,subject,tags,created_at) VALUES (?,?,?,?,?,?)`,
			id, uid(p.author), p.text, subjectOf[p.author], string(tags), ts()); err != nil {
			return false, err
		}
		for _, l := range p.likes {
			if _, err := tx.Exec(`INSERT INTO likes VALUES ('post',?,?,?)`, id, uid(l), ts()); err != nil {
				return false, err
			}
		}
		for _, c := range p.comments {
			if _, err := tx.Exec(`INSERT INTO comments (id,target_type,target_id,author_id,text,created_at) VALUES (?,?,?,?,?,?)`,
				NewID("c"), "post", id, uid(c[0]), c[1], ts()); err != nil {
				return false, err
			}
		}
	}
	if err := tx.Commit(); err != nil {
		return false, err
	}
	return true, SeedDemoActivity(d) // events.go: is_demo=1 sintetik faollik
}
