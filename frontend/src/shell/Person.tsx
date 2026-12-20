import { cloneElement, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactElement } from 'react'
import { createPortal } from 'react-dom'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { Avatar } from '../components/Avatar'
import { IconLogin, IconShield, IconUser } from '../components/Icons'
import './person.css'

/*
  The person's menu, ported from SOT365 (shell/Person.tsx + popup.ts): a round face opens a small menu that grows from it
  (pop-in, spring) and goes quickly (pop-out). OquvAI has no Radix, so the menu's behaviour (outside press and Escape close,
  arrows move, focus comes back) is written here.
*/

type Side = 'top' | 'right' | 'bottom'
const LEAVE_MS = 120 // SOT365 --fast: the pop-out

const ROLE: Record<string, string> = { admin: 'Admin', teacher: 'O‘qituvchi', student: 'O‘quvchi' }

const IconEdit = (p: { className?: string }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}><path d="M4 20h4L19 9a2.83 2.83 0 0 0-4-4L4 16v4z" /><path d="m13.5 6.5 4 4" /></svg>
)
const IconKey = (p: { className?: string }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}><circle cx="8" cy="15" r="4" /><path d="m10.85 12.15 8.65-8.65M17 6l2 2M15 8l1.5 1.5" /></svg>
)
const IconOut = (p: { className?: string }) => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></svg>
)

/** the trigger gets the menu's ref and handlers; they travel as props, so nothing reads a ref while MyMenu renders */
function Face({ el, give }: { el: ReactElement<Record<string, unknown>>; give: Record<string, unknown> }) {
  return cloneElement(el, give)
}

export function MyMenu({ children, side }: { children: ReactElement<Record<string, unknown>>; side: Side }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [state, setState] = useState<'closed' | 'open' | 'leaving'>('closed')
  const [at, setAt] = useState<{ x: number; y: number; origin: string }>({ x: 0, y: 0, origin: 'center' })
  const trigger = useRef<HTMLElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const id = useId()
  const open = state === 'open'

  const place = () => {
    const b = trigger.current?.getBoundingClientRect()
    if (!b) return
    if (side === 'bottom') setAt({ x: b.right, y: b.bottom + 8, origin: 'top right' })
    else if (side === 'right') setAt({ x: b.right + 10, y: b.bottom, origin: 'bottom left' })
    else setAt({ x: b.left, y: b.top - 8, origin: 'bottom left' })
  }
  const show = () => { place(); setState('open') }
  const hide = (focus = true) => {
    setState((s) => (s === 'open' ? 'leaving' : s))
    if (focus) trigger.current?.focus()
  }
  useEffect(() => {
    if (state !== 'leaving') return
    const t = setTimeout(() => setState('closed'), LEAVE_MS)
    return () => clearTimeout(t)
  }, [state])
  // the first row takes the focus; an outside press, a scroll or a new size closes it
  useLayoutEffect(() => { if (open) box.current?.querySelector<HTMLElement>('[role=menuitem]')?.focus({ preventScroll: true }) }, [open])
  useEffect(() => {
    if (!open) return
    const out = (e: PointerEvent) => {
      const t = e.target as Node
      if (box.current?.contains(t) || trigger.current?.contains(t)) return
      hide(false)
    }
    const gone = () => hide(false)
    addEventListener('pointerdown', out, true)
    addEventListener('resize', gone)
    return () => { removeEventListener('pointerdown', out, true); removeEventListener('resize', gone) }
  }, [open])

  const keys = (e: KeyboardEvent) => {
    const rows = [...(box.current?.querySelectorAll<HTMLElement>('[role=menuitem]') ?? [])]
    const i = rows.indexOf(document.activeElement as HTMLElement)
    const go = (n: number) => { e.preventDefault(); rows[(n + rows.length) % rows.length]?.focus() }
    if (e.key === 'Escape') { e.preventDefault(); hide() }
    else if (e.key === 'Tab') hide(false)
    else if (e.key === 'ArrowDown') go(i + 1)
    else if (e.key === 'ArrowUp') go(i - 1)
    else if (e.key === 'Home') go(0)
    else if (e.key === 'End') go(rows.length - 1)
  }
  const pick = (to: string) => () => { hide(false); navigate(to) }

  const anchor: CSSProperties = side === 'bottom'
    ? { top: at.y, right: window.innerWidth - at.x }
    : { bottom: window.innerHeight - at.y, left: at.x }

  const menu = state !== 'closed' && user && createPortal(
    <div ref={box} id={id} role="menu" aria-label="Profil menyusi" data-state={open ? 'open' : 'closed'} onKeyDown={keys}
      className="me-pop" style={{ ...anchor, transformOrigin: at.origin }}>
      <div className="me-head">
        <Avatar user={user} size={40} link={false} />
        <div className="me-who">
          <span className="me-name">{user.full_name}</span>
          <span className="me-user">@{user.username}</span>
        </div>
        <span className="me-role">{ROLE[user.role] ?? user.role}</span>
      </div>
      <div className="me-line" role="separator" />
      <Link role="menuitem" tabIndex={-1} to="/profil" className="me-row" onClick={(e) => { e.preventDefault(); pick('/profil')() }}><IconUser width={18} height={18} />Profilim</Link>
      <Link role="menuitem" tabIndex={-1} to={`/profil/${user.username}?tahrir=1`} className="me-row" onClick={(e) => { e.preventDefault(); pick(`/profil/${user.username}?tahrir=1`)() }}><IconEdit />Profilni tahrirlash</Link>
      <Link role="menuitem" tabIndex={-1} to={`/profil/${user.username}?parol=1`} className="me-row" onClick={(e) => { e.preventDefault(); pick(`/profil/${user.username}?parol=1`)() }}><IconKey />Parol</Link>
      {user.role === 'admin' && <Link role="menuitem" tabIndex={-1} to="/admin" className="me-row" onClick={(e) => { e.preventDefault(); pick('/admin')() }}><IconShield width={18} height={18} />Admin panel</Link>}
      <div className="me-line" role="separator" />
      <button role="menuitem" tabIndex={-1} type="button" className="me-row me-out" onClick={() => { hide(false); logout(); navigate('/kirish') }}><IconOut />Chiqish</button>
    </div>,
    document.body,
  )

  const child = (
    <Face el={children} give={{
      ref: (el: HTMLElement | null) => { trigger.current = el },
      'aria-haspopup': 'menu',
      'aria-expanded': open,
      'aria-controls': open ? id : undefined,
      'data-state': open ? 'open' : 'closed',
      onClick: () => (open ? hide() : show()),
      onKeyDown: (e: KeyboardEvent) => { if (e.key === 'ArrowDown' && !open) { e.preventDefault(); show() } },
    }} />
  )
  return <>{child}{menu}</>
}

/** the round face in the top right corner: the menu, or «Kirish» when nobody is in */
export function MyCorner() {
  const { user } = useAuth()
  if (!user) return <Link to="/kirish" className="btn btn-sm me-login"><IconLogin width={16} height={16} />Kirish</Link>
  return (
    <MyMenu side="bottom">
      <button type="button" className="me-face" aria-label={`${user.full_name}: profil menyusi`}><Avatar user={user} size={34} link={false} /></button>
    </MyMenu>
  )
}
