import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { errMsg, SUBJECTS } from '../utils'
import { Segmented } from '../components/Segmented'
import { GoogleButton } from '../components/GoogleButton'
import { SetPasswordStep } from '../components/SetPasswordStep'
import { useToast } from '../toast'
import type { AuthResult, User } from '../types'

export function Login() {
  const { login, register, setUser } = useAuth()
  const nav = useNavigate()
  const toast = useToast()
  const [pending, setPending] = useState<AuthResult | null>(null)
  const [tab, setTab] = useState<'in' | 'up'>('in')
  const [f, setF] = useState({ username: '', email: '', password: '', full_name: '', subject: '', grades: '', region: '' })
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

  // Google: paroli yo'q hisob bo'lsa avval parol o'rnatish qadami
  const onGoogle = (r: AuthResult) => {
    if (r.user.has_password === false) { setPending(r); return }
    setUser(r.user); nav('/')
  }
  const finishGoogle = (u: User, saved: boolean) => {
    setPending(null); setUser(u); nav('/')
    if (saved) toast('Parol saqlandi')
  }

  if (pending) {
    return (
      <div className="page auth-page">
        <div className="card auth-card">
          <div className="auth-mark" aria-hidden><span className="logo-word">Oquv</span><span className="logo-ai">AI</span></div>
          <SetPasswordStep user={pending.user} onDone={finishGoogle} />
        </div>
      </div>
    )
  }

  return (
    <div className="page auth-page">
      <div className="card auth-card">
        <div className="auth-mark" aria-hidden><span className="logo-word">Oquv</span><span className="logo-ai">AI</span></div>
        <h1>{tab === 'in' ? 'Qaytganingizdan xursandmiz' : "OquvAI'ga qo'shiling"}</h1>
        <Segmented label="Kirish turi" className="auth-tabs" items={[['in', 'Kirish'], ['up', "Ro'yxatdan o'tish"]] as const} value={tab} onPick={(t) => { setTab(t); setErr('') }} />
        <GoogleButton onAuth={onGoogle} />
        <div className="or-line">yoki</div>
        <form onSubmit={submit} className="form">
          {tab === 'up' && <label className="field">To'liq ism<input value={f.full_name} onChange={set('full_name')} required placeholder="Ism Familiya" /></label>}
          {tab === 'in'
            ? <label className="field">Email yoki username<input value={f.username} onChange={set('username')} required autoComplete="username" autoCapitalize="none" placeholder="email@misol.uz" /></label>
            : <>
              <label className="field">Username<input value={f.username} onChange={set('username')} required autoComplete="username" autoCapitalize="none" /></label>
              <label className="field">Email<input type="email" value={f.email} onChange={set('email')} autoComplete="email" placeholder="ixtiyoriy" /></label>
            </>}
          <label className="field">Parol<input type="password" value={f.password} onChange={set('password')} required autoComplete={tab === 'in' ? 'current-password' : 'new-password'} minLength={6} placeholder="Parol" /></label>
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
      </div>
    </div>
  )
}
