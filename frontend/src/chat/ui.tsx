import type { SVGProps } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import '../pages/messages.css'

type P = SVGProps<SVGSVGElement> & { filled?: boolean }
const bubble = 'M20 11.5a7.5 7.5 0 0 1-11 6.63L4.5 19.5l1.3-4.1A7.5 7.5 0 1 1 20 11.5z'
/** Xabarlar belgisi (Icons.tsx uslubida, 1.75 chiziq). */
export function IconChat({ filled, ...p }: P) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden {...p}>
      <path d={bubble} fill={filled ? 'currentColor' : 'none'} />
      <path d="M8.75 10.25h6.5M8.75 13.25h4" stroke={filled ? 'var(--icon-cut, #fff)' : 'currentColor'} />
    </svg>
  )
}

export function UnreadBadge({ count }: { count: number }) {
  if (!count) return null
  return <span className="dm-nav-badge" aria-label={`${count} ta o‘qilmagan xabar`}>{count > 99 ? '99+' : count}</span>
}

/** Profil va tavsiya kartalaridagi "Xabar yozish" tugmasi. */
export function MessageButton({ username, compact }: { username: string; compact?: boolean }) {
  const { user } = useAuth()
  if (user?.username === username) return null
  const to = user ? `/xabarlar/${username}` : '/kirish'
  return compact
    ? <Link to={to} className="dm-btn-icon" title="Xabar yozish" aria-label="Xabar yozish"><IconChat width={18} height={18} /></Link>
    : <Link to={to} className="btn btn-secondary btn-sm dm-btn"><IconChat width={16} height={16} />Xabar yozish</Link>
}
