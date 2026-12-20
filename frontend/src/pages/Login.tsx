import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { errMsg, SUBJECTS } from '../utils'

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
    <div className="page narrow auth-page">
      <div className="card auth-card">
        <h1>OquvAI ga xush kelibsiz</h1>
        <p className="muted">O'qituvchilar hamjamiyati: fikrlar, shorts va to'liq video darslar.</p>
        <div className="tabs">
          <button className={'tab' + (tab === 'in' ? ' on' : '')} onClick={() => setTab('in')}>Kirish</button>
          <button className={'tab' + (tab === 'up' ? ' on' : '')} onClick={() => setTab('up')}>Ro'yxatdan o'tish</button>
        </div>
        <form onSubmit={submit} className="form">
          {tab === 'up' && <label>To'liq ism<input value={f.full_name} onChange={set('full_name')} required placeholder="Ism Familiya" /></label>}
          <label>Username<input value={f.username} onChange={set('username')} required autoComplete="username" placeholder="masalan: dilnoza" /></label>
          <label>Parol<input type="password" value={f.password} onChange={set('password')} required autoComplete={tab === 'in' ? 'current-password' : 'new-password'} minLength={6} /></label>
          {tab === 'up' && (
            <>
              <label>Fan<select value={f.subject} onChange={set('subject')}><option value="">Tanlang</option>{SUBJECTS.map((s) => <option key={s}>{s}</option>)}</select></label>
              <div className="row2">
                <label>Sinflar<input value={f.grades} onChange={set('grades')} placeholder="5–9-sinf" /></label>
                <label>Hudud<input value={f.region} onChange={set('region')} placeholder="Toshkent" /></label>
              </div>
            </>
          )}
          {err && <p className="error">{err}</p>}
          <button className="btn btn-block" disabled={busy}>{tab === 'in' ? 'Kirish' : "Ro'yxatdan o'tish"}</button>
        </form>
        <p className="muted small hint">Sinab ko'rish uchun: <b>dilnoza</b> / <b>parol123</b>{mode === 'demo' && ' (demo rejim)'}</p>
      </div>
    </div>
  )
}
