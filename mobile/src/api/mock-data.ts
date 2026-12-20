// Prototipdan olingan namunaviy ma'lumotlar (backend seed bilan bir xil o'qituvchilar).
// Avtomatik yaratilgan; author maydoni username — mock.ts uni UserBrief ga aylantiradi.
import type { User } from './types';

export const SEED_USERS: Omit<User, 'posts_count' | 'videos_count' | 'is_following'>[] = [
  {
    "id": "u_dilnoza",
    "username": "dilnoza",
    "role": "teacher",
    "avatar_url": "",
    "full_name": "Dilnoza Karimova",
    "subject": "Matematika",
    "grades": "5–9-sinf",
    "region": "Toshkent",
    "avatar_color": "#F59E0B",
    "bio": "12 yillik tajriba. Kasrlar va geometriyani o'yinlar orqali tushuntiraman. «Matematika qo'rqinchli emas» loyihasi muallifi.",
    "followers_count": 1840,
    "following_count": 212,
    "created_at": "2026-09-01T00:00:00Z"
  },
  {
    "id": "u_bekzod",
    "username": "bekzod",
    "role": "teacher",
    "avatar_url": "",
    "full_name": "Bekzod Rahimov",
    "subject": "Fizika",
    "grades": "9–11-sinf",
    "region": "Samarqand",
    "avatar_color": "#3B82F6",
    "bio": "Fizikani uydagi oddiy buyumlar bilan tajribalar orqali o'rgataman. DTM tayyorlov bo'yicha maslahatlar.",
    "followers_count": 2650,
    "following_count": 180,
    "created_at": "2026-09-01T00:00:00Z"
  },
  {
    "id": "u_madina",
    "username": "madina",
    "role": "teacher",
    "avatar_url": "",
    "full_name": "Madina Yusupova",
    "subject": "Ona tili va adabiyot",
    "grades": "5–7-sinf",
    "region": "Farg'ona",
    "avatar_color": "#EC4899",
    "bio": "Kitobxonlik klubi asoschisi. Har hafta o'quvchilar bilan bitta asarni muhokama qilamiz.",
    "followers_count": 1320,
    "following_count": 304,
    "created_at": "2026-09-01T00:00:00Z"
  },
  {
    "id": "u_sardor",
    "username": "sardor",
    "role": "teacher",
    "avatar_url": "",
    "full_name": "Sardor Tursunov",
    "subject": "Ingliz tili",
    "grades": "1–4-sinf",
    "region": "Buxoro",
    "avatar_color": "#10B981",
    "bio": "Boshlang'ich sinflarga ingliz tilini qo'shiq va rolli o'yinlar orqali o'rgataman.",
    "followers_count": 980,
    "following_count": 150,
    "created_at": "2026-09-01T00:00:00Z"
  }
];

export const SEED_POSTS = [
  {
    "id": "p1",
    "author": "dilnoza",
    "text": "Bugun 6-sinfda kasrlarni pizza bo'laklari bilan tushuntirdim. Qog'ozdan doira kesib, har bir guruhga «buyurtma» berdik: 3/8 va 2/8 ni qo'shing. Hatto eng jim o'quvchi ham qo'l ko'tardi. #kasrlar #oyinliTalim",
    "image_url": "",
    "subject": "Matematika",
    "tags": [
      "kasrlar",
      "oyinlitalim"
    ],
    "like_count": 148,
    "liked": false,
    "created_at": "2026-12-20T04:00:00Z"
  },
  {
    "id": "p2",
    "author": "bekzod",
    "text": "Savol hamkasblarga: 9-sinfda Nyutonning uchinchi qonunini qanday ko'rsatasiz? Men sharni puflab, ip bo'ylab «raketa» qilib uchiraman. Boshqa arzon tajribalar bormi? #fizika #tajriba",
    "image_url": "",
    "subject": "Fizika",
    "tags": [
      "fizika",
      "tajriba"
    ],
    "like_count": 96,
    "liked": false,
    "created_at": "2026-12-20T01:00:00Z"
  },
  {
    "id": "p3",
    "author": "madina",
    "text": "Metod: «Uch savol» chiptasi. Dars oxirida har bir o'quvchi qog'ozga yozadi:\n1) Bugun nimani o'rgandim?\n2) Nima tushunarsiz qoldi?\n3) Nimani ko'proq bilmoqchiman?\n5 daqiqa vaqt oladi, lekin keyingi darsni rejalashtirishga juda yordam beradi. #metodika #baholash",
    "image_url": "",
    "subject": "Metodika",
    "tags": [
      "metodika",
      "baholash"
    ],
    "like_count": 231,
    "liked": false,
    "created_at": "2026-12-19T21:00:00Z"
  },
  {
    "id": "p4",
    "author": "sardor",
    "text": "2-sinflar bilan «Do'konda» rolli o'yini o'tkazdik: biri sotuvchi, biri xaridor. «How much is it?» degan jumlani 20 daqiqada hamma yodlab oldi. Rolli o'yin darsning eng kuchli qismi. #rolliOyin #englishForKids",
    "image_url": "",
    "subject": "Ingliz tili",
    "tags": [
      "rollioyin",
      "englishforkids"
    ],
    "like_count": 77,
    "liked": false,
    "created_at": "2026-12-19T10:00:00Z"
  },
  {
    "id": "p5",
    "author": "dilnoza",
    "text": "Ota-onalar majlisini «ko'rgazma» shaklida o'tkazdim: har bir o'quvchi o'z daftari va loyihasini ko'rsatdi. Kelganlar soni 2 baravar oshdi. #otaOnalar",
    "image_url": "",
    "subject": "Sinf rahbarligi",
    "tags": [
      "otaonalar"
    ],
    "like_count": 189,
    "liked": false,
    "created_at": "2026-12-19T00:00:00Z"
  },
  {
    "id": "p6",
    "author": "bekzod",
    "text": "DTM ga tayyorlanayotgan 11-sinflar uchun maslahat: formulani yodlashdan oldin birliklarni tekshirishni o'rgating. Ko'p xatolar shunchaki m/s va km/soat aralashuvidan chiqadi. #DTM #fizika",
    "image_url": "",
    "subject": "Fizika",
    "tags": [
      "dtm",
      "fizika"
    ],
    "like_count": 312,
    "liked": false,
    "created_at": "2026-12-18T08:00:00Z"
  },
  {
    "id": "p7",
    "author": "madina",
    "text": "Bu hafta kitobxonlik klubida Abdulla Qodiriyning «O'tkan kunlar» asaridan parcha o'qidik. O'quvchilar Otabek o'rniga xat yozishdi. Ijodiy yozuv adabiyotni jonlantiradi. #kitobxonlik",
    "image_url": "",
    "subject": "Ona tili va adabiyot",
    "tags": [
      "kitobxonlik"
    ],
    "like_count": 164,
    "liked": false,
    "created_at": "2026-12-17T08:00:00Z"
  }
];

export const SEED_VIDEOS = [
  {
    "id": "s1",
    "kind": "short",
    "author": "dilnoza",
    "title": "Pifagor teoremasini 30 soniyada ko'rsataman: kvadratlar yuzasi bilan",
    "description": "#geometriya #7sinf",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(160deg,#F59E0B,#EF4444)",
    "duration_sec": 15,
    "subject": "Matematika",
    "grade": "7-sinf",
    "tags": [
      "geometriya",
      "7sinf"
    ],
    "chapters": [],
    "views": 18400,
    "like_count": 1240,
    "liked": false,
    "created_at": "2026-12-20T02:00:00Z"
  },
  {
    "id": "s2",
    "kind": "short",
    "author": "bekzod",
    "title": "Mayatnik davri ipning uzunligiga bog'liq, massaga emas. Sinfda tekshirib ko'ring",
    "description": "#tajriba #mexanika",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(160deg,#1E3A8A,#3B82F6)",
    "duration_sec": 22,
    "subject": "Fizika",
    "grade": "9-sinf",
    "tags": [
      "tajriba",
      "mexanika"
    ],
    "chapters": [],
    "views": 9100,
    "like_count": 892,
    "liked": false,
    "created_at": "2026-12-19T19:00:00Z"
  },
  {
    "id": "s3",
    "kind": "short",
    "author": "madina",
    "title": "\"O'yla, juftlash, ulash\" usuli: 3 qadam, 5 daqiqa, butun sinf faol",
    "description": "#metodika #faolusul",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(160deg,#4C1D95,#8B5CF6)",
    "duration_sec": 29,
    "subject": "Metodika",
    "grade": "O'qituvchilar uchun",
    "tags": [
      "metodika",
      "faolusul"
    ],
    "chapters": [],
    "views": 31000,
    "like_count": 2310,
    "liked": false,
    "created_at": "2026-12-19T12:00:00Z"
  },
  {
    "id": "s4",
    "kind": "short",
    "author": "sardor",
    "title": "Hayvonlar nomini qo'shiq bilan yodlaymiz: cat, dog, bird",
    "description": "#english #boshlangich",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(160deg,#047857,#10B981)",
    "duration_sec": 36,
    "subject": "Ingliz tili",
    "grade": "2-sinf",
    "tags": [
      "english",
      "boshlangich"
    ],
    "chapters": [],
    "views": 22000,
    "like_count": 1780,
    "liked": false,
    "created_at": "2026-12-19T05:00:00Z"
  },
  {
    "id": "s5",
    "kind": "short",
    "author": "bekzod",
    "title": "Atom tuzilishi: elektronlar qobiqlarda qanday joylashadi",
    "description": "#atom #10sinf",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(160deg,#1E3A8A,#3B82F6)",
    "duration_sec": 43,
    "subject": "Fizika",
    "grade": "10-sinf",
    "tags": [
      "atom",
      "10sinf"
    ],
    "chapters": [],
    "views": 12200,
    "like_count": 1105,
    "liked": false,
    "created_at": "2026-12-18T22:00:00Z"
  },
  {
    "id": "s6",
    "kind": "short",
    "author": "madina",
    "title": "Unli va undosh tovushlarni rang bilan ajratish o'yini",
    "description": "#onatili #oyin",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(160deg,#BE185D,#EC4899)",
    "duration_sec": 50,
    "subject": "Ona tili",
    "grade": "5-sinf",
    "tags": [
      "onatili",
      "oyin"
    ],
    "chapters": [],
    "views": 5700,
    "like_count": 640,
    "liked": false,
    "created_at": "2026-12-18T15:00:00Z"
  },
  {
    "id": "s7",
    "kind": "short",
    "author": "dilnoza",
    "title": "Kasrlarni pitsa bilan tushuntirish: 1/2, 1/4 va 3/4",
    "description": "#kasrlar #5sinf",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(160deg,#F59E0B,#EF4444)",
    "duration_sec": 17,
    "subject": "Matematika",
    "grade": "5-sinf",
    "tags": [
      "kasrlar",
      "5sinf"
    ],
    "chapters": [],
    "views": 11000,
    "like_count": 960,
    "liked": false,
    "created_at": "2026-12-18T08:00:00Z"
  },
  {
    "id": "s8",
    "kind": "short",
    "author": "bekzod",
    "title": "To'lqin uzunligi va chastota: ikkalasi bir ekranda",
    "description": "#tolqin #11sinf",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(160deg,#1E3A8A,#3B82F6)",
    "duration_sec": 24,
    "subject": "Fizika",
    "grade": "11-sinf",
    "tags": [
      "tolqin",
      "11sinf"
    ],
    "chapters": [],
    "views": 6300,
    "like_count": 720,
    "liked": false,
    "created_at": "2026-12-18T01:00:00Z"
  },
  {
    "id": "v1",
    "kind": "long",
    "author": "dilnoza",
    "title": "Flipped classroom: darsni teskari tashkil qilish bo'yicha to'liq qo'llanma",
    "description": "Uyda video, sinfda amaliyot. Bu videoda flipped classroom metodini 7-sinf matematika darsida qanday qo'llaganimni bosqichma-bosqich ko'rsataman.\nYuklab olinadigan dars rejasi namunasi izohlarda.",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(135deg,#2563EB,#0EA5E9)",
    "duration_sec": 1122,
    "subject": "O'qitish metodlari",
    "grade": "",
    "tags": [
      "O'qitish metodlari",
      "Matematika"
    ],
    "chapters": [
      {
        "start": 0,
        "title": "Kirish: nega teskari dars?",
        "points": [
          "An'anaviy darsda vaqtning 70% tushuntirishga ketadi",
          "Flipped: tushuntirish uyda, amaliyot sinfda",
          "O'quvchi o'z tezligida o'rganadi"
        ]
      },
      {
        "start": 190,
        "title": "Uy uchun video tayyorlash",
        "points": [
          "5–8 daqiqadan oshmasin",
          "Har videoda bitta mavzu",
          "Oxirida 2 ta tekshiruv savoli"
        ]
      },
      {
        "start": 470,
        "title": "Sinfdagi 45 daqiqa",
        "points": [
          "10 daq: savollar va tushunmovchiliklar",
          "25 daq: guruhlarda masala yechish",
          "10 daq: qisqa test"
        ]
      },
      {
        "start": 790,
        "title": "Natijalar va xatolar",
        "points": [
          "Birinchi oy: 40% o'quvchi videoni ko'rmadi",
          "Yechim: videoni dars boshida 3 daqiqada takrorlash",
          "Chorak oxirida o'rtacha baho 3,6 → 4,1"
        ]
      }
    ],
    "views": 24000,
    "like_count": 1440,
    "liked": false,
    "created_at": "2026-12-17T06:00:00Z",
    "big": "↺"
  },
  {
    "id": "v2",
    "kind": "long",
    "author": "bekzod",
    "title": "Fizikani tajribalar orqali o'qitish: 5 ta arzon laboratoriya ishi",
    "description": "Maktabda laboratoriya jihozlari yo'qmi? Shisha, ip, magnit va telefon bilan 5 ta tajriba.",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(135deg,#1E3A8A,#3B82F6)",
    "duration_sec": 1498,
    "subject": "Fizika",
    "grade": "",
    "tags": [
      "Fizika",
      "O'qitish metodlari"
    ],
    "chapters": [
      {
        "start": 0,
        "title": "Nega tajriba muhim",
        "points": [
          "Ko'rgan narsa yodda qoladi",
          "Formula emas, hodisadan boshlang"
        ]
      },
      {
        "start": 240,
        "title": "Mayatnik va telefon sekundomeri",
        "points": [
          "Ip uzunligi va davr bog'liqligi",
          "Natijalarni jadvalga yozish"
        ]
      },
      {
        "start": 610,
        "title": "Nyutonning 2-qonuni aravacha bilan",
        "points": [
          "O'yinchoq mashina + rezina",
          "Massani o'zgartirib tezlanishni kuzatish"
        ]
      },
      {
        "start": 1050,
        "title": "Xavfsizlik va baholash",
        "points": [
          "Har guruhga rol: o'lchovchi, yozuvchi, ma'ruzachi",
          "Baholash mezonlari jadvali"
        ]
      }
    ],
    "views": 18000,
    "like_count": 1080,
    "liked": false,
    "created_at": "2026-12-13T06:00:00Z",
    "big": "F=ma"
  },
  {
    "id": "v3",
    "kind": "long",
    "author": "madina",
    "title": "O'qish savodxonligi: matn bilan ishlashning 6 ta strategiyasi",
    "description": "PIRLS tipidagi topshiriqlarga tayyorlash: oldindan bashorat, savol berish, xulosa chiqarish va boshqalar.",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(135deg,#BE185D,#EC4899)",
    "duration_sec": 984,
    "subject": "Ona tili",
    "grade": "",
    "tags": [
      "Ona tili",
      "O'qitish metodlari"
    ],
    "chapters": [
      {
        "start": 0,
        "title": "O'quvchi nega matnni tushunmaydi",
        "points": [
          "O'qiydi, lekin fikrni ilg'amaydi",
          "Strategiyalarni ochiq o'rgatish kerak"
        ]
      },
      {
        "start": 200,
        "title": "Bashorat va savol berish",
        "points": [
          "Sarlavhadan mazmunni taxmin qilish",
          "Matn davomida 'nega?' savollari"
        ]
      },
      {
        "start": 520,
        "title": "Xulosa va qayta hikoya",
        "points": [
          "3 jumlada xulosa",
          "Rasmli qayta hikoya kartochkalari"
        ]
      },
      {
        "start": 800,
        "title": "Uyga vazifa g'oyalari",
        "points": [
          "Oilaviy o'qish kundaligi",
          "Haftalik kitob klubi"
        ]
      }
    ],
    "views": 31000,
    "like_count": 1860,
    "liked": false,
    "created_at": "2026-12-18T06:00:00Z",
    "big": "Aa"
  },
  {
    "id": "v4",
    "kind": "long",
    "author": "sardor",
    "title": "Boshlang'ich sinfda ingliz tili: o'yin orqali so'z boyligi",
    "description": "TPR (Total Physical Response) va qo'shiqlar bilan 1–4-sinflar uchun dars namunalari.",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(135deg,#047857,#10B981)",
    "duration_sec": 765,
    "subject": "Ingliz tili",
    "grade": "",
    "tags": [
      "Ingliz tili",
      "O'qitish metodlari"
    ],
    "chapters": [
      {
        "start": 0,
        "title": "TPR nima",
        "points": [
          "So'z + harakat = tez eslab qolish",
          "Bolalar gapirishdan oldin tinglaydi"
        ]
      },
      {
        "start": 180,
        "title": "Qo'shiq va qofiyalar",
        "points": [
          "Har dars bitta qo'shiq",
          "Ritm bilan so'z takrorlash"
        ]
      },
      {
        "start": 420,
        "title": "Flashcard o'yinlari",
        "points": [
          "'Nima yo'qoldi?' o'yini",
          "Jamoa musobaqasi"
        ]
      },
      {
        "start": 640,
        "title": "Ota-onalar bilan ishlash",
        "points": [
          "Uyda 5 daqiqalik mashq",
          "Telegram guruhda audio"
        ]
      }
    ],
    "views": 9800,
    "like_count": 588,
    "liked": false,
    "created_at": "2026-12-15T06:00:00Z",
    "big": "ABC"
  },
  {
    "id": "v5",
    "kind": "long",
    "author": "dilnoza",
    "title": "Formativ baholash: dars davomida tushunishni tekshirishning 10 usuli",
    "description": "Svetofor kartochkalari, chiqish chiptasi, mini doska va boshqa usullar — har biri amaliy misol bilan.",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(135deg,#7C2D12,#F59E0B)",
    "duration_sec": 1310,
    "subject": "Baholash",
    "grade": "",
    "tags": [
      "Baholash",
      "O'qitish metodlari"
    ],
    "chapters": [
      {
        "start": 0,
        "title": "Summativ va formativ farqi",
        "points": [
          "Formativ: o'rganish UCHUN baholash",
          "Baho qo'yish shart emas"
        ]
      },
      {
        "start": 260,
        "title": "Svetofor va mini doska",
        "points": [
          "Qizil / sariq / yashil kartochka",
          "Har bir o'quvchi javobi ko'rinadi"
        ]
      },
      {
        "start": 700,
        "title": "Chiqish chiptasi",
        "points": [
          "Dars oxirida 1 savol",
          "Ertangi darsni shunga qarab rejalash"
        ]
      },
      {
        "start": 1050,
        "title": "Raqamli variantlar",
        "points": [
          "Telefon orqali tezkor so'rov",
          "Natijani sinfga ko'rsatish"
        ]
      }
    ],
    "views": 27000,
    "like_count": 1620,
    "liked": false,
    "created_at": "2026-12-06T06:00:00Z",
    "big": "✓"
  },
  {
    "id": "v6",
    "kind": "long",
    "author": "bekzod",
    "title": "Sinfni boshqarish: shovqinli sinfda tartib o'rnatish",
    "description": "Qoidalarni o'quvchilar bilan birga yozish, signal tizimi va ijobiy rag'bat. 11-sinflar bilan ham ishlaydi.",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(135deg,#334155,#64748B)",
    "duration_sec": 1046,
    "subject": "Sinfni boshqarish",
    "grade": "",
    "tags": [
      "Sinfni boshqarish"
    ],
    "chapters": [
      {
        "start": 0,
        "title": "Birinchi 5 daqiqa hal qiladi",
        "points": [
          "Eshik oldida kutib olish",
          "Doskada 'boshlash topshirig'i'"
        ]
      },
      {
        "start": 230,
        "title": "Qoidalarni birga yozish",
        "points": [
          "5 tadan ko'p bo'lmasin",
          "Hamma imzo qo'yadi"
        ]
      },
      {
        "start": 560,
        "title": "Signal tizimi",
        "points": [
          "Qo'l ko'tarish = jimlik",
          "Ovoz ko'tarmasdan boshqarish"
        ]
      },
      {
        "start": 850,
        "title": "Qiyin vaziyatlar",
        "points": [
          "Shaxsan, dars tashqarisida suhbat",
          "Ota-ona bilan aloqa rejasi"
        ]
      }
    ],
    "views": 42000,
    "like_count": 2520,
    "liked": false,
    "created_at": "2026-11-20T06:00:00Z",
    "big": "!"
  },
  {
    "id": "v7",
    "kind": "long",
    "author": "dilnoza",
    "title": "Kasrlarni vizual tushuntirish: pitsa, chiziq va maydon modellari",
    "description": "5–6-sinflar uchun kasrlar mavzusini qog'oz, rangli qalam va bitta doska bilan qanday tushuntirish mumkin.",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(135deg,#B45309,#FBBF24)",
    "duration_sec": 842,
    "subject": "Matematika",
    "grade": "",
    "tags": [
      "Matematika"
    ],
    "chapters": [
      {
        "start": 0,
        "title": "Kasr qayerda qiyin",
        "points": [
          "Abstrakt belgi, hayotiy ma'no yo'q",
          "Model → rasm → belgi tartibi"
        ]
      },
      {
        "start": 210,
        "title": "Pitsa modeli",
        "points": [
          "Teng bo'laklar tushunchasi",
          "Kasrlarni taqqoslash"
        ]
      },
      {
        "start": 480,
        "title": "Son chizig'i",
        "points": [
          "Kasr ham son ekanini ko'rsatish",
          "1 dan katta kasrlar"
        ]
      },
      {
        "start": 690,
        "title": "Mustahkamlash o'yini",
        "points": [
          "Juftlikda kartochka moslash",
          "5 daqiqalik test"
        ]
      }
    ],
    "views": 15000,
    "like_count": 900,
    "liked": false,
    "created_at": "2026-12-16T06:00:00Z",
    "big": "½"
  },
  {
    "id": "v8",
    "kind": "long",
    "author": "bekzod",
    "title": "Elektr zanjirlari: simulyatorlar bilan interaktiv dars",
    "description": "Bepul onlayn simulyatorlar yordamida Om qonunini o'rgatish. Internet sekin bo'lsa nima qilish kerakligi ham bor.",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(135deg,#0F172A,#2563EB)",
    "duration_sec": 1205,
    "subject": "Fizika",
    "grade": "",
    "tags": [
      "Fizika",
      "Raqamli vositalar"
    ],
    "chapters": [
      {
        "start": 0,
        "title": "Nega simulyator",
        "points": [
          "Xavfsiz va arzon",
          "Xato qilish mumkin"
        ]
      },
      {
        "start": 260,
        "title": "Om qonuni tajribasi",
        "points": [
          "Kuchlanishni o'zgartirib tokni o'lchash",
          "Grafik chizish"
        ]
      },
      {
        "start": 640,
        "title": "Ketma-ket va parallel",
        "points": [
          "Lampalar yorqinligini solishtirish",
          "Bashorat → tekshirish"
        ]
      },
      {
        "start": 980,
        "title": "Oflayn variant",
        "points": [
          "Batareya, sim, lampochka",
          "Ish varaqasi namunasi"
        ]
      }
    ],
    "views": 7200,
    "like_count": 432,
    "liked": false,
    "created_at": "2026-11-29T06:00:00Z",
    "big": "Ω"
  },
  {
    "id": "v9",
    "kind": "long",
    "author": "madina",
    "title": "Insho yozishni o'rgatish: rejadan tayyor matngacha",
    "description": "Fikrlar xaritasi, 'gamburger' tuzilmasi va o'zaro tekshiruv. 7-sinf o'quvchilari ishlari misolida.",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(135deg,#9D174D,#F472B6)",
    "duration_sec": 1150,
    "subject": "Ona tili",
    "grade": "",
    "tags": [
      "Ona tili"
    ],
    "chapters": [
      {
        "start": 0,
        "title": "Bo'sh varaq qo'rquvi",
        "points": [
          "Avval gapiring, keyin yozing",
          "Fikrlar xaritasi"
        ]
      },
      {
        "start": 250,
        "title": "Gamburger tuzilmasi",
        "points": [
          "Kirish – 3 dalil – xulosa",
          "Har dalilga misol"
        ]
      },
      {
        "start": 600,
        "title": "O'zaro tekshiruv",
        "points": [
          "'2 yulduz va 1 tilak' usuli",
          "Mezonlar jadvali"
        ]
      },
      {
        "start": 920,
        "title": "Qayta yozish",
        "points": [
          "Ikkinchi qoralama majburiy",
          "Eng yaxshi ishlarni devorga ilish"
        ]
      }
    ],
    "views": 21000,
    "like_count": 1260,
    "liked": false,
    "created_at": "2026-12-14T06:00:00Z",
    "big": "✎"
  },
  {
    "id": "v10",
    "kind": "long",
    "author": "sardor",
    "title": "Phonics: o'qishni harflardan emas, tovushlardan boshlash",
    "description": "Jolly Phonics yondashuvi asosida 1-sinfda inglizcha o'qishni o'rgatish ketma-ketligi.",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(135deg,#065F46,#34D399)",
    "duration_sec": 918,
    "subject": "Ingliz tili",
    "grade": "",
    "tags": [
      "Ingliz tili"
    ],
    "chapters": [
      {
        "start": 0,
        "title": "Phonics nima",
        "points": [
          "Harf nomi emas, tovushi",
          "s-a-t-p-i-n guruhi"
        ]
      },
      {
        "start": 220,
        "title": "Tovushlarni birlashtirish",
        "points": [
          "Blending: c-a-t → cat",
          "Barmoq bilan ko'rsatish"
        ]
      },
      {
        "start": 520,
        "title": "Tricky words",
        "points": [
          "Qoidaga bo'ysunmaydigan so'zlar",
          "Haftada 3 ta"
        ]
      },
      {
        "start": 760,
        "title": "Kichik kitoblar",
        "points": [
          "O'z kitobchasini yasash",
          "Uyda ota-onaga o'qib berish"
        ]
      }
    ],
    "views": 5400,
    "like_count": 324,
    "liked": false,
    "created_at": "2026-12-06T06:00:00Z",
    "big": "/æ/"
  },
  {
    "id": "v11",
    "kind": "long",
    "author": "sardor",
    "title": "Telegram va Google Forms: o'qituvchi uchun raqamli vositalar",
    "description": "Uy vazifasini yig'ish, avtomatik test va ota-onalar bilan aloqa — telefondan, bepul.",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(135deg,#0369A1,#38BDF8)",
    "duration_sec": 1030,
    "subject": "Raqamli vositalar",
    "grade": "",
    "tags": [
      "Raqamli vositalar",
      "Baholash"
    ],
    "chapters": [
      {
        "start": 0,
        "title": "Qaysi vosita nima uchun",
        "points": [
          "Telegram: aloqa va material",
          "Forms: test va so'rovnoma"
        ]
      },
      {
        "start": 240,
        "title": "Avtomatik tekshiriladigan test",
        "points": [
          "Javob kaliti qo'yish",
          "Natijalar jadvalda"
        ]
      },
      {
        "start": 560,
        "title": "Sinf kanali",
        "points": [
          "Haftalik reja",
          "Fayllarni tartiblash"
        ]
      },
      {
        "start": 860,
        "title": "Maxfiylik",
        "points": [
          "O'quvchi ma'lumotlarini himoyalash",
          "Ota-ona roziligi"
        ]
      }
    ],
    "views": 33000,
    "like_count": 1980,
    "liked": false,
    "created_at": "2026-11-20T06:00:00Z",
    "big": "@"
  },
  {
    "id": "v12",
    "kind": "long",
    "author": "madina",
    "title": "Loyihaviy ta'lim: bir chorak davomidagi sinf loyihasi",
    "description": "'Mahallamiz tarixi' loyihasi: intervyu, matn yozish va taqdimot. Rejalash jadvali bilan.",
    "video_url": "",
    "poster_url": "",
    "poster_gradient": "linear-gradient(135deg,#4C1D95,#EC4899)",
    "duration_sec": 1384,
    "subject": "O'qitish metodlari",
    "grade": "",
    "tags": [
      "O'qitish metodlari",
      "Ona tili"
    ],
    "chapters": [
      {
        "start": 0,
        "title": "Loyiha nima va nima emas",
        "points": [
          "Oxirida haqiqiy mahsulot",
          "O'quvchi tanlov qiladi"
        ]
      },
      {
        "start": 300,
        "title": "Rejalash",
        "points": [
          "Haftalik bosqichlar",
          "Guruhlarga rol taqsimlash"
        ]
      },
      {
        "start": 720,
        "title": "Jarayon",
        "points": [
          "Intervyu olish",
          "Matn tahriri"
        ]
      },
      {
        "start": 1100,
        "title": "Taqdimot va baholash",
        "points": [
          "Ota-onalar uchun ko'rgazma",
          "Guruh va shaxsiy baho"
        ]
      }
    ],
    "views": 11000,
    "like_count": 660,
    "liked": false,
    "created_at": "2026-11-29T06:00:00Z",
    "big": "◎"
  }
];

export const SEED_COMMENTS: Record<string, { id: string; author: string; text: string; created_at: string }[]> = {
  "p1": [
    {
      "id": "c_1",
      "author": "madina",
      "text": "Ajoyib g'oya! Adabiyotda ham shunga o'xshash «bo'lak» usulini sinab ko'raman.",
      "created_at": "2026-12-20T04:18:00Z"
    },
    {
      "id": "c_2",
      "author": "sardor",
      "text": "Pizza har doim ishlaydi 😄",
      "created_at": "2026-12-20T04:48:00Z"
    }
  ],
  "p2": [
    {
      "id": "c_3",
      "author": "dilnoza",
      "text": "Skeytbordda turib to'p otish ham yaxshi ko'rsatadi.",
      "created_at": "2026-12-20T01:18:00Z"
    }
  ],
  "p3": [
    {
      "id": "c_4",
      "author": "bekzod",
      "text": "Saqlab qo'ydim, ertadan boshlayman.",
      "created_at": "2026-12-19T21:18:00Z"
    },
    {
      "id": "c_5",
      "author": "sardor",
      "text": "Kichik sinflar uchun rasm bilan javob berishni qo'shsa bo'ladi.",
      "created_at": "2026-12-19T21:48:00Z"
    }
  ],
  "p4": [],
  "p5": [
    {
      "id": "c_6",
      "author": "madina",
      "text": "Juda yaxshi tajriba, rahmat!",
      "created_at": "2026-12-19T00:18:00Z"
    }
  ],
  "p6": [],
  "p7": [
    {
      "id": "c_7",
      "author": "dilnoza",
      "text": "Xatlardan birini ulashsangiz bo'lardi!",
      "created_at": "2026-12-17T08:18:00Z"
    }
  ],
  "s1": [
    {
      "id": "c_8",
      "author": "sardor",
      "text": "Vizual usul juda zo'r ishlaydi",
      "created_at": "2026-12-20T03:00:00Z"
    },
    {
      "id": "c_9",
      "author": "madina",
      "text": "O'quvchilarim shunday tushunishdi, rahmat!",
      "created_at": "2026-12-20T04:00:00Z"
    }
  ],
  "s2": [
    {
      "id": "c_10",
      "author": "dilnoza",
      "text": "O'quvchilar bunga ishonmaydi, tajriba shart",
      "created_at": "2026-12-19T20:00:00Z"
    },
    {
      "id": "c_11",
      "author": "sardor",
      "text": "Ip va gayka bilan oson qilsa bo'ladi",
      "created_at": "2026-12-19T21:00:00Z"
    }
  ],
  "s3": [
    {
      "id": "c_12",
      "author": "dilnoza",
      "text": "Ertaga 6-sinfda sinab ko'raman",
      "created_at": "2026-12-19T13:00:00Z"
    },
    {
      "id": "c_13",
      "author": "bekzod",
      "text": "Uyalchoq bolalar uchun ayniqsa foydali",
      "created_at": "2026-12-19T14:00:00Z"
    }
  ],
  "s4": [
    {
      "id": "c_14",
      "author": "madina",
      "text": "Qisqa va aniq, bolalar yoqtiradi",
      "created_at": "2026-12-19T06:00:00Z"
    }
  ],
  "s5": [
    {
      "id": "c_15",
      "author": "dilnoza",
      "text": "Animatsiya juda tushunarli",
      "created_at": "2026-12-18T23:00:00Z"
    },
    {
      "id": "c_16",
      "author": "sardor",
      "text": "Qaysi dasturda qildingiz?",
      "created_at": "2026-12-19T00:00:00Z"
    }
  ],
  "s6": [
    {
      "id": "c_17",
      "author": "sardor",
      "text": "Ingliz tiliga ham moslasa bo'ladi",
      "created_at": "2026-12-18T16:00:00Z"
    }
  ],
  "s7": [
    {
      "id": "c_18",
      "author": "madina",
      "text": "Konkretdan abstraktga, to'g'ri yo'l",
      "created_at": "2026-12-18T09:00:00Z"
    }
  ],
  "s8": [],
  "v1": [
    {
      "id": "c_19",
      "author": "madina",
      "text": "Juda foydali! Men ham 6-sinfda sinab ko'raman. Video necha daqiqa bo'lsa optimal?",
      "created_at": "2026-12-18T06:00:00Z"
    },
    {
      "id": "c_20",
      "author": "bekzod",
      "text": "Fizikada ham ishlaydi, lekin internet muammosi bor. Videoni flesh-xotirada tarqatyapman.",
      "created_at": "2026-12-19T06:00:00Z"
    }
  ],
  "v2": [
    {
      "id": "c_21",
      "author": "dilnoza",
      "text": "Mayatnik tajribasini matematikadagi grafiklar mavzusiga ulasa bo'lar ekan.",
      "created_at": "2026-12-15T06:00:00Z"
    }
  ],
  "v3": [
    {
      "id": "c_22",
      "author": "sardor",
      "text": "Ingliz tili darsida ham bashorat strategiyasini qo'llayman, rahmat!",
      "created_at": "2026-12-19T06:00:00Z"
    }
  ],
  "v4": [],
  "v5": [],
  "v6": [
    {
      "id": "c_23",
      "author": "madina",
      "text": "Qoidalarni birga yozish haqiqatan ishlaydi. Tasdiqlayman.",
      "created_at": "2026-11-29T06:00:00Z"
    }
  ],
  "v7": [],
  "v8": [],
  "v9": [],
  "v10": [],
  "v11": [],
  "v12": []
};
