import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getToken } from '../api'
import { API_BASE, mediaUrl } from '../api/http'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import type { Video } from '../types'
import './VideoMontage.css'

/*
 * Video montaj — AI Studiya "Dars uchun video" yo'li (ai-studiya/docs: S6 → S8/S9 → S10 → S11 → S12, xato S14).
 * O'qituvchi klip va rasmlarini qo'yadi, AI har kadrga sarlavha va ovoz matnini yozadi, server Data365 Studio
 * rejissyori usulida BITTA mp4 yig'adi: ovoz (edge-tts) → kadrlar (ffmpeg) → birlashtirish → tekshiruv.
 */

type Audience = "o'quvchilar" | 'ota-onalar'
type Goal = 'darsni sotish' | 'reklama' | 'foydali maslahat'
type Format = '9:16' | '16:9'
type Voice = 'ayol' | 'erkak' | ''

interface Frame {
  key: string
  media: string // /uploads/... yoki '' (sarlavha kadri)
  kind: 'video' | 'image' | 'card'
  name: string
  seconds: number
  poster?: string
  title: string
  say: string
}

interface Draft {
  step: number
  title: string
  audience: Audience
  goal: Goal
  seconds: 15 | 30 | 60
  format: Format
  frames: Frame[]
  voice: Voice
  captions: boolean
  keepSound: boolean
  postText: string
  hashtags: string[]
}

interface Job {
  id: string
  title: string
  format: Format
  status: 'queued' | 'voicing' | 'rendering' | 'joining' | 'checking' | 'done' | 'failed'
  step: number
  total: number
  error?: string
  video_url?: string
  poster_url?: string
  duration_sec?: number
  created_at: string
}

const DRAFT_KEY = 'oquvai.montaj.draft'
const JOB_KEY = 'oquvai.montaj.job'
const STEPS = ['Dars haqida', 'Kadrlar', 'Ovoz', 'Video']
const WPS = 2.3 // o'zbekcha nutq: soniyasiga ~2.3 so'z

const newKey = () => Math.random().toString(36).slice(2, 9)
const card = (title = '', say = ''): Frame => ({ key: newKey(), media: '', kind: 'card', name: '', seconds: 3, title, say })

const EMPTY: Draft = {
  step: 0, title: '', audience: "o'quvchilar", goal: 'darsni sotish', seconds: 30, format: '9:16',
  frames: [], voice: 'ayol', captions: true, keepSound: false, postText: '', hashtags: [],
}

function loadDraft(): Draft {
  try {
    const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null')
    if (d && Array.isArray(d.frames)) return { ...EMPTY, ...d, step: Math.min(d.step ?? 0, 2) }
  } catch { /* buzilgan qoralama */ }
  return EMPTY
}

class HttpErr extends Error {
  status: number
  code: string
  constructor(status: number, code: string, msg: string) { super(msg); this.status = status; this.code = code }
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {}
  const t = getToken()
  if (t) headers.Authorization = `Bearer ${t}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  let res: Response
  try {
    res = await fetch(`${API_BASE}/api/v1${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new HttpErr(0, 'offline', "Internet yo'q yoki server javob bermadi")
  }
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new HttpErr(res.status, data?.error?.code ?? 'internal', data?.error?.message ?? `Server xatosi (${res.status})`)
  return data as T
}

async function uploadFile(file: File): Promise<string> {
  const fd = new FormData()
  fd.append('file', file)
  const t = getToken()
  const res = await fetch(`${API_BASE}/api/v1/uploads`, { method: 'POST', headers: t ? { Authorization: `Bearer ${t}` } : {}, body: fd })
  const data = await res.json().catch(() => null)
  if (!res.ok) throw new HttpErr(res.status, data?.error?.code ?? 'upload', data?.error?.message ?? 'Fayl yuklanmadi')
  return data.url as string
}

function mediaSeconds(file: File): Promise<number> {
  if (!file.type.startsWith('video/')) return Promise.resolve(3)
  return new Promise((ok) => {
    const v = document.createElement('video')
    v.preload = 'metadata'
    v.onloadedmetadata = () => { ok(Number.isFinite(v.duration) ? v.duration : 5); URL.revokeObjectURL(v.src) }
    v.onerror = () => ok(5)
    v.src = URL.createObjectURL(file)
  })
}

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length
const sayFits = (f: Frame) => words(f.say) / WPS <= Math.max(f.seconds, f.kind === 'video' ? f.seconds : 6) + 0.5
const fmtSec = (s: number) => `${Math.round(s)} s`

const STAGE: { key: Job['status'][]; label: string }[] = [
  { key: ['queued', 'voicing'], label: 'Ovoz yozilmoqda' },
  { key: ['rendering'], label: 'Kadrlar tayyorlanmoqda' },
  { key: ['joining'], label: 'Bitta videoga birlashtirilmoqda' },
  { key: ['checking'], label: 'Tekshirilmoqda' },
]
const ORDER: Job['status'][] = ['queued', 'voicing', 'rendering', 'joining', 'checking', 'done']

export function VideoMontage() {
  const { user } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [d, setD] = useState<Draft>(loadDraft)
  const [job, setJob] = useState<Job | null>(null)
  const [jobId, setJobId] = useState<string | null>(() => localStorage.getItem(JOB_KEY))
  const [busy, setBusy] = useState<string | null>(null)
  const [err, setErr] = useState<{ msg: string; retry?: () => void } | null>(null)
  const [limit, setLimit] = useState<{ limit: number; used: number } | null>(null)
  const [picker, setPicker] = useState<Video[] | null>(null)
  const [, tick] = useState(0)
  const fileRef = useRef<HTMLInputElement>(null)

  const set = useCallback((p: Partial<Draft>) => setD((x) => ({ ...x, ...p })), [])
  const setFrame = (key: string, p: Partial<Frame>) => setD((x) => ({ ...x, frames: x.frames.map((f) => (f.key === key ? { ...f, ...p } : f)) }))

  useEffect(() => { localStorage.setItem(DRAFT_KEY, JSON.stringify(d)) }, [d])
  useEffect(() => {
    call<{ limit: number; used: number }>('GET', '/ai/montage').then(setLimit).catch(() => {})
  }, [job?.status])

  // ish holati: har 1.2 s (sahifa yopilib qayta ochilsa ham davom etadi)
  useEffect(() => {
    if (!jobId) return
    let stop = false
    const poll = async () => {
      try {
        const j = await call<Job>('GET', `/ai/montage/${jobId}`)
        if (stop) return
        setJob(j)
        if (j.status === 'done' || j.status === 'failed') {
          localStorage.removeItem(JOB_KEY)
          if (j.status === 'done') set({ step: 3 })
          return
        }
      } catch (e) {
        if (e instanceof HttpErr && e.status === 404) { localStorage.removeItem(JOB_KEY); setJobId(null); return }
      }
      if (!stop) setTimeout(poll, 1200)
    }
    poll()
    return () => { stop = true }
  }, [jobId, set])
  useEffect(() => {
    if (!job || job.status === 'done' || job.status === 'failed') return
    const t = setInterval(() => tick((n) => n + 1), 1000)
    return () => clearInterval(t)
  }, [job])

  const running = !!job && job.status !== 'done' && job.status !== 'failed'
  const total = d.frames.reduce((a, f) => a + Math.max(f.seconds, words(f.say) / WPS + 0.3, f.kind === 'card' ? 2.6 : 3), 0)
  const hasMedia = d.frames.some((f) => f.kind !== 'card')

  async function addFiles(files: FileList | null) {
    if (!files?.length) return
    setBusy('upload')
    setErr(null)
    try {
      for (const file of Array.from(files).slice(0, 8 - d.frames.length)) {
        if (!/^(video|image)\//.test(file.type)) throw new HttpErr(422, 'type', 'Faqat video (mp4, webm, mov) yoki rasm (jpg, png, webp)')
        const [url, sec] = await Promise.all([uploadFile(file), mediaSeconds(file)])
        const kind = file.type.startsWith('video/') ? 'video' : 'image'
        setD((x) => ({ ...x, frames: [...x.frames, { key: newKey(), media: url, kind, name: file.name, seconds: Math.min(sec, 30), title: '', say: '', poster: kind === 'image' ? url : undefined }] }))
      }
    } catch (e) {
      setErr({ msg: (e as Error).message })
    } finally {
      setBusy(null)
      if (fileRef.current) fileRef.current.value = ''
    }
  }

  async function openPicker() {
    if (!user) return
    setBusy('picker')
    try {
      const r = await call<{ items: Video[] }>('GET', `/users/${encodeURIComponent(user.username)}/videos?limit=50`)
      setPicker(r.items.filter((v) => v.video_url?.startsWith('/uploads/')))
    } catch (e) {
      setErr({ msg: (e as Error).message })
    } finally { setBusy(null) }
  }

  function pick(v: Video) {
    setD((x) => ({ ...x, frames: [...x.frames, { key: newKey(), media: v.video_url, kind: 'video', name: v.title, seconds: Math.min(v.duration_sec || 5, 30), poster: v.poster_url, title: v.title.slice(0, 60), say: '' }] }))
    setPicker(null)
  }

  function move(i: number, by: number) {
    setD((x) => {
      const f = [...x.frames]
      const j = i + by
      if (j < 0 || j >= f.length) return x
      ;[f[i], f[j]] = [f[j], f[i]]
      return { ...x, frames: f }
    })
  }

  async function writeScript() {
    setBusy('script')
    setErr(null)
    try {
      const r = await call<{ post_text: string; hashtags: string[]; frames: { title: string; say: string }[] }>('POST', '/ai/montage/script', {
        title: d.title, audience: d.audience, goal: d.goal, seconds: d.seconds,
        frames: d.frames.map((f) => ({ kind: f.kind, name: f.name, seconds: Math.round(f.seconds) })),
      })
      setD((x) => ({ ...x, postText: r.post_text, hashtags: r.hashtags, frames: x.frames.map((f, i) => ({ ...f, title: r.frames[i]?.title ?? f.title, say: r.frames[i]?.say ?? f.say })) }))
      toast('Ssenariy tayyor — o\'zgartirishingiz mumkin')
    } catch (e) {
      const he = e as HttpErr
      setErr({ msg: he.code === 'ai_off' ? "AI hozir ulanmagan — matnni o'zingiz yozing" : 'AI javob bermadi: ' + he.message, retry: he.code === 'ai_off' ? undefined : writeScript })
    } finally { setBusy(null) }
  }

  async function start() {
    setBusy('start')
    setErr(null)
    try {
      const j = await call<Job>('POST', '/ai/montage', {
        title: d.title, voice: d.voice, format: d.format, captions: d.captions, keep_sound: d.keepSound,
        frames: d.frames.map((f) => ({ media: f.media, title: f.title, say: f.say })),
      })
      localStorage.setItem(JOB_KEY, j.id)
      setJob(j)
      setJobId(j.id)
    } catch (e) {
      setErr({ msg: (e as Error).message, retry: start })
    } finally { setBusy(null) }
  }

  async function publish() {
    if (!job?.video_url) return
    setBusy('publish')
    try {
      const v = await call<Video>('POST', '/videos', {
        kind: job.format === '9:16' ? 'short' : 'long', title: d.title.slice(0, 150),
        description: [d.postText, d.hashtags.join(' ')].filter(Boolean).join('\n\n'),
        video_url: job.video_url, poster_url: job.poster_url ?? '', duration_sec: Math.round(job.duration_sec ?? 0),
        tags: d.hashtags.map((h) => h.replace(/^#/, '')).filter(Boolean).slice(0, 8),
      })
      toast(job.format === '9:16' ? 'Shortsga joylandi' : 'Videolarga joylandi')
      nav(job.format === '9:16' ? '/shorts' : `/videolar/${v.id}`)
    } catch (e) {
      setErr({ msg: (e as Error).message, retry: publish })
    } finally { setBusy(null) }
  }

  const postText = [d.postText || `${d.title} — qisqa video dars.`, d.hashtags.join(' ')].filter(Boolean).join('\n\n')
  async function copyPost() {
    try { await navigator.clipboard.writeText(postText); toast('Nusxalandi') } catch { toast('Nusxa olinmadi') }
  }

  function again() {
    setJob(null); setJobId(null); localStorage.removeItem(JOB_KEY); set({ step: 1 })
  }

  const back = () => (d.step === 0 ? nav('/videolar') : set({ step: d.step - 1 }))
  const limitLeft = limit ? limit.limit - limit.used : null
  const elapsed = job ? Math.max(0, Math.round((Date.now() - Date.parse(job.created_at)) / 1000)) : null

  return (
    <div className="page wide mj">
      <header className="mj-head">
        <button className="mj-back" onClick={back} aria-label="Orqaga">←</button>
        <div className="mj-head-text">
          <span className="mj-kicker">AI Studiya · Dars uchun video</span>
          <h1 className="mj-title">Video montaj</h1>
        </div>
        {limit && <span className={'mj-limit' + (limitLeft === 0 ? ' is-out' : '')}>Bugun: {limit.used}/{limit.limit} video</span>}
      </header>

      <ol className="mj-steps" aria-label="Qadamlar">
        {STEPS.map((s, i) => (
          <li key={s} className={i === d.step ? 'is-on' : i < d.step ? 'is-done' : ''}>
            <span className="mj-dot">{i + 1}</span>{s}
          </li>
        ))}
        <li className="mj-count">{Math.min(d.step + 1, 4)}/4 qadam</li>
      </ol>

      <div className="mj-grid">
        <section className="mj-card mj-main">
          {err && (
            <div className="mj-error" role="alert">
              <p>{err.msg}</p>
              <div className="mj-row">
                {err.retry && <button className="mj-btn" onClick={() => { const r = err.retry; setErr(null); r?.() }}>Qayta urinish</button>}
                <button className="mj-btn ghost" onClick={() => setErr(null)}>Orqaga</button>
              </div>
            </div>
          )}

          {d.step === 0 && (
            <div className="mj-form">
              <label className="mj-field">
                <span>Dars nomi</span>
                <input value={d.title} maxLength={150} onChange={(e) => set({ title: e.target.value })} placeholder="5-sinf matematika: kasrlar" />
                {!d.title.trim() && <small className="mj-hint">Dars nomini yozing</small>}
              </label>
              <Choice label="Kimga" value={d.audience} options={["o'quvchilar", 'ota-onalar']} onChange={(v) => set({ audience: v as Audience })} />
              <Choice label="Maqsad" value={d.goal} options={['darsni sotish', 'reklama', 'foydali maslahat']} onChange={(v) => set({ goal: v as Goal })} />
              <Choice label="Davomiylik" value={String(d.seconds)} options={['15', '30', '60']} format={(o) => o + ' s'} onChange={(v) => set({ seconds: Number(v) as 15 | 30 | 60 })} />
              <Choice label="Qayerga" value={d.format} options={['9:16', '16:9']} format={(o) => (o === '9:16' ? 'Shorts · 9:16' : 'Videolar · 16:9')} onChange={(v) => set({ format: v as Format })} />
              <button className="mj-primary" disabled={!d.title.trim()} onClick={() => set({ step: 1, frames: d.frames.length ? d.frames : [card(d.title)] })}>Davom etish</button>
            </div>
          )}

          {d.step === 1 && (
            <div className="mj-form">
              <div className="mj-row mj-tools">
                <button className="mj-btn" onClick={() => fileRef.current?.click()} disabled={busy === 'upload' || d.frames.length >= 8}>{busy === 'upload' ? 'Yuklanmoqda…' : 'Klip yoki rasm yuklash'}</button>
                <button className="mj-btn ghost" onClick={openPicker} disabled={!!busy || d.frames.length >= 8}>Mening videolarimdan</button>
                <button className="mj-btn ghost" onClick={() => set({ frames: [...d.frames, card()] })} disabled={d.frames.length >= 8}>Sarlavha kadri</button>
                <input ref={fileRef} type="file" accept="video/mp4,video/webm,video/quicktime,image/jpeg,image/png,image/webp" multiple hidden onChange={(e) => addFiles(e.target.files)} />
              </div>

              {picker && (
                <div className="mj-picker">
                  {picker.length === 0 && <p className="mj-hint">Yuklangan videolaringiz hali yo'q</p>}
                  {picker.map((v) => (
                    <button key={v.id} className="mj-pick" onClick={() => pick(v)}>
                      {v.poster_url ? <img src={mediaUrl(v.poster_url)} alt="" /> : <span className="mj-pick-ph" />}
                      <span>{v.title}</span>
                    </button>
                  ))}
                  <button className="mj-btn ghost" onClick={() => setPicker(null)}>Yopish</button>
                </div>
              )}

              <ol className="mj-frames">
                {d.frames.map((f, i) => (
                  <li key={f.key} className="mj-frame">
                    <div className="mj-thumb" data-kind={f.kind}>
                      {f.kind === 'video' && (f.poster ? <img src={mediaUrl(f.poster)} alt="" /> : <video src={mediaUrl(f.media) + '#t=0.5'} muted preload="metadata" />)}
                      {f.kind === 'image' && <img src={mediaUrl(f.media)} alt="" />}
                      {f.kind === 'card' && <span>{f.title || 'Sarlavha'}</span>}
                      <em>{i + 1} · {fmtSec(Math.max(f.seconds, words(f.say) / WPS + 0.3))}</em>
                    </div>
                    <div className="mj-frame-body">
                      <input value={f.title} maxLength={80} onChange={(e) => setFrame(f.key, { title: e.target.value })} placeholder="Ekranda nima yoziladi" aria-label={`${i + 1}-kadr sarlavhasi`} />
                      <textarea value={f.say} maxLength={400} rows={2} onChange={(e) => setFrame(f.key, { say: e.target.value })} placeholder="Ovozda nima aytiladi" aria-label={`${i + 1}-kadr matni`} />
                      {!sayFits(f) && <small className="mj-warn">Bu kadrga {Math.round(f.seconds)} soniyalik matn ko'p — klip oxirgi kadrda to'xtab turadi</small>}
                    </div>
                    <div className="mj-frame-acts">
                      <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Yuqoriga">↑</button>
                      <button onClick={() => move(i, 1)} disabled={i === d.frames.length - 1} aria-label="Pastga">↓</button>
                      <button onClick={() => set({ frames: d.frames.filter((x) => x.key !== f.key) })} aria-label="O'chirish">×</button>
                    </div>
                  </li>
                ))}
              </ol>

              <div className="mj-row mj-foot">
                <button className="mj-btn ai" onClick={writeScript} disabled={busy === 'script' || !d.frames.length}>{busy === 'script' ? 'AI yozmoqda…' : '✦ AI ssenariy yozsin'}</button>
                <span className="mj-total">Jami ~{fmtSec(total)}{total > 180 ? ' — 3 daqiqadan oshmasin' : ''}</span>
              </div>
              <button className="mj-primary" disabled={!hasMedia || total > 180} onClick={() => set({ step: 2 })}>Davom etish</button>
              {!hasMedia && <small className="mj-hint">Kamida bitta klip yoki rasm qo'shing</small>}
            </div>
          )}

          {d.step === 2 && !job && (
            <div className="mj-form">
              <Choice label="Ovoz" value={d.voice} options={['ayol', 'erkak', '']} format={(o) => (o === 'ayol' ? 'AI ovoz · ayol' : o === 'erkak' ? 'AI ovoz · erkak' : 'Ovozsiz')} onChange={(v) => set({ voice: v as Voice })} />
              <Toggle label="Subtitr" on={d.captions} onChange={(v) => set({ captions: v })} />
              <Toggle label="Klipning o'z ovozi qolsin" on={d.keepSound} onChange={(v) => set({ keepSound: v })} />
              <button className="mj-primary" disabled={busy === 'start' || limitLeft === 0} onClick={start}>{busy === 'start' ? 'Yuborilmoqda…' : 'Videoni yaratish'}</button>
              {limitLeft === 0 && <small className="mj-hint">Bugungi limit tugadi — ertaga yangilanadi</small>}
            </div>
          )}

          {job && job.status !== 'done' && (
            <div className="mj-form">
              <ul className="mj-stages" aria-live="polite">
                {STAGE.map((s) => {
                  const at = ORDER.indexOf(job.status)
                  const mine = ORDER.indexOf(s.key[s.key.length - 1])
                  const state = job.status === 'failed' ? '' : at > mine ? 'is-done' : s.key.includes(job.status) ? 'is-on' : ''
                  return (
                    <li key={s.label} className={state}>
                      <span className="mj-stage-dot" />
                      {s.label}
                      {state === 'is-on' && job.total > 1 && <b>{job.step}/{job.total}</b>}
                    </li>
                  )
                })}
              </ul>
              {running && <p className="mj-hint">{elapsed !== null ? `${elapsed} s · ` : ''}Sahifani yopsangiz ham tayyorlaymiz</p>}
              {job.status === 'failed' && (
                <div className="mj-error" role="alert">
                  <p>Video yig'ilmadi: {job.error}</p>
                  <div className="mj-row">
                    <button className="mj-btn" onClick={() => { setJob(null); setJobId(null); start() }}>Qayta urinish</button>
                    <button className="mj-btn ghost" onClick={again}>Ssenariyga qaytish</button>
                  </div>
                </div>
              )}
            </div>
          )}

          {d.step === 3 && job?.status === 'done' && (
            <div className="mj-form">
              <label className="mj-field">
                <span>Post matni</span>
                <textarea rows={4} value={postText} readOnly />
              </label>
              <div className="mj-row">
                <button className="mj-btn" onClick={copyPost}>Nusxa olish</button>
                <a className="mj-btn ghost" href={mediaUrl(job.video_url!)} download={`${d.title || 'video'}.mp4`}>Yuklab olish</a>
                <button className="mj-btn ghost" onClick={again}>Ssenariyni o'zgartirish</button>
              </div>
              <button className="mj-primary" disabled={busy === 'publish'} onClick={publish}>{job.format === '9:16' ? 'Shortsga joylash' : 'Videolarga joylash'}</button>
            </div>
          )}
        </section>

        <aside className="mj-card mj-side">
          {job?.status === 'done' && job.video_url ? (
            <video className={'mj-player' + (job.format === '9:16' ? ' tall' : '')} src={mediaUrl(job.video_url)} poster={job.poster_url ? mediaUrl(job.poster_url) : undefined} controls playsInline />
          ) : (
            <div className={'mj-board' + (d.format === '9:16' ? ' tall' : '')}>
              {d.frames.length === 0 ? (
                <p className="mj-empty">Kadrlar shu yerda ko'rinadi</p>
              ) : (
                d.frames.map((f, i) => (
                  <div key={f.key} className="mj-board-cell" data-kind={f.kind}>
                    {f.kind === 'image' && <img src={mediaUrl(f.media)} alt="" />}
                    {f.kind === 'video' && (f.poster ? <img src={mediaUrl(f.poster)} alt="" /> : <video src={mediaUrl(f.media) + '#t=0.5'} muted preload="metadata" />)}
                    <span className="mj-board-title">{f.title || (f.kind === 'card' ? d.title : '')}</span>
                    <em>{i + 1}</em>
                  </div>
                ))
              )}
            </div>
          )}
          <Link to="/videolar" className="mj-close">Videolarga qaytish</Link>
        </aside>
      </div>
    </div>
  )
}

function Choice({ label, value, options, onChange, format }: { label: string; value: string; options: string[]; onChange: (v: string) => void; format?: (o: string) => string }) {
  return (
    <div className="mj-field" role="radiogroup" aria-label={label}>
      <span>{label}</span>
      <div className="mj-chips">
        {options.map((o) => (
          <button key={o} role="radio" aria-checked={o === value} className={o === value ? 'is-on' : ''} onClick={() => onChange(o)}>
            {format ? format(o) : o}
          </button>
        ))}
      </div>
    </div>
  )
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button className={'mj-toggle' + (on ? ' is-on' : '')} role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span>{label}</span><i />
    </button>
  )
}
