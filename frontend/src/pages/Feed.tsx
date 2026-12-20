import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { Post, User } from '../types'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { errMsg, fmtCount, SUBJECTS } from '../utils'
import { Avatar } from '../components/Avatar'
import { Empty } from '../components/Empty'
import { IconComment, IconPanel } from '../components/Icons'
import { PostCard } from '../components/PostCard'
import { Segmented } from '../components/Segmented'
import { MessageButton } from '../chat/ui'

const MAX = 1000
const FEEDS = [['all', 'Hammasi'], ['following', 'Obunalar']] as const

export function Feed() {
  const { user } = useAuth()
  const toast = useToast()
  const [sp, setSp] = useSearchParams()
  const tag = sp.get('tag') ?? ''
  const [subject, setSubject] = useState('')
  const [feed, setFeed] = useState<'all' | 'following'>('all')
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [fresh, setFresh] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [text, setText] = useState('')
  const [postSubject, setPostSubject] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    setPosts(null); setError('')
    api.posts({ feed: user ? feed : 'all', subject: subject || undefined, tag: tag || undefined })
      .then((p) => live && setPosts(p.items))
      .catch((e) => live && setError(errMsg(e)))
    return () => { live = false }
  }, [feed, subject, tag, user])

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const p = await api.createPost(text, postSubject || undefined)
      setFresh(p.id)
      setPosts((l) => [p, ...(l ?? [])])
      setText('')
      toast('Fikringiz ulashildi')
    } catch (err) { toast(errMsg(err)) } finally { setBusy(false) }
  }

  const [railOpen, setRailOpen] = useState(() => localStorage.getItem('oquv.rail') !== 'closed')
  const toggleRail = () => setRailOpen((o) => { localStorage.setItem('oquv.rail', o ? 'closed' : 'open'); return !o })
  const left = MAX - text.length
  const pickFeed = (f: 'all' | 'following') => (f === 'following' && !user ? toast('Avval tizimga kiring') : setFeed(f))

  return (
    <div className="page with-rail" data-rail={railOpen ? 'open' : 'closed'}>
      <div className="page-col">
        <div className="page-head">
          <h1 className="page-title">Fikrlar</h1>
          <button type="button" className="rail-toggle" onClick={toggleRail} aria-expanded={railOpen} aria-controls="feed-rail" title={railOpen ? 'Tavsiyalarni yopish' : 'Tavsiyalarni ochish'}>
            <IconPanel width={18} height={18} /><span>Tavsiyalar</span>
          </button>
        </div>

        {user ? (
          <form className="card composer" onSubmit={submit}>
            <Avatar user={user} size={40} link={false} />
            <div className="composer-main">
              <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Darsingizda nima yangilik? Metod, savol yoki tajriba ulashing…" rows={2} aria-label="Fikr matni" />
              <div className="composer-bar">
                <select value={postSubject} onChange={(e) => setPostSubject(e.target.value)} aria-label="Fan">
                  <option value="">Fan tanlang</option>
                  {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
                </select>
                <span className={'counter' + (left < 0 ? ' over' : left < 100 ? ' warn' : '')}>{left}</span>
                <button className="btn btn-sm" disabled={busy || !text.trim() || left < 0}>Ulashish</button>
              </div>
            </div>
          </form>
        ) : (
          <div className="card cta"><span>Fikr ulashish, izoh va like uchun tizimga kiring.</span><Link to="/kirish" className="btn btn-sm">Kirish</Link></div>
        )}

        <div className="feed-controls">
          <Segmented items={FEEDS} value={feed} onPick={pickFeed} label="Lenta" />
          <div className="chips" role="group" aria-label="Fan bo'yicha filtr">
            {['', ...SUBJECTS].map((s) => <button key={s || 'all'} className={'chip' + (subject === s ? ' on' : '')} aria-pressed={subject === s} onClick={() => setSubject(s)}>{s || 'Barcha fanlar'}</button>)}
          </div>
          {tag && <div className="filter-note">Teg bo'yicha: <b className="tag">#{tag}</b> <button className="link-btn" onClick={() => { sp.delete('tag'); setSp(sp) }}>tozalash</button></div>}
        </div>

        {error ? <Empty title="Yuklab bo'lmadi">{error}</Empty>
          : posts === null ? <FeedSkeleton />
          : posts.length === 0 ? <Empty icon={<IconComment />} title="Hozircha fikr yo'q">{feed === 'following' ? "Ko'proq o'qituvchilarga obuna bo'ling." : 'Birinchi bo\'lib ulashing.'}</Empty>
          : <div className="list feed-list">{posts.map((p) => <PostCard key={p.id} post={p} isNew={p.id === fresh} onDelete={(id) => setPosts((l) => l?.filter((x) => x.id !== id) ?? null)} />)}</div>}
      </div>
      <Rail onTag={(t) => setSp({ tag: t })} />
    </div>
  )
}

const TAGS = ['metodika', 'kasrlar', 'fizika', 'DTM', 'rolliOyin', 'kitobxonlik']

function Rail({ onTag }: { onTag: (t: string) => void }) {
  const { user } = useAuth()
  const [list, setList] = useState<User[]>([])
  useEffect(() => {
    let live = true
    api.users({ role: 'teacher' }).then((p) => live && setList(p.items.filter((u) => u.username !== user?.username).slice(0, 4))).catch(() => {})
    return () => { live = false }
  }, [user])
  return (
    <aside className="rail" id="feed-rail" aria-label="Tavsiyalar">
      {list.length > 0 && (
        <div className="card rail-card">
          <div className="rail-title">Tanishing</div>
          {list.map((u) => (
            <div key={u.id} className="who">
              <Avatar user={u} size={36} />
              <div className="who-text">
                <Link to={`/profil/${u.username}`} className="name">{u.full_name}</Link>
                <span className="muted">{u.subject} · {fmtCount(u.followers_count)} obunachi</span>
              </div>
              <MessageButton username={u.username} compact />
            </div>
          ))}
        </div>
      )}
      <div className="card rail-card">
        <div className="rail-title">Ommabop teglar</div>
        <div className="rail-tags">{TAGS.map((t) => <button key={t} className="chip tag-pill" onClick={() => onTag(t.toLowerCase())}>#{t}</button>)}</div>
      </div>
    </aside>
  )
}

export const FeedSkeleton = () => (
  <div className="list feed-list">
    {[0, 1, 2].map((i) => (
      <div key={i} className="post" aria-hidden>
        <div className="skeleton" style={{ width: 40, height: 40, borderRadius: '50%', flexShrink: 0 }} />
        <div className="post-main stack" style={{ gap: 10, paddingTop: 4 }}>
          <div className="skeleton sk-line" style={{ width: '40%' }} />
          <div className="skeleton sk-line" style={{ width: '92%' }} />
          <div className="skeleton sk-line" style={{ width: i === 1 ? '60%' : '75%' }} />
        </div>
      </div>
    ))}
  </div>
)
