import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { Post, User, Video, VideoKind } from '../types'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { errMsg, fmtCount } from '../utils'
import { Avatar } from '../components/Avatar'
import { Empty } from '../components/Empty'
import { IconComment, IconPin, IconVideo } from '../components/Icons'
import { PostCard } from '../components/PostCard'
import { Poster } from '../components/Poster'
import { ProfileEditor } from '../components/ProfileEditor'
import { UploadSheet } from '../components/UploadSheet'
import { Segmented } from '../components/Segmented'
import { VideoCard } from '../components/VideoCard'
import { FeedSkeleton } from './Feed'
import { MessageButton } from '../chat/ui'

type Tab = 'posts' | 'shorts' | 'videos'
const TABS = [['posts', 'Fikrlar'], ['shorts', 'Shorts'], ['videos', 'Videolar']] as const

/** /profil -> my own profile (the menu's links /profil?tahrir=1 and /profil?parol=1 keep their query on the way) */
export function Profile() {
  const { username } = useParams()
  const { user: me, ready } = useAuth()
  const { search } = useLocation()
  if (!username) {
    if (!ready) return null
    return me ? <Navigate to={`/profil/${me.username}${search}`} replace /> : <Navigate to="/kirish" replace />
  }
  // a new person is a new page: nothing of the last one is kept
  return <ProfileView key={username} username={username} />
}

function ProfileView({ username }: { username: string }) {
  const { user: me, ready, logout, setUser } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const [u, setU] = useState<User | null>(null)
  const [error, setError] = useState('')
  const [tab, setTab] = useState<Tab>('posts')
  const [posts, setPosts] = useState<Post[] | null>(null)
  const [vids, setVids] = useState<{ kind: VideoKind; items: Video[] } | null>(null)
  const [editing, setEditing] = useState(false)
  const [pwAsk, setPwAsk] = useState(0)
  const [upl, setUpl] = useState(false)
  const [rev, setRev] = useState(0)
  const isMe = me?.username === username

  // the menu's links: ?tahrir=1 opens the edit page, ?parol=1 opens it at the Parol block; the query is cleared once it was read
  const link = params.has('tahrir') ? 'tahrir' : params.has('parol') ? 'parol' : ''
  const [seenLink, setSeenLink] = useState('')
  if (ready && link !== seenLink) {
    setSeenLink(link)
    if (link && isMe) { setEditing(true); setPwAsk(link === 'parol' ? (n) => n + 1 : 0) }
  }
  useEffect(() => { if (link && ready) setParams({}, { replace: true }) }, [link, ready, setParams])

  const openEdit = (pw: boolean) => { setEditing(true); setPwAsk(pw ? (n) => n + 1 : 0) }

  useEffect(() => {
    let live = true
    api.user(username).then((x) => live && setU(x)).catch((e) => live && setError(errMsg(e)))
    return () => { live = false }
  }, [username, me?.username])

  useEffect(() => {
    if (tab !== 'posts') return
    let live = true
    api.userPosts(username).then((p) => live && setPosts(p.items)).catch(() => live && setPosts([]))
    return () => { live = false }
  }, [username, tab])

  const kind: VideoKind = tab === 'shorts' ? 'short' : 'long'
  useEffect(() => {
    if (tab === 'posts') return
    let live = true
    api.userVideos(username, kind).then((p) => live && setVids({ kind, items: p.items })).catch(() => live && setVids({ kind, items: [] }))
    return () => { live = false }
  }, [username, tab, kind, rev])

  if (error) return <div className="page narrow"><Empty title="Profil topilmadi">{error}</Empty></div>
  if (!u) return <div className="page narrow"><div className="skeleton profile-skel" /></div>

  if (editing && isMe) {
    return <ProfileEditor u={u} pwAsk={pwAsk} onClose={() => setEditing(false)} onSaved={(x) => { setU(x); setUser(x); setEditing(false) }} />
  }

  const follow = async () => {
    if (!me) { nav('/kirish'); return }
    try { const r = await api.follow(u.username, !u.is_following); setU({ ...u, is_following: r.following, followers_count: r.followers_count }) } catch (e) { toast(errMsg(e)) }
  }
  const color = u.avatar_color || '#3e63dd'
  const shownVids = vids && vids.kind === kind ? vids.items : null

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
                  <button className="btn btn-sm" onClick={() => setUpl(true)}>Video yuklash</button>
                  <button className="btn btn-secondary btn-sm" onClick={() => openEdit(false)}>Tahrirlash</button>
                  <button className="btn btn-secondary btn-sm" onClick={() => openEdit(true)}>Parol</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => { logout(); nav('/') }}>Chiqish</button>
                </>
              ) : <><button className={'btn btn-sm' + (u.is_following ? ' btn-secondary' : '')} onClick={follow}>{u.is_following ? 'Obunadasiz' : "Obuna bo'lish"}</button><MessageButton username={u.username} /></>}
            </div>
          </div>
          <h1 className="profile-name">{u.full_name}</h1>
          <div className="profile-handle">@{u.username} · {u.role === 'teacher' ? "O'qituvchi" : u.role === 'admin' ? 'Admin' : "O'quvchi"}</div>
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

      {isMe && me?.has_password === false && (
        <div className="card pw-reminder" role="status"><b>Parol o'rnatilmagan</b><button className="btn btn-sm" onClick={() => openEdit(true)}>Parol o'rnatish</button></div>
      )}

      <div className="profile-tabs"><Segmented items={TABS} value={tab} onPick={setTab} label="Profil bo'limlari" className="grow" /></div>

      {tab === 'posts' ? (
        posts === null ? <FeedSkeleton /> : posts.length === 0 ? <Empty icon={<IconComment />} title="Hali fikr yo'q">{isMe && <Link to="/" className="text-link">Birinchi fikringizni ulashing</Link>}</Empty>
          : <div className="list feed-list">{posts.map((p) => <PostCard key={p.id} post={p} onDelete={(id) => setPosts((l) => l?.filter((x) => x.id !== id) ?? null)} />)}</div>
      ) : shownVids === null ? <div className="shorts-grid">{[0, 1, 2].map((i) => <div key={i} className="skeleton" style={{ aspectRatio: tab === 'shorts' ? '9/16' : '16/9' }} />)}</div>
        : shownVids.length === 0 ? <Empty icon={<IconVideo />} title="Hali video yo'q">{isMe && <button className="btn btn-sm" onClick={() => setUpl(true)}>Birinchi videongizni yuklang</button>}</Empty>
        : tab === 'shorts'
          ? <div className="shorts-grid">{shownVids.map((v) => <Link key={v.id} to={`/shorts#${v.id}`} className="short-thumb"><Poster v={v} showDuration={false} /><span className="short-thumb-cap">{v.title}</span><span className="short-thumb-views">▶ {fmtCount(v.views)}</span></Link>)}</div>
          : <div className="vgrid two">{shownVids.map((v) => <VideoCard key={v.id} v={v} />)}</div>}
      {isMe && <UploadSheet open={upl} onClose={() => setUpl(false)} onDone={(k) => { setUpl(false); setTab(k === 'short' ? 'shorts' : 'videos'); setVids(null); setRev((n) => n + 1) }} />}
    </div>
  )
}
