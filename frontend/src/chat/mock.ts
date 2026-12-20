// DEMO rejim (backend yo'q): suhbatlar localStorage'da; suhbatdosh ~1.5 soniyada "javob yozadi".
import { mockApi } from '../api/mock'
import { ApiError } from '../api/types'
import { getToken } from '../api/token'
import { emit } from './stream'
import type { ChatMessage, Conversation } from './types'

interface Db { convs: { id: string; a: string; b: string; created_at: string; last_message_at: string }[]; msgs: ChatMessage[] }
const KEY = 'oquvai-chat-v1'
const load = (): Db => { try { return JSON.parse(localStorage.getItem(KEY) ?? '') as Db } catch { return { convs: [], msgs: [] } } }
const save = (d: Db) => localStorage.setItem(KEY, JSON.stringify(d))
const meName = () => { const t = getToken(); if (!t?.startsWith('mock:')) throw new ApiError(401, 'unauthorized', 'Avtorizatsiya talab qilinadi'); return t.slice(5) }
const uid = (username: string) => 'u_' + username
const iso = () => new Date().toISOString()
const rid = () => 'm_' + Math.random().toString(36).slice(2, 10)

const REPLIES = [
  'Assalomu alaykum! Xabaringiz uchun rahmat 😊',
  'Juda yaxshi fikr, albatta sinab ko‘raman!',
  'Rahmat! Ertaga darsdan keyin batafsil yozaman.',
  'Ha, men ham shu mavzuda material tayyorlayapman. Ulashaman!',
  'Zo‘r! Keyingi hafta metodik birlashmada gaplashamiz.',
]

function conv(d: Db, id: string, me: string) {
  const c = d.convs.find((x) => x.id === id)
  if (!c) throw new ApiError(404, 'not_found', 'Suhbat topilmadi')
  if (c.a !== me && c.b !== me) throw new ApiError(403, 'forbidden', 'Bu suhbat sizniki emas')
  return c
}

async function view(d: Db, c: Db['convs'][number], me: string): Promise<Conversation> {
  const peer = c.a === me ? c.b : c.a
  const u = await mockApi.user(peer)
  const ms = d.msgs.filter((m) => m.conversation_id === c.id)
  return {
    id: c.id, created_at: c.created_at, last_message_at: c.last_message_at,
    peer: { id: u.id, username: u.username, full_name: u.full_name, role: u.role, subject: u.subject, avatar_color: u.avatar_color, avatar_url: u.avatar_url },
    last_message: ms[ms.length - 1] ?? null,
    unread_count: ms.filter((m) => m.sender_id !== uid(me) && !m.read_at).length,
  }
}

function autoReply(convId: string, peer: string, me: string) {
  setTimeout(() => {
    // suhbatdosh o'qidi
    const d = load(); const at = iso()
    d.msgs.forEach((m) => { if (m.conversation_id === convId && m.sender_id === uid(me) && !m.read_at) m.read_at = at })
    save(d)
    emit({ type: 'read', conversation_id: convId, reader_id: uid(peer), read_at: at })
    emit({ type: 'typing', conversation_id: convId, user_id: uid(peer) })
  }, 500)
  setTimeout(() => {
    const d = load()
    const n = d.msgs.filter((m) => m.conversation_id === convId && m.sender_id === uid(peer)).length
    const m: ChatMessage = { id: rid(), conversation_id: convId, sender_id: uid(peer), text: REPLIES[n % REPLIES.length], created_at: iso(), read_at: null }
    d.msgs.push(m)
    const c = d.convs.find((x) => x.id === convId); if (c) c.last_message_at = m.created_at
    save(d)
    emit({ type: 'message', conversation_id: convId, message: m })
  }, 1600)
}

export const mockChat = {
  async open(username: string): Promise<Conversation> {
    const me = meName(); const peer = username.toLowerCase().replace(/^@/, '')
    if (peer === me) throw new ApiError(422, 'validation', 'O‘zingizga xabar yozib bo‘lmaydi')
    await mockApi.user(peer) // 404
    const d = load()
    const [a, b] = [me, peer].sort()
    let c = d.convs.find((x) => x.a === a && x.b === b)
    if (!c) { c = { id: 'cv_' + Math.random().toString(36).slice(2, 10), a, b, created_at: iso(), last_message_at: '' }; d.convs.push(c); save(d) }
    return view(d, c, me)
  },
  async list(): Promise<Conversation[]> {
    const me = meName(); const d = load()
    const mine = d.convs.filter((c) => c.a === me || c.b === me).sort((x, y) => (y.last_message_at || y.created_at).localeCompare(x.last_message_at || x.created_at))
    return Promise.all(mine.map((c) => view(d, c, me)))
  },
  async messages(id: string, cursor = '') {
    const me = meName(); const d = load(); conv(d, id, me)
    const all = d.msgs.filter((m) => m.conversation_id === id)
    const end = cursor ? Math.min(Number(cursor) || 0, all.length) : all.length // the newest page first; a cursor is the index the page before ends at
    const start = Math.max(0, end - 50)
    return { items: all.slice(start, end), next_cursor: start > 0 ? String(start) : '' }
  },
  async send(id: string, text: string, client_id: string): Promise<ChatMessage> {
    const me = meName(); const d = load(); const c = conv(d, id, me)
    const t = text.trim()
    if (!t || t.length > 2000) throw new ApiError(422, 'validation', 'Xabar 1–2000 belgidan iborat bo‘lishi kerak')
    const m: ChatMessage = { id: rid(), client_id, conversation_id: id, sender_id: uid(me), text: t, created_at: iso(), read_at: null }
    d.msgs.push(m); c.last_message_at = m.created_at; save(d)
    queueMicrotask(() => emit({ type: 'message', conversation_id: id, message: m }))
    autoReply(id, c.a === me ? c.b : c.a, me)
    return m
  },
  async read(id: string) {
    const me = meName(); const d = load(); conv(d, id, me); const at = iso(); let n = 0
    d.msgs.forEach((m) => { if (m.conversation_id === id && m.sender_id !== uid(me) && !m.read_at) { m.read_at = at; n++ } })
    if (n) { save(d); emit({ type: 'read', conversation_id: id, reader_id: uid(me), read_at: at }) }
  },
  async typing() { /* demo: suhbatdosh ko'rmaydi */ },
  async unread() {
    const me = meName(); const d = load()
    const ids = new Set(d.convs.filter((c) => c.a === me || c.b === me).map((c) => c.id))
    return d.msgs.filter((m) => ids.has(m.conversation_id) && m.sender_id !== uid(me) && !m.read_at).length
  },
}
