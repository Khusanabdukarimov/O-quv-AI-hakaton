import type { Lesson } from './types'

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
