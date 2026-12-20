import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Post } from '../types'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { errMsg, fmtCount, timeAgo } from '../utils'
import { Avatar } from './Avatar'
import { Comments } from './Comments'
import { IconComment, IconHeart, IconShare, IconTrash } from './Icons'

/** Matndagi #teglarni bosiladigan havolaga aylantiradi. */
function RichText({ text }: { text: string }) {
  const parts = text.split(/(#[\p{L}\p{N}_ʻ’']+)/u)
  return <p className="post-text">{parts.map((p, i) => (i % 2 ? <Link key={i} to={`/?tag=${encodeURIComponent(p.slice(1).toLowerCase())}`} className="tag">{p}</Link> : p))}</p>
}

export function PostCard({ post, onDelete }: { post: Post; onDelete?: (id: string) => void }) {
  const { user } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [p, setP] = useState(post)
  const [open, setOpen] = useState(false)

  const like = async () => {
    if (!user) { nav('/kirish'); return }
    const on = !p.liked
    setP({ ...p, liked: on, like_count: p.like_count + (on ? 1 : -1) })
    try { const r = await api.likePost(p.id, on); setP((x) => ({ ...x, ...r })) }
    catch (e) { setP(p); toast(errMsg(e)) }
  }
  const share = () => {
    const url = `${location.origin}/?post=${p.id}`
    navigator.clipboard?.writeText(`${p.author.full_name}: ${p.text}\n${url}`).then(() => toast('Nusxalandi'), () => toast("Nusxalab bo'lmadi"))
  }
  const del = async () => {
    if (!window.confirm("Postni o'chirasizmi?")) return
    try { await api.deletePost(p.id); onDelete?.(p.id); toast("O'chirildi") } catch (e) { toast(errMsg(e)) }
  }

  return (
    <article className="card post">
      <Avatar user={p.author} size={44} />
      <div className="post-main">
        <div className="post-head">
          <Link to={`/profil/${p.author.username}`} className="name">{p.author.full_name}</Link>
          <span className="muted small">@{p.author.username} · {timeAgo(p.created_at)}</span>
          {p.subject && <span className="chip chip-sm">{p.subject}</span>}
        </div>
        <RichText text={p.text} />
        <div className="actions">
          <button className={'action' + (p.liked ? ' liked' : '')} onClick={like} aria-pressed={p.liked} aria-label="Yoqdi"><IconHeart filled={p.liked} /> {fmtCount(p.like_count)}</button>
          <button className={'action' + (open ? ' active' : '')} onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Izohlar"><IconComment /> {p.comment_count}</button>
          <button className="action" onClick={share} aria-label="Ulashish"><IconShare /></button>
          {user?.username === p.author.username && <button className="action" onClick={del} aria-label="O'chirish"><IconTrash /></button>}
        </div>
        {open && <Comments target={p.id} kind="post" onCount={(d) => setP((x) => ({ ...x, comment_count: x.comment_count + d }))} />}
      </div>
    </article>
  )
}
