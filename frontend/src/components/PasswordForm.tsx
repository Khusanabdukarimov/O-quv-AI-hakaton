import { useState } from 'react'
import type { User } from '../types'
import { api } from '../api'
import { useToast } from '../toast'
import { errMsg } from '../utils'

/** "Parolni o'zgartirish": Google orqali ochilgan (paroli yo'q) hisobda joriy parol so'ralmaydi. */
export function PasswordForm({ me, onDone, bare }: { me: User; onDone: (u?: User) => void; /** inside a block that already has a title and a card */ bare?: boolean }) {
  const toast = useToast()
  const needOld = me.has_password !== false
  const [f, setF] = useState({ old: '', next: '', again: '' })
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value })
  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErr('')
    if (f.next !== f.again) { setErr('Yangi parollar bir xil emas'); return }
    setBusy(true)
    try { onDone(await api.changePassword(f.old, f.next)); toast("Parol o'zgartirildi") } catch (e2) { setErr(errMsg(e2)) } finally { setBusy(false) }
  }
  return (
    <form className={bare ? 'form pe-pw-form' : 'card form edit-form'} onSubmit={submit}>
      {!bare && <h2 className="h2">Parolni o'zgartirish</h2>}
      {needOld && <label className="field">Joriy parol<input type="password" value={f.old} onChange={set('old')} required autoComplete="current-password" /></label>}
      <div className="row2">
        <label className="field">Yangi parol<input type="password" value={f.next} onChange={set('next')} required minLength={6} autoComplete="new-password" placeholder="Kamida 6 belgi" /></label>
        <label className="field">Yana bir bor<input type="password" value={f.again} onChange={set('again')} required minLength={6} autoComplete="new-password" /></label>
      </div>
      {err && <p className="error">{err}</p>}
      <div className="row-end"><button type="button" className="btn btn-ghost" onClick={() => onDone()}>Bekor qilish</button><button className="btn" disabled={busy}>{busy ? 'Saqlanmoqda…' : 'Parolni saqlash'}</button></div>
    </form>
  )
}
