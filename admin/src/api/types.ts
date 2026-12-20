export type Role = 'teacher' | 'student' | 'admin';

export type UserBrief = {
  id: string;
  username: string;
  full_name: string;
  role: Role;
  subject?: string;
  avatar_color?: string;
  avatar_url?: string;
};

export type AdminUser = UserBrief & {
  email?: string;
  blocked?: boolean;
  has_password?: boolean;
  posts_count?: number;
  videos_count?: number;
  created_at?: string;
  last_active_at?: string;
};

export type Video = {
  id: string;
  kind: 'short' | 'video' | string;
  author?: UserBrief;
  title: string;
  poster_url?: string;
  poster_gradient?: string;
  duration_sec?: number;
  views?: number;
  price_uzs?: number;
  purchases?: number;
  purchases_count?: number;
  revenue_uzs?: number;
  created_at?: string;
};

export type Purchase = {
  id: string;
  user?: UserBrief;
  video?: { id: string; title: string; price_uzs?: number; author?: UserBrief };
  price_uzs?: number;
  amount_uzs?: number;
  status?: string;
  provider?: string;
  is_demo?: boolean;
  created_at: string;
};
export const amountOf = (p: Purchase) => p.price_uzs ?? p.amount_uzs ?? 0;

export type EventItem = {
  id: string | number;
  type: string;
  user?: UserBrief;
  text?: string;
  target_type?: string;
  target_id?: string;
  amount_uzs?: number;
  is_demo?: boolean;
  meta?: Record<string, unknown> | string;
  created_at: string;
};

export type Gap = { question: string; created_at: string };

/** GET /admin/knowledge: the Maslahatchi book library as the server loaded it. `lang`: uz-latn, uz-cyrl, ru-cyrl, en-latn. */
export type KnowledgeBook = { book: string; chunks: number; pages: number; lang: string };
export type Knowledge = { books: KnowledgeBook[]; total_chunks: number; loaded_at?: string };

export type SeriesPoint = {
  date: string; signups: number; active_users: number; logins: number; posts: number;
  views: number; ai_requests: number; purchases: number; revenue_uzs: number;
};

export type TopVideo = { id: string; title: string; author?: UserBrief; views?: number; purchases?: number; revenue_uzs?: number; price_uzs?: number };
export type TopTeacher = { id?: string; username: string; full_name: string; avatar_color?: string; followers?: number; posts?: number; videos?: number; earnings_uzs?: number };

export type Analytics = {
  range?: { from?: string; to?: string; days?: number };
  totals: {
    users: number; new_users: number; active_users_7d: number; active_users_30d: number; dau_today: number;
    posts: number; comments: number; likes: number; videos: number; paid_videos: number; views: number;
    ai_requests: number; purchases: number; revenue_uzs: number; paying_users: number; arppu_uzs: number; conversion_to_paying: number;
  };
  series: SeriesPoint[];
  ai_by_tool: Record<string, number>;
  top_videos: TopVideo[];
  top_teachers: TopTeacher[];
  funnel: { registered: number; active: number; created_content: number; used_ai: number; purchased: number };
  roles: { teacher: number; student: number; admin: number };
  knowledge_gaps_count?: number;
  book_chunks?: number;
  insights: { kind: string; text: string }[];
};

export type Stats = { users: number; teachers: number; students: number; admins: number; blocked: number; posts: number; videos: number; paid_videos: number; book_chunks?: number };

export type Page<T> = { items: T[]; next_cursor?: string };

export type PayMethod = 'card' | 'click' | 'payme';
export type PayStatus = 'pending' | 'otp_sent' | 'paid' | 'failed' | 'expired';
export type Payment = {
  id: string;
  user?: { id?: string; username: string; full_name: string; avatar_color?: string };
  video?: { id: string; title: string };
  amount_uzs: number;
  method: PayMethod;
  status: PayStatus;
  card_mask?: string;
  card_brand?: string;
  created_at: string;
  paid_at?: string;
  is_test?: boolean;
};

export type PaymentsResult = { items: Payment[]; totals?: { paid: number; paid_uzs: number }; test_mode?: boolean; complete: boolean };
