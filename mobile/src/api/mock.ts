import { SEED_COMMENTS, SEED_POSTS, SEED_USERS, SEED_VIDEOS } from './mock-data';
import { Api, ApiError, Comment, Page, Post, User, UserBrief, Video } from './types';

/**
 * Backend tayyor bo'lmaganda ishlaydigan xotiradagi API.
 * Javob shakllari backend/docs/api.md bilan bir xil. Ilova qayta ishga tushsa ma'lumotlar tiklanadi.
 */
export function createMockApi(getToken: () => string | null): Api {
  const users = new Map<string, User>();
  for (const u of SEED_USERS) users.set(u.username, { ...u, posts_count: 0, videos_count: 0, is_following: false });
  const passwords = new Map<string, string>([...users.keys()].map((k) => [k, 'parol123']));
  const following = new Set<string>(['dilnoza>bekzod']); // "kim>kimni"

  const posts: (Omit<Post, 'author' | 'comment_count'> & { author: string })[] = SEED_POSTS.map((p) => ({ ...p }));
  const videos: (Omit<Video, 'author' | 'comment_count'> & { author: string })[] = SEED_VIDEOS.map((v) => ({
    ...(v as any),
    kind: v.kind as Video['kind'],
  }));
  const comments = new Map<string, { id: string; author: string; text: string; created_at: string }[]>(
    Object.entries(SEED_COMMENTS).map(([k, v]) => [k, [...v]]),
  );
  const likes = new Set<string>(); // "username>id"
  let seq = 100;

  const wait = <T>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 120));
  const me = () => {
    const t = getToken();
    return t && t.startsWith('mock.') ? users.get(t.slice(5)) ?? null : null;
  };
  const needMe = () => {
    const u = me();
    if (!u) throw new ApiError(401, 'unauthorized', 'Avval tizimga kiring');
    return u;
  };
  const brief = (username: string): UserBrief => {
    const u = users.get(username)!;
    return { id: u.id, username: u.username, full_name: u.full_name, role: u.role, subject: u.subject, avatar_color: u.avatar_color, avatar_url: u.avatar_url };
  };
  const fullUser = (u: User): User => {
    const m = me();
    return {
      ...u,
      posts_count: posts.filter((p) => p.author === u.username).length,
      videos_count: videos.filter((v) => v.author === u.username).length,
      followers_count: u.followers_count + [...following].filter((f) => f.endsWith('>' + u.username)).length,
      is_following: !!m && following.has(`${m.username}>${u.username}`),
    };
  };
  const outPost = (p: (typeof posts)[number]): Post => {
    const m = me();
    return { ...p, author: brief(p.author), comment_count: comments.get(p.id)?.length ?? 0, liked: !!m && likes.has(`${m.username}>${p.id}`) };
  };
  const outVideo = (v: (typeof videos)[number]): Video => {
    const m = me();
    return { ...v, author: brief(v.author), comment_count: comments.get(v.id)?.length ?? 0, liked: !!m && likes.has(`${m.username}>${v.id}`) };
  };
  const page = <T>(items: T[]): Page<T> => ({ items, next_cursor: '' });
  const newest = <T extends { created_at: string }>(a: T, b: T) => b.created_at.localeCompare(a.created_at);
  const find = <T extends { id: string }>(list: T[], id: string, what: string) => {
    const x = list.find((i) => i.id === id);
    if (!x) throw new ApiError(404, 'not_found', `${what} topilmadi`);
    return x;
  };
  const like = (list: { id: string; like_count: number }[], id: string, on: boolean) => {
    const u = needMe();
    const x = find(list, id, 'Obyekt');
    const key = `${u.username}>${id}`;
    if (on && !likes.has(key)) { likes.add(key); x.like_count++; }
    if (!on && likes.has(key)) { likes.delete(key); x.like_count--; }
    return wait({ liked: on, like_count: x.like_count });
  };
  const addComment = (id: string, text: string): Promise<Comment> => {
    const u = needMe();
    if (!text.trim()) throw new ApiError(422, 'validation', "Izoh bo'sh bo'lmasin");
    const c = { id: `c_m${seq++}`, author: u.username, text: text.trim(), created_at: new Date().toISOString() };
    comments.set(id, [...(comments.get(id) ?? []), c]);
    return wait({ ...c, author: brief(u.username) });
  };
  const listComments = (id: string) =>
    wait(page((comments.get(id) ?? []).slice().sort((a, b) => a.created_at.localeCompare(b.created_at)).map((c) => ({ ...c, author: brief(c.author) }))));

  return {
    async login(username, password) {
      const u = users.get(username.trim().toLowerCase());
      if (!u || passwords.get(u.username) !== password) throw new ApiError(401, 'unauthorized', "Login yoki parol noto'g'ri");
      return wait({ token: `mock.${u.username}`, user: fullUser(u) });
    },
    async register(input) {
      const username = input.username.trim().toLowerCase();
      if (!/^[a-z0-9_]{3,30}$/.test(username)) throw new ApiError(422, 'validation', 'Username: 3–30 belgi, a-z 0-9 _');
      if (input.password.length < 6) throw new ApiError(422, 'validation', 'Parol kamida 6 belgi');
      if (users.has(username)) throw new ApiError(409, 'conflict', 'Bu username band');
      const u: User = {
        id: `u_${username}`, username, full_name: input.full_name || username, role: input.role ?? 'teacher',
        subject: input.subject ?? '', grades: input.grades ?? '', region: input.region ?? '', bio: '',
        avatar_color: '#6366F1', avatar_url: '', followers_count: 0, following_count: 0, posts_count: 0, videos_count: 0,
        is_following: false, created_at: new Date().toISOString(),
      };
      users.set(username, u);
      passwords.set(username, input.password);
      return wait({ token: `mock.${username}`, user: u });
    },
    async me() { return wait(fullUser(needMe())); },

    async user(username) {
      const u = users.get(username);
      if (!u) throw new ApiError(404, 'not_found', 'Foydalanuvchi topilmadi');
      return wait(fullUser(u));
    },
    async users(q = '') {
      const s = q.toLowerCase();
      return wait(page([...users.values()].filter((u) => !s || u.full_name.toLowerCase().includes(s) || u.username.includes(s)).map(fullUser)));
    },
    async follow(username, on) {
      const m = needMe();
      if (m.username === username) throw new ApiError(422, 'validation', "O'zingizga obuna bo'lib bo'lmaydi");
      const key = `${m.username}>${username}`;
      if (on) following.add(key); else following.delete(key);
      const u = fullUser(users.get(username)!);
      return wait({ following: on, followers_count: u.followers_count });
    },
    async userPosts(username) { return wait(page(posts.filter((p) => p.author === username).sort(newest).map(outPost))); },
    async userVideos(username, kind) {
      return wait(page(videos.filter((v) => v.author === username && (!kind || v.kind === kind)).sort(newest).map(outVideo)));
    },

    async posts(p = {}) {
      const m = me();
      if (p.feed === 'following' && !m) throw new ApiError(401, 'unauthorized', 'Avval tizimga kiring');
      return wait(page(posts
        .filter((x) => !p.subject || x.subject === p.subject)
        .filter((x) => !p.tag || x.tags.includes(p.tag.toLowerCase()))
        .filter((x) => p.feed !== 'following' || following.has(`${m!.username}>${x.author}`))
        .sort(newest).map(outPost)));
    },
    async post(id) { return wait(outPost(find(posts, id, 'Post'))); },
    async createPost({ text, subject }) {
      const u = needMe();
      const t = text.trim();
      if (!t || t.length > 1000) throw new ApiError(422, 'validation', 'Matn 1–1000 belgi bo\'lsin');
      const p = {
        id: `p_m${seq++}`, author: u.username, text: t, image_url: '', subject: subject || u.subject,
        tags: [...t.matchAll(/#([\p{L}\p{N}_ʻ’']+)/gu)].map((x) => x[1].toLowerCase()), like_count: 0, liked: false,
        created_at: new Date().toISOString(),
      };
      posts.unshift(p);
      return wait(outPost(p));
    },
    likePost: (id, on) => like(posts, id, on),
    postComments: (id) => listComments(id),
    addPostComment: (id, text) => addComment(id, text),

    async videos(p = {}) {
      const s = (p.q ?? '').toLowerCase();
      return wait(page(videos
        .filter((v) => !p.kind || v.kind === p.kind)
        .filter((v) => !p.subject || v.subject === p.subject || v.tags.includes(p.subject))
        .filter((v) => !s || v.title.toLowerCase().includes(s))
        .sort(newest).map(outVideo)));
    },
    async video(id) {
      const v = find(videos, id, 'Video');
      v.views++;
      return wait(outVideo(v));
    },
    likeVideo: (id, on) => like(videos, id, on),
    videoComments: (id) => listComments(id),
    addVideoComment: (id, text) => addComment(id, text),

    mediaUrl: (path) => path,
  };
}
