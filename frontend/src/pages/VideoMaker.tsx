import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { apiMode, getToken } from '../api'
import { API_BASE } from '../api/http'
import { SUBJECTS } from '../utils'
import { LessonPlayer } from '../lessonvideo/LessonPlayer'
import type { Lesson } from '../lessonvideo/types'
import { SAMPLE_LESSON } from '../lessonvideo/sample'
import '../lessonvideo/player.css'
import './VideoMaker.css'

type Origin = 'sample' | 'sample-off' | 'ai'
type VoiceState = 'idle' | 'loading' | 'on' | 'off'

const VOICES = [
  { id: 'uz-UZ-MadinaNeural', name: 'Madina' },
  { id: 'uz-UZ-SardorNeural', name: 'Sardor' },
]
const MAKER_SUBJECTS = ['Matematika', 'Fizika', 'Kimyo', 'Biologiya', 'Tarix', 'Geografiya', 'Ona tili va adabiyot', 'Ingliz tili', 'Informatika']
  .concat(SUBJECTS.filter((s) => !['Metodika', 'Sinf rahbarligi'].includes(s)))
  .filter((s, i, a) => a.indexOf(s) === i)

async function post<T>(path: string, body: unknown): Promise<T> {
  const token = getToken()
  const res = await fetch(`${API_BASE}/api/v1${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Object.assign(new Error(data?.error?.message || `Xato ${res.status}`), { code: data?.error?.code as string | undefined, status: res.status })
  return data as T
}

function audioMs(url: string): Promise<number> {
  return new Promise((resolve) => {
    const a = new Audio()
    a.preload = 'metadata'
    a.onloadedmetadata = () => resolve(Number.isFinite(a.duration) ? Math.round(a.duration * 1000) : 0)
    a.onerror = () => resolve(0)
    a.src = url
  })
}

/** Fills beat.audio from GET /ai/tts (edge-tts, Uzbek neural voice). Returns null when the server has no voice. */
async function voiceLesson(lesson: Lesson, voice: string, made: string[]): Promise<Lesson | null> {
  const copy: Lesson = structuredClone(lesson)
  const beats = copy.scenes.flatMap((s) => [...s.beats, ...(s.kind === 'checkpoint' ? (s.data?.explain ?? []) : [])])
  const token = getToken()
  let off = false
  let next = 0
  const worker = async () => {
    while (!off && next < beats.length) {
      const b = beats[next++]
      const res = await fetch(`${API_BASE}/api/v1/ai/tts?voice=${voice}&text=${encodeURIComponent(b.say)}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
      if (!res.ok) { off = true; return }
      const url = URL.createObjectURL(await res.blob())
      made.push(url)
      const ms = await audioMs(url)
      if (ms > 0) b.audio = { url, ms }
    }
  }
  await Promise.all([worker(), worker(), worker()])
  return off ? null : copy
}

const GEN_STAGES = ['Mavzu tahlil qilinmoqda', 'Sahnalar yozilmoqda', 'Ovoz tayyorlanmoqda']
const GEN_STAGE_START = [0, 3, 8] // soniya: har bosqich qachon boshlanadi (oxirgisi javob kelganda tugaydi)

/** 0 dan ~12 s ichida 90% ga yumshoq yaqinlashadi, so'ng 98% gacha sekin davom etadi; javob kelganda 100%. */
function genPercent(s: number): number {
  if (s <= 12) return 90 * (1 - (1 - s / 12) ** 2)
  return 90 + 8 * (1 - Math.exp(-(s - 12) / 10))
}

function GenProgress({ done, subject, grade, topic }: { done: boolean; subject: string; grade: number; topic: string }) {
  const [sec, setSec] = useState(0)
  useEffect(() => {
    if (done) return
    const t0 = performance.now()
    const id = window.setInterval(() => setSec((performance.now() - t0) / 1000), 100)
    return () => window.clearInterval(id)
  }, [done])
  const pct = done ? 100 : genPercent(sec)
  const idx = done ? GEN_STAGES.length : GEN_STAGE_START.filter((t) => sec >= t).length - 1
  return (
    <div className={'vm-gen' + (done ? ' done' : '')}>
      <div className="vm-gen-top">
        <span className="vm-gen-eyebrow">{done ? 'Tayyor' : 'AI dars yaratilmoqda'}</span>
        <div className="vm-gen-clock">
          <b>{Math.floor(sec)}</b> s
        </div>
        <span className="vm-gen-hint">{sec > 15 && !done ? 'Odatdagidan sal uzoqroq, kuting…' : 'odatda 8–12 soniya'}</span>
      </div>
      <div className="vm-gen-meter">
        <div className="vm-gen-bar" role="progressbar" aria-label="Dars tayyorlanishi" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(pct)}>
          <i style={{ transform: `scaleX(${pct / 100})` }} />
        </div>
        <span className="vm-gen-pct">{Math.round(pct)}%</span>
      </div>
      <p className="vm-gen-now" role="status">{done ? 'Dars tayyor' : `${GEN_STAGES[idx]}…`}</p>
      <ol className="vm-gen-steps">
        {GEN_STAGES.map((label, i) => {
          const st = i < idx ? 'done' : i === idx ? 'now' : 'wait'
          return (
            <li key={label} className={st}>
              <span className="vm-gen-dot" aria-hidden>
                {st === 'done' && <svg viewBox="0 0 12 12" width="12" height="12"><path d="M2.5 6.4 5 8.8l4.5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>}
              </span>
              <span>{label}</span>
            </li>
          )
        })}
      </ol>
      <span className="vm-gen-topic">{subject} · {grade}-sinf · {topic}</span>
    </div>
  )
}

export function VideoMaker() {
  const [subject, setSubject] = useState('Matematika')
  const [grade, setGrade] = useState(6)
  const [topic, setTopic] = useState('')
  const [busy, setBusy] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [run, setRun] = useState<{ n: number; subject: string; grade: number; topic: string }>({ n: 0, subject: '', grade: 0, topic: '' })
  const [error, setError] = useState('')
  const [lesson, setLesson] = useState<Lesson>(SAMPLE_LESSON)
  const [origin, setOrigin] = useState<Origin>('sample')
  const [model, setModel] = useState('')
  const [voice, setVoice] = useState(VOICES[0].id)
  const [voiceRes, setVoiceRes] = useState<{ key: string; lesson: Lesson | null } | null>(null)
  const blobs = useRef<string[]>([])

  const voiceKey = `${lesson.id}|${voice}`
  useEffect(() => {
    let live = true
    apiMode()
      .then((m) => (m === 'server' && getToken() ? voiceLesson(lesson, voice, blobs.current) : null))
      .catch(() => null)
      .then((v) => { if (live) setVoiceRes({ key: `${lesson.id}|${voice}`, lesson: v }) })
    return () => { live = false }
  }, [lesson, voice])
  const ready = voiceRes?.key === voiceKey ? voiceRes : null
  const voiced = ready?.lesson ?? null
  const voiceState: VoiceState = !ready ? 'loading' : voiced ? 'on' : 'off'

  useEffect(() => {
    const list = blobs.current
    return () => list.forEach((u) => URL.revokeObjectURL(u))
  }, [])

  useEffect(() => {
    if (!finishing) return
    const id = window.setTimeout(() => setFinishing(false), 800)
    return () => window.clearTimeout(id)
  }, [finishing])

  const generate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!topic.trim() || busy) return
    setBusy(true); setError(''); setFinishing(false)
    setRun((r) => ({ n: r.n + 1, subject, grade, topic: topic.trim() }))
    try {
      if ((await apiMode()) !== 'server') throw Object.assign(new Error('demo'), { code: 'ai_off' })
      const r = await post<{ model: string; lesson: Lesson }>('/ai/video', { subject, grade, topic: topic.trim() })
      setLesson(r.lesson); setModel(r.model); setOrigin('ai'); setFinishing(true)
    } catch (err) {
      const code = (err as { code?: string }).code
      if (code === 'ai_off') { setLesson(SAMPLE_LESSON); setOrigin('sample-off'); setModel('') }
      else if ((err as { status?: number }).status === 401) setError('Video yaratish uchun tizimga kiring')
      else setError((err as Error).message || 'Xatolik yuz berdi')
    } finally {
      setBusy(false)
    }
  }

  const shown = voiced ?? lesson
  const playerKey = useMemo(() => `${lesson.id}-${voiced ? voice : 'mute'}`, [lesson.id, voiced, voice])
  const chapters = lesson.scenes.length
  const loading = busy || finishing

  return (
    <div className="page wide vm">
      <header className="vm-head">
        <Link to="/videolar" className="vm-back">Videolar</Link>
        <h1 className="vm-title">AI video dars</h1>
      </header>

      <div className="vm-grid">
        <form className="vm-card vm-form" onSubmit={generate}>
          <label className="vm-field">
            <span>Fan</span>
            <select value={subject} onChange={(e) => setSubject(e.target.value)}>
              {MAKER_SUBJECTS.map((s) => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label className="vm-field">
            <span>Sinf</span>
            <div className="vm-grades" role="radiogroup" aria-label="Sinf">
              {Array.from({ length: 11 }, (_, i) => i + 1).map((g) => (
                <button type="button" key={g} role="radio" aria-checked={grade === g} className={'vm-grade' + (grade === g ? ' on' : '')} onClick={() => setGrade(g)}>{g}</button>
              ))}
            </div>
          </label>
          <label className="vm-field">
            <span>Mavzu</span>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={200} placeholder="Masalan: Kasrlarni qo'shish" />
          </label>
          <div className="vm-field">
            <span>Ovoz</span>
            <div className="vm-seg" role="radiogroup" aria-label="Ovoz">
              {VOICES.map((v) => (
                <button type="button" key={v.id} role="radio" aria-checked={voice === v.id} className={voice === v.id ? 'on' : ''} onClick={() => setVoice(v.id)}>{v.name}</button>
              ))}
            </div>
          </div>
          <button className="vm-go" type="submit" disabled={busy || !topic.trim()}>
            {busy ? <><i className="vm-spin" aria-hidden /> Dars tayyorlanmoqda…</> : 'Video yaratish'}
          </button>
          {error && <div className="vm-err" role="alert">{error}</div>}
        </form>

        <section className="vm-card vm-stage" aria-busy={busy}>
          {loading ? (
            <GenProgress key={run.n} done={!busy} subject={run.subject} grade={run.grade} topic={run.topic} />
          ) : (<>
          <div className="vm-meta">
            <div className="vm-lesson">
              <h2>{lesson.title}</h2>
              <span className="vm-sub">{origin === 'ai' ? `${lesson.subjectId} · ${grade}-sinf` : 'Matematika · 6-sinf'} · {chapters} sahna</span>
            </div>
            <div className="vm-badges">
              {origin === 'ai' && <span className="vm-badge ai">AI · {model}</span>}
              {origin === 'sample' && <span className="vm-badge sample">Namuna dars</span>}
              {origin === 'sample-off' && <span className="vm-badge warn">Namuna — AI kaliti ulanmagan</span>}
              <span className={'vm-badge ' + (voiceState === 'on' ? 'voice' : 'mute')}>
                {voiceState === 'loading' ? 'Ovoz tayyorlanmoqda…' : voiceState === 'on' ? `Ovoz: ${VOICES.find((v) => v.id === voice)?.name}` : 'Ovozsiz · subtitr'}
              </span>
            </div>
          </div>
          <div className="vm-player">
            <LessonPlayer key={playerKey} lesson={shown} theme="light" />
          </div>
          </>)}
        </section>
      </div>
    </div>
  )
}
