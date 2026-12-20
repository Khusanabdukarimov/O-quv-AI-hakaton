import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import type { Video } from '../types'
import { api, mediaUrl } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { errMsg, fmtCount, fmtDuration, timeAgo } from '../utils'
import { Avatar } from '../components/Avatar'
import { Comments } from '../components/Comments'
import { Empty } from '../components/Empty'
import { PricePill } from '../components/PricePill'
import { IconBack, IconHeart, IconShare } from '../components/Icons'
import { Poster } from '../components/Poster'
import { VideoCard } from '../components/VideoCard'
import { Checkout } from '../pay/Checkout'
import { canWatch } from '../pay/payApi'
import { fmtPrice } from '../components/price'

export function VideoPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [v, setV] = useState<Video | null>(null)
  const [error, setError] = useState('')
  const [related, setRelated] = useState<Video[]>([])
  const [chapter, setChapter] = useState(0)
  const [following, setFollowing] = useState<boolean | null>(null)
  const player = useRef<HTMLVideoElement>(null)
  const [buyOpen, setBuyOpen] = useState(false)
  const [sp, setSp] = useSearchParams()

  useEffect(() => {
    let live = true
    setV(null); setError(''); setChapter(0); setFollowing(null)
    window.scrollTo(0, 0)
    api.video(id).then((x) => {
      if (!live) return
      setV(x)
      api.user(x.author.username).then((u) => live && setFollowing(u.is_following)).catch(() => {})
    }).catch((e) => live && setError(errMsg(e)))
    api.videos({ kind: 'long' }).then((p) => live && setRelated(p.items.filter((x) => x.id !== id).slice(0, 6))).catch(() => {})
    return () => { live = false }
  }, [id])

  // ?sotib=1 — kartochkadagi "Sotib olish" tugmasidan kelganda oynani ochadi
  useEffect(() => {
    if (sp.get('sotib') === '1' && v && v.id === id) { setBuyOpen(true); sp.delete('sotib'); setSp(sp, { replace: true }) }
  }, [sp, v, id, setSp])

  if (error) return <div className="page wide"><Empty title="Video topilmadi">{error} <Link to="/videolar" className="text-link">Videolarga qaytish</Link></Empty></div>
  if (!v) return <div className="page wide"><div className="skeleton player-skel" /></div>

  const like = async () => {
    if (!user) { nav('/kirish'); return }
    const on = !v.liked
    setV({ ...v, liked: on, like_count: v.like_count + (on ? 1 : -1) })
    try { const r = await api.likeVideo(v.id, on); setV((x) => x && { ...x, ...r }) } catch (e) { setV(v); toast(errMsg(e)) }
  }
  const follow = async () => {
    if (!user) { nav('/kirish'); return }
    try { const r = await api.follow(v.author.username, !following); setFollowing(r.following); toast(r.following ? "Obuna bo'ldingiz" : 'Obuna bekor qilindi') } catch (e) { toast(errMsg(e)) }
  }
  const watchable = canWatch(v, user)
  const paid = (v.price_uzs ?? 0) > 0
  const buy = () => setBuyOpen(true)
  const onPaid = () => {
    setV((x) => x && { ...x, purchased: true, can_watch: true, locked: false })
    api.video(v.id).then((x) => setV({ ...x, purchased: true, can_watch: true, locked: false })).catch(() => {})
  }
  const seek = (i: number) => {
    if (!watchable) { buy(); return }
    setChapter(i)
    if (player.current) { player.current.currentTime = v.chapters[i].start; player.current.play().catch(() => {}) }
  }
  const ch = v.chapters[chapter]

  return (
    <div className="page wide video-page">
      <button className="link-btn back" onClick={() => nav(-1)}><IconBack width={16} height={16} /> Orqaga</button>
      <div className="video-layout">
        <div className="video-main">
          {!watchable
            ? <div className="player player-locked"><Poster v={v} big showDuration={false} />
                <div className="lock-veil">
                  <span className="lock-icon"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg></span>
                  <p>Bu pullik dars. To'liq ko'rish uchun sotib oling.</p>
                  <button className="btn btn-accent buy-cta" onClick={buy} data-testid="buy-cta">Sotib olish · {fmtPrice(v.price_uzs)}</button>
                </div>
              </div>
            : v.video_url
            ? <video ref={player} className="player" src={mediaUrl(v.video_url)} poster={v.poster_url ? mediaUrl(v.poster_url) : undefined} controls playsInline />
            : <div className="player"><Poster v={v} big showDuration={false} /><span className="player-note">Namunaviy video · fayl yuklanmagan</span></div>}
          <h1 className="video-title">{v.title}{v.kind === 'long' && (paid && watchable && v.purchased
            ? <span className="price-pill video-price bought-pill" data-testid="bought">Sotib olingan</span>
            : <PricePill price={v.price_uzs} className="video-price" />)}
            {!watchable && <button className="btn btn-sm btn-accent buy-inline" onClick={buy}>Sotib olish</button>}</h1>
          <div className="video-bar">
            <div className="video-author">
              <Avatar user={v.author} size={40} />
              <div>
                <Link to={`/profil/${v.author.username}`} className="name">{v.author.full_name}</Link>
                <div className="muted small">{v.author.subject}</div>
              </div>
              {user?.username !== v.author.username && following !== null && (
                <button className={'btn btn-sm' + (following ? ' btn-secondary' : '')} onClick={follow}>{following ? 'Obunadasiz' : "Obuna bo'lish"}</button>
              )}
            </div>
            <div className="video-actions">
              <button className={'pill' + (v.liked ? ' liked' : '')} onClick={like} aria-pressed={v.liked}><IconHeart filled={v.liked} /> {fmtCount(v.like_count)}</button>
              <button className="pill" onClick={() => navigator.clipboard?.writeText(location.href).then(() => toast('Havola nusxalandi'))}><IconShare /> Ulashish</button>
            </div>
          </div>
          <div className="card desc">
            <div className="desc-meta num">{fmtCount(v.views)} ko'rish · {timeAgo(v.created_at)}{v.grade && ` · ${v.grade}`}</div>
            <p>{v.description}</p>
            {v.tags.length > 0 && <div className="desc-tags small">{v.tags.map((t) => '#' + t.replace(/\s+/g, '')).join('  ')}</div>}
          </div>

          {v.chapters.length > 0 && (
            <section className="section">
              <h2 className="section-title">Bo'limlar</h2>
              <div className="card chapters">
                <ol>
                  {v.chapters.map((c, i) => (
                    <li key={i}><button className={'chapter' + (i === chapter ? ' on' : '')} onClick={() => seek(i)} aria-current={i === chapter}><span className="ts">{fmtDuration(c.start)}</span> {c.title}</button></li>
                  ))}
                </ol>
                {ch && ch.points.length > 0 && (
                  <div className="keypoints">
                    <h3>Asosiy fikrlar · {ch.title}</h3>
                    <ul>{ch.points.map((p, i) => <li key={i}>{p}</li>)}</ul>
                  </div>
                )}
              </div>
            </section>
          )}

          <section className="section">
            <h2 className="section-title">Izohlar <span className="muted num">{v.comment_count}</span></h2>
            <Comments target={v.id} kind="video" onCount={(d) => setV((x) => x && { ...x, comment_count: x.comment_count + d })} />
          </section>
        </div>
        <Checkout v={v} open={buyOpen} onClose={() => setBuyOpen(false)} onPaid={onPaid} />
        <aside className="video-side">
          <h2 className="section-title" style={{ marginBottom: 0 }}>Keyingi videolar</h2>
          {related.map((r) => <VideoCard key={r.id} v={r} compact />)}
        </aside>
      </div>
    </div>
  )
}
