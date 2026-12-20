import { useEffect, useRef, useState } from 'react'
import type { Video } from '../types'
import { api } from '../api'
import { errMsg, SUBJECTS } from '../utils'
import { Link } from 'react-router-dom'
import { Empty } from '../components/Empty'
import './VideoMaker.css'
import { IconSearch, IconVideo } from '../components/Icons'
import { VideoCard } from '../components/VideoCard'

export function Videos() {
  const [subject, setSubject] = useState('')
  const [category, setCategory] = useState('')
  const [cats, setCats] = useState<string[]>([])
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [list, setList] = useState<Video[] | null>(null)
  const [error, setError] = useState('')
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 300)
    return () => clearTimeout(t)
  }, [q])

  // "/" tugmasi — qidiruvga o'tish (animatsiyasiz, klaviatura amali)
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === '/' && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) { e.preventDefault(); input.current?.focus() }
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [])

  useEffect(() => {
    api.videoCategories().then((r) => setCats(r.items.map((c) => c.name))).catch(() => setCats([]))
  }, [])

  useEffect(() => {
    let live = true
    setList(null); setError('')
    // Kategoriya tanlansa — Shorts ham shu ro'yxatga kiradi (metod turi bo'yicha to'liq katalog).
    api.videos({ kind: category ? undefined : 'long', category: category || undefined, subject: subject || undefined, q: query || undefined }).then((p) => live && setList(p.items)).catch((e) => live && setError(errMsg(e)))
    return () => { live = false }
  }, [subject, category, query])

  return (
    <div className="page wide">
      <div className="videos-head">
        <div>
          <h1 className="page-title">Videolar</h1>
          <p className="page-sub">O'qitish metodlari, dars namunalari va o'qituvchilar uchun to'liq video darslar.</p>
        </div>
        <Link to="/ai/video" className="vm-cta">AI video dars yaratish</Link>
        <Link to="/ai/montaj" className="vm-cta">Video montaj</Link>
        <label className="search">
          <IconSearch />
          <input ref={input} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Metod, mavzu yoki fan…" aria-label="Qidirish" type="search" />
          <kbd>/</kbd>
        </label>
      </div>
      {cats.length > 0 && <div className="chips vcats" role="group" aria-label="Metod turi bo'yicha filtr">
        {['', ...cats].map((c) => <button key={c || 'all'} className={'chip' + (category === c ? ' on' : '')} aria-pressed={category === c} onClick={() => setCategory(c)}>{c || 'Barcha metodlar'}</button>)}
      </div>}
      <div className="chips" role="group" aria-label="Fan bo'yicha filtr">
        {['', ...SUBJECTS].map((s) => <button key={s || 'all'} className={'chip' + (subject === s ? ' on' : '')} aria-pressed={subject === s} onClick={() => setSubject(s)}>{s || 'Hammasi'}</button>)}
      </div>
      {error ? <Empty title="Yuklab bo'lmadi">{error}</Empty>
        : list === null ? <div className="vgrid">{Array.from({ length: 6 }, (_, i) => <div key={i} className="stack"><div className="skeleton vskel" /><div className="skeleton sk-line" style={{ width: '80%' }} /><div className="skeleton sk-line" style={{ width: '50%' }} /></div>)}</div>
        : list.length === 0 ? <Empty icon={<IconVideo />} title="Hech narsa topilmadi">Boshqa so'z yoki fan bilan urinib ko'ring.</Empty>
        : <div className="vgrid">{list.map((v) => <VideoCard key={v.id} v={v} />)}</div>}
    </div>
  )
}
