// Backend ishlamaganda brauzer ichida ishlaydigan soxta API (localStorage'da saqlanadi).
import type { Comment, Post, User, UserBrief, Video } from '../types'
import type { Api } from './types'
import { ApiError } from './types'
import { getToken } from './token'
import * as seed from '../data/mock'

interface MockUser extends User { password: string }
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

let db: Db = (() => {
  try {
    const s = localStorage.getItem(KEY)
    if (s) return JSON.parse(s) as Db
  } catch { /* yangi baza */ }
  return buildSeed()
})()
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(db)) } catch { /* joy yo'q */ } }

const delay = <T>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 120))
const meName = () => { const t = getToken(); return t?.startsWith('mock:') ? t.slice(5) : null }
const requireMe = () => { const m = meName(); if (!m || !db.users.find((x) => x.username === m)) throw new ApiError(401, 'unauthorized', 'Avval tizimga kiring'); return m }
const findUser = (username: string) => { const x = db.users.find((u) => u.username === username.toLowerCase()); if (!x) throw new ApiError(404, 'not_found', 'Foydalanuvchi topilmadi'); return x }
const userById = (id: string) => db.users.find((u) => u.username === id)!

const brief = (u: MockUser): UserBrief => ({ id: u.id, username: u.username, full_name: u.full_name, role: u.role, subject: u.subject, avatar_color: u.avatar_color, avatar_url: u.avatar_url })
const likeCount = (id: string) => (db.baseLikes[id] ?? 0) + (db.likes[id]?.length ?? 0)
const liked = (id: string) => { const m = meName(); return !!m && !!db.likes[id]?.includes(m) }
const followers = (username: string) => Object.values(db.follows).filter((l) => l.includes(username)).length

function fullUser(u: MockUser): User {
  const { password: _pw, ...rest } = u
  void _pw
  const m = meName()
  return {
    ...rest,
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
    const x = db.users.find((u) => u.username === username.trim().toLowerCase())
    if (!x || x.password !== password) throw new ApiError(401, 'unauthorized', "Login yoki parol noto'g'ri")
    return delay({ token: 'mock:' + x.username, user: fullUser(x) })
  },
  async register(input) {
    const username = input.username.trim().toLowerCase()
    if (!/^[a-z0-9_]{3,30}$/.test(username)) throw new ApiError(422, 'validation', 'Username: 3–30 belgi, faqat a-z, 0-9 va _')
    if (input.password.length < 6) throw new ApiError(422, 'validation', "Parol kamida 6 belgi bo'lsin")
    if (db.users.some((u) => u.username === username)) throw new ApiError(409, 'conflict', 'Bu username band')
    const colors = ['#6366F1', '#0EA5E9', '#F97316', '#14B8A6', '#A855F7']
    const x: MockUser = {
      id: 'u_' + username, username, full_name: input.full_name.trim() || username, role: input.role ?? 'teacher', subject: input.subject ?? '',
      grades: input.grades ?? '', region: input.region ?? '', bio: '', avatar_color: colors[db.users.length % colors.length], avatar_url: '',
      followers_count: 0, following_count: 0, posts_count: 0, videos_count: 0, is_following: false, created_at: now(), password: input.password,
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
    if (p.authorId !== m) throw new ApiError(403, 'forbidden', "Faqat o'z postingizni o'chira olasiz")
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
    if (q.q) { const s = q.q.toLowerCase(); list = list.filter((v) => v.title.toLowerCase().includes(s) || v.description.toLowerCase().includes(s)) }
    if (q.feed === 'following') { const m = requireMe(); const f = db.follows[m] ?? []; list = list.filter((v) => f.includes(v.authorId)) }
    return page([...list].sort(byNew).map(toVideo))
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
    if (c.authorId !== m) throw new ApiError(403, 'forbidden', "Faqat o'z izohingizni o'chira olasiz")
    db.comments = db.comments.filter((x) => x.id !== id)
    save()
    return delay(undefined)
  },
}

export const resetMockDb = () => { db = buildSeed(); save() }
