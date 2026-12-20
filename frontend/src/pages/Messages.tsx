import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth'
import { Avatar } from '../components/Avatar'
import { IconBack, IconSearch } from '../components/Icons'
import { errMsg } from '../utils'
import { chatApi, newClientId } from '../chat/api'
import { onChat, streamUp } from '../chat/stream'
import type { ChatMessage, Conversation } from '../chat/types'
import { IconChat } from '../chat/ui'
import './messages.css'

const pad = (n: number) => String(n).padStart(2, '0')
const hm = (iso: string) => { const d = new Date(iso); return `${pad(d.getHours())}:${pad(d.getMinutes())}` }
const OYLAR = ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentabr', 'oktabr', 'noyabr', 'dekabr']
const dayKey = (iso: string) => new Date(iso).toDateString()
function dayLabel(iso: string) {
  const d = new Date(iso); const t = new Date()
  const y = new Date(t); y.setDate(t.getDate() - 1)
  if (d.toDateString() === t.toDateString()) return 'Bugun'
  if (d.toDateString() === y.toDateString()) return 'Kecha'
  return `${d.getDate()}-${OYLAR[d.getMonth()]}${d.getFullYear() !== t.getFullYear() ? ' ' + d.getFullYear() : ''}`
}
function listTime(iso: string) {
  if (!iso) return ''
  const d = new Date(iso)
  if (d.toDateString() === new Date().toDateString()) return hm(iso)
  const days = (Date.now() - d.getTime()) / 864e5
  if (days < 6) return ['Yak', 'Dush', 'Sesh', 'Chor', 'Pay', 'Jum', 'Shan'][d.getDay()]
  return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`
}

function Ticks({ m }: { m: ChatMessage }) {
  if (m.failed) return <span className="dm-tick dm-fail" title="Yuborilmadi">!</span>
  if (m.pending) return (
    <svg className="dm-tick" viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-label="Yuborilmoqda"><circle cx="8" cy="8" r="6" /><path d="M8 4.8V8l2 1.4" /></svg>
  )
  return (
    <svg className={'dm-tick' + (m.read_at ? ' dm-read' : '')} viewBox="0 0 20 16" width="17" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-label={m.read_at ? 'O‘qildi' : 'Yuborildi'}>
      <path d="M1.5 8.5 5 12l7-8" />
      {m.read_at && <path d="M8.5 11.2 9.3 12l7-8" />}
    </svg>
  )
}

export function Messages() {
  const { user, ready } = useAuth()
  const { username } = useParams()
  const nav = useNavigate()
  const [convs, setConvs] = useState<Conversation[] | null>(null)
  const [q, setQ] = useState('')
  const [opened, setOpened] = useState<Conversation | null>(null)
  const [err, setErr] = useState('')
  const active = username ? (convs?.find((c) => c.peer.username === username) ?? (opened?.peer.username === username ? opened : null)) : null
  const activeId = active?.id
  const activeRef = useRef<string | undefined>(undefined)
  useEffect(() => { activeRef.current = activeId }, [activeId])

  const loadList = useCallback(() => chatApi.list().then(setConvs).catch((e) => setErr(errMsg(e))), [])

  useEffect(() => { if (user) loadList() }, [user, loadList])

  // /xabarlar/:username -> suhbatni ochish (yoki yaratish)
  useEffect(() => {
    if (!user || !username || convs?.some((c) => c.peer.username === username)) return
    let live = true
    chatApi.open(username).then((c) => {
      if (!live) return
      setOpened(c)
      setConvs((l) => (l && !l.some((x) => x.id === c.id) ? [c, ...l] : l))
    }).catch((e) => { if (live) { setErr(errMsg(e)); nav('/xabarlar', { replace: true }) } })
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, username])

  // ro'yxatni jonli yangilash
  useEffect(() => {
    if (!user) return
    return onChat((e) => {
      if (e.type === 'status') { if (e.up) loadList(); return }
      if (e.type === 'message') {
        setConvs((l) => {
          if (!l) return l
          const i = l.findIndex((c) => c.id === e.conversation_id)
          if (i < 0) { loadList(); return l }
          const mine = e.message.sender_id === user.id
          const c = { ...l[i], last_message: e.message, last_message_at: e.message.created_at,
            unread_count: mine || e.conversation_id === activeRef.current ? l[i].unread_count : l[i].unread_count + 1 }
          return [c, ...l.slice(0, i), ...l.slice(i + 1)]
        })
      }
      if (e.type === 'read') {
        setConvs((l) => l?.map((c) => {
          if (c.id !== e.conversation_id) return c
          if (e.reader_id === user.id) return { ...c, unread_count: 0 }
          return c.last_message && c.last_message.sender_id === user.id ? { ...c, last_message: { ...c.last_message, read_at: e.read_at } } : c
        }) ?? l)
      }
    })
  }, [user, loadList])
  // oqim uzilsa — 10 s fallback
  useEffect(() => {
    if (!user) return
    const t = setInterval(() => { if (!streamUp()) loadList() }, 10000)
    return () => clearInterval(t)
  }, [user, loadList])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (convs ?? []).filter((c) => !s || c.peer.full_name.toLowerCase().includes(s) || c.peer.username.includes(s))
  }, [convs, q])

  if (ready && !user) {
    return (
      <div className="page narrow"><div className="card empty dm-empty-card">
        <IconChat width={28} height={28} />
        <p>Xabar yozish uchun tizimga kiring</p>
        <Link to="/kirish" className="btn btn-sm">Kirish</Link>
      </div></div>
    )
  }

  return (
    <div className={'dm' + (username ? ' dm-has-thread' : '')}>
      <section className="dm-list" aria-label="Suhbatlar">
        <header className="dm-list-head">
          <h1>Xabarlar</h1>
          <label className="dm-search">
            <IconSearch width={16} height={16} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Qidirish" aria-label="Suhbatlarni qidirish" />
          </label>
        </header>
        {err && <div className="dm-err" role="alert" onClick={() => setErr('')}>{err}</div>}
        <div className="dm-list-body">
          {convs === null && Array.from({ length: 4 }, (_, i) => <div key={i} className="dm-row dm-skel"><span className="dm-skel-av" /><span className="dm-skel-lines"><i /><i /></span></div>)}
          {convs && shown.length === 0 && (
            <div className="dm-list-empty">
              {q ? 'Hech narsa topilmadi' : <>Hali suhbatlar yo‘q.<br />O‘qituvchi profilida <b>“Xabar yozish”</b>ni bosing.</>}
            </div>
          )}
          {shown.map((c) => {
            const lm = c.last_message
            const mine = lm?.sender_id === user?.id
            return (
              <Link key={c.id} to={`/xabarlar/${c.peer.username}`} className={'dm-row' + (c.id === activeId ? ' on' : '')} aria-current={c.id === activeId ? 'page' : undefined}>
                <Avatar user={c.peer} size={48} link={false} />
                <span className="dm-row-main">
                  <span className="dm-row-top">
                    <span className="dm-row-name">{c.peer.full_name}</span>
                    <span className="dm-row-time">{lm && mine && <Ticks m={lm} />}{listTime(c.last_message_at || c.created_at)}</span>
                  </span>
                  <span className="dm-row-bottom">
                    <span className="dm-row-prev">{lm ? (mine ? <><b>Siz: </b>{lm.text}</> : lm.text) : <i>Suhbatni boshlang</i>}</span>
                    {c.unread_count > 0 && <span className="dm-unread">{c.unread_count}</span>}
                  </span>
                </span>
              </Link>
            )
          })}
        </div>
      </section>
      <section className="dm-thread-pane" aria-label="Suhbat">
        {active && user ? <Thread key={active.id} conv={active} meId={user.id} onBack={() => nav('/xabarlar')} />
          : <div className="dm-placeholder"><IconChat width={40} height={40} /><p>Suhbatni tanlang</p><span>Xabarlar shu yerda darhol paydo bo‘ladi</span></div>}
      </section>
    </div>
  )
}

function Thread({ conv, meId, onBack }: { conv: Conversation; meId: string; onBack: () => void }) {
  const [msgs, setMsgs] = useState<ChatMessage[] | null>(null)
  const [text, setText] = useState('')
  const [typing, setTyping] = useState(false)
  const [older, setOlder] = useState('') // the cursor of the page before the oldest loaded message; '' when there is nothing older
  const [loadingOlder, setLoadingOlder] = useState(false)
  const scroller = useRef<HTMLDivElement>(null)
  const ta = useRef<HTMLTextAreaElement>(null)
  const stick = useRef(true)
  const msgsRef = useRef<ChatMessage[] | null>(null)
  const busyOlder = useRef(false)
  const loadedOlder = useRef(false)
  const restore = useRef<{ h: number; top: number } | null>(null)
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const lastTypingSent = useRef(0)
  const id = conv.id

  const markRead = useCallback(() => { if (document.visibilityState === 'visible') chatApi.read(id).catch(() => {}) }, [id])

  useEffect(() => { msgsRef.current = msgs })

  // the newest page; older pages the person already scrolled to stay in front of it
  const load = useCallback(() => chatApi.messages(id).then((p) => {
    const first = p.items[0]?.id
    const keepOlder = loadedOlder.current && !!first && (msgsRef.current ?? []).findIndex((m) => m.id === first) > 0
    if (!keepOlder) { loadedOlder.current = false; setOlder(p.next_cursor) }
    setMsgs((cur) => {
      const l = cur ?? []
      const at = keepOlder ? l.findIndex((m) => m.id === first) : -1
      const head = at > 0 ? l.slice(0, at) : []
      const pending = l.filter((m) => m.pending || m.failed)
      return [...head, ...p.items, ...pending.filter((m) => !p.items.some((x) => x.client_id && x.client_id === m.client_id))]
    })
    markRead()
  }).catch(() => setMsgs((c) => c ?? [])), [id, markRead])

  useEffect(() => { load() }, [load])

  // scrolled to the top: the page before the oldest one comes in, and the view stays where the eye was
  const loadOlder = useCallback(async () => {
    if (!older || busyOlder.current) return
    busyOlder.current = true
    setLoadingOlder(true)
    try {
      const p = await chatApi.messages(id, older)
      const el = scroller.current
      restore.current = el && !stick.current ? { h: el.scrollHeight, top: el.scrollTop } : null // at the bottom the view stays at the bottom
      loadedOlder.current = true
      setMsgs((cur) => {
        const l = cur ?? []
        const have = new Set(l.map((m) => m.id))
        return [...p.items.filter((m) => !have.has(m.id)), ...l]
      })
      setOlder(p.next_cursor)
    } catch { /* the next scroll to the top tries again */ } finally {
      busyOlder.current = false
      setLoadingOlder(false)
    }
  }, [id, older])

  useEffect(() => {
    const vis = () => { if (document.visibilityState === 'visible') markRead() }
    document.addEventListener('visibilitychange', vis)
    const poll = setInterval(() => { if (!streamUp()) load() }, 10000)
    const off = onChat((e) => {
      if (e.type === 'status') { if (e.up) load(); return }
      if (e.conversation_id !== id) return
      if (e.type === 'message') {
        const m = e.message
        setMsgs((cur) => {
          const l = cur ?? []
          if (l.some((x) => x.id === m.id)) return l
          const i = m.client_id ? l.findIndex((x) => x.client_id === m.client_id) : -1
          if (i >= 0) { const n = l.slice(); n[i] = m; return n }
          return [...l, m]
        })
        if (m.sender_id !== meId) { setTyping(false); markRead() }
      } else if (e.type === 'read' && e.reader_id !== meId) {
        setMsgs((cur) => cur?.map((m) => (m.sender_id === meId && !m.read_at && !m.pending ? { ...m, read_at: e.read_at } : m)) ?? cur)
      } else if (e.type === 'typing' && e.user_id !== meId) {
        setTyping(true)
        clearTimeout(typingTimer.current)
        typingTimer.current = setTimeout(() => setTyping(false), 3500)
      }
    })
    return () => { off(); clearInterval(poll); document.removeEventListener('visibilitychange', vis); clearTimeout(typingTimer.current) }
  }, [id, meId, load, markRead])

  // pastga yopishib turish
  useLayoutEffect(() => {
    const el = scroller.current
    if (!el) return
    const r = restore.current
    if (r) { restore.current = null; el.scrollTop = el.scrollHeight - r.h + r.top } // older messages came in above: keep the view where it was
    else if (stick.current) el.scrollTop = el.scrollHeight
  }, [msgs, typing])
  const onScroll = () => {
    const el = scroller.current
    if (!el) return
    stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80
    if (el.scrollTop < 160 && older) void loadOlder()
  }
  // a tall window may show the whole newest page without a scrollbar: then the next page is asked for at once
  useEffect(() => {
    const el = scroller.current
    if (el && older && msgs && !loadingOlder && el.scrollHeight <= el.clientHeight + 40) void loadOlder()
  }, [older, msgs, loadingOlder, loadOlder])

  const grow = () => {
    const el = ta.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = Math.min(el.scrollHeight, 160) + 'px'
  }
  useLayoutEffect(grow, [text])
  useEffect(() => { if (window.matchMedia('(min-width: 768px)').matches) ta.current?.focus() }, [id])

  const deliver = (m: ChatMessage) => {
    chatApi.send(id, m.text, m.client_id!).then((srv) => {
      setMsgs((cur) => {
        const l = cur ?? []
        if (l.some((x) => x.id === srv.id)) return l.filter((x) => x.id === srv.id || x.client_id !== m.client_id || !x.pending)
        return l.map((x) => (x.client_id === m.client_id ? { ...srv, client_id: m.client_id } : x))
      })
    }).catch(() => setMsgs((cur) => cur?.map((x) => (x.client_id === m.client_id ? { ...x, pending: false, failed: true } : x)) ?? cur))
  }

  const send = () => {
    const t = text.trim()
    if (!t) return
    if (t.length > 2000) return
    const m: ChatMessage = { id: 'tmp_' + newClientId(), client_id: newClientId(), conversation_id: id, sender_id: meId, text: t, created_at: new Date().toISOString(), read_at: null, pending: true }
    stick.current = true
    setMsgs((cur) => [...(cur ?? []), m])
    setText('')
    deliver(m)
    ta.current?.focus()
  }
  const retry = (m: ChatMessage) => {
    setMsgs((cur) => cur?.map((x) => (x.client_id === m.client_id ? { ...x, failed: false, pending: true } : x)) ?? cur)
    deliver({ ...m, failed: false, pending: true })
  }

  const onKey = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() }
  }
  const onType = (v: string) => {
    setText(v)
    if (v && Date.now() - lastTypingSent.current > 2500) { lastTypingSent.current = Date.now(); chatApi.typing(id).catch(() => {}) }
  }

  const items: { key: string; day?: string; m?: ChatMessage; tail?: boolean }[] = []
  let prevDay = ''
  ;(msgs ?? []).forEach((m, i, all) => {
    const k = dayKey(m.created_at)
    if (k !== prevDay) { items.push({ key: 'd' + k, day: dayLabel(m.created_at) }); prevDay = k }
    const next = all[i + 1]
    items.push({ key: m.client_id || m.id, m, tail: !next || next.sender_id !== m.sender_id || dayKey(next.created_at) !== k })
  })

  return (
    <div className="dm-thread">
      <header className="dm-thread-head">
        <button type="button" className="dm-back" onClick={onBack} aria-label="Orqaga"><IconBack width={22} height={22} /></button>
        <Avatar user={conv.peer} size={38} />
        <div className="dm-thread-who">
          <Link to={`/profil/${conv.peer.username}`} className="dm-thread-name">{conv.peer.full_name}</Link>
          <span className={'dm-thread-sub' + (typing ? ' dm-typing-on' : '')}>{typing ? <>yozmoqda<span className="dm-dots"><i /><i /><i /></span></> : (conv.peer.subject ? `${conv.peer.subject} · @${conv.peer.username}` : '@' + conv.peer.username)}</span>
        </div>
      </header>
      <div className="dm-scroll" ref={scroller} onScroll={onScroll}>
        <div className="dm-msgs">
          {msgs === null && <div className="dm-loading"><span /><span /><span /></div>}
          {loadingOlder && <div className="dm-older" role="status" aria-label="Eski xabarlar yuklanmoqda"><span /><span /><span /></div>}
          {msgs?.length === 0 && (
            <div className="dm-hello">
              <Avatar user={conv.peer} size={64} link={false} />
              <b>{conv.peer.full_name}</b>
              <span>Salom yozing — xabar darhol yetib boradi.</span>
            </div>
          )}
          {items.map((it) => it.day ? <div key={it.key} className="dm-day"><span>{it.day}</span></div> : (
            <div key={it.key} className={'dm-msg ' + (it.m!.sender_id === meId ? 'me' : 'them') + (it.tail ? ' tail' : '') + (it.m!.pending ? ' pending' : '')}>
              <div className="dm-bubble" onClick={it.m!.failed ? () => retry(it.m!) : undefined} title={it.m!.failed ? 'Qayta yuborish uchun bosing' : undefined}>
                <span className="dm-text">{it.m!.text}</span>
                <span className="dm-meta">{hm(it.m!.created_at)}{it.m!.sender_id === meId && <Ticks m={it.m!} />}</span>
              </div>
            </div>
          ))}
          {typing && <div className="dm-msg them tail dm-typing-bubble"><div className="dm-bubble"><span className="dm-dots"><i /><i /><i /></span></div></div>}
        </div>
      </div>
      <form className="dm-composer" onSubmit={(e) => { e.preventDefault(); send() }}>
        <textarea ref={ta} rows={1} value={text} onChange={(e) => onType(e.target.value)} onKeyDown={onKey} placeholder="Xabar yozing…" aria-label="Xabar" maxLength={2000} />
        <button type="submit" className="dm-send" disabled={!text.trim()} aria-label="Yuborish">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" /></svg>
        </button>
      </form>
    </div>
  )
}
