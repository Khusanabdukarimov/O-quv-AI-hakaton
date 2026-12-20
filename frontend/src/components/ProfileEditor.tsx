import { useEffect, useMemo, useRef, useState } from 'react'
import type { User } from '../types'
import { api, apiMode, getToken } from '../api'
import { API_BASE } from '../api/http'
import { ApiError } from '../api/types'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { errMsg, SUBJECTS } from '../utils'
import { Avatar } from './Avatar'
import { IconBack, IconPin } from './Icons'
import { PasswordForm } from './PasswordForm'
import './profileEditor.css'

/*
  "Profilni tahrirlash": one clearly titled page instead of a bare form under the profile card.
  Top: a live preview (what others see), then the fields in labelled groups, then "Parol" as its own block.
  The structure (a preview, grouped fields, Saqlash disabled until something changed, a separate security block)
  follows SOT365's profile settings; the look is OquvAI's glass cards.
*/

const BIO_MAX = 500
const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const PHOTO_MAX = 8 * 1024 * 1024
const PHOTO_SIDE = 320
const ROLE: Record<string, string> = { admin: 'Admin', teacher: "O'qituvchi", student: "O'quvchi" }
const COLORS: ReadonlyArray<readonly [string, string]> = [
  ['#F59E0B', 'Sariq'], ['#EC4899', 'Pushti'], ['#3B82F6', "Ko'k"], ['#10B981', 'Yashil'], ['#8B5CF6', 'Binafsha'],
  ['#EF4444', 'Qizil'], ['#14B8A6', 'Moviy-yashil'], ['#3e63dd', 'Indigo'], ['#64748B', 'Kulrang'], ['#1d1d1f', 'Qora'],
]

/** a picked photo, cut to a square and shrunk: a small file for the server, and a preview that costs nothing */
function squarePhoto(file: File): Promise<Blob> {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      const side = Math.min(img.naturalWidth, img.naturalHeight)
      const c = document.createElement('canvas')
      c.width = c.height = Math.min(side, PHOTO_SIDE)
      const g = c.getContext('2d')
      if (!g) return no(new Error('canvas'))
      g.drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, c.width, c.height)
      c.toBlob((b) => (b ? ok(b) : no(new Error('blob'))), 'image/jpeg', 0.88)
    }
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('image')) }
    img.src = url
  })
}

const asDataUrl = (b: Blob) => new Promise<string>((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = () => no(r.error); r.readAsDataURL(b) })

/** server: POST /uploads (multipart); demo mode has no server, so the photo is kept in the browser as a data URL */
async function storePhoto(b: Blob): Promise<string> {
  if ((await apiMode()) !== 'server') return asDataUrl(b)
  const fd = new FormData()
  fd.append('file', new File([b], 'avatar.jpg', { type: 'image/jpeg' }))
  const token = getToken()
  const res = await fetch(`${API_BASE}/api/v1/uploads`, { method: 'POST', headers: token ? { Authorization: `Bearer ${token}` } : {}, body: fd })
  const data = await res.json().catch(() => null)
  if (!res.ok || !data?.url) throw new ApiError(res.status, data?.error?.code ?? 'internal', data?.error?.message ?? 'Rasm yuklanmadi')
  return data.url as string
}

const IconCamera = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.2-1.8A1.5 1.5 0 0 1 10 4.5h4a1.5 1.5 0 0 1 1.3.7L16.5 7h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" /><circle cx="12" cy="12.5" r="3.25" /></svg>
)

export function ProfileEditor({ u, pwAsk, onSaved, onClose }: {
  u: User
  /** 0: just edit; every new number asks for the Parol block (menu «Parol», the reminder) */
  pwAsk: number
  onSaved: (u: User) => void
  onClose: () => void
}) {
  const toast = useToast()
  const { user: me, setUser } = useAuth()
  const [f, setF] = useState({ full_name: u.full_name, subject: u.subject, grades: u.grades, region: u.region, bio: u.bio, avatar_color: u.avatar_color || '#3e63dd' })
  const [photo, setPhoto] = useState<{ url: string; blob: Blob | null } | null>(u.avatar_url ? { url: u.avatar_url, blob: null } : null)
  const [wrong, setWrong] = useState('')
  const [busy, setBusy] = useState(false)
  const [tried, setTried] = useState(false)
  const [pwOpen, setPwOpen] = useState(pwAsk > 0)
  const [seenAsk, setSeenAsk] = useState(pwAsk)
  if (pwAsk !== seenAsk) { setSeenAsk(pwAsk); if (pwAsk > 0) setPwOpen(true) }
  const file = useRef<HTMLInputElement>(null)
  const pwBlock = useRef<HTMLElement>(null)

  // the object URL of a new photo is given back when the photo changes or the page goes
  useEffect(() => { const url = photo?.blob ? photo.url : ''; return () => { if (url) URL.revokeObjectURL(url) } }, [photo])
  // «Parol» from the menu comes straight to its block
  useEffect(() => {
    if (pwAsk === 0) return
    const t = requestAnimationFrame(() => {
      pwBlock.current?.scrollIntoView({ block: 'center', behavior: 'smooth' })
      pwBlock.current?.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(t)
  }, [pwAsk])

  const set = (k: 'full_name' | 'subject' | 'grades' | 'region' | 'bio') => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value })
  const photoChanged = (photo?.blob ?? null) !== null || (photo?.url ?? '') !== u.avatar_url
  const dirty = photoChanged || f.full_name !== u.full_name || f.subject !== u.subject || f.grades !== u.grades || f.region !== u.region || f.bio !== u.bio || f.avatar_color !== (u.avatar_color || '#3e63dd')
  const nameOk = f.full_name.trim() !== ''
  const palette = useMemo(() => (COLORS.some(([c]) => c.toLowerCase() === f.avatar_color.toLowerCase()) ? COLORS : [[f.avatar_color, 'Joriy rang'] as const, ...COLORS]), [f.avatar_color])
  const subjects = [...new Set([...SUBJECTS, f.subject].filter(Boolean))]

  const pick = async (file: File | undefined) => {
    if (!file) return
    if (!PHOTO_TYPES.includes(file.type)) { setWrong('Rasm JPG, PNG yoki WebP bo‘lsin'); return }
    if (file.size > PHOTO_MAX) { setWrong('Rasm 8 MB dan oshmasin'); return }
    try {
      const blob = await squarePhoto(file)
      setPhoto({ url: URL.createObjectURL(blob), blob })
      setWrong('')
    } catch { setWrong('Bu rasmni ochib bo‘lmadi'); }
  }

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setTried(true)
    if (!nameOk || busy || !dirty) return
    setBusy(true)
    try {
      const avatar_url = photo ? (photo.blob ? await storePhoto(photo.blob) : photo.url) : ''
      const x = await api.updateMe({ ...f, full_name: f.full_name.trim(), grades: f.grades.trim(), region: f.region.trim(), bio: f.bio.trim(), avatar_url })
      toast('Profil saqlandi')
      onSaved(x)
    } catch (err) { toast(errMsg(err)) } finally { setBusy(false) }
  }

  // what the preview draws: the typed values, not the saved ones
  const shown = { username: u.username, full_name: f.full_name || u.username, avatar_color: f.avatar_color, avatar_url: photo?.url ?? '' }
  const color = f.avatar_color

  return (
    <div className="page narrow pe">
      <header className="pe-head">
        <button type="button" className="icon-btn pe-back" onClick={onClose} aria-label="Profilga qaytish"><IconBack width={22} height={22} /></button>
        <div>
          <h1 className="pe-title">Profilni tahrirlash</h1>
          <p className="pe-sub">O‘zgarishlar profilingizda hamma uchun ko‘rinadi.</p>
        </div>
      </header>

      <section className="card pe-card pe-preview" aria-label="Profilning ko‘rinishi">
        <div className="pe-cover" style={{ background: `linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 35%, #1b1b1b))` }}>
          <span className="pe-live"><i aria-hidden />Jonli ko‘rinish</span>
        </div>
        <div className="pe-pbody">
          <div className="pe-ptop">
            <div className="pe-avatar"><Avatar user={shown} size={80} link={false} /></div>
            <div className="pe-photo-btns">
              <button type="button" className="btn btn-secondary btn-sm" onClick={() => file.current?.click()}><IconCamera />{photo ? 'Rasmni almashtirish' : 'Rasm yuklash'}</button>
              {photo && <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setPhoto(null); setWrong('') }}>Olib tashlash</button>}
              <input ref={file} type="file" accept={PHOTO_TYPES.join()} tabIndex={-1} aria-hidden className="sr-only" onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = '' }} />
            </div>
          </div>
          {wrong && <p className="error pe-wrong" role="alert">{wrong}</p>}
          <div className="pe-pname">{f.full_name.trim() || <span className="pe-empty">Ismingiz</span>}</div>
          <div className="pe-phandle">@{u.username} · {ROLE[u.role] ?? u.role}</div>
          {f.bio.trim() && <p className="pe-pbio">{f.bio.trim()}</p>}
          {(f.subject || f.grades.trim() || f.region.trim()) && (
            <div className="pe-pfacts">
              {f.subject && <span className="chip tag-pill">{f.subject}</span>}
              {f.grades.trim() && <span className="chip tag-pill">{f.grades.trim()}</span>}
              {f.region.trim() && <span className="chip tag-pill"><IconPin width={12} height={12} /> {f.region.trim()}</span>}
            </div>
          )}
        </div>
      </section>

      <form className="card pe-card pe-form" onSubmit={submit} noValidate>
        <h2 className="pe-h2">Ma’lumotlar</h2>

        <label className="field">
          Ism familiya
          <input value={f.full_name} onChange={set('full_name')} maxLength={80} autoComplete="name" aria-invalid={tried && !nameOk} placeholder="Masalan: Dilnoza Karimova" />
          {tried && !nameOk && <span className="pe-err" role="alert">Ismni yozing</span>}
        </label>

        <div className="row2 pe-row2">
          <label className="field">Fan
            <select value={f.subject} onChange={set('subject')}><option value="">Tanlanmagan</option>{subjects.map((s) => <option key={s}>{s}</option>)}</select>
          </label>
          <label className="field">Sinflar
            <input value={f.grades} onChange={set('grades')} maxLength={40} placeholder="Masalan: 5–9-sinf" />
          </label>
        </div>

        <label className="field">Hudud
          <input value={f.region} onChange={set('region')} maxLength={60} placeholder="Masalan: Toshkent" autoComplete="address-level1" />
        </label>

        <label className="field">
          <span className="pe-label-row">Bio <span className={'pe-count' + (f.bio.length >= BIO_MAX - 50 ? ' near' : '')} aria-live="polite">{f.bio.length} / {BIO_MAX}</span></span>
          <textarea value={f.bio} onChange={set('bio')} rows={4} maxLength={BIO_MAX} placeholder="O‘zingiz haqingizda qisqacha yozing" />
        </label>

        <fieldset className="pe-colors">
          <legend>Avatar rangi</legend>
          <div role="radiogroup" aria-label="Avatar rangi" className="pe-swatches">
            {palette.map(([c, name]) => (
              <button key={c} type="button" role="radio" aria-checked={c.toLowerCase() === f.avatar_color.toLowerCase()} aria-label={name} title={name}
                className="pe-swatch" style={{ background: c }} onClick={() => setF({ ...f, avatar_color: c })} />
            ))}
          </div>
          <span className="pe-hint">Rasm yuklanmasa, ismingizning bosh harflari shu rangda ko‘rinadi.</span>
        </fieldset>

        <div className="pe-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Bekor qilish</button>
          <button type="submit" className="btn" disabled={!dirty || busy}>{busy ? 'Saqlanmoqda…' : 'Saqlash'}</button>
        </div>
      </form>

      <section ref={pwBlock} className="card pe-card pe-pass" aria-labelledby="pe-pass-h">
        <div className="pe-pass-top">
          <div>
            <h2 className="pe-h2" id="pe-pass-h">Parol</h2>
            <p className="pe-sub">{me?.has_password === false ? 'Hisobingizda parol yo‘q: Google orqali kirasiz. Parol o‘rnatsangiz, u bilan ham kira olasiz.' : 'Hisobingizni himoyalash uchun parolni vaqti-vaqti bilan yangilang.'}</p>
          </div>
          {!pwOpen && <button type="button" className="btn btn-secondary btn-sm" onClick={() => setPwOpen(true)}>{me?.has_password === false ? 'Parol o‘rnatish' : 'Parolni o‘zgartirish'}</button>}
        </div>
        {pwOpen && me && <PasswordForm bare me={me} onDone={(x) => { setPwOpen(false); if (x) setUser(x) }} />}
      </section>
    </div>
  )
}
