import { useState } from 'react'
import type { User } from '../types'
import { api } from '../api'
import { errMsg } from '../utils'

export const MIN_PW = 8

/** Parol formasi tekshiruvi: bo'sh satr — hammasi joyida. */
export function checkNewPassword(next: string, again: string): string {
  if (next.length < MIN_PW) return `Parol kamida ${MIN_PW} belgi bo'lsin`
  if (next !== again) return 'Parollar bir xil emas'
  return ''
}

/** Google bilan birinchi kirishdan keyin: parol o'rnatish (yoki keyinroq). */
export function SetPasswordStep({ user, onDone }: { user: User; onDone: (u: User, saved: boolean) => void }) {
  const [f, setF] = useState({ next: '', again: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    const bad = checkNewPassword(f.next, f.again)
    setErr(bad)
    if (bad) return
    setBusy(true)
    try { onDone(await api.changePassword('', f.next), true) } catch (e2) { setErr(errMsg(e2)) } finally { setBusy(false) }
  }
  return (
    <form className="form set-pw-step" onSubmit={submit}>
      <h1>Parol o'rnating</h1>
      <p>Keyingi safar {user.email || user.username} va shu parol bilan ham kira olasiz.</p>
      <label className="field">Yangi parol<input type="password" value={f.next} onChange={set('next')} required minLength={MIN_PW} autoComplete="new-password" autoFocus /></label>
      <label className="field">Takrorlang<input type="password" value={f.again} onChange={set('again')} required minLength={MIN_PW} autoComplete="new-password" /></label>
      {err && <p className="error" role="alert">{err}</p>}
      <button className="btn btn-lg btn-block" disabled={busy}>{busy ? 'Kuting…' : 'Saqlash'}</button>
      <button type="button" className="btn btn-ghost btn-block" disabled={busy} onClick={() => onDone(user, false)}>Keyinroq</button>
    </form>
  )
}
