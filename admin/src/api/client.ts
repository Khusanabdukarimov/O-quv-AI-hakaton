import * as M from './mock';
import type { AdminUser, Analytics, EventItem, Gap, Knowledge, Page, Payment, PaymentsResult, Purchase, Role, Stats, Video } from './types';

export const TOKEN_KEY = 'oquvai-admin-token';
const BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? '';
const API = `${BASE}/api/v1`;

let mock = import.meta.env.VITE_USE_MOCK === 'true';
/** Decided once at start: the env says so, or the server does not answer /healthz. */
export async function detectMode(): Promise<boolean> {
  if (mock) return true;
  try {
    const r = await fetch(`${BASE}/healthz`, { signal: AbortSignal.timeout(3000) });
    mock = !r.ok;
  } catch { mock = true; }
  return mock;
}
export const isMock = () => mock;

export class ApiError extends Error { constructor(public status: number, message: string) { super(message); } }

const token = () => { try { return localStorage.getItem(TOKEN_KEY) ?? ''; } catch { return ''; } };

/** Network error or 502/503/504: the server is restarting (deploy). Shown softly and retried, never as a red error. */
export const RESTART_MSG = 'Server qayta ishga tushmoqda, bir oz kuting…';
export const isRestarting = (e: unknown) => e instanceof ApiError && (e.status === 0 || e.status === 502 || e.status === 503 || e.status === 504);
const BACKOFF = [500, 1000, 2000, 3000];
const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));

async function call<T>(path: string, init: RequestInit = {}): Promise<T> {
  const get = !init.method || init.method.toUpperCase() === 'GET';
  for (let attempt = 0; ; attempt++) {
    let r: Response;
    try {
      r = await fetch(`${API}${path}`, {
        ...init,
        headers: { 'Content-Type': 'application/json', ...(token() ? { Authorization: `Bearer ${token()}` } : {}), ...init.headers },
      });
    } catch (e) {
      // No response arrived: safe to retry any method (the request never reached the server's handler).
      if ((e as Error)?.name === 'AbortError') throw e;
      if (attempt < BACKOFF.length) { await sleep(BACKOFF[attempt]); continue; }
      throw new ApiError(0, RESTART_MSG);
    }
    if (get && (r.status === 502 || r.status === 503 || r.status === 504) && attempt < BACKOFF.length) { await sleep(BACKOFF[attempt]); continue; }
    if (r.status === 401) { try { localStorage.removeItem(TOKEN_KEY); } catch { /* */ } window.dispatchEvent(new Event('oquvai-logout')); }
    if (!r.ok) {
      if (r.status === 502 || r.status === 503 || r.status === 504) throw new ApiError(r.status, RESTART_MSG);
      let msg = `${r.status}`;
      try { const j = await r.json(); msg = j?.error?.message ?? j?.message ?? j?.error ?? msg; } catch { /* */ }
      throw new ApiError(r.status, String(msg));
    }
    return r.status === 204 ? (undefined as T) : r.json();
  }
}
const delay = <T,>(v: T) => new Promise<T>(res => setTimeout(() => res(v), 120));
const items = <T,>(x: Page<T> | T[]): T[] => (Array.isArray(x) ? x : x?.items ?? []);

export const api = {
  async login(login: string, password: string): Promise<{ token: string; user: AdminUser }> {
    if (mock) return delay({ token: 'demo', user: { id: 'u_demo1', username: login || 'admin', full_name: 'Demo Admin', role: 'admin' as Role } });
    return call('/auth/login', { method: 'POST', body: JSON.stringify({ login, username: login, password }) });
  },
  /** Google Identity Services `credential` -> POST /auth/google. No demo shortcut: without a server there is no real Google sign-in. */
  googleLogin(id_token: string): Promise<{ token: string; user: AdminUser }> {
    if (mock) return Promise.reject(new ApiError(503, "Google bilan kirish serverga ulanganda ishlaydi (demo rejim)"));
    return call('/auth/google', { method: 'POST', body: JSON.stringify({ id_token }) });
  },
  me: (): Promise<AdminUser> => (mock ? delay({ id: 'u_demo1', username: 'admin', full_name: 'Demo Admin', role: 'admin' as Role }) : call<AdminUser | { user: AdminUser }>('/auth/me').then(x => ('user' in x ? x.user : x))),
  /** An older server without analytics answers 404: then the screen shows labelled demo numbers instead of nothing. */
  analytics: (days: number, demo: boolean) => (mock ? delay(M.mockAnalytics(days)) : call<Analytics>(`/admin/analytics?days=${days}&include_demo=${demo ? 1 : 0}`)
    .catch(e => { if (e instanceof ApiError && e.status === 404) { mock = true; window.dispatchEvent(new Event('oquvai-mock')); return M.mockAnalytics(days); } throw e; })),
  stats: () => (mock ? delay(M.mockStats()) : call<Stats>('/admin/stats')),
  users: (q = '', role = '') => (mock ? delay(M.mockUsers(q, role).items) : call<Page<AdminUser>>(`/admin/users?limit=50&q=${encodeURIComponent(q)}&role=${role}`).then(items)),
  patchUser: (id: string, body: { role?: Role; blocked?: boolean }) => (mock ? delay(M.mockPatchUser(id, body)) : call<AdminUser>(`/admin/users/${id}`, { method: 'PATCH', body: JSON.stringify(body) })),
  createUser: (body: { full_name: string; email?: string; role: Role; subject?: string }) => (mock ? delay(M.mockCreateUser(body)) : call<{ user: AdminUser; password: string }>('/admin/users', { method: 'POST', body: JSON.stringify(body) })),
  resetPassword: (id: string) => (mock ? delay(M.mockResetPassword(id)) : call<{ user: AdminUser; password: string }>(`/admin/users/${id}/reset-password`, { method: 'POST' })),
  videos: () => (mock ? delay(M.mockVideos().items) : call<Page<Video>>('/admin/videos?limit=50').then(items)),
  patchVideo: (id: string, price_uzs: number) => (mock ? delay(M.mockPatchVideo(id, price_uzs)) : call<Video>(`/admin/videos/${id}`, { method: 'PATCH', body: JSON.stringify({ price_uzs }) })),
  deleteVideo: (id: string) => (mock ? delay(M.mockDeleteVideo(id)) : call<void>(`/admin/videos/${id}`, { method: 'DELETE' })),
  purchases: (demo = true) => (mock ? delay(M.mockPurchases().items) : call<Page<Purchase> | Purchase[]>(`/admin/purchases?limit=50&include_demo=${demo ? 1 : 0}`).then(items)),
  events: (type = '', limit = 50, demo = true) => (mock ? delay(M.mockEvents(type, limit).items) : call<Page<EventItem> | EventItem[]>(`/admin/events?limit=${limit}&type=${type}&include_demo=${demo ? 1 : 0}`).then(items)),
  /** Every page of /admin/payments (up to 1 000 rows), so the started → paid count is whole. null = the server has no payments yet. */
  async payments(): Promise<PaymentsResult | null> {
    if (mock) { const items = M.mockPayments().items; return delay({ items, totals: { paid: items.filter(p => p.status === 'paid').length, paid_uzs: items.filter(p => p.status === 'paid').reduce((a, p) => a + p.amount_uzs, 0) }, test_mode: true, complete: true }); }
    type Raw = Payment & { username?: string; full_name?: string; user_id?: string; video_id?: string; video_title?: string };
    type Res = { items: Raw[]; next_cursor?: string; totals?: { paid: number; paid_uzs: number }; test_mode?: boolean };
    const all: Payment[] = [];
    let cursor = '', first: Res | null = null;
    try {
      for (let i = 0; i < 10; i++) {
        const r = await call<Res>(`/admin/payments?limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`);
        first ??= r;
        for (const x of r.items ?? []) all.push({ ...x,
          user: x.user ?? (x.username ? { id: x.user_id, username: x.username, full_name: x.full_name || x.username } : undefined),
          video: x.video ?? (x.video_id ? { id: x.video_id, title: x.video_title ?? '' } : undefined) });
        cursor = r.next_cursor ?? '';
        if (!cursor) break;
      }
    } catch (e) { if (e instanceof ApiError && e.status === 404) return null; throw e; }
    return { items: all, totals: first?.totals, test_mode: first?.test_mode, complete: !cursor };
  },
  gaps: () => (mock ? delay(M.mockGaps().items) : call<{ items: Gap[] } | Gap[]>('/ai/gaps').then(items)),
  /** The book library. null = an older server without the endpoint (404): the screen says so instead of failing. */
  knowledge: (): Promise<Knowledge | null> => (mock ? delay(M.mockKnowledge()) : call<Knowledge>('/admin/knowledge').then(norm)
    .catch(e => { if (e instanceof ApiError && e.status === 404) return null; throw e; })),
  /** Re-reads chunks.jsonl on the server without a restart; answers with the new state. */
  reloadKnowledge: (): Promise<Knowledge> => (mock ? delay(M.mockReloadKnowledge()) : call<Knowledge>('/admin/knowledge/reload', { method: 'POST' }).then(norm)),
  /** Adds a book (pdf/txt/md/docx/epub) to the library. XHR so the caller sees upload progress (0..1). */
  uploadBook(file: File, title: string, author: string, onProgress: (p: number) => void): Promise<{ book: string; slug: string; chunks: number; status: Knowledge }> {
    if (mock) { onProgress(1); return delay({ book: title || file.name, slug: 'demo', chunks: 0, status: M.mockReloadKnowledge() }); }
    return new Promise((resolve, reject) => {
      const fd = new FormData();
      fd.append('file', file); fd.append('title', title); fd.append('author', author);
      const x = new XMLHttpRequest();
      x.open('POST', `${API}/admin/knowledge/upload`);
      if (token()) x.setRequestHeader('Authorization', `Bearer ${token()}`);
      x.upload.onprogress = e => { if (e.lengthComputable) onProgress(e.loaded / e.total); };
      x.onerror = () => reject(new ApiError(0, "Tarmoq xatosi"));
      x.onload = () => {
        let j: any = null;
        try { j = JSON.parse(x.responseText); } catch { /* */ }
        if (x.status === 401) { try { localStorage.removeItem(TOKEN_KEY); } catch { /* */ } window.dispatchEvent(new Event('oquvai-logout')); }
        if (x.status >= 200 && x.status < 300 && j) resolve({ ...j, status: norm(j.status) });
        else reject(new ApiError(x.status, String(j?.error?.message ?? j?.message ?? j?.error ?? x.status)));
      };
      x.send(fd);
    });
  },
};

const norm = (k: Knowledge): Knowledge => ({ ...k, books: k.books ?? [], total_chunks: k.total_chunks ?? 0 });
