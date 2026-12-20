import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import type { Post } from '../types'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { errMsg, SUBJECTS } from '../utils'
import { Avatar } from '../components/Avatar'
import { PostCard } from '../components/PostCard'

const MAX = 1000

export function Feed() {
  const { user } = useAuth()
  const toast = useToast()
  const [sp, setSp] = useSearchParams()
  const tag = sp.get('tag') ?? ''
  const [subject, setSubject] = useState('')
  const [feed, setFeed] = useState<'all' | 'following'>('all')
  const [posts, setPosts] = useState<Post[] | null>(null)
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
      setPosts((l) => [p, ...(l ?? [])])
      setText('')
      toast('Fikringiz ulashildi')
    } catch (err) { toast(errMsg(err)) } finally { setBusy(false) }
  }

  const left = MAX - text.length

  return (
    <div className="page narrow">
      <h1 className="page-title">Fikrlar</h1>
      <p className="muted page-sub">O'qituvchilar tajriba, metod va savollarini ulashadigan joy.</p>

      {user ? (
        <form className="card composer" onSubmit={submit}>
          <Avatar user={user} size={44} link={false} />
          <div className="composer-main">
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Darsingizda nima yangilik? Metod, savol yoki tajriba ulashing… (#teg qo'shing)" rows={3} aria-label="Fikr matni" />
            <div className="composer-bar">
              <select value={postSubject} onChange={(e) => setPostSubject(e.target.value)} aria-label="Fan">
                <option value="">Fan (ixtiyoriy)</option>
                {SUBJECTS.map((s) => <option key={s}>{s}</option>)}
              </select>
              <span className={'counter' + (left < 0 ? ' over' : '')}>{left}</span>
              <button className="btn" disabled={busy || !text.trim() || left < 0}>Ulashish</button>
            </div>
          </div>
        </form>
      ) : (
        <div className="card cta"><span>Fikr ulashish, izoh va like uchun tizimga kiring.</span><Link to="/kirish" className="btn btn-sm">Kirish</Link></div>
      )}

      <div className="tabs" role="tablist">
        <button role="tab" aria-selected={feed === 'all'} className={'tab' + (feed === 'all' ? ' on' : '')} onClick={() => setFeed('all')}>Hammasi</button>
        <button role="tab" aria-selected={feed === 'following'} className={'tab' + (feed === 'following' ? ' on' : '')} onClick={() => (user ? setFeed('following') : toast('Avval tizimga kiring'))}>Obunalar</button>
      </div>
      <div className="chips" role="group" aria-label="Fan bo'yicha filtr">
        {['', ...SUBJECTS].map((s) => <button key={s || 'all'} className={'chip' + (subject === s ? ' on' : '')} onClick={() => setSubject(s)}>{s || 'Barcha fanlar'}</button>)}
      </div>
      {tag && <div className="filter-note">Teg: <b>#{tag}</b> <button className="link-btn" onClick={() => { sp.delete('tag'); setSp(sp) }}>tozalash</button></div>}

      {error ? <div className="card empty">{error}</div>
        : posts === null ? <Skeleton />
        : posts.length === 0 ? <div className="card empty">Hozircha fikr yo'q.{feed === 'following' && " Ko'proq o'qituvchilarga obuna bo'ling."}</div>
        : <div className="list">{posts.map((p) => <PostCard key={p.id} post={p} onDelete={(id) => setPosts((l) => l?.filter((x) => x.id !== id) ?? null)} />)}</div>}
    </div>
  )
}

export const Skeleton = () => <div className="list">{[0, 1, 2].map((i) => <div key={i} className="card skeleton" />)}</div>
