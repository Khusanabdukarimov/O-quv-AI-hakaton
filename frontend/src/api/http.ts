import type { Api } from './types'
import { ApiError } from './types'
import { getToken } from './token'
import { sampleAnswer, sampleChat } from './aiSamples'

export const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

/** Nisbiy /uploads/... manzilini to'liq manzilga aylantiradi. */
export const mediaUrl = (u: string) => (u && u.startsWith('/') ? API_BASE + u : u)

const qs = (o: Record<string, string | number | undefined>) => {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(o)) if (v !== undefined && v !== '') p.set(k, String(v))
  const s = p.toString()
  return s ? '?' + s : ''
}

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const res = await fetch(`${API_BASE}/api/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => null)
  if (!res.ok) {
    const e = data?.error
    throw new ApiError(res.status, e?.code ?? 'internal', e?.message ?? `Server xatosi (${res.status})`)
  }
  return data as T
}

const u = encodeURIComponent

export const httpApi: Api = {
  login: (login, password) => req('POST', '/auth/login', { login, password }),
  register: (input) => req('POST', '/auth/register', input),
  me: () => req('GET', '/auth/me'),
  googleLogin: (id_token) => req('POST', '/auth/google', { id_token }),
  changePassword: (old_password, new_password) => req('POST', '/users/me/password', { old_password, new_password }),

  adminStats: () => req('GET', '/admin/stats'),
  adminUsers: (q) => req('GET', '/admin/users' + qs({ q, limit: 50 })),
  adminPatchUser: (id, patch) => req('PATCH', `/admin/users/${u(id)}`, patch),
  adminCreateUser: (input) => req('POST', '/admin/users', input),
  adminResetPassword: (id) => req('POST', `/admin/users/${u(id)}/reset-password`),
  adminVideos: (q = {}) => req('GET', '/admin/videos' + qs({ limit: 50, ...q })),
  adminPatchVideo: (id, patch) => req('PATCH', `/admin/videos/${u(id)}`, patch),
  adminDeleteVideo: (id) => req('DELETE', `/admin/videos/${u(id)}`),

  users: (q = {}) => req('GET', '/users' + qs(q)),
  user: (username) => req('GET', `/users/${u(username)}`),
  updateMe: (patch) => req('PATCH', '/users/me', patch),
  follow: (username, on) => req(on ? 'POST' : 'DELETE', `/users/${u(username)}/follow`),
  userPosts: (username) => req('GET', `/users/${u(username)}/posts?limit=50`),
  userVideos: (username, kind) => req('GET', `/users/${u(username)}/videos` + qs({ kind, limit: 50 })),

  posts: (q = {}) => req('GET', '/posts' + qs({ limit: 50, ...q })),
  createPost: (text, subject) => req('POST', '/posts', { text, subject }),
  deletePost: (id) => req('DELETE', `/posts/${u(id)}`),
  likePost: (id, on) => req(on ? 'POST' : 'DELETE', `/posts/${u(id)}/like`),
  postComments: (id) => req('GET', `/posts/${u(id)}/comments?limit=50`),
  addPostComment: (id, text) => req('POST', `/posts/${u(id)}/comments`, { text }),

  videos: (q = {}) => req('GET', '/videos' + qs({ limit: 50, ...q })),
  videoCategories: () => req('GET', '/videos/categories'),
  video: (id) => req('GET', `/videos/${u(id)}`),
  likeVideo: (id, on) => req(on ? 'POST' : 'DELETE', `/videos/${u(id)}/like`),
  videoComments: (id) => req('GET', `/videos/${u(id)}/comments?limit=50`),
  addVideoComment: (id, text) => req('POST', `/videos/${u(id)}/comments`, { text }),
  deleteComment: (id) => req('DELETE', `/comments/${u(id)}`),

  // AI kaliti serverda o'rnatilmagan bo'lsa — namuna javob ("Namuna javob" belgisi bilan ko'rsatiladi)
  assist: async (input) => {
    try {
      return await req('POST', '/ai/assist', input)
    } catch (e) {
      if (e instanceof ApiError && e.code === 'ai_off') return sampleAnswer(input)
      throw e
    }
  },
  chat: async (messages) => {
    try {
      return await req('POST', '/ai/chat', { messages })
    } catch (e) {
      if (e instanceof ApiError && e.code === 'ai_off') return sampleChat(messages)
      throw e
    }
  },
}

/** Backend javob beradimi? (2 soniya kutadi) */
export async function backendAlive(): Promise<boolean> {
  try {
    const ctl = new AbortController()
    const t = setTimeout(() => ctl.abort(), 2000)
    const res = await fetch(`${API_BASE}/healthz`, { signal: ctl.signal })
    clearTimeout(t)
    if (!res.ok) return false
    const d = await res.json().catch(() => null)
    return d?.status === 'ok'
  } catch {
    return false
  }
}
