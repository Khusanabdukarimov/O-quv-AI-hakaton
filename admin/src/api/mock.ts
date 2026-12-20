import type { AdminUser, Analytics, EventItem, Gap, Knowledge, KnowledgeBook, Page, Payment, PayMethod, PayStatus, Purchase, Role, SeriesPoint, Stats, Video } from './types';

/** Demo data with the same shapes as the server. Every name is obviously fake; the screen labels it «Demo ma'lumot». */

let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const int = (a: number, b: number) => Math.floor(a + rnd() * (b - a + 1));
const pick = <T,>(xs: T[]) => xs[int(0, xs.length - 1)];
const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString();
const NOW = Date.now();

const FIRST = ['Testbek', 'Namunaxon', 'Sinovjon', 'Demobek', 'Misolxon', 'Tajribaxon', 'Namunabek', 'Sinovaxon', 'Testjon', 'Demoxon', 'Misolbek', 'Tajribabek'];
const LAST = ['Namunaev', 'Sinovova', 'Testov', 'Demoeva', 'Misolov', 'Tajribaeva'];
const SUBJECTS = ['Matematika', 'Fizika', 'Ona tili', 'Ingliz tili', 'Kimyo', 'Biologiya', 'Tarix'];
const COLORS = ['#F59E0B', '#3B82F6', '#10B981', '#EF4444', '#8B5CF6', '#EC4899', '#14B8A6'];

const users: AdminUser[] = Array.from({ length: 64 }, (_, i) => {
  const role: Role = i === 0 ? 'admin' : i < 14 ? 'teacher' : 'student';
  const first = FIRST[i % FIRST.length], last = LAST[(i * 5) % LAST.length];
  const username = `${first.toLowerCase()}${i + 1}`;
  const created = NOW - int(0, 120) * DAY - int(0, 80_000_000);
  return {
    id: `u_demo${i + 1}`, username, full_name: i === 0 ? 'Demo Admin' : `${first} ${last}`, role,
    subject: role === 'teacher' ? pick(SUBJECTS) : '', avatar_color: pick(COLORS), avatar_url: '',
    email: `${username}@demo.oquvai.uz`, blocked: i % 23 === 7, has_password: true,
    posts_count: role === 'teacher' ? int(2, 30) : int(0, 4), videos_count: role === 'teacher' ? int(1, 9) : 0,
    created_at: iso(created), last_active_at: iso(Math.max(created, NOW - int(0, 20) * DAY - int(0, 60_000_000))),
  };
});
const brief = (u: AdminUser) => ({ id: u.id, username: u.username, full_name: u.full_name, role: u.role, subject: u.subject, avatar_color: u.avatar_color });
const teachers = users.filter(u => u.role === 'teacher');
const students = users.filter(u => u.role === 'student');

const TITLES = ['Kasrlarni 30 soniyada tushuntirish', 'Nyuton qonunlari: amaliy darslar', "Ingliz tili: Present Perfect to'liq kurs", 'Kimyoviy reaksiyalar tenglamasi', 'Hujayra tuzilishi', "Amir Temur davri: to'liq dars", 'Tenglamalar sistemasi', 'Elektr toki va kuchlanish', "Ona tili: gap bo'laklari", 'Fotosintez 1 daqiqada', 'Logarifmlar asoslari', 'Optika: yorug\'lik sinishi'];
const GRADS = ['linear-gradient(135deg,#F59E0B,#EF4444)', 'linear-gradient(135deg,#3B82F6,#8B5CF6)', 'linear-gradient(135deg,#10B981,#14B8A6)', 'linear-gradient(135deg,#EC4899,#8B5CF6)'];
let videos: Video[] = TITLES.map((title, i) => {
  const full = i % 3 !== 0;
  const price = full && i % 2 === 1 ? pick([25_000, 30_000, 45_000, 60_000]) : 0;
  const purchases = price ? int(4, 38) : 0;
  return {
    id: `v_demo${i + 1}`, kind: full ? 'video' : 'short', author: brief(teachers[i % teachers.length]), title,
    poster_gradient: GRADS[i % GRADS.length], duration_sec: full ? int(600, 2400) : int(20, 60), views: int(300, 9000),
    price_uzs: price, purchases, revenue_uzs: purchases * price, created_at: iso(NOW - int(1, 90) * DAY),
  };
});

const purchases: Purchase[] = videos.filter(v => v.price_uzs).flatMap(v => Array.from({ length: v.purchases ?? 0 }, (_, k) => ({
  id: `p_${v.id}_${k}`, user: brief(pick(students)), video: { id: v.id, title: v.title, price_uzs: v.price_uzs, author: v.author },
  price_uzs: v.price_uzs!, status: 'paid', provider: 'test', is_demo: true, created_at: iso(NOW - int(0, 89) * DAY - int(0, 80_000_000)),
}))).sort((a, b) => b.created_at.localeCompare(a.created_at));

function series(days: number): SeriesPoint[] {
  const out: SeriesPoint[] = [];
  for (let d = days - 1; d >= 0; d--) {
    const date = iso(NOW - d * DAY).slice(0, 10);
    const bought = purchases.filter(p => p.created_at.slice(0, 10) === date);
    const t = 1 - d / 120;
    out.push({
      date, signups: rnd() < 0.35 + 0.3 * t ? 1 : 0, active_users: Math.round(18 + 22 * t + rnd() * 6), logins: Math.round(25 + 30 * t + rnd() * 8),
      posts: int(2, 9), views: Math.round(300 + 500 * t + rnd() * 200), ai_requests: Math.round(20 + 60 * t + rnd() * 20),
      purchases: bought.length, revenue_uzs: bought.reduce((s, p) => s + (p.price_uzs ?? 0), 0),
    });
  }
  return out;
}

const GAPS: Gap[] = [
  "Ikkinchi tartibli differensial tenglamalarni 9-sinfga qanday tushuntirish kerak?",
  "Kvant fizikasining asoslari bo'yicha 11-sinf dars rejasi",
  "Robototexnika to'garagi uchun dastur",
  "Xorazm shevasidagi so'zlar lug'ati",
  "Shaxmat darslarini maktab dasturiga kiritish",
  "Inklyuziv ta'lim: eshitishda nuqsoni bor o'quvchi bilan ishlash",
  "Moliyaviy savodxonlik bo'yicha 7-sinf mashg'uloti",
].map((question, i) => ({ question, created_at: iso(NOW - i * 9 * 3_600_000 - 2_000_000) }));

const EVENT_TYPES: [string, (u: AdminUser) => string][] = [
  ['login', () => 'tizimga kirdi'], ['register', () => "ro'yxatdan o'tdi"], ['post_create', () => 'yangi fikr yozdi'],
  ['video_view', () => "video ko'rdi"], ['ai_chat', () => "AI yordamchidan so'radi"], ['purchase', () => 'video sotib oldi'], ['comment_create', () => 'izoh qoldirdi'],
];
const events = (limit: number, type?: string): EventItem[] => {
  const out: EventItem[] = [];
  let t = NOW - 40_000;
  for (let i = 0; out.length < limit && i < 500; i++) {
    const [k, text] = pick(EVENT_TYPES), u = pick(users);
    t -= int(20_000, 900_000);
    if (!type || type === k) out.push({ id: `e${i}`, type: k, user: brief(u), text: text(u), created_at: iso(t) });
  }
  return out;
};

export function mockAnalytics(days: number): Analytics {
  seed = 11 + days;
  const s = series(days), sum = (k: keyof SeriesPoint) => s.reduce((a, p) => a + (p[k] as number), 0);
  const inRange = purchases.filter(p => Date.parse(p.created_at) >= NOW - days * DAY);
  const payers = new Set(inRange.map(p => p.user?.id)).size, revenue = sum('revenue_uzs');
  const byVideo = new Map<string, { n: number; r: number }>();
  for (const p of inRange) { const x = byVideo.get(p.video!.id) ?? { n: 0, r: 0 }; x.n++; x.r += p.price_uzs ?? 0; byVideo.set(p.video!.id, x); }
  const top = videos.map(v => ({ id: v.id, title: v.title, author: v.author, views: v.views, price_uzs: v.price_uzs, purchases: byVideo.get(v.id)?.n ?? 0, revenue_uzs: byVideo.get(v.id)?.r ?? 0 }))
    .filter(v => v.revenue_uzs > 0).sort((a, b) => b.revenue_uzs - a.revenue_uzs);
  const byT = new Map<string, { id: string; full_name: string; username: string; avatar_color?: string; followers: number; posts: number; videos: number; earnings_uzs: number }>();
  for (const v of top) {
    const a = v.author!, x = byT.get(a.id) ?? { id: a.id, full_name: a.full_name, username: a.username, avatar_color: a.avatar_color, followers: 120 + a.full_name.length * 37, posts: 4 + a.username.length, videos: 0, earnings_uzs: 0 };
    x.videos++; x.earnings_uzs += v.revenue_uzs; byT.set(a.id, x);
  }
  const active7 = 41, ai = sum('ai_requests');
  return {
    range: { days, from: s[0]?.date, to: s.at(-1)?.date },
    totals: {
      users: users.length, new_users: sum('signups'), active_users_7d: active7, active_users_30d: 53, dau_today: s.at(-1)?.active_users ?? 0,
      posts: 412, comments: 1380, likes: 5210, videos: videos.length, paid_videos: videos.filter(v => v.price_uzs).length, views: sum('views'),
      ai_requests: ai, purchases: inRange.length, revenue_uzs: revenue, paying_users: payers, arppu_uzs: payers ? Math.round(revenue / payers) : 0,
      conversion_to_paying: users.length ? payers / users.length : 0,
    },
    series: s,
    ai_by_tool: { chat: Math.round(ai * 0.46), lesson_plan: Math.round(ai * 0.22), quiz: Math.round(ai * 0.16), explain: Math.round(ai * 0.11), video: Math.round(ai * 0.05) },
    top_videos: top.slice(0, 6), top_teachers: [...byT.values()].sort((a, b) => b.earnings_uzs - a.earnings_uzs).slice(0, 6),
    funnel: { registered: users.length, active: 53, created_content: 22, used_ai: 37, purchased: payers },
    roles: { teacher: teachers.length, student: students.length, admin: 1 },
    knowledge_gaps_count: GAPS.length, book_chunks: BOOKS.reduce((n, b) => n + b.chunks, 0),
    insights: [
      { kind: 'up', text: "AI so'rovlar o'tgan davrga nisbatan 34% oshdi: eng ko'p dars rejasi tuzilmoqda" },
      { kind: 'warn', text: "Ro'yxatdan o'tganlarning 40% hali kontent yaratmagan" },
      { kind: 'info', text: "Eng ko'p daromad: matematika va fizika videolari" },
      { kind: 'warn', text: "7 ta savolga kitoblarda javob topilmadi" },
    ],
  };
}

export const mockStats = (): Stats => ({ users: users.length, teachers: teachers.length, students: students.length, admins: 1, blocked: users.filter(u => u.blocked).length, posts: 412, videos: videos.length, paid_videos: videos.filter(v => v.price_uzs).length, book_chunks: BOOKS.reduce((n, b) => n + b.chunks, 0) });

export function mockUsers(q = '', role = ''): Page<AdminUser> {
  const s = q.trim().toLowerCase();
  return { items: users.filter(u => (!role || u.role === role) && (!s || `${u.full_name} ${u.username} ${u.email}`.toLowerCase().includes(s))), next_cursor: '' };
}
export function mockPatchUser(id: string, body: Partial<AdminUser>) {
  const u = users.find(x => x.id === id)!; Object.assign(u, body); return u;
}
export function mockCreateUser(b: { full_name: string; email?: string; role: Role; subject?: string }) {
  const username = b.full_name.toLowerCase().replace(/[^a-z]+/g, '').slice(0, 12) || `user${users.length + 1}`;
  const u: AdminUser = { id: `u_new${users.length + 1}`, username, full_name: b.full_name, role: b.role, subject: b.subject, email: b.email, avatar_color: pick(COLORS), blocked: false, has_password: true, posts_count: 0, videos_count: 0, created_at: iso(Date.now()) };
  users.unshift(u);
  return { user: u, password: Math.random().toString(36).slice(2, 12) };
}
export const mockResetPassword = (id: string) => ({ user: users.find(u => u.id === id)!, password: Math.random().toString(36).slice(2, 12) });
export const mockVideos = (): Page<Video> => ({ items: videos, next_cursor: '' });
export const mockPatchVideo = (id: string, price_uzs: number) => { const v = videos.find(x => x.id === id)!; v.price_uzs = price_uzs; return v; };
export const mockDeleteVideo = (id: string) => { videos = videos.filter(v => v.id !== id); };
export const mockPurchases = (): Page<Purchase> => ({ items: purchases, next_cursor: '' });
export const mockEvents = (type?: string, limit = 50): Page<EventItem> => ({ items: events(limit, type), next_cursor: '' });
export const mockGaps = () => ({ items: GAPS });

const BOOKS: KnowledgeBook[] = [
  { book: "Sinfni boshqarish asoslari (namuna)", chunks: 148, pages: 96, lang: 'uz-latn' },
  { book: 'Формативное оценивание в классе', chunks: 212, pages: 134, lang: 'ru-cyrl' },
  { book: 'Ўқитувчи ва ота-оналар ҳамкорлиги', chunks: 97, pages: 58, lang: 'uz-cyrl' },
  { book: 'Classroom Assessment: Principles and Practice', chunks: 305, pages: 210, lang: 'en-latn' },
];
let knowledgeAt = iso(NOW - 3 * 3_600_000);
const knowledge = (): Knowledge => ({ books: BOOKS.map(b => ({ ...b })), total_chunks: BOOKS.reduce((s, b) => s + b.chunks, 0), loaded_at: knowledgeAt });
export const mockKnowledge = (): Knowledge => knowledge();
export const mockReloadKnowledge = (): Knowledge => { knowledgeAt = iso(Date.now()); return knowledge(); };

const METHODS: PayMethod[] = ['card', 'card', 'click', 'payme'];
const payments: Payment[] = [
  ...purchases.slice(0, 40).map((p, i): Payment => {
    const method = METHODS[i % 4];
    return { id: `pay_${i}`, user: p.user, video: p.video && { id: p.video.id, title: p.video.title }, amount_uzs: p.price_uzs ?? 0, method, status: 'paid',
      card_mask: method === 'card' ? `8600 •••• •••• ${String(1000 + i * 37).slice(-4)}` : undefined, card_brand: method === 'card' ? (i % 3 ? 'Uzcard' : 'Humo') : undefined,
      created_at: p.created_at, paid_at: p.created_at, is_test: true };
  }),
  ...Array.from({ length: 12 }, (_, i): Payment => {
    const v = pick(videos.filter(x => x.price_uzs)), status: PayStatus = (['pending', 'otp_sent', 'failed', 'expired'] as PayStatus[])[i % 4], method = METHODS[(i + 1) % 4];
    return { id: `pay_x${i}`, user: brief(pick(students)), video: { id: v.id, title: v.title }, amount_uzs: v.price_uzs!, method, status,
      card_mask: method === 'card' ? `9860 •••• •••• ${String(2000 + i * 53).slice(-4)}` : undefined, card_brand: method === 'card' ? 'Humo' : undefined,
      created_at: iso(NOW - int(0, 20) * DAY - int(0, 80_000_000)), is_test: true };
  }),
].sort((a, b) => b.created_at.localeCompare(a.created_at));
export const mockPayments = (status = '', method = ''): Page<Payment> => ({ items: payments.filter(p => (!status || p.status === status) && (!method || p.method === method)), next_cursor: '' });
