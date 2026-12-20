import { apiMode, getToken } from '../api'
import { API_BASE } from '../api/http'
import { ApiError } from '../api/types'
import { mockChat } from './mock'
import type { ChatMessage, Conversation } from './types'

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  const token = getToken()
  if (token) headers.Authorization = `Bearer ${token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const res = await fetch(`${API_BASE}/api/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  if (res.status === 204) return undefined as T
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data?.error?.code ?? 'internal', data?.error?.message ?? `Server xatosi (${res.status})`)
  return data as T
}
const e = encodeURIComponent

const httpChat = {
  open: (username: string) => req<Conversation>('POST', '/conversations', { username }),
  list: () => req<{ items: Conversation[] }>('GET', '/conversations').then((r) => r.items),
  messages: (id: string, cursor = '') => req<{ items: ChatMessage[]; next_cursor: string }>('GET', `/conversations/${e(id)}/messages${cursor ? '?cursor=' + e(cursor) : ''}`),
  send: (id: string, text: string, client_id: string) => req<ChatMessage>('POST', `/conversations/${e(id)}/messages`, { text, client_id }),
  read: (id: string) => req<unknown>('POST', `/conversations/${e(id)}/read`).then(() => undefined),
  typing: (id: string) => req<unknown>('POST', `/conversations/${e(id)}/typing`).then(() => undefined),
  unread: () => req<{ count: number }>('GET', '/messages/unread').then((r) => r.count),
}
export type ChatApi = typeof httpChat

export const chatApi = new Proxy({} as ChatApi, {
  get: (_t, key: keyof ChatApi) => async (...args: unknown[]) => {
    const impl = (await apiMode()) === 'server' ? httpChat : mockChat
    return (impl[key] as (...a: unknown[]) => unknown)(...args)
  },
})

export const newClientId = () => (crypto.randomUUID?.() ?? Date.now().toString(36) + Math.random().toString(36).slice(2))
