import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Post } from '../types'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { errMsg, fmtCount, timeAgo } from '../utils'
import { Avatar } from './Avatar'
import { Comments } from './Comments'
import { IconComment, IconHeart, IconLink, IconShare, IconTrash } from './Icons'
import { Menu } from './Menu'

/** Matndagi #teglarni bosiladigan havolaga aylantiradi. */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(#[\p{L}\p{N}_ʻ’']+)/u)
  return <p className="post-text">{parts.map((p, i) => (i % 2 ? <Link key={i} to={`/?tag=${encodeURIComponent(p.slice(1).toLowerCase())}`} className="tag">{p}</Link> : p))}</p>
}

export function PostCard({ post, onDelete, isNew }: { post: Post; onDelete?: (id: string) => void; isNew?: boolean }) {
  const { user } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [p, setP] = useState(post)
  const [open, setOpen] = useState(false)
  const [loaded, setLoaded] = useState(false)

  const like = async () => {
    if (!user) { nav('/kirish'); return }
    const on = !p.liked
    setP({ ...p, liked: on, like_count: p.like_count + (on ? 1 : -1) })
    try { const r = await api.likePost(p.id, on); setP((x) => ({ ...x, ...r })) }
    catch (e) { setP(p); toast(errMsg(e)) }
  }
  const url = `${location.origin}/?post=${p.id}`
  const copy = (s: string, ok: string) => navigator.clipboard?.writeText(s).then(() => toast(ok), () => toast("Nusxalab bo'lmadi"))
  const share = () => copy(`${p.author.full_name}: ${p.text}\n${url}`, 'Matn va havola nusxalandi')
  const del = async () => {
    try { await api.deletePost(p.id); onDelete?.(p.id); toast("Fikr o'chirildi") } catch (e) { toast(errMsg(e)) }
  }
  const toggle = () => { setOpen(!open); setLoaded(true) }
  const mine = user?.username === p.author.username

  return (
    <article className={'post' + (isNew ? ' is-new' : '')}>
      <Avatar user={p.author} size={40} />
      <div className="post-main">
        <div className="post-head">
          <Link to={`/profil/${p.author.username}`} className="name">{p.author.full_name}</Link>
          <span className="muted">@{p.author.username} · {timeAgo(p.created_at)}</span>
          <Menu items={[
            { label: 'Havolani nusxalash', icon: <IconLink width={16} height={16} />, onSelect: () => copy(url, 'Havola nusxalandi') },
            ...(mine ? [{ label: "O'chirish", icon: <IconTrash width={16} height={16} />, danger: true, confirm: "Tasdiqlang: o'chirish", onSelect: del }] : []),
          ]} />
        </div>
        {p.subject && <span className="post-subject">{p.subject}</span>}
        <RichText text={p.text} />
        <div className="actions">
          <button className={'action like' + (p.liked ? ' liked' : '')} onClick={like} aria-pressed={p.liked} aria-label="Yoqdi"><IconHeart filled={p.liked} /> {fmtCount(p.like_count)}</button>
          <button className={'action' + (open ? ' active' : '')} onClick={toggle} aria-expanded={open} aria-label="Izohlar"><IconComment /> {p.comment_count}</button>
          <button className="action" onClick={share} aria-label="Ulashish"><IconShare /></button>
        </div>
        <div className="collapse" data-open={open}>
          <div>{loaded && <Comments target={p.id} kind="post" onCount={(d) => setP((x) => ({ ...x, comment_count: x.comment_count + d }))} />}</div>
        </div>
      </div>
    </article>
  )
}
