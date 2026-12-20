import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { errMsg, SUBJECTS } from '../utils'
import { Segmented } from '../components/Segmented'

const TABS = [['in', 'Kirish'], ['up', "Ro'yxatdan o'tish"]] as const

export function Login() {
  const { login, register, mode } = useAuth()
  const nav = useNavigate()
  const [tab, setTab] = useState<'in' | 'up'>('in')
  const [f, setF] = useState({ username: '', password: '', full_name: '', subject: '', grades: '', region: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value })

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr(''); setBusy(true)
    try {
      if (tab === 'in') await login(f.username, f.password)
      else await register({ ...f, role: 'teacher' })
      nav('/')
    } catch (e2) { setErr(errMsg(e2)) } finally { setBusy(false) }
  }

  return (
    <div className="page auth-page">
      <div className="card auth-card">
        <span className="logo-mark">O</span>
        <h1>{tab === 'in' ? 'Qaytganingizdan xursandmiz' : "OquvAI'ga qo'shiling"}</h1>
        <p>O'qituvchilar hamjamiyati: fikrlar, shorts va to'liq video darslar.</p>
        <Segmented items={TABS} value={tab} onChange={(t) => { setTab(t); setErr('') }} label="Kirish turi" />
        <form onSubmit={submit} className="form">
          {tab === 'up' && <label className="field">To'liq ism<input value={f.full_name} onChange={set('full_name')} required placeholder="Ism Familiya" /></label>}
          <label className="field">Username<input value={f.username} onChange={set('username')} required autoComplete="username" autoCapitalize="none" placeholder="masalan: dilnoza" /></label>
          <label className="field">Parol<input type="password" value={f.password} onChange={set('password')} required autoComplete={tab === 'in' ? 'current-password' : 'new-password'} minLength={6} placeholder="Kamida 6 belgi" /></label>
          {tab === 'up' && (
            <div className="auth-extra">
              <label className="field">Fan<select value={f.subject} onChange={set('subject')}><option value="">Tanlang</option>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select></label>
              <div className="row2">
                <label className="field">Sinflar<input value={f.grades} onChange={set('grades')} placeholder="5–9-sinf" /></label>
                <label className="field">Hudud<input value={f.region} onChange={set('region')} placeholder="Toshkent" /></label>
              </div>
            </div>
          )}
          {err && <p className="error" role="alert">{err}</p>}
          <button className="btn btn-lg btn-block" disabled={busy}>{busy ? 'Kuting…' : tab === 'in' ? 'Kirish' : "Ro'yxatdan o'tish"}</button>
        </form>
        <div className="hint">
          Sinab ko'rish: <button type="button" onClick={() => { setTab('in'); setF({ ...f, username: 'dilnoza', password: 'parol123' }) }}>dilnoza / parol123</button>
          {mode === 'demo' && ' · demo rejim'}
        </div>
      </div>
    </div>
  )
}
