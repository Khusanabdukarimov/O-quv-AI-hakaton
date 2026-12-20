import AsyncStorage from '@react-native-async-storage/async-storage';

import { API_URL, USING_MOCK } from './index';
import { ApiError } from './types';
import { SAMPLE_LESSON, sampleAnswer, sampleChat } from './ai-samples';

// ---- Turlar (backend/docs/api.md "AI" bo'limlari bilan bir xil) ----

export type AiTool = 'lesson_plan' | 'quiz' | 'explain';
export interface AssistInput { tool: AiTool; subject?: string; grade: number; topic: string; count?: 5 | 10 }
export interface LessonStage { name: string; minutes: number; activity: string }
export interface LessonPlan { title: string; goal: string; materials: string[]; stages: LessonStage[]; homework: string }
export interface QuizQuestion { question: string; options: string[]; answer: number; explanation: string }
export interface Quiz { title: string; questions: QuizQuestion[] }
export interface Explanation { title: string; text: string; example: string; key_points: string[] }
export type AiSource = 'gemini' | 'sample';
export interface AssistResult {
  tool: AiTool;
  source: AiSource;
  model?: string;
  lesson_plan?: LessonPlan;
  quiz?: Quiz;
  explanation?: Explanation;
  sample_of?: { subject: string; grade: number; topic: string };
}

export interface ChatMessage { role: 'user' | 'assistant'; text: string; at?: string }
export interface ChatSource { book: string; section: string; page?: string; snippet: string }
export interface ChatResult {
  reply: string;
  sources: ChatSource[];
  covered: boolean;
  clarify: string | null;
  needs_expert: boolean;
  source: AiSource;
  model?: string;
}

export interface Beat { say: string; show?: number | string; audio?: { url: string; ms: number } }
export interface Scene { id: string; kind: string; beats: Beat[]; data: any }
export interface Lesson {
  id: string;
  subjectId: string;
  topicId: string;
  title: string;
  level: 'core' | 'exam' | 'deep';
  sourceRefs: { file: string; page?: number }[];
  scenes: Scene[];
}
export interface LessonResult { lesson: Lesson; source: AiSource; model?: string }

export const TTS_VOICE = 'uz-UZ-MadinaNeural';

// ---- HTTP (mobile/src/api/http.ts dagi req bilan bir xil naqsh) ----

const ROOT = API_URL.replace(/\/+$/, '');
const TOKEN_KEY = 'oquvai.token';

async function token(): Promise<string | null> {
  return AsyncStorage.getItem(TOKEN_KEY).catch(() => null);
}

async function req<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  const t = await token();
  if (t) headers.Authorization = `Bearer ${t}`;
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  let res: Response;
  try {
    res = await fetch(`${ROOT}/api/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) });
  } catch {
    throw new ApiError(0, 'network', "Serverga ulanib bo'lmadi");
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const e = data?.error;
    throw new ApiError(res.status, e?.code ?? 'internal', e?.message ?? `Xato: ${res.status}`);
  }
  return data as T;
}

const isOff = (e: unknown) => e instanceof ApiError && e.code === 'ai_off';
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

// ---- Ochiq funksiyalar: mock rejimda yoki ai_off da namuna javob ----

export async function aiChat(messages: ChatMessage[]): Promise<ChatResult> {
  if (USING_MOCK) { await wait(900); return sampleChat(messages); }
  try {
    const r = await req<ChatResult>('POST', '/ai/chat', { messages });
    return { ...r, source: r.source ?? 'gemini', sources: r.sources ?? [] };
  } catch (e) {
    if (isOff(e)) return sampleChat(messages);
    throw e;
  }
}

export async function aiAssist(input: AssistInput): Promise<AssistResult> {
  if (USING_MOCK) { await wait(900); return sampleAnswer(input); }
  try {
    const r = await req<AssistResult>('POST', '/ai/assist', input);
    return { ...r, source: r.source ?? 'gemini' };
  } catch (e) {
    if (isOff(e)) return sampleAnswer(input);
    throw e;
  }
}

export async function aiVideo(input: { subject: string; grade: number; topic: string }): Promise<LessonResult> {
  if (USING_MOCK) { await wait(1200); return { lesson: SAMPLE_LESSON, source: 'sample' }; }
  try {
    const r = await req<{ source?: AiSource; model?: string; lesson: Lesson }>('POST', '/ai/video', input);
    return { lesson: r.lesson, source: r.source ?? 'gemini', model: r.model };
  } catch (e) {
    if (isOff(e)) return { lesson: SAMPLE_LESSON, source: 'sample' };
    throw e;
  }
}

/** TTS manbasi (mp3): faqat backend ulangan bo'lsa. Token header bilan yuboriladi. */
export async function ttsSource(text: string, voice = TTS_VOICE): Promise<{ uri: string; headers?: Record<string, string> } | null> {
  if (USING_MOCK || !text.trim()) return null;
  const t = await token();
  return {
    uri: `${ROOT}/api/v1/ai/tts?voice=${encodeURIComponent(voice)}&text=${encodeURIComponent(text)}`,
    headers: t ? { Authorization: `Bearer ${t}` } : undefined,
  };
}

export { USING_MOCK };
