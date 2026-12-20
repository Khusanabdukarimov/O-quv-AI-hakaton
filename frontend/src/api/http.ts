import type { Api } from './types'
import { ApiError } from './types'
import { getToken } from './token'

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
  login: (username, password) => req('POST', '/auth/login', { username, password }),
  register: (input) => req('POST', '/auth/register', input),
  me: () => req('GET', '/auth/me'),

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
  video: (id) => req('GET', `/videos/${u(id)}`),
  likeVideo: (id, on) => req(on ? 'POST' : 'DELETE', `/videos/${u(id)}/like`),
  videoComments: (id) => req('GET', `/videos/${u(id)}/comments?limit=50`),
  addVideoComment: (id, text) => req('POST', `/videos/${u(id)}/comments`, { text }),
  deleteComment: (id) => req('DELETE', `/comments/${u(id)}`),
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
