import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import type { Video } from '../types'
import { api, mediaUrl } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { errMsg, fmtCount, SUBJECTS } from '../utils'
import { Avatar } from '../components/Avatar'
import { Comments } from '../components/Comments'
import { IconClose, IconComment, IconHeart, IconShare } from '../components/Icons'
import './shorts.css'

/* ---------- tavsifni formatlash: "Metodik izoh" qatorlari bittadan, ro'yxatlar belgisi bilan ---------- */
type DescBlock = { k: 'gap' } | { k: 'head'; icon: string; t: string } | { k: 'sub'; t: string } | { k: 'row'; icon: string; label?: string; t: string } | { k: 'p'; t: string }

function parseDesc(text: string): DescBlock[] {
  const out: DescBlock[] = []
  for (const raw of text.split('\n')) {
    const line = raw.trim()
    if (!line) { if (out.length && out[out.length - 1].k !== 'gap') out.push({ k: 'gap' }); continue }
    let m = line.match(/^([^\p{L}\p{N}]*)\s*Metodik izoh\s*:?\s*$/iu)
    if (m) { out.push({ k: 'head', icon: m[1].trim() || '📌', t: 'Metodik izoh' }); continue }
    m = line.match(/^([^\p{L}\p{N}«"'(]+)\s*(\p{L}[^:]{0,28}):\s*(\S.*)$/u) // "🎯 Maqsad: ..."
    if (m) { out.push({ k: 'row', icon: m[1].trim(), label: m[2].trim(), t: m[3].trim() }); continue }
    m = line.match(/^([^\p{L}\p{N}«"'(]+)\s+(\S.*)$/u) // "❕ ..."
    if (m && m[1].trim()) {
      if (/:\s*$/.test(m[2]) && m[2].length < 60) out.push({ k: 'sub', t: `${m[1].trim()} ${m[2].replace(/:\s*$/, '')}` })
      else out.push({ k: 'row', icon: m[1].trim(), t: m[2] })
      continue
    }
    out.push({ k: 'p', t: line })
  }
  while (out.length && out[out.length - 1].k === 'gap') out.pop()
  return out
}

function DescBody({ text }: { text: string }) {
  const blocks = useMemo(() => parseDesc(text), [text])
  return (
    <div className="sd">
      {blocks.map((b, i) => {
        switch (b.k) {
          case 'gap': return <span key={i} className="sd-gap" aria-hidden />
          case 'head': return <div key={i} className="sd-head"><span className="sd-ico" aria-hidden>{b.icon}</span>{b.t}</div>
          case 'sub': return <div key={i} className="sd-sub">{b.t}</div>
          case 'row': return <div key={i} className="sd-row"><span className="sd-ico" aria-hidden>{b.icon === '❕' ? '•' : b.icon}</span><span>{b.label && <b>{b.label}: </b>}{b.t}</span></div>
          default: return <p key={i} className="sd-p">{b.t}</p>
        }
      })}
    </div>
  )
}

/** Yig'ilgan holat uchun bir-ikki qatorli qisqa matn: birinchi xat boshi, qatorlar bitta bo'shliqqa aylanadi */
const snippet = (text: string) => text.trim().split(/\n\s*\n/)[0].replace(/\s*\n\s*/g, ' ')

function ShortItem({ v: initial, onComments }: { v: Video; onComments: (v: Video, set: (fn: (v: Video) => Video) => void) => void }) {
  const { user } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [v, setV] = useState(initial)
  const ref = useRef<HTMLDivElement>(null)
  const vid = useRef<HTMLVideoElement>(null)
  const [open, setOpen] = useState(false)
  const moreBtn = useRef<HTMLButtonElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const lastToggle = useRef<'more' | 'close' | null>(null)

  // Ekranda ko'ringanda videoni ijro etish
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) setOpen(false) // boshqa shortga o'tilganda tavsif yig'iladi
      const video = vid.current
      if (!video) return
      if (e.isIntersecting) video.play().catch(() => {}); else video.pause()
    }, { threshold: 0.6 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  // Klaviatura bilan ochilganda/yopilganda fokus tugmadan tugmaga o'tadi (tugma yashirilib fokus yo'qolmasin)
  useEffect(() => {
    if (open && lastToggle.current === 'more') closeBtn.current?.focus({ preventScroll: true })
    else if (!open && lastToggle.current === 'close') moreBtn.current?.focus({ preventScroll: true })
    lastToggle.current = null
  }, [open])

  const like = async () => {
    if (!user) { nav('/kirish'); return }
    const on = !v.liked
    setV({ ...v, liked: on, like_count: v.like_count + (on ? 1 : -1) })
    try { const r = await api.likeVideo(v.id, on); setV((x) => ({ ...x, ...r })) } catch (e) { setV(v); toast(errMsg(e)) }
  }
  const share = () => navigator.clipboard?.writeText(`${v.title} — ${location.origin}/shorts#${v.id}`).then(() => toast('Havola nusxalandi'), () => toast("Nusxalab bo'lmadi"))
  const shortDesc = v.description.length <= 32
  const chips = [...new Set([v.category, v.subject, v.grade].filter(Boolean) as string[])]
  const tags = v.tags.slice(0, 3)
  const hasMore = !shortDesc || chips.length > 0 || tags.length > 0 // yoyiladigan narsa bor-yo'qligi
  const toggle = (from: 'more' | 'close' | null) => { lastToggle.current = from; setOpen((o) => !o) }
  // Matn maydonini bosish ham ochadi/yopadi (belgilab nusxalayotganda yopilmasin)
  const onTextClick = () => { if (hasMore && !(open && window.getSelection()?.toString())) toggle(null) }
  const detailsId = `sd-${v.id}`

  return (
    <section className="short" ref={ref} id={v.id}>
      <div className={'short-stage' + (open ? ' desc-open' : '')} style={{ background: v.poster_url ? `center/cover url("${mediaUrl(v.poster_url)}")` : v.poster_gradient }}>
        <div className="short-scrim" aria-hidden />
        {v.video_url
          ? <video ref={vid} src={mediaUrl(v.video_url)} loop muted playsInline className="short-video" />
          : shortDesc && v.description && <div className="short-big">{v.description}</div>}
        <div className={'short-info' + (open ? ' open' : '')} onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); lastToggle.current = 'close'; setOpen(false) } }}>
          <div className="short-head">
            <div className="short-author">
              <Avatar user={v.author} size={36} />
              <Link to={`/profil/${v.author.username}`} className="name">{v.author.full_name}</Link>
            </div>
            <button ref={closeBtn} type="button" className="short-close" onClick={() => toggle('close')} aria-expanded={open} aria-controls={detailsId} inert={!open}>Yopish</button>
          </div>
          <div className="short-scroll" onClick={onTextClick} data-more={hasMore || undefined}>
            <div className="short-titlerow">
              <p className="short-caption">{v.title}</p>
              {shortDesc && hasMore && <button ref={moreBtn} type="button" className="short-more inline" onClick={(e) => { e.stopPropagation(); toggle('more') }} aria-expanded={open} aria-controls={detailsId} inert={open}>…ko'proq</button>}
            </div>
            {!shortDesc && (
              <div className="sd-snip" inert={open}>
                <div className="sd-snip-in">
                  <div className="sd-snip-box">
                    <p className="sd-clamp">{snippet(v.description)}</p>
                    <button ref={moreBtn} type="button" className="short-more" onClick={(e) => { e.stopPropagation(); toggle('more') }} aria-expanded={open} aria-controls={detailsId}>…ko'proq</button>
                  </div>
                </div>
              </div>
            )}
            <div className="sd-wrap" id={detailsId} inert={!open}>
              <div className="sd-wrap-in">
                {!shortDesc && <DescBody text={v.description} />}
                {(chips.length > 0 || tags.length > 0) && (
                  <div className="short-tags">
                    {chips.map((c) => <span key={c} className="chip chip-dark">{c}</span>)}
                    {tags.map((t) => <span key={t} className="muted-light">#{t}</span>)}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        <div className="short-actions">
          <button onClick={like} className={v.liked ? 'liked' : ''} aria-pressed={v.liked} aria-label="Yoqdi"><span className="short-btn"><IconHeart filled={v.liked} width={26} height={26} /></span><span className="num">{fmtCount(v.like_count)}</span></button>
          <button onClick={() => onComments(v, setV)} aria-label="Izohlar"><span className="short-btn"><IconComment width={26} height={26} /></span><span className="num">{v.comment_count}</span></button>
          <button onClick={share} aria-label="Ulashish"><span className="short-btn"><IconShare width={26} height={26} /></span><span>Ulashish</span></button>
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
    <div className="shorts-page shorts-light">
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
            <span className="sheet-grab" aria-hidden /><div className="sheet-head"><b>Izohlar</b><button className="icon-btn" onClick={() => setSheet(null)} aria-label="Yopish"><IconClose /></button></div>
            <Comments target={sheet.v.id} kind="video" onCount={(d) => sheet.set((x) => ({ ...x, comment_count: x.comment_count + d }))} />
          </div>
        </div>
      )}
    </div>
  )
}
