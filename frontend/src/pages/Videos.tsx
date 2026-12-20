import { useEffect, useState } from 'react'
import type { Video } from '../types'
import { api } from '../api'
import { errMsg, SUBJECTS } from '../utils'
import { IconSearch } from '../components/Icons'
import { VideoCard } from '../components/VideoCard'

export function Videos() {
  const [subject, setSubject] = useState('')
  const [q, setQ] = useState('')
  const [query, setQuery] = useState('')
  const [list, setList] = useState<Video[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const t = setTimeout(() => setQuery(q.trim()), 300)
    return () => clearTimeout(t)
  }, [q])

  useEffect(() => {
    let live = true
    setList(null); setError('')
    api.videos({ kind: 'long', subject: subject || undefined, q: query || undefined }).then((p) => live && setList(p.items)).catch((e) => live && setError(errMsg(e)))
    return () => { live = false }
  }, [subject, query])

  return (
    <div className="page wide">
      <div className="videos-head">
        <h1 className="page-title">Videolar</h1>
        <label className="search">
          <IconSearch />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Metod, mavzu yoki fan bo'yicha qidirish" aria-label="Qidirish" />
        </label>
      </div>
      <p className="muted page-sub">O'qitish metodlari, dars namunalari va o'qituvchilar uchun to'liq video darslar.</p>
      <div className="chips">
        {['', ...SUBJECTS].map((s) => <button key={s || 'all'} className={'chip' + (subject === s ? ' on' : '')} onClick={() => setSubject(s)}>{s || 'Hammasi'}</button>)}
      </div>
      {error ? <div className="card empty">{error}</div>
        : list === null ? <div className="vgrid">{Array.from({ length: 6 }, (_, i) => <div key={i} className="skeleton vskel" />)}</div>
        : list.length === 0 ? <div className="card empty">Hech narsa topilmadi.</div>
        : <div className="vgrid">{list.map((v) => <VideoCard key={v.id} v={v} />)}</div>}
    </div>
  )
}
