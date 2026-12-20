import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Video } from '../types'
import { api, mediaUrl } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { errMsg, fmtCount, SUBJECTS } from '../utils'
import { Avatar } from '../components/Avatar'
import { Comments } from '../components/Comments'
import { IconClose, IconComment, IconHeart, IconShare } from '../components/Icons'

function ShortItem({ v: initial, onComments }: { v: Video; onComments: (v: Video, set: (fn: (v: Video) => Video) => void) => void }) {
  const { user } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [v, setV] = useState(initial)
  const ref = useRef<HTMLDivElement>(null)
  const vid = useRef<HTMLVideoElement>(null)

  // Ekranda ko'ringanda videoni ijro etish
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      const video = vid.current
      if (!video) return
      if (e.isIntersecting) video.play().catch(() => {}); else video.pause()
    }, { threshold: 0.6 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  const like = async () => {
    if (!user) { nav('/kirish'); return }
    const on = !v.liked
    setV({ ...v, liked: on, like_count: v.like_count + (on ? 1 : -1) })
    try { const r = await api.likeVideo(v.id, on); setV((x) => ({ ...x, ...r })) } catch (e) { setV(v); toast(errMsg(e)) }
  }
  const share = () => navigator.clipboard?.writeText(`${v.title} — ${location.origin}/shorts#${v.id}`).then(() => toast('Havola nusxalandi'), () => toast("Nusxalab bo'lmadi"))
  const shortDesc = v.description.length <= 32

  return (
    <section className="short" ref={ref} id={v.id}>
      <div className="short-stage" style={{ background: v.poster_url ? `center/cover url("${mediaUrl(v.poster_url)}")` : v.poster_gradient }}>
        {v.video_url
          ? <video ref={vid} src={mediaUrl(v.video_url)} loop muted playsInline className="short-video" />
          : shortDesc && v.description && <div className="short-big">{v.description}</div>}
        <div className="short-info">
          <div className="short-author">
            <Avatar user={v.author} size={36} />
            <Link to={`/profil/${v.author.username}`} className="name">{v.author.full_name}</Link>
          </div>
          <p className="short-caption">{v.title}</p>
          {!shortDesc && <p className="short-desc">{v.description}</p>}
          <div className="short-tags">
            {v.subject && <span className="chip chip-dark">{v.subject}</span>}
            {v.grade && <span className="chip chip-dark">{v.grade}</span>}
            {v.tags.slice(0, 3).map((t) => <span key={t} className="muted-light">#{t}</span>)}
          </div>
        </div>
        <div className="short-actions">
          <button onClick={like} className={v.liked ? 'liked' : ''} aria-pressed={v.liked} aria-label="Yoqdi"><IconHeart filled={v.liked} width={28} height={28} /><span>{fmtCount(v.like_count)}</span></button>
          <button onClick={() => onComments(v, setV)} aria-label="Izohlar"><IconComment width={28} height={28} /><span>{v.comment_count}</span></button>
          <button onClick={share} aria-label="Ulashish"><IconShare width={28} height={28} /><span>Ulashish</span></button>
        </div>
      </div>
    </section>
  )
}

export function Shorts() {
  const [subject, setSubject] = useState('')
  const [list, setList] = useState<Video[] | null>(null)
  const [error, setError] = useState('')
  const [sheet, setSheet] = useState<{ v: Video; set: (fn: (v: Video) => Video) => void } | null>(null)

  useEffect(() => {
    let live = true
    setList(null); setError('')
    api.videos({ kind: 'short', subject: subject || undefined }).then((p) => live && setList(p.items)).catch((e) => live && setError(errMsg(e)))
    return () => { live = false }
  }, [subject])

  // /shorts#<id> bilan kelinganda o'sha videoga o'tish
  useEffect(() => {
    if (list && location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()
  }, [list])

  return (
    <div className="shorts-page">
      <div className="shorts-chips chips">
        {['', ...SUBJECTS.slice(0, 5)].map((s) => <button key={s || 'all'} className={'chip chip-dark' + (subject === s ? ' on' : '')} onClick={() => setSubject(s)}>{s || 'Hammasi'}</button>)}
      </div>
      <div className="shorts-feed">
        {error ? <div className="short-empty">{error}</div>
          : list === null ? <div className="short-empty">Yuklanmoqda…</div>
          : list.length === 0 ? <div className="short-empty">Bu fan bo'yicha shorts hali yo'q</div>
          : list.map((v) => <ShortItem key={v.id} v={v} onComments={(vv, set) => setSheet({ v: vv, set })} />)}
      </div>
      {sheet && (
        <div className="sheet-backdrop" onClick={() => setSheet(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Izohlar">
            <div className="sheet-head"><b>Izohlar</b><button className="icon-btn" onClick={() => setSheet(null)} aria-label="Yopish"><IconClose /></button></div>
            <Comments target={sheet.v.id} kind="video" onCount={(d) => sheet.set((x) => ({ ...x, comment_count: x.comment_count + d }))} />
          </div>
        </div>
      )}
    </div>
  )
}
