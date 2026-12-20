import type { AssistInput, AssistResult, ChatMessage, ChatResult, Explanation, LessonPlan, QuizQuestion, Lesson } from './ai';

/**
 * Qo'lda yozilgan namuna javoblar. Demo rejimda va serverda AI kaliti bo'lmaganda ko'rsatiladi,
 * sahifada doim "Namuna javob — AI kaliti ulanmagan" belgisi bilan. Hech qachon jonli AI deb ko'rsatilmaydi.
 */
const OF = { subject: 'Matematika', grade: 6, topic: "Kasrlarni qo'shish" }

const plan: LessonPlan = {
  title: "Kasrlarni qo'shish",
  goal: "O'quvchilar maxrajlari bir xil va har xil bo'lgan kasrlarni qo'shishni hamda natijani qisqartirib yozishni o'rganadi.",
  materials: ["Doska va rangli bo'r", "Qog'oz kasr doiralari (pitsa bo'laklari)", 'Tarqatma kartochkalar', 'Darslik'],
  stages: [
    { name: 'Tashkiliy qism va motivatsiya', minutes: 3, activity: "Salomlashish. Savol: «Pitsaning yarmi va choragi — birga qancha?» O'quvchilar taxmin qiladi." },
    { name: 'Takrorlash', minutes: 7, activity: "Og'zaki mashq: kasrni qisqartirish va umumiy maxrajga keltirish bo'yicha 4 ta tezkor savol." },
    { name: 'Yangi mavzu', minutes: 12, activity: "Kasr doiralari bilan ko'rsatish: avval 1/5 + 2/5, keyin 1/2 + 1/4. Qoida birgalikda doskaga yoziladi." },
    { name: 'Juftlikda mustahkamlash', minutes: 13, activity: "Juftliklar kartochkadagi 6 ta misolni yechadi va javoblarni qo'shni juftlik bilan solishtiradi." },
    { name: 'Mustaqil ish', minutes: 7, activity: "3 ta misol va 1 ta hayotiy masala. O'qituvchi aylanib yurib, qiynalganlarga yordam beradi." },
    { name: 'Yakun va refleksiya', minutes: 3, activity: "«Bugun nimani o'rgandim?» — har bir o'quvchi bitta gap aytadi. Faollar baholanadi." },
  ],
  homework: "Darslikdan mavzuga oid 5 ta misol va oiladagi kundalik hayotdan kasrlarni qo'shishga bitta masala tuzib kelish.",
}

const q = (question: string, options: string[], answer: number, explanation: string): QuizQuestion => ({ question, options, answer, explanation })
const questions: QuizQuestion[] = [
  q('1/5 + 2/5 = ?', ['3/5', '3/10', '2/5', '1/5'], 0, "Maxrajlar bir xil — faqat suratlar qo'shiladi: 1 + 2 = 3."),
  q('1/2 + 1/4 = ?', ['2/6', '3/4', '1/6', '2/4'], 1, '1/2 = 2/4, demak 2/4 + 1/4 = 3/4.'),
  q('2/3 + 1/6 = ?', ['3/9', '5/6', '3/6', '1/2'], 1, '2/3 = 4/6, demak 4/6 + 1/6 = 5/6.'),
  q("1/3 + 1/4 uchun eng kichik umumiy maxraj qaysi?", ['7', '12', '24', '3'], 1, "3 va 4 ga bo'linadigan eng kichik son — 12."),
  q('3/8 + 5/8 = ?', ['8/16', '1', '15/64', '2/8'], 1, '3 + 5 = 8, 8/8 esa bir butun.'),
  q('1 1/2 + 2 1/4 = ?', ['3 3/4', '3 2/6', '4 1/4', '3 1/4'], 0, "Butunlar: 1 + 2 = 3; kasrlar: 2/4 + 1/4 = 3/4."),
  q("Ali pitsaning 1/3 qismini, Vali 1/6 qismini yedi. Birgalikda qancha?", ['2/9', '1/2', '1/3', '2/6'], 1, '1/3 = 2/6; 2/6 + 1/6 = 3/6 = 1/2.'),
  q("3/10 + 1/5 qisqartirilgan holda nechaga teng?", ['4/15', '5/10', '1/2', '4/10'], 2, '1/5 = 2/10; 3/10 + 2/10 = 5/10 = 1/2.'),
  q('Qaysi yig\'indi 1 ga teng?', ['1/2 + 1/3', '2/5 + 3/5', '3/4 + 1/2', '1/3 + 1/6'], 1, '2/5 + 3/5 = 5/5 = 1.'),
  q('5/12 + 1/4 = ?', ['6/16', '2/3', '6/12', '7/12'], 1, '1/4 = 3/12; 5/12 + 3/12 = 8/12 = 2/3.'),
]

const explanation: Explanation = {
  title: "Kasrlarni qo'shish — oddiy tilda",
  text:
    "Kasr — butun narsaning bir bo'lagi. 1/4 degani: butunni 4 ta teng bo'lakka bo'lib, ulardan bittasini olish.\n\n" +
    "Kasrlarning pastki soni (maxraji) bir xil bo'lsa, faqat ustki sonlarini qo'shamiz, pastkisi o'zgarmaydi: 1/5 + 2/5 = 3/5.\n\n" +
    "Pastki sonlar har xil bo'lsa, avval bo'laklarni bir xil o'lchamga keltiramiz: 1/2 ni 2/4 deb yozamiz, keyin 2/4 + 1/4 = 3/4.",
  example: "Oyingiz tortni 8 bo'lakka kesdi. Siz 3 bo'lak, ukangiz 2 bo'lak oldi. Birgalikda 3/8 + 2/8 = 5/8 qism — tortning yarmidan sal ko'prog'ini yedingiz.",
  key_points: [
    "Maxraj — butun nechta bo'lakka bo'linganini, surat — nechta bo'lak olinganini bildiradi.",
    "Maxrajlar bir xil bo'lsa, faqat suratlar qo'shiladi.",
    'Maxrajlar har xil bo\'lsa, avval umumiy maxrajga keltiriladi.',
    'Javob iloji boricha qisqartirib yoziladi: 4/8 = 1/2.',
  ],
}

export function sampleAnswer(input: AssistInput): AssistResult {
  const base = { tool: input.tool, source: 'sample' as const, sample_of: OF }
  if (input.tool === 'lesson_plan') return { ...base, lesson_plan: plan }
  if (input.tool === 'quiz') return { ...base, quiz: { title: "Kasrlarni qo'shish: test", questions: questions.slice(0, input.count ?? 5) } }
  return { ...base, explanation }
}

// ---- Maslahatchi: namuna suhbat (bilim bazasidagi "Namuna manba" fayllariga tayanadi) ----

const FA = 'Namuna manba: Formativ baholash asoslari'
const CM = "Namuna manba: Sinfni boshqarish asoslari"

const replies: { match: RegExp; result: Omit<ChatResult, 'source' | 'covered' | 'needs_expert'> }[] = [
  {
    match: /baho|formativ|baholash|tekshir/i,
    result: {
      reply:
        "Formativ baholash — dars davomida o'quvchi qayerda qiynalayotganini bilib, darsni shunga moslash. Amaliy qadamlar:\n\n" +
        "1. Dars boshida maqsadni o'quvchi tilida ayting: «Bugun men ... qila olaman».\n" +
        "2. Har 10–15 daqiqada tezkor tekshiruv qiling: barmoq bilan 1–3 ko'rsatish yoki mini-doska.\n" +
        "3. Dars oxirida «chiqish chiptasi»: bitta savol, javobini kartochkaga yozib topshiradi.\n" +
        "4. Chiptalarni 3 guruhga ajrating va ertangi darsni shunga qarab boshlang.\n\n" +
        "Baho qo'yish shart emas — maqsad keyingi qadamni aniqlash [Namuna manba: Formativ baholash asoslari, Chiqish chiptasi].",
      clarify: "Qaysi sinf va fan uchun kerak? Shunga mos chiqish chiptasi savollarini tuzib beraman.",
      sources: [
        { book: FA, section: 'Formativ baholash nima', snippet: "Formativ baholash — o'qitish jarayonida o'quvchining hozirgi holatini aniqlab, keyingi qadamni belgilash uchun qilinadigan baholash." },
        { book: FA, section: 'Chiqish chiptasi', snippet: "Dars oxirida bitta savol beriladi; o'quvchi javobini kartochkaga yozib topshiradi. O'qituvchi javoblarni uch guruhga ajratadi." },
      ],
    },
  },
  {
    match: /intizom|shovqin|tartib|boshqar|xulq|e'tibor/i,
    result: {
      reply:
        "Sinfdagi shovqinni kamaytirish uchun jazodan ko'ra aniq tartib ishlaydi:\n\n" +
        "1. 3–5 ta qoidani o'quvchilar bilan birga tuzing va devorga iling.\n" +
        "2. Bitta «diqqat signali» kelishib oling (masalan, qo'l ko'tarish) va uni har gal bir xil ishlating.\n" +
        "3. Topshiriqni aniq bering: nima qilinadi, qancha vaqt, qanday ovozda.\n" +
        "4. Yaxshi xulqni ochiq maqtang, tanbehni esa yakkama-yakka, xotirjam ayting.\n\n" +
        "[Namuna manba: Sinfni boshqarish asoslari, Qoidalar va tartiblar]",
      clarify: "Shovqin ko'proq darsning qaysi qismida bo'ladi: boshida, guruh ishida yoki oxirida?",
      sources: [
        { book: CM, section: 'Qoidalar va tartiblar', snippet: "Qoidalar kam (3–5 ta), ijobiy shaklda va o'quvchilar bilan birga tuzilsa, ular yaxshiroq bajariladi." },
        { book: CM, section: 'Diqqat signali', snippet: "Bitta kelishilgan signal (qo'l ko'tarish, qo'ng'iroqcha) har safar bir xil ishlatilsa, sinf 5 soniyada jim bo'lishga o'rganadi." },
      ],
    },
  },
]

export function sampleChat(messages: ChatMessage[]): ChatResult {
  const last = [...messages].reverse().find((m) => m.role === 'user')?.text ?? ''
  const hit = replies.find((r) => r.match.test(last))
  if (hit) return { ...hit.result, source: 'sample', covered: true, needs_expert: false }
  return {
    source: 'sample',
    sources: [],
    covered: false,
    clarify: null,
    needs_expert: false,
    reply:
      "Bu namuna suhbat: AI kaliti ulanmagan, shuning uchun faqat ikki mavzuda tayyor javob bor — formativ baholash va sinfni boshqarish. " +
      "Masalan, «Formativ baholashni qanday boshlay?» yoki «Sinfdagi shovqinni qanday kamaytiraman?» deb so'rang.",
  }
}

// ---- AI video dars: namuna (vebdagi lessonvideo/sample.ts dan) ----


// Qo'lda yozilgan namuna dars: AI kaliti ulanmaganda ko'rsatiladi (AI natijasi emas).
export const SAMPLE_LESSON: Lesson = {
  id: 'namuna-kasrlar',
  subjectId: 'Matematika',
  topicId: "Kasrlarni qo'shish",
  title: "Kasrlarni qo'shish",
  level: 'core',
  sourceRefs: [],
  scenes: [
    {
      id: 's1', kind: 'title',
      data: { title: "Kasrlarni qo'shish", subtitle: 'Matematika · 6-sinf' },
      beats: [
        { say: "Salom, bolalar! Bugun kasrlarni qo'shishni o'rganamiz.", show: 0 },
        { say: "Bu mavzu oson, faqat uchta qoidani eslab qolsangiz bas.", show: 1 },
      ],
    },
    {
      id: 's2', kind: 'definition',
      data: { title: "Ta'rif", term: 'Kasr', text: "Butunning teng bo'laklaridan bir nechtasini ko'rsatuvchi son.", keys: ["teng", "bo'laklaridan"], limit: 20 },
      beats: [
        { say: 'Avval eslaylik: kasr nima?', show: 0 },
        { say: "Kasr butunning teng bo'laklaridan bir nechtasini ko'rsatadi.", show: 1 },
        { say: "Eng muhim so'z: teng bo'laklar.", show: 2 },
        { say: "Ta'rif qisqa, atigi sakkiz so'z.", show: 3 },
      ],
    },
    {
      id: 's3', kind: 'bullets',
      data: { title: "Qo'shish qoidasi", items: [
        { text: 'Maxrajlar bir xilmi? Tekshiring' },
        { text: 'Bir xil bo‘lmasa, umumiy maxrajga keltiring' },
        { text: "Suratlarni qo'shing, maxraj o'zgarmaydi" },
        { text: 'Javobni qisqartiring: 2/4 = 1/2' },
      ] },
      beats: [
        { say: 'Birinchi qadam: maxrajlar bir xilmi, shuni tekshiramiz.', show: 0 },
        { say: "Bir xil bo'lmasa, ularni umumiy maxrajga keltiramiz.", show: 1 },
        { say: "Keyin faqat suratlarni qo'shamiz, maxraj o'zgarmaydi.", show: 2 },
        { say: "Oxirida javobni qisqartiramiz: 2/4 bu 1/2 ga teng.", show: 3 },
      ],
    },
    {
      id: 's4', kind: 'checkpoint',
      data: {
        title: 'Navbat sizda',
        question: '1/4 + 2/4 nechaga teng?',
        options: ['3/4', '3/8', '1/2'],
        answer: '3/4',
        explain: [
          { say: "To'g'ri javob: 3/4.", show: 'answer' },
          { say: "Maxrajlar bir xil, shuning uchun 1 va 2 ni qo'shamiz: 3.", show: 'answer' },
        ],
      },
      beats: [{ say: 'Endi navbat sizda: javobni tanlang.', show: 'question' }],
    },
    {
      id: 's5', kind: 'summary',
      data: { title: 'Xulosa', points: [
        { text: 'Maxrajlar bir xil bo‘lishi kerak' },
        { text: "Suratlar qo'shiladi, maxraj qoladi" },
        { text: 'Javob doim qisqartiriladi' },
      ] },
      beats: [
        { say: "Birinchi: qo'shishdan oldin maxrajlar bir xil bo'lsin.", show: 0 },
        { say: "Ikkinchi: suratlar qo'shiladi, maxraj o'zgarmaydi.", show: 1 },
        { say: 'Uchinchi: javobni doim qisqartiring. Barakalla!', show: 2 },
      ],
    },
  ],
}
