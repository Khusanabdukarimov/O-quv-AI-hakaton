// To'lovlar (TEST REJIM): server bo'lsa /api/v1/payments, aks holda brauzer ichidagi simulyatsiya.
import { apiMode, ApiError, getToken } from '../api'
import { API_BASE } from '../api/http'
import type { Video } from '../types'

export type PayMethod = 'card' | 'click' | 'payme'
export type PayStatus = 'pending' | 'otp_sent' | 'paid' | 'failed' | 'expired'
export interface Payment {
  id: string
  video_id: string
  video_title?: string
  amount_uzs: number
  method: PayMethod
  status: PayStatus
  card_mask: string
  card_brand: string
  qr_token?: string
  qr_url?: string
  created_at: string
  expires_at: string
  is_test: boolean
}
export interface PayInfo { merchant: string; amount_uzs: number; video_id: string; video_title: string; method: PayMethod; status: PayStatus; expires_at: string; is_test: boolean }

/** Test rejimda ishlaydigan kartalar (UI'da ko'rsatiladi). */
export const TEST_CARDS = [
  { number: '8600 1234 5678 9012', expiry: '12/30', brand: 'Uzcard' },
  { number: '9860 1234 5678 9015', expiry: '12/30', brand: 'Humo' },
]
export const TEST_OTP = '123456'

export function cardBrand(digits: string): string {
  if (digits.startsWith('8600') || digits.startsWith('5614')) return 'Uzcard'
  if (digits.startsWith('9860')) return 'Humo'
  if (digits.startsWith('4')) return 'Visa'
  return ''
}
export function luhn(n: string) {
  if (n.length < 12) return false
  let s = 0
  for (let i = 0; i < n.length; i++) {
    let d = +n[n.length - 1 - i]
    if (i % 2) { d *= 2; if (d > 9) d -= 9 }
    s += d
  }
  return s % 10 === 0
}

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  const t = getToken()
  if (t) headers.Authorization = `Bearer ${t}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const res = await fetch(`${API_BASE}/api/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, data?.error?.code ?? 'internal', data?.error?.message ?? `Server xatosi (${res.status})`)
  return data as T
}

// ---- demo (mock) rejim: localStorage ----
const MK = 'oquvai-mock-payments-v1'
const PK = 'oquvai-mock-purchases-v1'
type MockPay = Payment & { user: string; attempts: number }
const load = <T,>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) || '') as T } catch { return d } }
const store = (k: string, v: unknown) => localStorage.setItem(k, JSON.stringify(v))
const me = () => { const t = getToken(); return t?.startsWith('mock:') ? t.slice(5) : '' }
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const TTL = 10 * 60 * 1000

export const mockPurchased = (videoId: string) => !!me() && (load<Record<string, string[]>>(PK, {})[me()] ?? []).includes(videoId)

function mockGet(pred: (p: MockPay) => boolean): MockPay {
  const all = load<MockPay[]>(MK, [])
  const p = all.find(pred)
  if (!p) throw new ApiError(404, 'not_found', "To'lov topilmadi")
  if ((p.status === 'pending' || p.status === 'otp_sent') && Date.now() - Date.parse(p.created_at) > TTL) { p.status = 'expired'; mockPut(p) }
  return p
}
function mockPut(p: MockPay) {
  const all = load<MockPay[]>(MK, []).filter((x) => x.id !== p.id)
  store(MK, [p, ...all].slice(0, 50))
}
function mockPaid(p: MockPay) {
  if (p.status === 'paid') return p
  p.status = 'paid'
  mockPut(p)
  const all = load<Record<string, string[]>>(PK, {})
  all[p.user] = [...new Set([...(all[p.user] ?? []), p.video_id])]
  store(PK, all)
  return p
}
function active(p: Payment) {
  if (p.status === 'expired') throw new ApiError(422, 'expired', "To'lov muddati tugadi — qaytadan boshlang")
  if (p.status === 'failed') throw new ApiError(422, 'failed', "To'lov bekor qilindi — qaytadan boshlang")
  if (p.status === 'paid') throw new ApiError(422, 'already_paid', "To'lov allaqachon amalga oshirilgan")
}

const server = async () => (await apiMode()) === 'server'

export const payApi = {
  async create(v: Video, method: PayMethod): Promise<Payment> {
    if (await server()) return req('POST', '/payments', { video_id: v.id, method })
    const u = me()
    if (!u) throw new ApiError(401, 'unauthorized', 'Avval tizimga kiring')
    if (mockPurchased(v.id)) throw new ApiError(422, 'already_purchased', 'Bu video allaqachon sotib olingan')
    const id = 'pay_' + Math.random().toString(36).slice(2, 10)
    const tok = method === 'card' ? '' : Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)
    const p: MockPay = {
      id, video_id: v.id, video_title: v.title, amount_uzs: v.price_uzs ?? 0, method, status: 'pending', card_mask: '', card_brand: '',
      qr_token: tok || undefined, qr_url: tok ? `${location.origin}/tolov/${tok}` : undefined,
      created_at: new Date().toISOString(), expires_at: new Date(Date.now() + TTL).toISOString(), is_test: true, user: u, attempts: 0,
    }
    mockPut(p)
    await sleep(150)
    return p
  },
  async get(id: string): Promise<Payment> {
    if (await server()) return req('GET', `/payments/${encodeURIComponent(id)}`)
    return mockGet((p) => p.id === id)
  },
  async card(id: string, number: string, expiry: string): Promise<Payment> {
    if (await server()) return req('POST', `/payments/${encodeURIComponent(id)}/card`, { number, expiry })
    const p = mockGet((x) => x.id === id)
    active(p)
    const n = number.replace(/\D/g, '')
    if (!luhn(n) || !cardBrand(n)) throw new ApiError(422, 'invalid_card', "Karta raqami noto'g'ri")
    const tc = TEST_CARDS.find((c) => c.number.replace(/\D/g, '') === n)
    if (!tc || tc.expiry.replace(/\D/g, '') !== expiry.replace(/\D/g, '')) throw new ApiError(422, 'test_card_only', 'Test rejimda faqat test kartalar ishlaydi')
    p.status = 'otp_sent'; p.card_brand = cardBrand(n); p.card_mask = `${n.slice(0, 4)} •••• •••• ${n.slice(-4)}`; p.attempts = 0
    mockPut(p)
    await sleep(400)
    return p
  },
  async confirm(id: string, otp: string): Promise<Payment> {
    if (await server()) return req('POST', `/payments/${encodeURIComponent(id)}/confirm`, { otp })
    const p = mockGet((x) => x.id === id)
    if (p.status === 'paid') return p
    active(p)
    if (otp !== TEST_OTP) {
      p.attempts++
      if (p.attempts >= 3) { p.status = 'failed'; mockPut(p); throw new ApiError(422, 'otp_failed', "SMS kod 3 marta noto'g'ri kiritildi — to'lov bekor qilindi") }
      mockPut(p)
      throw new ApiError(422, 'wrong_otp', `SMS kod noto'g'ri. Qolgan urinishlar: ${3 - p.attempts}`)
    }
    await sleep(500)
    return mockPaid(p)
  },
  async info(token: string): Promise<PayInfo> {
    if (await server()) return req('GET', `/pay/${encodeURIComponent(token)}`)
    const p = mockGet((x) => x.qr_token === token)
    return { merchant: 'OquvAI', amount_uzs: p.amount_uzs, video_id: p.video_id, video_title: p.video_title ?? '', method: p.method, status: p.status, expires_at: p.expires_at, is_test: true }
  },
  async payQR(token: string): Promise<PayInfo> {
    if (await server()) return req('POST', `/pay/${encodeURIComponent(token)}`)
    const p = mockGet((x) => x.qr_token === token)
    if (p.status !== 'paid') { active(p); await sleep(600); mockPaid(p) }
    return payApi.info(token)
  },
}

/** Ko'ruvchi videoni ko'ra oladimi (server `can_watch` beradi; demo rejimda hisoblanadi). */
export function canWatch(v: Video, viewer?: { id?: string; username?: string; role?: string } | null): boolean {
  if (typeof v.can_watch === 'boolean') return v.can_watch || mockPurchased(v.id)
  if (!v.price_uzs || v.price_uzs <= 0 || v.purchased) return true
  if (viewer && (viewer.role === 'admin' || viewer.username === v.author.username)) return true
  return mockPurchased(v.id)
}
