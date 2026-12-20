import { useEffect, useRef, useState } from 'react'
import type { VideoKind } from '../types'
import { api, apiMode, getToken } from '../api'
import { API_BASE } from '../api/http'
import { useToast } from '../toast'
import { Drawer } from './Drawer'
import { Segmented } from './Segmented'

/* Profile "Video yuklash": file -> POST /uploads (XHR, progress) -> POST /videos. Demo mode: a local object URL. */

const MAX = 200 * 1024 * 1024 // backend cfg.MaxUpload (200 MB)
const TYPES = ['video/mp4', 'video/quicktime', 'video/webm']
const KINDS = [['short', 'Shorts'], ['long', 'Videolar']] as const

export function UploadSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (kind: VideoKind) => void }) {
  const toast = useToast()
  const [file, setFile] = useState<File | null>(null)
  const [url, setUrl] = useState('')
  const [kind, setKind] = useState<VideoKind>('short')
  const [dur, setDur] = useState(0)
  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [cat, setCat] = useState('')
  const [cats, setCats] = useState<string[]>([])
  const [price, setPrice] = useState('')
  const [pct, setPct] = useState<number | null>(null)
  const [err, setErr] = useState('')
  const [drag, setDrag] = useState(false)
  const xhr = useRef<XMLHttpRequest | null>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => { if (open) api.videoCategories().then((r) => setCats(r.items.map((c) => c.name))).catch(() => {}) }, [open])
  useEffect(() => () => { if (url) URL.revokeObjectURL(url) }, [url])

  const pick = (f: File | undefined) => {
    setErr('')
    if (!f) return
    if (!TYPES.includes(f.type) && !/\.(mp4|mov|webm)$/i.test(f.name)) { setErr('Faqat mp4, mov yoki webm'); return }
    if (f.size > MAX) { setErr('Fayl 200 MB dan katta'); return }
    setFile(f); setUrl(URL.createObjectURL(f))
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, '').slice(0, 150))
  }

  const reset = () => { setFile(null); setUrl(''); setTitle(''); setDesc(''); setCat(''); setPrice(''); setPct(null); setErr('') }
  const close = () => { xhr.current?.abort(); xhr.current = null; setPct(null); onClose() }

  const send = (f: File) => new Promise<string>((ok, no) => {
    const x = new XMLHttpRequest()
    xhr.current = x
    x.open('POST', `${API_BASE}/api/v1/uploads`)
    const t = getToken(); if (t) x.setRequestHeader('Authorization', `Bearer ${t}`)
    x.upload.onprogress = (e) => { if (e.lengthComputable) setPct(Math.round((e.loaded / e.total) * 100)) }
    x.onload = () => {
      let d: { url?: string; error?: { message?: string } } | null = null
      try { d = JSON.parse(x.responseText) } catch { /* empty */ }
      if (x.status < 300 && d?.url) ok(d.url); else no(new Error(d?.error?.message || `Yuklanmadi (${x.status})`))
    }
    x.onerror = () => no(new Error('Tarmoq xatosi'))
    x.onabort = () => no(new Error('abort'))
    const fd = new FormData(); fd.append('file', f); x.send(fd)
  })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!file || !title.trim() || pct !== null) return
    setErr(''); setPct(0)
    try {
      const body = { kind, title: title.trim(), description: desc.trim(), category: cat.trim(), duration_sec: Math.round(dur), price_uzs: Number(price) || 0 }
      if ((await apiMode()) === 'server') {
        const video_url = await send(file)
        const t = getToken()
        const res = await fetch(`${API_BASE}/api/v1/videos`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: `Bearer ${t}` } : {}) }, body: JSON.stringify({ ...body, video_url }) })
        const d = await res.json().catch(() => null)
        if (!res.ok) throw new Error(d?.error?.message || `Server xatosi (${res.status})`)
      } else {
        for (let p = 0; p <= 100; p += 20) { setPct(p); await new Promise((r) => setTimeout(r, 150)) }
      }
      toast('Video joylandi')
      reset(); onDone(kind)
    } catch (x) {
      setPct(null)
      if ((x as Error).message !== 'abort') setErr((x as Error).message)
    } finally { xhr.current = null }
  }

  return (
    <Drawer open={open} onClose={close} title="Video yuklash">
      <form className="upl" onSubmit={submit}>
        {!file ? (
          <div className={'upl-drop' + (drag ? ' on' : '')} onDragOver={(e) => { e.preventDefault(); setDrag(true) }} onDragLeave={() => setDrag(false)}
            onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]) }}>
            <b>Videoni shu yerga tashlang</b>
            <span className="muted small">mp4, mov, webm · 200 MB gacha</span>
            <button type="button" className="btn btn-sm" onClick={() => input.current?.click()}>Fayl tanlash</button>
          </div>
        ) : (
          <div className="upl-prev">
            <video src={url} controls muted playsInline className={kind === 'short' ? 'v' : 'h'} aria-label="Ko'rib chiqish"
              onLoadedMetadata={(e) => { const v = e.currentTarget; setDur(v.duration || 0); setKind(v.videoHeight > v.videoWidth ? 'short' : 'long') }} />
            {pct === null && <button type="button" className="text-link small" onClick={() => { setFile(null); setUrl('') }}>Boshqa fayl</button>}
          </div>
        )}
        <input ref={input} type="file" accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm" hidden aria-label="Video fayl" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
        <Segmented items={KINDS} value={kind} onPick={setKind} label="Video turi" />
        <label className="field">Sarlavha *<input value={title} maxLength={150} required onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="field">Tavsif<textarea rows={2} value={desc} maxLength={5000} onChange={(e) => setDesc(e.target.value)} /></label>
        <label className="field">Kategoriya<input list="upl-cats" value={cat} maxLength={60} onChange={(e) => setCat(e.target.value)} /></label>
        <datalist id="upl-cats">{cats.map((c) => <option key={c} value={c} />)}</datalist>
        <label className="field">Narx (so'm, bo'sh = Bepul)<input inputMode="numeric" value={price} placeholder="Bepul" onChange={(e) => setPrice(e.target.value.replace(/\D/g, '').slice(0, 9))} /></label>
        {err && <div className="pay-err" role="alert">{err}</div>}
        {pct !== null ? (
          <div className="upl-prog" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Yuklanmoqda">
            <div className="upl-bar"><i style={{ width: pct + '%' }} /></div>
            <span className="num small">{pct}%</span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => xhr.current?.abort()}>Bekor qilish</button>
          </div>
        ) : <button className="btn btn-lg btn-block" disabled={!file || !title.trim()}>Joylash</button>}
      </form>
    </Drawer>
  )
}
