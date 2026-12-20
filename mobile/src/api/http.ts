import { Api, ApiError, Page } from './types';

type TokenGetter = () => string | null;

export function createHttpApi(baseUrl: string, getToken: TokenGetter): Api {
  const root = baseUrl.replace(/\/+$/, '');
  const api = `${root}/api/v1`;

  async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' };
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    let res: Response;
    try {
      res = await fetch(api + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
    } catch {
      throw new ApiError(0, 'network', "Serverga ulanib bo'lmadi");
    }
    if (res.status === 204) return undefined as T;
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const e = data?.error;
      throw new ApiError(res.status, e?.code ?? 'internal', e?.message ?? `Xato: ${res.status}`);
    }
    return data as T;
  }

  const qs = (p: Record<string, string | undefined>) => {
    const s = Object.entries(p)
      .filter(([, v]) => v !== undefined && v !== '')
      .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v as string)}`)
      .join('&');
    return s ? `?${s}` : '';
  };
  const enc = encodeURIComponent;

  return {
    login: (username, password) => req('POST', '/auth/login', { username, password }),
    register: (input) => req('POST', '/auth/register', input),
    me: () => req('GET', '/auth/me'),

    user: (u) => req('GET', `/users/${enc(u)}`),
    users: (q) => req('GET', `/users${qs({ q })}`),
    follow: (u, on) => req(on ? 'POST' : 'DELETE', `/users/${enc(u)}/follow`),
    userPosts: (u) => req('GET', `/users/${enc(u)}/posts`),
    userVideos: (u, kind) => req('GET', `/users/${enc(u)}/videos${qs({ kind })}`),

    posts: (p = {}) => req<Page<any>>('GET', `/posts${qs({ feed: p.feed, subject: p.subject, tag: p.tag, cursor: p.cursor })}`),
    post: (id) => req('GET', `/posts/${enc(id)}`),
    createPost: (input) => req('POST', '/posts', input),
    likePost: (id, on) => req(on ? 'POST' : 'DELETE', `/posts/${enc(id)}/like`),
    postComments: (id) => req('GET', `/posts/${enc(id)}/comments`),
    addPostComment: (id, text) => req('POST', `/posts/${enc(id)}/comments`, { text }),

    videos: (p = {}) => req('GET', `/videos${qs({ kind: p.kind, subject: p.subject, q: p.q, cursor: p.cursor })}`),
    video: (id) => req('GET', `/videos/${enc(id)}`),
    likeVideo: (id, on) => req(on ? 'POST' : 'DELETE', `/videos/${enc(id)}/like`),
    videoComments: (id) => req('GET', `/videos/${enc(id)}/comments`),
    addVideoComment: (id, text) => req('POST', `/videos/${enc(id)}/comments`, { text }),

    mediaUrl: (path) => (!path ? '' : /^https?:\/\//.test(path) ? path : root + path),
  };
}
