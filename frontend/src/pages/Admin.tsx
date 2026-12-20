import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import type { Role, Video } from '../types'
import type { AdminPasswordResult, AdminStats, AdminUser } from '../api/types'
import { api } from '../api'
import { useAuth } from '../auth'
import { useToast } from '../toast'
import { errMsg, fmtCount, SUBJECTS } from '../utils'
import { Avatar } from '../components/Avatar'
import { Poster } from '../components/Poster'
import { Segmented } from '../components/Segmented'
import { fmtPrice } from '../components/price'
import { IconSearch, IconTrash } from '../components/Icons'
import './admin.css'

type Tab = 'users' | 'videos' | 'stats'
const ROLES: [Role, string][] = [['teacher', "O'qituvchi"], ['student', "O'quvchi"], ['admin', 'Admin']]

function Search({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return <label className="search adm-search"><IconSearch width={18} height={18} /><input value={value} onChange={(e) => onChange(e.target.value)} placeholder={label} aria-label={label} /></label>
}

/** Parol faqat bir marta ko'rsatiladi */
function Secret({ r, onClose }: { r: AdminPasswordResult; onClose: () => void }) {
  const toast = useToast()
  const copy = () => navigator.clipboard?.writeText(`${r.user.username} / ${r.password}`).then(() => toast('Nusxalandi'), () => toast('Nusxalab bo\'lmadi'))
  return (
    <div className="card adm-secret" role="status">
      <div className="adm-secret-head">
        <Avatar user={r.user} size={40} link={false} />
        <div className="adm-secret-who"><b>{r.user.full_name}</b><span className="meta">@{r.user.username}</span></div>
      </div>
      <div className="adm-secret-row">
        <code className="adm-pass" data-testid="generated-password">{r.password}</code>
        <button className="btn btn-sm" onClick={copy}>Nusxalash</button>
      </div>
      <div className="adm-secret-foot"><span className="adm-warn">Parol faqat bir marta ko'rsatiladi</span><button className="btn btn-ghost btn-sm" onClick={onClose}>Yopish</button></div>
    </div>
  )
}

function CreateUser({ onCreated, onCancel }: { onCreated: (r: AdminPasswordResult) => void; onCancel: () => void }) {
  const [f, setF] = useState<{ full_name: string; email: string; role: Role; subject: string }>({ full_name: '', email: '', role: 'teacher', subject: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setErr(''); setBusy(true)
    try { onCreated(await api.adminCreateUser({ ...f, email: f.email || undefined })) } catch (e2) { setErr(errMsg(e2)) } finally { setBusy(false) }
  }
  return (
    <form className="card form adm-create" onSubmit={submit}>
      <h2 className="h2">Yangi foydalanuvchi</h2>
      <div className="row2">
        <label>To'liq ism<input value={f.full_name} onChange={(e) => setF({ ...f, full_name: e.target.value })} required placeholder="Ism Familiya" /></label>
        <label>Email<input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder="ixtiyoriy" /></label>
      </div>
      <div className="row2">
        <label>Rol<select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as Role })}>{ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select></label>
        <label>Fan<select value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })}><option value="">—</option>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select></label>
      </div>
      {err && <p className="error">{err}</p>}
      <div className="row-end"><button type="button" className="btn btn-ghost" onClick={onCancel}>Bekor qilish</button><button className="btn" disabled={busy}>Yaratish</button></div>
    </form>
  )
}

function Users() {
  const { user: me } = useAuth()
  const toast = useToast()
  const [q, setQ] = useState('')
  const [list, setList] = useState<AdminUser[] | null>(null)
  const [creating, setCreating] = useState(false)
  const [secret, setSecret] = useState<AdminPasswordResult | null>(null)

  const load = useCallback((s: string) => api.adminUsers(s).then((p) => setList(p.items)).catch((e) => { toast(errMsg(e)); setList([]) }), [toast])
  useEffect(() => { const t = setTimeout(() => load(q), q ? 250 : 0); return () => clearTimeout(t) }, [q, load])

  const patch = async (u: AdminUser, p: { role?: Role; blocked?: boolean }) => {
    try {
      const x = await api.adminPatchUser(u.id, p)
      setList((l) => l?.map((y) => (y.id === x.id ? x : y)) ?? null)
      toast(p.role ? 'Rol saqlandi' : x.blocked ? 'Bloklandi' : 'Blokdan chiqarildi')
    } catch (e) { toast(errMsg(e)) }
  }
  const reset = async (u: AdminUser) => {
    if (!confirm(`${u.full_name} uchun yangi parol yaratilsinmi?`)) return
    try { setSecret(await api.adminResetPassword(u.id)); setCreating(false) } catch (e) { toast(errMsg(e)) }
  }

  return (
    <>
      <div className="adm-bar">
        <Search value={q} onChange={setQ} label="Ism, username yoki email" />
        <button className="btn" onClick={() => { setCreating(true); setSecret(null) }}>+ Yangi foydalanuvchi</button>
      </div>
      {secret && <Secret r={secret} onClose={() => setSecret(null)} />}
      {creating && <CreateUser onCancel={() => setCreating(false)} onCreated={(r) => { setCreating(false); setSecret(r); setList((l) => [r.user, ...(l ?? [])]) }} />}
      {list === null ? <div className="card sk adm-skel" /> : list.length === 0 ? <div className="card empty">Hech kim topilmadi</div> : (
        <div className="card adm-list">
          {list.map((u) => {
            const self = u.id === me?.id
            return (
              <div key={u.id} className={'adm-row' + (u.blocked ? ' is-blocked' : '')}>
                <Avatar user={u} size={42} />
                <div className="adm-who">
                  <Link to={`/profil/${u.username}`} className="name">{u.full_name}</Link>
                  <span className="meta">@{u.username}{u.email ? ` · ${u.email}` : ''}</span>
                </div>
                <div className="adm-ctrls">
                  <select className="adm-select" aria-label="Rol" value={u.role} disabled={self} onChange={(e) => patch(u, { role: e.target.value as Role })}>
                    {ROLES.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
                  </select>
                  <label className="adm-switch" title={u.blocked ? 'Bloklangan' : 'Faol'}>
                    <input type="checkbox" role="switch" checked={!u.blocked} disabled={self} onChange={() => patch(u, { blocked: !u.blocked })} aria-label="Faol" />
                    <span className="adm-switch-track" aria-hidden />
                    <span className="adm-switch-label">{u.blocked ? 'Bloklangan' : 'Faol'}</span>
                  </label>
                  <button className="btn btn-ghost btn-sm" onClick={() => reset(u)}>Parolni tiklash</button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </>
  )
}

function PriceInput({ v, onSaved }: { v: Video; onSaved: (v: Video) => void }) {
  const toast = useToast()
  const [val, setVal] = useState(String(v.price_uzs ?? 0))
  const save = async () => {
    const n = Number(val.replace(/\s/g, '') || 0)
    if (n === (v.price_uzs ?? 0)) return
    if (!Number.isInteger(n) || n < 0) { toast("Narx butun musbat son bo'lsin"); setVal(String(v.price_uzs ?? 0)); return }
    try { const x = await api.adminPatchVideo(v.id, { price_uzs: n }); onSaved(x); toast(`Narx: ${fmtPrice(x.price_uzs)}`) } catch (e) { toast(errMsg(e)); setVal(String(v.price_uzs ?? 0)) }
  }
  return (
    <label className="adm-price">
      <input inputMode="numeric" value={val} aria-label="Narx (so'm)" onChange={(e) => setVal(e.target.value.replace(/[^\d]/g, ''))} onBlur={save} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }} />
      <span>so'm</span>
    </label>
  )
}

function Videos() {
  const toast = useToast()
  const [q, setQ] = useState('')
  const [kind, setKind] = useState<'all' | 'long' | 'short'>('all')
  const [list, setList] = useState<Video[] | null>(null)
  useEffect(() => {
    const t = setTimeout(() => api.adminVideos({ q, kind: kind === 'all' ? undefined : kind }).then((p) => setList(p.items)).catch((e) => { toast(errMsg(e)); setList([]) }), q ? 250 : 0)
    return () => clearTimeout(t)
  }, [q, kind, toast])
  const del = async (v: Video) => {
    if (!confirm(`"${v.title}" o'chirilsinmi?`)) return
    try { await api.adminDeleteVideo(v.id); setList((l) => l?.filter((x) => x.id !== v.id) ?? null); toast("Video o'chirildi") } catch (e) { toast(errMsg(e)) }
  }
  return (
    <>
      <div className="adm-bar">
        <Search value={q} onChange={setQ} label="Video yoki muallif" />
        <Segmented label="Video turi" className="adm-kind" items={[['all', 'Hammasi'], ['long', 'Videolar'], ['short', 'Shorts']] as const} value={kind} onPick={setKind} />
      </div>
      {list === null ? <div className="card sk adm-skel" /> : list.length === 0 ? <div className="card empty">Video topilmadi</div> : (
        <div className="card adm-list">
          {list.map((v) => (
            <div key={v.id} className="adm-row adm-vrow">
              <Link to={`/videolar/${v.id}`} className="adm-thumb" aria-label={v.title}><Poster v={v} showDuration={false} /></Link>
              <div className="adm-who">
                <Link to={`/videolar/${v.id}`} className="name adm-vtitle">{v.title}</Link>
                <span className="meta">{v.author.full_name} · <span className="num">{fmtCount(v.views)}</span> ko'rish</span>
              </div>
              <div className="adm-ctrls">
                <span className={'chip chip-sm adm-kind-chip' + (v.kind === 'short' ? ' is-short' : '')}>{v.kind === 'short' ? 'Shorts' : 'Video'}</span>
                <PriceInput key={v.id + ':' + (v.price_uzs ?? 0)} v={v} onSaved={(x) => setList((l) => l?.map((y) => (y.id === x.id ? x : y)) ?? null)} />
                <button className="icon-btn icon-del" onClick={() => del(v)} aria-label="O'chirish" title="O'chirish"><IconTrash /></button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  )
}

function Stats() {
  const toast = useToast()
  const [s, setS] = useState<AdminStats | null>(null)
  useEffect(() => { api.adminStats().then(setS).catch((e) => toast(errMsg(e))) }, [toast])
  const cards: [string, number | undefined, string][] = [
    ['Foydalanuvchilar', s?.users, s ? `${s.teachers} o'qituvchi · ${s.students} o'quvchi · ${s.admins} admin` : ''],
    ['Fikrlar', s?.posts, ''],
    ['Videolar', s?.videos, ''],
    ['Pullik videolar', s?.paid_videos, s ? `${s.videos - s.paid_videos} bepul` : ''],
  ]
  return (
    <div className="adm-stats">
      {cards.map(([label, n, sub]) => (
        <div key={label} className="card adm-stat">
          <span className="adm-stat-label">{label}</span>
          <b className="adm-stat-num num">{n === undefined ? '—' : fmtCount(n)}</b>
          {sub && <span className="meta">{sub}</span>}
        </div>
      ))}
    </div>
  )
}

export function Admin() {
  const { user, ready } = useAuth()
  const [tab, setTab] = useState<Tab>('users')
  if (!ready) return null
  if (!user) return <Navigate to="/kirish" replace />
  if (user.role !== 'admin') return <div className="page narrow"><div className="card empty">Bu sahifa faqat admin uchun</div></div>
  return (
    <div className="page adm-page">
      <h1 className="page-title">Admin panel</h1>
      <Segmented label="Admin bo'limlari" className="adm-tabs" items={[['users', 'Foydalanuvchilar'], ['videos', 'Videolar'], ['stats', 'Statistika']] as const} value={tab} onPick={setTab} />
      {tab === 'users' ? <Users /> : tab === 'videos' ? <Videos /> : <Stats />}
    </div>
  )
}
