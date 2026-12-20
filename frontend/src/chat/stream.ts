// Ilova bo'ylab BITTA EventSource (GET /api/v1/stream?token=…): avtomatik qayta ulanish + backoff.
// Demo rejimda hodisalar chat/mock.ts dan shu shinaga emit() orqali keladi.
import { API_BASE } from '../api/http'
import { apiMode, getToken } from '../api'
import type { ChatEvent } from './types'

type Fn = (e: ChatEvent) => void
const listeners = new Set<Fn>()
let es: EventSource | null = null
let esToken: string | null = null
let retry = 0
let timer: ReturnType<typeof setTimeout> | undefined
let up = false

export const streamUp = () => up

export function emit(e: ChatEvent) {
  for (const fn of [...listeners]) {
    try { fn(e) } catch (err) { console.error(err) }
  }
}

function setUp(v: boolean) {
  if (up !== v) { up = v; emit({ type: 'status', up: v }) }
}

function close() {
  clearTimeout(timer)
  es?.close()
  es = null
  esToken = null
}

async function connect() {
  const token = getToken()
  if (!listeners.size || !token) { close(); setUp(false); return }
  if ((await apiMode()) === 'demo') { setUp(true); return } // demo: mahalliy shina doim "ulangan"
  if (es && esToken === token) return
  close()
  esToken = token
  const src = new EventSource(`${API_BASE}/api/v1/stream?token=${encodeURIComponent(token)}`)
  es = src
  const on = (type: 'message' | 'read' | 'typing') => src.addEventListener(type, (ev) => {
    try { emit({ type, ...JSON.parse((ev as MessageEvent).data) }) } catch { /* buzilgan kadr */ }
  })
  on('message'); on('read'); on('typing')
  src.addEventListener('ready', () => { retry = 0; setUp(true) })
  src.onerror = () => {
    if (es !== src) return
    src.close(); es = null; esToken = null
    setUp(false)
    const wait = Math.min(15000, 1000 * 2 ** retry++) + Math.random() * 300
    clearTimeout(timer)
    timer = setTimeout(connect, wait)
  }
}

/** Hodisalarga obuna bo'lish; birinchi obunachi oqimni ochadi. */
export function onChat(fn: Fn): () => void {
  listeners.add(fn)
  void connect()
  return () => {
    listeners.delete(fn)
    if (!listeners.size) { close(); setUp(false) }
  }
}

/** Kirish/chiqishdan keyin (token o'zgarganda) qayta ulash. */
export function restartStream() { close(); retry = 0; void connect() }

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => { if (!es) { retry = 0; void connect() } })
}
