// Backend ishlamaganda brauzer ichida ishlaydigan soxta API (localStorage'da saqlanadi).
import type { Comment, Post, User, UserBrief, Video } from '../types'
import type { AdminUser, Api } from './types'
import { ApiError } from './types'
import { sampleAnswer, sampleChat } from './aiSamples'
import { getToken } from './token'
import * as seed from '../data/mock'

interface MockUser extends User { password: string; blocked?: boolean }
interface MockComment { id: string; target: string; authorId: string; text: string; created_at: string }
interface Db {
  users: MockUser[]
  posts: (Omit<Post, 'author' | 'liked' | 'comment_count' | 'like_count'> & { authorId: string })[]
  videos: (Omit<Video, 'author' | 'liked' | 'comment_count' | 'like_count'> & { authorId: string })[]
  comments: MockComment[]
  baseLikes: Record<string, number>
  likes: Record<string, string[]> // target id -> usernames
  follows: Record<string, string[]> // username -> following usernames
  baseFollowers: Record<string, number>
}

const KEY = 'oquvai-mock-db-v1'
const rid = (p: string) => p + '_' + Math.random().toString(36).slice(2, 8)
const now = () => new Date().toISOString()
const tagsOf = (t: string) => [...new Set((t.match(/#[\p{L}\p{N}_ʻ’']+/gu) ?? []).map((x) => x.slice(1).toLowerCase()))]

function buildSeed(): Db {
  const db: Db = { users: [], posts: [], videos: [], comments: [], baseLikes: {}, likes: {}, follows: {}, baseFollowers: {} }
  const t0 = Date.now()
  for (const t of seed.teachers) {
    db.users.push({
      id: 'u_' + t.id, username: t.id, full_name: t.name, role: 'teacher', subject: t.subject, grades: t.grades, region: t.city,
      bio: t.bio, avatar_color: t.color, avatar_url: '', followers_count: 0, following_count: t.following, posts_count: 0,
      videos_count: 0, is_following: false, created_at: new Date(t0 - 90 * 864e5).toISOString(), password: 'parol123',
    })
    db.baseFollowers[t.id] = t.followers
  }
  const addComments = (target: string, list: { authorId: string; text: string }[], base: string) =>
    list.forEach((c, i) => db.comments.push({ id: rid('c'), target, authorId: c.authorId, text: c.text, created_at: new Date(Date.parse(base) + (i + 1) * 6e5).toISOString() }))
  for (const p of seed.posts) {
    db.posts.push({ id: p.id, authorId: p.authorId, text: p.text, image_url: '', subject: p.subject, tags: tagsOf(p.text), created_at: p.createdAt })
    db.baseLikes[p.id] = p.likes
    addComments(p.id, p.comments, p.createdAt)
  }
  seed.shorts.forEach((s, i) => {
    const created = new Date(t0 - (i * 7 + 3) * 36e5).toISOString()
    db.videos.push({ id: s.id, kind: 'short', authorId: s.authorId, title: s.caption, description: s.emoji, video_url: '', poster_url: '',
      poster_gradient: `linear-gradient(160deg,${s.gradient[0]},${s.gradient[1]})`, duration_sec: 30 + i * 7, subject: s.subject, grade: s.grade,
      tags: s.tags, chapters: [], views: s.views, created_at: created })
    db.baseLikes[s.id] = s.likes
    addComments(s.id, s.comments, created)
  })
  for (const v of seed.videos) {
    db.videos.push({ id: v.id, kind: 'long', authorId: v.authorId, title: v.title, description: v.description, video_url: '', poster_url: '',
      poster_gradient: `linear-gradient(135deg,${v.gradient[0]},${v.gradient[1]})`, duration_sec: v.durationSec, subject: v.categories[0],
      grade: '', tags: v.categories, chapters: v.chapters, views: v.views, created_at: v.createdAt })
    db.baseLikes[v.id] = Math.round(v.views / 12)
  }
  return db
}

let db: Db = ensureExtras((() => {
  try {
    const s = localStorage.getItem(KEY)
    if (s) return JSON.parse(s) as Db
  } catch { /* yangi baza */ }
  return buildSeed()
})())
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* joy yo'q */ } }

const delay = <T>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 120))
const meName = () => { const t = getToken(); return t?.startsWith('mock:') ? t.slice(5) : null }
const requireMe = () => {
  const m = meName(); const x = m ? db.users.find((u) => u.username === m) : undefined
  if (!m || !x) throw new ApiError(401, 'unauthorized', 'Avval tizimga kiring')
  if (x.blocked) throw new ApiError(403, 'blocked', 'Hisobingiz bloklangan')
  return m
}
const isAdmin = (m: string) => db.users.find((u) => u.username === m)?.role === 'admin'
const findUser = (username: string) => { const x = db.users.find((u) => u.username === username.toLowerCase()); if (!x) throw new ApiError(404, 'not_found', 'Foydalanuvchi topilmadi'); return x }
const userById = (id: string) => db.users.find((u) => u.username === id)!

const brief = (u: MockUser): UserBrief => ({ id: u.id, username: u.username, full_name: u.full_name, role: u.role, subject: u.subject, avatar_color: u.avatar_color, avatar_url: u.avatar_url })
const likeCount = (id: string) => (db.baseLikes[id] ?? 0) + (db.likes[id]?.length ?? 0)
const liked = (id: string) => { const m = meName(); return !!m && !!db.likes[id]?.includes(m) }
const followers = (username: string) => Object.values(db.follows).filter((l) => l.includes(username)).length

function fullUser(u: MockUser): User {
  const { password: _pw, blocked: _bl, email, ...rest } = u
  void _bl
  const m = meName()
  return {
    ...rest,
    ...(m === u.username ? { email: email ?? '', has_password: !!_pw } : {}),
    followers_count: (db.baseFollowers[u.username] ?? 0) + followers(u.username),
    following_count: u.following_count + (db.follows[u.username]?.length ?? 0),
    posts_count: db.posts.filter((p) => p.authorId === u.username).length,
    videos_count: db.videos.filter((v) => v.authorId === u.username).length,
    is_following: !!m && !!db.follows[m]?.includes(u.username),
  }
}
type RawPost = Db['posts'][number]
const toPost = ({ authorId, ...p }: RawPost): Post => ({ ...p, author: brief(userById(authorId)), like_count: likeCount(p.id), liked: liked(p.id), comment_count: db.comments.filter((c) => c.target === p.id).length })
const toVideo = (v: Db['videos'][number]): Video => { const { authorId, ...rest } = v; return { ...rest, author: brief(userById(authorId)), like_count: likeCount(v.id), liked: liked(v.id), comment_count: db.comments.filter((c) => c.target === v.id).length } }
const toComment = (c: MockComment): Comment => ({ id: c.id, author: brief(userById(c.authorId)), text: c.text, created_at: c.created_at })
const page = <T>(items: T[]) => delay({ items, next_cursor: '' })
const byNew = <T extends { created_at: string }>(a: T, b: T) => b.created_at.localeCompare(a.created_at)
const posts = () => db.posts

function toggleLike(id: string, on: boolean) {
  const m = requireMe()
  const l = new Set(db.likes[id] ?? [])
  if (on) l.add(m); else l.delete(m)
  db.likes[id] = [...l]
  save()
  return delay({ liked: on, like_count: likeCount(id) })
}
function addComment(target: string, text: string) {
  const m = requireMe()
  if (!text.trim()) throw new ApiError(422, 'validation', "Izoh bo'sh bo'lmasin")
  const c: MockComment = { id: rid('c'), target, authorId: m, text: text.trim(), created_at: now() }
  db.comments.push(c)
  save()
  return delay(toComment(c))
}

export const mockApi: Api = {
  async login(username, password) {
    const l = username.trim().toLowerCase()
    const x = db.users.find((u) => (l.includes('@') ? u.email === l : u.username === l))
    if (x && !x.password) throw new ApiError(401, 'google_only', "Bu hisob Google orqali ochilgan. Google bilan kiring — keyin parol o'rnatishingiz mumkin.")
    if (!x || x.password !== password) throw new ApiError(401, 'unauthorized', "Login yoki parol noto'g'ri")
    if (x.blocked) throw new ApiError(403, 'blocked', 'Hisobingiz bloklangan')
    return delay({ token: 'mock:' + x.username, user: fullUser(x) })
  },
  async register(input) {
    const username = input.username.trim().toLowerCase()
    if (!/^[a-z0-9_]{3,30}$/.test(username)) throw new ApiError(422, 'validation', 'Username: 3–30 belgi, faqat a-z, 0-9 va _')
    if (input.password.length < 6) throw new ApiError(422, 'validation', "Parol kamida 6 belgi bo'lsin")
    if (db.users.some((u) => u.username === username)) throw new ApiError(409, 'conflict', 'Bu username band')
    const email = input.email?.trim().toLowerCase() || undefined
    if (email && db.users.some((u) => u.email === email)) throw new ApiError(409, 'conflict', 'Bu email band')
    const colors = ['#6366F1', '#0EA5E9', '#F97316', '#14B8A6', '#A855F7']
    const x: MockUser = {
      id: 'u_' + username, username, full_name: input.full_name.trim() || username, role: input.role ?? 'teacher', subject: input.subject ?? '',
      grades: input.grades ?? '', region: input.region ?? '', bio: '', avatar_color: colors[db.users.length % colors.length], avatar_url: '',
      followers_count: 0, following_count: 0, posts_count: 0, videos_count: 0, is_following: false, created_at: now(), password: input.password, email,
    }
    db.users.push(x)
    save()
    return delay({ token: 'mock:' + username, user: fullUser(x) })
  },
  async me() { return delay(fullUser(findUser(requireMe()))) },

  async users(q = {}) {
    const s = (q.q ?? '').toLowerCase()
    return page(db.users.filter((u) => (!s || u.full_name.toLowerCase().includes(s) || u.username.includes(s)) && (!q.subject || u.subject === q.subject) && (!q.role || u.role === q.role)).map(fullUser))
  },
  async user(username) { return delay(fullUser(findUser(username))) },
  async updateMe(patch) {
    const x = findUser(requireMe())
    Object.assign(x, patch)
    save()
    return delay(fullUser(x))
  },
  async follow(username, on) {
    const m = requireMe()
    findUser(username)
    if (m === username) throw new ApiError(422, 'validation', "O'zingizga obuna bo'lolmaysiz")
    const l = new Set(db.follows[m] ?? [])
    if (on) l.add(username); else l.delete(username)
    db.follows[m] = [...l]
    save()
    return delay({ following: on, followers_count: fullUser(findUser(username)).followers_count })
  },
  async userPosts(username) { return page(posts().filter((p) => p.authorId === username).sort(byNew).map(toPost)) },
  async userVideos(username, kind) { return page(db.videos.filter((v) => v.authorId === username && (!kind || v.kind === kind)).sort(byNew).map(toVideo)) },

  async posts(q = {}) {
    let list = posts()
    if (q.feed === 'following') { const m = requireMe(); const f = db.follows[m] ?? []; list = list.filter((p) => f.includes(p.authorId) || p.authorId === m) }
    if (q.subject) list = list.filter((p) => p.subject === q.subject)
    if (q.tag) list = list.filter((p) => p.tags.includes(q.tag!.toLowerCase()))
    return page([...list].sort(byNew).map(toPost))
  },
  async createPost(text, subject) {
    const m = requireMe()
    const t = text.trim()
    if (!t || t.length > 1000) throw new ApiError(422, 'validation', 'Matn 1–1000 belgi bo\'lsin')
    const p: RawPost = { id: rid('p'), authorId: m, text: t, image_url: '', subject: subject || findUser(m).subject, tags: tagsOf(t), created_at: now() }
    db.posts.push(p)
    save()
    return delay(toPost(p))
  },
  async deletePost(id) {
    const m = requireMe()
    const p = posts().find((x) => x.id === id)
    if (!p) throw new ApiError(404, 'not_found', 'Post topilmadi')
    if (p.authorId !== m && !isAdmin(m)) throw new ApiError(403, 'forbidden', "Faqat o'z postingizni o'chira olasiz")
    db.posts = db.posts.filter((x) => x.id !== id)
    save()
    return delay(undefined)
  },
  likePost: async (id, on) => toggleLike(id, on),
  async postComments(id) { return page(db.comments.filter((c) => c.target === id).sort((a, b) => a.created_at.localeCompare(b.created_at)).map(toComment)) },
  addPostComment: async (id, text) => addComment(id, text),

  async videos(q = {}) {
    let list = db.videos.filter((v) => !q.kind || v.kind === q.kind)
    if (q.subject) list = list.filter((v) => v.subject === q.subject || v.tags.includes(q.subject!))
    if (q.category) list = list.filter((v) => v.category === q.category)
    if (q.q) { const s = q.q.toLowerCase(); list = list.filter((v) => v.title.toLowerCase().includes(s) || v.description.toLowerCase().includes(s)) }
    if (q.feed === 'following') { const m = requireMe(); const f = db.follows[m] ?? []; list = list.filter((v) => f.includes(v.authorId)) }
    return page([...list].sort(byNew).map(toVideo))
  },
  async videoCategories() {
    const n: Record<string, number> = {}
    for (const v of db.videos) if (v.category) n[v.category] = (n[v.category] ?? 0) + 1
    return delay({ items: Object.entries(n).map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count) })
  },
  async video(id) {
    const v = db.videos.find((x) => x.id === id)
    if (!v) throw new ApiError(404, 'not_found', 'Video topilmadi')
    v.views++
    save()
    return delay(toVideo(v))
  },
  likeVideo: async (id, on) => toggleLike(id, on),
  async videoComments(id) { return page(db.comments.filter((c) => c.target === id).sort((a, b) => a.created_at.localeCompare(b.created_at)).map(toComment)) },
  addVideoComment: async (id, text) => addComment(id, text),
  async deleteComment(id) {
    const m = requireMe()
    const c = db.comments.find((x) => x.id === id)
    if (!c) throw new ApiError(404, 'not_found', 'Izoh topilmadi')
    if (c.authorId !== m && !isAdmin(m)) throw new ApiError(403, 'forbidden', "Faqat o'z izohingizni o'chira olasiz")
    db.comments = db.comments.filter((x) => x.id !== id)
    save()
    return delay(undefined)
  },
  async assist(input) {
    requireMe()
    if (!input.topic.trim()) throw new ApiError(422, 'validation', "Mavzu bo'sh bo'lmasin")
    return new Promise((r) => setTimeout(() => r(sampleAnswer(input)), 900))
  },
  ...mockAccounts(),
  async chat(messages) {
    requireMe()
    return new Promise((r) => setTimeout(() => r(sampleChat(messages)), 900))
  },
}

export const resetMockDb = () => { db = ensureExtras(buildSeed()); save() }

// ---- Hisoblar va admin paneli (demo) ----

/** Demo admin va pullik videolar: eski localStorage bazasiga ham qo'shiladi. */
function ensureExtras(d: Db): Db {
  if (!d.users.some((u) => u.username === 'admin')) {
    d.users.push({
      id: 'u_admin', username: 'admin', full_name: 'Platforma admini', role: 'admin', subject: '', grades: '', region: 'Toshkent',
      bio: 'OquvAI platformasi administratori.', avatar_color: '#1d1d1f', avatar_url: '', followers_count: 0, following_count: 0,
      posts_count: 0, videos_count: 0, is_following: false, created_at: new Date(Date.now() - 120 * 864e5).toISOString(), password: 'parol123', email: 'admin@oquvai.uz',
    })
  }
  const prices = [25000, 45000, 30000]
  let i = 0
  for (const v of d.videos) if (v.price_uzs === undefined) v.price_uzs = v.kind === 'long' ? prices[i++] ?? 0 : 0
  return d
}

const genPassword = (n: number) => {
  const abc = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  const r = new Uint32Array(n); crypto.getRandomValues(r)
  return [...r].map((x) => abc[x % abc.length]).join('')
}
const requireAdmin = () => { const m = requireMe(); if (!isAdmin(m)) throw new ApiError(403, 'forbidden', 'Faqat admin uchun'); return m }
const toAdminUser = (u: MockUser): AdminUser => ({
  ...brief(u), email: u.email ?? '', blocked: !!u.blocked, has_password: !!u.password,
  posts_count: db.posts.filter((p) => p.authorId === u.username).length, videos_count: db.videos.filter((v) => v.authorId === u.username).length, created_at: u.created_at,
})
const findById = (id: string) => { const x = db.users.find((u) => u.id === id); if (!x) throw new ApiError(404, 'not_found', 'Foydalanuvchi topilmadi'); return x }
const uniqueUsername = (base: string) => {
  const map: Record<string, string> = { "o'": 'o', "g'": 'g', 'ʻ': '', '’': '', "'": '' }
  let n = base.toLowerCase().replace(/o'|g'|ʻ|’|'/g, (m) => map[m] ?? '').replace(/[\s.-]+/g, '_').replace(/[^a-z0-9_]/g, '').replace(/^_+|_+$/g, '').slice(0, 24)
  while (n.length < 3) n += 'x'
  let c = n, k = 2
  while (db.users.some((u) => u.username === c)) c = n + k++
  return c
}

function mockAccounts(): Pick<Api, 'googleLogin' | 'changePassword' | 'adminStats' | 'adminUsers' | 'adminPatchUser' | 'adminCreateUser' | 'adminResetPassword' | 'adminVideos' | 'adminPatchVideo' | 'adminDeleteVideo'> {
  return {
    async googleLogin() { throw new ApiError(503, 'google_off', 'Google kirish hali sozlanmagan') },
    async changePassword(oldPassword, newPassword) {
      const x = findUser(requireMe())
      if (newPassword.length < 6) throw new ApiError(422, 'validation', "Parol kamida 6 belgi bo'lsin")
      if (x.password && x.password !== oldPassword) throw new ApiError(422, 'wrong_password', "Joriy parol noto'g'ri")
      x.password = newPassword; save()
      return delay(fullUser(x))
    },
    async adminStats() {
      requireAdmin()
      const role = (r: string) => db.users.filter((u) => u.role === r).length
      return delay({ users: db.users.length, teachers: role('teacher'), students: role('student'), admins: role('admin'), blocked: db.users.filter((u) => u.blocked).length,
        posts: db.posts.length, videos: db.videos.length, paid_videos: db.videos.filter((v) => (v.price_uzs ?? 0) > 0).length })
    },
    async adminUsers(q) {
      requireAdmin()
      const s = (q ?? '').trim().toLowerCase()
      return page(db.users.filter((u) => !s || u.full_name.toLowerCase().includes(s) || u.username.includes(s) || (u.email ?? '').includes(s)).sort(byNew).map(toAdminUser))
    },
    async adminPatchUser(id, patch) {
      const m = requireAdmin()
      const x = findById(id)
      if (x.username === m && ((patch.role && patch.role !== 'admin') || patch.blocked)) throw new ApiError(422, 'self', "O'zingizni bloklay yoki adminlikdan chiqara olmaysiz")
      if (patch.role) x.role = patch.role
      if (patch.blocked !== undefined) x.blocked = patch.blocked
      save()
      return delay(toAdminUser(x))
    },
    async adminCreateUser(input) {
      requireAdmin()
      const full = input.full_name.trim()
      if (!full) throw new ApiError(422, 'validation', "Ism bo'sh bo'lmasin")
      const email = input.email?.trim().toLowerCase() || undefined
      if (email && db.users.some((u) => u.email === email)) throw new ApiError(409, 'conflict', 'Bu email band')
      const username = uniqueUsername(email ? email.split('@')[0] : full)
      const password = genPassword(10)
      const colors = ['#F59E0B', '#3B82F6', '#EC4899', '#10B981', '#8B5CF6', '#EF4444', '#06B6D4']
      const x: MockUser = {
        id: 'u_' + username, username, full_name: full, role: input.role, subject: input.subject ?? '', grades: '', region: '', bio: '',
        avatar_color: colors[username.length % colors.length], avatar_url: '', followers_count: 0, following_count: 0, posts_count: 0, videos_count: 0,
        is_following: false, created_at: now(), password, email,
      }
      db.users.push(x); save()
      return delay({ user: toAdminUser(x), password })
    },
    async adminResetPassword(id) {
      requireAdmin()
      const x = findById(id)
      x.password = genPassword(10); save()
      return delay({ user: toAdminUser(x), password: x.password })
    },
    async adminVideos(q = {}) {
      requireAdmin()
      const s = (q.q ?? '').toLowerCase()
      return page(db.videos.filter((v) => (!q.kind || v.kind === q.kind) && (!s || v.title.toLowerCase().includes(s) || userById(v.authorId).full_name.toLowerCase().includes(s))).sort(byNew).map(toVideo))
    },
    async adminPatchVideo(id, patch) {
      requireAdmin()
      const v = db.videos.find((x) => x.id === id)
      if (!v) throw new ApiError(404, 'not_found', 'Video topilmadi')
      if (!Number.isInteger(patch.price_uzs) || patch.price_uzs < 0 || patch.price_uzs > 1e8) throw new ApiError(422, 'validation', "Narx 0–100 000 000 so'm oralig'ida bo'lsin")
      v.price_uzs = patch.price_uzs; save()
      return delay(toVideo(v))
    },
    async adminDeleteVideo(id) {
      requireAdmin()
      if (!db.videos.some((x) => x.id === id)) throw new ApiError(404, 'not_found', 'Video topilmadi')
      db.videos = db.videos.filter((x) => x.id !== id)
      db.comments = db.comments.filter((c) => c.target !== id)
      save()
      return delay(undefined)
    },
  }
}
