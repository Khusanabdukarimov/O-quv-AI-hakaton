import type { AuthResult, Comment, FollowResult, LikeResult, Page, Post, Role, User, UserBrief, Video, VideoKind } from '../types'

export interface RegisterInput {
  username: string
  password: string
  full_name: string
  role?: 'teacher' | 'student'
  subject?: string
  grades?: string
  region?: string
  email?: string
}

/** Admin paneli */
export interface AdminUser extends UserBrief {
  email: string
  blocked: boolean
  has_password: boolean
  posts_count: number
  videos_count: number
  created_at: string
}
export interface AdminStats { users: number; teachers: number; students: number; admins: number; blocked: number; posts: number; videos: number; paid_videos: number }
export interface AdminCreateInput { full_name: string; email?: string; role: Role; subject?: string }
/** Parol faqat shu javobda bir marta qaytadi */
export interface AdminPasswordResult { user: AdminUser; password: string }

export interface PostQuery { feed?: 'all' | 'following'; tag?: string; subject?: string; cursor?: string; limit?: number }
export interface VideoQuery { kind?: VideoKind; subject?: string; category?: string; q?: string; feed?: 'all' | 'following'; cursor?: string; limit?: number }

export type AiTool = 'lesson_plan' | 'quiz' | 'explain'
export interface AssistInput { tool: AiTool; subject?: string; grade: number; topic: string; count?: 5 | 10 }
export interface LessonStage { name: string; minutes: number; activity: string }
export interface LessonPlan { title: string; goal: string; materials: string[]; stages: LessonStage[]; homework: string }
export interface QuizQuestion { question: string; options: string[]; answer: number; explanation: string }
export interface Quiz { title: string; questions: QuizQuestion[] }
export interface Explanation { title: string; text: string; example: string; key_points: string[] }
/** source: 'gemini' — jonli AI; 'sample' — qo'lda yozilgan namuna (demo rejim yoki AI kaliti ulanmagan). */
export interface AssistResult {
  tool: AiTool
  source: 'gemini' | 'sample'
  model?: string
  lesson_plan?: LessonPlan
  quiz?: Quiz
  explanation?: Explanation
  /** faqat namuna uchun: namuna qaysi fan/sinf/mavzu bo'yicha yozilgan */
  sample_of?: { subject: string; grade: number; topic: string }
}

export interface ChatMessage { role: 'user' | 'assistant'; text: string; at?: string }
export interface ChatSource { book: string; section: string; page?: string; snippet: string }
export interface ChatResult {
  reply: string
  sources: ChatSource[]
  /** kitoblar javobni qamradimi; false — "Kitoblarda topilmadi — umumiy tajriba" */
  covered: boolean | null
  /** "smalltalk" — salom/rahmat kabi; chip ko'rsatilmaydi */
  kind?: 'question' | 'smalltalk'
  /** aniqlashtiruvchi savol yoki null */
  clarify: string | null
  needs_expert: boolean
  source: 'gemini' | 'sample'
  model?: string
}

/** Backend (Go) bilan ham, mock bilan ham bir xil ishlaydigan interfeys. */
export interface Api {
  login(username: string, password: string): Promise<AuthResult>
  register(input: RegisterInput): Promise<AuthResult>
  me(): Promise<User>
  /** Google ID token bilan kirish (server tekshiradi) */
  googleLogin(idToken: string): Promise<AuthResult>
  changePassword(oldPassword: string, newPassword: string): Promise<User>

  adminStats(): Promise<AdminStats>
  adminUsers(q?: string): Promise<Page<AdminUser>>
  adminPatchUser(id: string, patch: { role?: Role; blocked?: boolean }): Promise<AdminUser>
  adminCreateUser(input: AdminCreateInput): Promise<AdminPasswordResult>
  adminResetPassword(id: string): Promise<AdminPasswordResult>
  adminVideos(q?: { q?: string; kind?: VideoKind }): Promise<Page<Video>>
  adminPatchVideo(id: string, patch: { price_uzs: number }): Promise<Video>
  adminDeleteVideo(id: string): Promise<void>

  users(q?: { q?: string; subject?: string; role?: string }): Promise<Page<User>>
  user(username: string): Promise<User>
  updateMe(patch: Partial<Pick<User, 'full_name' | 'subject' | 'grades' | 'region' | 'bio' | 'avatar_color' | 'avatar_url'>>): Promise<User>
  follow(username: string, on: boolean): Promise<FollowResult>
  userPosts(username: string): Promise<Page<Post>>
  userVideos(username: string, kind?: VideoKind): Promise<Page<Video>>

  posts(q?: PostQuery): Promise<Page<Post>>
  createPost(text: string, subject?: string): Promise<Post>
  deletePost(id: string): Promise<void>
  likePost(id: string, on: boolean): Promise<LikeResult>
  postComments(id: string): Promise<Page<Comment>>
  addPostComment(id: string, text: string): Promise<Comment>

  videos(q?: VideoQuery): Promise<Page<Video>>
  /** bo'sh bo'lmagan kategoriyalar va videolar soni */
  videoCategories(): Promise<{ items: { name: string; count: number }[] }>
  video(id: string): Promise<Video>
  likeVideo(id: string, on: boolean): Promise<LikeResult>
  videoComments(id: string): Promise<Page<Comment>>
  addVideoComment(id: string, text: string): Promise<Comment>
  deleteComment(id: string): Promise<void>

  assist(input: AssistInput): Promise<AssistResult>
  chat(messages: ChatMessage[]): Promise<ChatResult>
}

export class ApiError extends Error {
  status: number
  code: string
  constructor(status: number, code: string, message: string) {
    super(message)
    this.status = status
    this.code = code
  }
}
