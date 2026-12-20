import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import type { Post, User, Video } from '../types'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { errMsg, fmtCount, SUBJECTS } from '../utils'
import { Avatar } from '../components/Avatar'
import { Empty } from '../components/Empty'
import { IconComment, IconPin, IconVideo } from '../components/Icons'
import { PostCard } from '../components/PostCard'
import { Poster } from '../components/Poster'
import { Segmented } from '../components/Segmented'
import { VideoCard } from '../components/VideoCard'
import { FeedSkeleton } from './Feed'

type Tab = 'posts' | 'shorts' | 'videos'
const TABS = [['posts', 'Fikrlar'], ['shorts', 'Shorts'], ['videos', 'Videolar']] as const

function EditForm({ u, onDone }: { u: User; onDone: (u?: User) => void }) {
  const toast = useToast()
  const [f, setF] = useState({ full_name: u.full_name, subject: u.subject, grades: u.grades, region: u.region, bio: u.bio })
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try { onDone(await api.updateMe(f)); toast('Profil saqlandi') } catch (err) { toast(errMsg(err)) } finally { setBusy(false) }
  }
  return (
    <form className="card form edit-form" onSubmit={submit}>
      <label className="field">To'liq ism<input value={f.full_name} onChange={set('full_name')} required /></label>
      <div className="row2">
        <label className="field">Fan<select value={f.subject} onChange={set('subject')}><option value="">—</option>{[...new Set([...SUBJECTS, f.subject].filter(Boolean))].map((s) => <option key={s}>{s}</option>)}</select></label>
        <label className="field">Sinflar<input value={f.grades} onChange={set('grades')} /></label>
      </div>
      <label className="field">Hudud<input value={f.region} onChange={set('region')} /></label>
      <label className="field">O'zim haqimda<textarea value={f.bio} onChange={set('bio')} rows={3} maxLength={500} /></label>
      <div className="row-end"><button type="button" className="btn btn-ghost" onClick={() => onDone()}>Bekor qilish</button><button className="btn" disabled={busy}>Saqlash</button></div>
    </form>
  )
}

export function Profile() {
  const { username } = useParams()
  const { user: me, ready, logout, setUser } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [u, setU] = useState<User | null>(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<Tab>('posts')
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [vids, setVids] = useState<Video[] | null>(null)
  const [editing, setEditing] = useState(false)

  useEffect(() => {
    if (!username) return
    let live = true
    setU(null); setError(''); setEditing(false)
    api.user(username).then((x) => live && setU(x)).catch((e) => live && setError(errMsg(e)))
    return () => { live = false }
  }, [username, me?.username])

  useEffect(() => {
    if (!username) return
    let live = true
    if (tab === 'posts') { setPosts(null); api.userPosts(username).then((p) => live && setPosts(p.items)).catch(() => live && setPosts([])) }
    else { setVids(null); api.userVideos(username, tab === 'shorts' ? 'short' : 'long').then((p) => live && setVids(p.items)).catch(() => live && setVids([])) }
    return () => { live = false }
  }, [username, tab])

  if (!username) {
    if (!ready) return null
    return me ? <Navigate to={`/profil/${me.username}`} replace /> : <Navigate to="/kirish" replace />
  }
  if (error) return <div className="page narrow"><Empty title="Profil topilmadi">{error}</Empty></div>
  if (!u) return <div className="page narrow"><div className="skeleton profile-skel" /></div>

  const isMe = me?.username === u.username
  const follow = async () => {
    if (!me) { nav('/kirish'); return }
    try { const r = await api.follow(u.username, !u.is_following); setU({ ...u, is_following: r.following, followers_count: r.followers_count }) } catch (e) { toast(errMsg(e)) }
  }
  const color = u.avatar_color || '#3e63dd'

  return (
    <div className="page narrow">
      <div className="card profile">
        <div className="profile-cover" style={{ background: `linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 35%, #1b1b1b))` }} />
        <div className="profile-body">
          <div className="profile-top">
            <div className="profile-avatar"><Avatar user={u} size={80} link={false} /></div>
            <div className="profile-buttons">
              {isMe ? (
                <>
                  <button className="btn btn-secondary btn-sm" onClick={() => setEditing(!editing)}>{editing ? 'Yopish' : 'Tahrirlash'}</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => { logout(); nav('/') }}>Chiqish</button>
                </>
              ) : <button className={'btn btn-sm' + (u.is_following ? ' btn-secondary' : '')} onClick={follow}>{u.is_following ? 'Obunadasiz' : "Obuna bo'lish"}</button>}
            </div>
          </div>
          <h1 className="profile-name">{u.full_name}</h1>
          <div className="profile-handle">@{u.username} · {u.role === 'teacher' ? "O'qituvchi" : "O'quvchi"}</div>
          {u.bio && <p className="profile-bio">{u.bio}</p>}
          <div className="profile-facts">
            {u.subject && <span className="chip tag-pill">{u.subject}</span>}
            {u.grades && <span className="chip tag-pill">{u.grades}</span>}
            {u.region && <span className="chip tag-pill"><IconPin width={12} height={12} /> {u.region}</span>}
          </div>
          <div className="profile-stats">
            <span><b>{fmtCount(u.followers_count)}</b>obunachi</span>
            <span><b>{fmtCount(u.following_count)}</b>obuna</span>
            <span><b>{u.posts_count}</b>fikr</span>
            <span><b>{u.videos_count}</b>video</span>
          </div>
        </div>
      </div>

      {editing && <EditForm u={u} onDone={(x) => { setEditing(false); if (x) { setU(x); setUser(x) } }} />}

      <div className="profile-tabs"><Segmented items={TABS} value={tab} onChange={setTab} label="Profil bo'limlari" className="grow" /></div>

      {tab === 'posts' ? (
        posts === null ? <FeedSkeleton /> : posts.length === 0 ? <Empty icon={<IconComment />} title="Hali fikr yo'q">{isMe && <Link to="/" className="text-link">Birinchi fikringizni ulashing</Link>}</Empty>
          : <div className="list feed-list">{posts.map((p) => <PostCard key={p.id} post={p} onDelete={(id) => setPosts((l) => l?.filter((x) => x.id !== id) ?? null)} />)}</div>
      ) : vids === null ? <div className="shorts-grid">{[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ aspectRatio: tab === 'shorts' ? '9/16' : '16/9' }} />)}</div>
        : vids.length === 0 ? <Empty icon={<IconVideo />} title="Hali video yo'q" />
        : tab === 'shorts'
          ? <div className="shorts-grid">{vids.map((v) => <Link key={v.id} to={`/shorts#${v.id}`} className="short-thumb"><Poster v={v} showDuration={false} /><span className="short-thumb-cap">{v.title}</span><span className="short-thumb-views">▶ {fmtCount(v.views)}</span></Link>)}</div>
          : <div className="vgrid two">{vids.map((v) => <VideoCard key={v.id} v={v} />)}</div>}
    </div>
  )
}
