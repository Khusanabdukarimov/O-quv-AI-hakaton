// Backend kontrakti: backend/docs/api.md (OquvAI REST API v1)

export type Role = 'teacher' | 'student';

export interface UserBrief {
  id: string;
  username: string;
  full_name: string;
  role: Role;
  subject: string;
  avatar_color: string;
  avatar_url: string;
}

export interface User extends UserBrief {
  grades: string;
  region: string;
  bio: string;
  followers_count: number;
  following_count: number;
  posts_count: number;
  videos_count: number;
  is_following: boolean;
  created_at: string;
}

export interface Post {
  id: string;
  author: UserBrief;
  text: string;
  image_url: string;
  subject: string;
  tags: string[];
  like_count: number;
  comment_count: number;
  liked: boolean;
  created_at: string;
}

export type VideoKind = 'short' | 'long';

export interface Chapter {
  start: number;
  title: string;
  points: string[];
}

export interface Video {
  id: string;
  kind: VideoKind;
  author: UserBrief;
  title: string;
  description: string;
  video_url: string;
  poster_url: string;
  poster_gradient: string;
  duration_sec: number;
  subject: string;
  grade: string;
  tags: string[];
  chapters: Chapter[];
  views: number;
  like_count: number;
  comment_count: number;
  liked: boolean;
  created_at: string;
}

export interface Comment {
  id: string;
  author: UserBrief;
  text: string;
  created_at: string;
}

export interface Page<T> {
  items: T[];
  next_cursor: string;
}

export interface AuthResult {
  token: string;
  user: User;
}

export interface LikeResult {
  liked: boolean;
  like_count: number;
}

export interface FollowResult {
  following: boolean;
  followers_count: number;
}

export interface RegisterInput {
  username: string;
  password: string;
  full_name: string;
  role?: Role;
  subject?: string;
  grades?: string;
  region?: string;
}

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

/** Ilova ishlatadigan API qatlami. Haqiqiy (HTTP) va mock amalga oshirishlari bir xil. */
export interface Api {
  login(username: string, password: string): Promise<AuthResult>;
  register(input: RegisterInput): Promise<AuthResult>;
  me(): Promise<User>;

  user(username: string): Promise<User>;
  users(q?: string): Promise<Page<User>>;
  follow(username: string, on: boolean): Promise<FollowResult>;
  userPosts(username: string): Promise<Page<Post>>;
  userVideos(username: string, kind?: VideoKind): Promise<Page<Video>>;

  posts(params?: { feed?: 'all' | 'following'; subject?: string; tag?: string; cursor?: string }): Promise<Page<Post>>;
  post(id: string): Promise<Post>;
  createPost(input: { text: string; subject?: string }): Promise<Post>;
  likePost(id: string, on: boolean): Promise<LikeResult>;
  postComments(id: string): Promise<Page<Comment>>;
  addPostComment(id: string, text: string): Promise<Comment>;

  videos(params?: { kind?: VideoKind; subject?: string; q?: string; cursor?: string }): Promise<Page<Video>>;
  video(id: string): Promise<Video>;
  likeVideo(id: string, on: boolean): Promise<LikeResult>;
  videoComments(id: string): Promise<Page<Comment>>;
  addVideoComment(id: string, text: string): Promise<Comment>;

  /** Nisbiy /uploads/... manzilni to'liq URL ga aylantiradi. */
  mediaUrl(path: string): string;
}
