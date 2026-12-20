import type { AuthResult, Comment, FollowResult, LikeResult, Page, Post, User, Video, VideoKind } from '../types'

export interface RegisterInput {
  username: string
  password: string
  full_name: string
  role?: 'teacher' | 'student'
  subject?: string
  grades?: string
  region?: string
}

export interface PostQuery { feed?: 'all' | 'following'; tag?: string; subject?: string; cursor?: string; limit?: number }
export interface VideoQuery { kind?: VideoKind; subject?: string; q?: string; feed?: 'all' | 'following'; cursor?: string; limit?: number }

/** Backend (Go) bilan ham, mock bilan ham bir xil ishlaydigan interfeys. */
export interface Api {
  login(username: string, password: string): Promise<AuthResult>
  register(input: RegisterInput): Promise<AuthResult>
  me(): Promise<User>

  users(q?: { q?: string; subject?: string; role?: string }): Promise<Page<User>>
  user(username: string): Promise<User>
  updateMe(patch: Partial<Pick<User, 'full_name' | 'subject' | 'grades' | 'region' | 'bio' | 'avatar_color'>>): Promise<User>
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
  video(id: string): Promise<Video>
  likeVideo(id: string, on: boolean): Promise<LikeResult>
  videoComments(id: string): Promise<Page<Comment>>
  addVideoComment(id: string, text: string): Promise<Comment>
  deleteComment(id: string): Promise<void>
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
