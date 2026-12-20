import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { api } from '../api'
import type { AiTool, AssistInput, AssistResult, ChatMessage, ChatResult, Explanation, LessonPlan, Quiz } from '../api/types'
import { useAuth } from '../auth'
import { Segmented } from '../components/Segmented'
import { IconSparkles } from '../components/Icons'
import { useToast } from '../toast'
import { errMsg, SUBJECTS } from '../utils'
import './assistant.css'

type Tab = 'chat' | AiTool
const TABS = [['chat', 'Maslahatchi'], ['lesson_plan', 'Dars rejasi'], ['quiz', 'Test savollari'], ['explain', 'Sodda tushuntirish']] as const
const GRADES = Array.from({ length: 11 }, (_, i) => i + 1)

export function Assistant() {
  const [tab, setTab] = useState<Tab>('chat')
  return (
    <div className="page ai-page">
      <h1 className="page-title ai-title"><span className="ai-title-icon"><IconSparkles width={22} height={22} filled /></span>AI yordamchi</h1>
      <Segmented label="AI vositalari" className="ai-tabs" items={TABS} value={tab} onPick={setTab} />
      {tab === 'chat' ? <Advisor /> : <ToolPanel tool={tab} />}
    </div>
  )
}

function SourceBadge({ source, model }: { source: 'gemini' | 'sample'; model?: string }) {
  return source === 'gemini'
    ? <span className="ai-badge live" title={model}><IconSparkles width={13} height={13} filled />{model ? `AI · ${model.split('/').pop()}` : 'AI'}</span>
    : <span className="ai-badge sample">Namuna javob — AI kaliti ulanmagan</span>
}

function LoginCta({ what }: { what: string }) {
  return <div className="card cta ai-cta"><span>{what} uchun tizimga kiring.</span><Link to="/kirish" className="btn btn-sm">Kirish</Link></div>
}

// ---------------- Maslahatchi (suhbat) ----------------

interface Turn { role: 'user' | 'assistant'; text: string; at?: string; meta?: ChatResult }

const HISTORY_MAX = 30
const historyKey = (username: string) => `oquvai-maslahatchi-${username}`
function loadTurns(username?: string): Turn[] {
  if (!username) return []
  try {
    const v = JSON.parse(localStorage.getItem(historyKey(username)) || '[]')
    return Array.isArray(v) ? v.filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.text === 'string').slice(-HISTORY_MAX) : []
  } catch { return [] }
}
function saveTurns(username: string | undefined, turns: Turn[]) {
  if (!username) return
  try {
    if (turns.length) localStorage.setItem(historyKey(username), JSON.stringify(turns.slice(-HISTORY_MAX)))
    else localStorage.removeItem(historyKey(username))
  } catch { /* storage full or blocked */ }
}

const SUGGEST = [
  'Formativ baholashni qanday boshlay?',
  'Sinfdagi shovqinni qanday kamaytiraman?',
  "Dars oxirida o'quvchilar tushunganini qanday tekshiraman?",
  "Sinfda tartib qoidalarini qanday o'rnataman?",
]

function Advisor() {
  const { user } = useAuth()
  const username = user?.username
  const [turns, setTurnsRaw] = useState<Turn[]>(() => loadTurns(username))
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const end = useRef<HTMLDivElement>(null)

  const setTurns = (t: Turn[]) => { setTurnsRaw(t); saveTurns(username, t) }
  useEffect(() => { setTurnsRaw(loadTurns(username)) }, [username])
  const fresh = () => { setTurns([]); setErr(''); setOpen(null); setText('') }

  useEffect(() => { end.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }) }, [turns, busy])

  const send = async (q: string) => {
    const t = q.trim()
    if (!t || busy) return
    const next: Turn[] = [...turns, { role: 'user', text: t, at: new Date().toISOString() }]
    setTurns(next); setText(''); setErr(''); setBusy(true)
    try {
      const msgs: ChatMessage[] = next.slice(-20).map(({ role, text, at }) => ({ role, text, at }))
      const r = await api.chat(msgs)
      setTurns([...next, { role: 'assistant', text: r.reply, at: new Date().toISOString(), meta: r }])
    } catch (e) {
      setErr(errMsg(e))
    } finally {
      setBusy(false)
    }
  }
  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text) }
  }

  return (
    <section className="ai-chat glass" aria-label="Maslahatchi">
      <div className="ai-thread">
        <div className="ai-msg bot">
          <div className="ai-bubble">Assalomu alaykum! Men metodik maslahatchiman. Dars, baholash yoki sinfni boshqarish haqida so'rang — kitoblar bazasiga tayanib javob beraman.</div>
        </div>
        {turns.length === 0 && (
          <div className="ai-suggest" role="group" aria-label="Savol namunalari">
            {SUGGEST.map((s) => <button key={s} type="button" className="ai-suggest-chip" onClick={() => (user ? send(s) : setText(s))}>{s}</button>)}
          </div>
        )}
        {turns.map((m, i) => (
          <div key={i} className={'ai-msg ' + (m.role === 'user' ? 'me' : 'bot')}>
            <div className="ai-bubble">{m.text}</div>
            {m.meta && (
              <div className="ai-msg-meta">
                {m.meta.clarify && <div className="ai-clarify"><span className="ai-clarify-dot" aria-hidden />{m.meta.clarify}</div>}
                {m.meta.kind !== 'smalltalk' && m.meta.covered === false && <div className="ai-note">Kitoblarda topilmadi — umumiy tajriba</div>}
                {m.meta.needs_expert && <div className="ai-note">Murakkab holat — maktab psixologi yoki ma'muriyat bilan maslahatlashing</div>}
                {m.meta.sources.length > 0 && (
                  <div className="ai-sources">
                    {m.meta.sources.map((s, j) => {
                      const id = `${i}-${j}`
                      return (
                        <button key={id} type="button" className={'ai-source' + (open === id ? ' on' : '')} aria-expanded={open === id} onClick={() => setOpen(open === id ? null : id)}>
                          <span className="ai-source-book">{s.book.replace(/^Namuna manba:\s*/, '')}</span>
                          <span className="ai-source-sec">{s.section}{s.page ? `, ${s.page}-bet` : ''}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
                {m.meta.sources.map((s, j) => open === `${i}-${j}` && (
                  <blockquote key={j} className="ai-snippet"><b>{s.book}</b>{s.snippet}</blockquote>
                ))}
                <SourceBadge source={m.meta.source} model={m.meta.model} />
              </div>
            )}
          </div>
        ))}
        {busy && <div className="ai-msg bot"><div className="ai-bubble ai-typing" aria-label="Javob yozilmoqda"><i /><i /><i /></div></div>}
        {err && <div className="ai-error" role="alert">{err}</div>}
        <div ref={end} />
      </div>
      {user ? (
        <form className="ai-composer" onSubmit={(e) => { e.preventDefault(); send(text) }}>
          <textarea value={text} onChange={(e) => setText(e.target.value)} onKeyDown={onKey} rows={1} placeholder="Savolingizni yozing…" aria-label="Savol" maxLength={4000} />
          <button className="ai-send" disabled={busy || !text.trim()} aria-label="Yuborish">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19V5M6 11l6-6 6 6" /></svg>
          </button>
        </form>
      ) : <LoginCta what="Maslahatchi bilan suhbat" />}
      {user && turns.length > 0 && (
        <button type="button" className="ai-new" onClick={fresh} disabled={busy}>Yangi suhbat</button>
      )}
    </section>
  )
}

// ---------------- Dars rejasi / Test / Tushuntirish ----------------

interface Done { input: AssistInput; result: AssistResult }

function ToolPanel({ tool }: { tool: AiTool }) {
  const { user } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [subject, setSubject] = useState(() => (user?.subject && SUBJECTS.includes(user.subject) ? user.subject : 'Matematika'))
  const [grade, setGrade] = useState(6)
  const [topic, setTopic] = useState("Kasrlarni qo'shish")
  const [count, setCount] = useState<5 | 10>(5)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [done, setDone] = useState<Partial<Record<AiTool, Done>>>({})
  const [sharing, setSharing] = useState(false)
  const cur = done[tool]

  const run = async (e: FormEvent) => {
    e.preventDefault()
    if (!user) { nav('/kirish'); return }
    const input: AssistInput = { tool, subject, grade, topic: topic.trim(), ...(tool === 'quiz' ? { count } : {}) }
    setBusy(true); setErr('')
    try {
      const result = await api.assist(input)
      setDone((d) => ({ ...d, [tool]: { input, result } }))
    } catch (x) {
      setErr(errMsg(x))
    } finally {
      setBusy(false)
    }
  }

  const share = async () => {
    if (!cur || sharing) return
    setSharing(true)
    try {
      await api.createPost(summary(cur), meta(cur).subject)
      toast('Fikrlar lentasiga ulashildi')
      nav('/')
    } catch (x) {
      toast(errMsg(x))
    } finally {
      setSharing(false)
    }
  }

  return (
    <>
      <form className="ai-form glass" onSubmit={run}>
        <label className="ai-field">
          <span>Fan</span>
          <select value={subject} onChange={(e) => setSubject(e.target.value)}>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select>
        </label>
        <label className="ai-field ai-field-grade">
          <span>Sinf</span>
          <select value={grade} onChange={(e) => setGrade(Number(e.target.value))}>{GRADES.map((g) => <option key={g} value={g}>{g}-sinf</option>)}</select>
        </label>
        <label className="ai-field ai-field-topic">
          <span>Mavzu</span>
          <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={200} required placeholder="Masalan: Kasrlarni qo'shish" />
        </label>
        {tool === 'quiz' && (
          <div className="ai-field ai-field-count">
            <span>Savollar</span>
            <div className="ai-count" role="radiogroup" aria-label="Savollar soni">
              {([5, 10] as const).map((n) => <button key={n} type="button" role="radio" aria-checked={count === n} className={count === n ? 'on' : ''} onClick={() => setCount(n)}>{n}</button>)}
            </div>
          </div>
        )}
        {user ? (
          <button className="btn ai-go" disabled={busy || !topic.trim()}><IconSparkles width={17} height={17} filled />{busy ? 'Tayyorlanmoqda…' : 'Yaratish'}</button>
        ) : <LoginCta what="AI vositalaridan foydalanish" />}
      </form>

      {err && <div className="ai-error" role="alert">{err}</div>}
      {busy ? <Skeleton tool={tool} /> : cur && (
        <div className="ai-result" key={tool}>
          <div className="ai-result-bar">
            <SourceBadge source={cur.result.source} model={cur.result.model} />
            <div className="ai-actions">
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => navigator.clipboard?.writeText(summary(cur)).then(() => toast('Nusxa olindi'))}>Nusxa olish</button>
              <button type="button" className="btn btn-sm" disabled={sharing} onClick={share}>Fikr sifatida ulashish</button>
            </div>
          </div>
          {cur.result.lesson_plan && <PlanView plan={cur.result.lesson_plan} m={meta(cur)} />}
          {cur.result.quiz && <QuizView quiz={cur.result.quiz} />}
          {cur.result.explanation && <ExplainView ex={cur.result.explanation} m={meta(cur)} />}
        </div>
      )}
    </>
  )
}

const meta = (d: Done) => d.result.sample_of ?? { subject: d.input.subject ?? '', grade: d.input.grade, topic: d.input.topic }

function Skeleton({ tool }: { tool: AiTool }) {
  const rows = tool === 'quiz' ? 3 : 4
  return (
    <div className="ai-result" aria-busy="true" aria-label="Tayyorlanmoqda">
      <div className="glass ai-skel-card"><i className="sk w40" /><i className="sk w90" /><i className="sk w70" /></div>
      {Array.from({ length: rows }, (_, i) => <div key={i} className="glass ai-skel-card sm"><i className="sk w30" /><i className="sk w80" /></div>)}
    </div>
  )
}

function Meta({ m, extra }: { m: { subject: string; grade: number }; extra?: string }) {
  return (
    <div className="ai-meta">
      {m.subject && <span>{m.subject}</span>}
      <span>{m.grade}-sinf</span>
      {extra && <span>{extra}</span>}
    </div>
  )
}

function PlanView({ plan, m }: { plan: LessonPlan; m: { subject: string; grade: number } }) {
  const total = plan.stages.reduce((a, s) => a + s.minutes, 0) || 45
  return (
    <>
      <article className="glass ai-hero">
        <Meta m={m} extra={`${total} daqiqa`} />
        <h2>{plan.title}</h2>
        <p className="ai-goal"><b>Maqsad</b>{plan.goal}</p>
        <div className="ai-timeline" aria-hidden>
          {plan.stages.map((s, i) => <span key={i} style={{ flexGrow: s.minutes, opacity: 1 - i * (0.55 / Math.max(1, plan.stages.length - 1)) }} title={`${s.name}: ${s.minutes} daq`} />)}
        </div>
      </article>
      <ol className="ai-stages">
        {plan.stages.map((s, i) => (
          <li key={i} className="glass">
            <span className="ai-min"><b>{s.minutes}</b>daq</span>
            <div><h3>{s.name}</h3><p>{s.activity}</p></div>
          </li>
        ))}
      </ol>
      <div className="ai-grid2">
        {plan.materials.length > 0 && (
          <section className="glass ai-box"><h3>Kerakli jihozlar</h3><div className="ai-tags">{plan.materials.map((x) => <span key={x}>{x}</span>)}</div></section>
        )}
        <section className="glass ai-box"><h3>Uyga vazifa</h3><p>{plan.homework}</p></section>
      </div>
    </>
  )
}

function QuizView({ quiz }: { quiz: Quiz }) {
  return (
    <>
      <h2 className="ai-section-title">{quiz.title}<span>{quiz.questions.length} ta savol</span></h2>
      <ol className="ai-quiz">
        {quiz.questions.map((q, i) => (
          <li key={i} className="glass">
            <p className="ai-q"><span className="ai-qn">{i + 1}</span>{q.question}</p>
            <ul className="ai-opts">
              {q.options.map((o, j) => (
                <li key={j} className={j === q.answer ? 'ok' : ''}>
                  <span className="ai-letter">{'ABCD'[j]}</span>{o}
                  {j === q.answer && <svg className="ai-check" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-label="To'g'ri javob"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>}
                </li>
              ))}
            </ul>
            {q.explanation && <p className="ai-why">{q.explanation}</p>}
          </li>
        ))}
      </ol>
    </>
  )
}

function ExplainView({ ex, m }: { ex: Explanation; m: { subject: string; grade: number } }) {
  return (
    <>
      <article className="glass ai-hero">
        <Meta m={m} />
        <h2>{ex.title}</h2>
        <div className="ai-prose">{ex.text.split(/\n\s*\n/).map((p, i) => <p key={i}>{p}</p>)}</div>
      </article>
      <section className="ai-example"><h3>Hayotdan misol</h3><p>{ex.example}</p></section>
      {ex.key_points.length > 0 && (
        <section className="glass ai-box">
          <h3>Asosiy fikrlar</h3>
          <ul className="ai-points">{ex.key_points.map((k) => <li key={k}>{k}</li>)}</ul>
        </section>
      )}
    </>
  )
}

/** Lentaga qisqa xulosa (1000 belgigacha). */
function summary(d: Done): string {
  const m = meta(d)
  const head = `${m.subject ? m.subject + ', ' : ''}${m.grade}-sinf`
  const r = d.result
  let s = ''
  if (r.lesson_plan) {
    const p = r.lesson_plan
    s = `Dars rejasi: ${p.title} (${head})\nMaqsad: ${p.goal}\n` + p.stages.map((x) => `• ${x.name} — ${x.minutes} daq`).join('\n') + `\nUyga vazifa: ${p.homework}\n#darsrejasi #aiyordamchi`
  } else if (r.quiz) {
    const q = r.quiz.questions
    s = `${r.quiz.title} (${head}) — ${q.length} ta savol\n` + q.slice(0, 3).map((x, i) => `${i + 1}) ${x.question}`).join('\n') + (q.length > 3 ? '\n…' : '') + '\n#test #aiyordamchi'
  } else if (r.explanation) {
    const e = r.explanation
    s = `${e.title} (${head})\n${e.key_points.map((k) => '• ' + k).join('\n')}\nMisol: ${e.example}\n#tushuntirish #aiyordamchi`
  }
  return s.length > 1000 ? s.slice(0, 997) + '…' : s
}
