// Backend kontrakti: /backend/docs/api.md (v1). Maydonlar snake_case — serverdagidek.

export type Role = 'teacher' | 'student' | 'admin'

export interface UserBrief {
  id: string
  username: string
  full_name: string
  role: Role
  subject: string
  avatar_color: string
  avatar_url: string
}

export interface User extends UserBrief {
  grades: string
  region: string
  bio: string
  followers_count: number
  following_count: number
  posts_count: number
  videos_count: number
  is_following: boolean
  created_at: string
  /** faqat o'z hisobida (/auth/me, kirish) */
  email?: string
  has_password?: boolean
}

export interface Post {
  id: string
  author: UserBrief
  text: string
  image_url: string
  subject: string
  tags: string[]
  like_count: number
  comment_count: number
  liked: boolean
  created_at: string
}

export interface Chapter {
  start: number
  title: string
  points: string[]
}

export type VideoKind = 'short' | 'long'

export interface Video {
  id: string
  kind: VideoKind
  author: UserBrief
  title: string
  description: string
  video_url: string
  poster_url: string
  poster_gradient: string
  duration_sec: number
  subject: string
  /** metod turi: "O'yin-metodlar", "Energayzerlar"… (bo'sh bo'lishi mumkin) */
  category?: string
  grade: string
  tags: string[]
  chapters: Chapter[]
  views: number
  like_count: number
  comment_count: number
  liked: boolean
  /** 0 — Bepul */
  price_uzs?: number
  /** ko'ruvchi sotib olganmi (server) */
  purchased?: boolean
  /** bepul / sotib olingan / muallif / admin — pay/payApi.ts */
  can_watch?: boolean
  /** true bo'lsa video_url bo'sh: avval sotib olish kerak */
  locked?: boolean
  created_at: string
}

export interface Comment {
  id: string
  author: UserBrief
  text: string
  created_at: string
}

export interface Page<T> {
  items: T[]
  next_cursor: string
}

export interface AuthResult {
  token: string
  user: User
}

export interface LikeResult {
  liked: boolean
  like_count: number
}

export interface FollowResult {
  following: boolean
  followers_count: number
}
