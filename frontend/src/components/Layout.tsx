import { useRef } from 'react'
import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'
import { useSlidePill } from '../ui/liquid-pill/slidePill'
import { IconFeed, IconShorts, IconUser, IconVideo, IconSparkles, IconShield } from './Icons'
import { MyCorner } from '../shell/Person'
import { Side } from '../shell/Side'
import { isOn, useSideOpen } from '../shell/sideState'
import { IconChat, UnreadBadge } from '../chat/ui'
import { useUnread } from '../chat/useUnread'

const NAV = [
  { to: '/', label: 'Fikrlar', Icon: IconFeed, end: true },
  { to: '/shorts', label: 'Shorts', Icon: IconShorts },
  { to: '/videolar', label: 'Videolar', Icon: IconVideo },
  { to: '/ai', label: 'AI', Icon: IconSparkles },
  { to: '/xabarlar', label: 'Xabarlar', Icon: IconChat },
  { to: '/profil', label: 'Profil', Icon: IconUser },
]

export const Logo = () => (
  <Link to="/" className="logo" aria-label="OquvAI bosh sahifa"><span className="logo-word">Oquv</span><span className="logo-ai">AI</span></Link>
)

export function Layout() {
  const { user, mode } = useAuth()
  const unread = useUnread()
  const loc = useLocation()
  const immersive = loc.pathname.startsWith('/shorts')
  const bar = useRef<HTMLDivElement>(null)
  const barPill = useSlidePill(bar)
  const [sideOpen, setSideOpen] = useSideOpen()
  const nav = user?.role === 'admin' ? [...NAV, { to: '/admin', label: 'Admin', Icon: IconShield, end: false }] : NAV
  const demo = mode === 'demo' && <span className="demo-badge" title="Backend topilmadi — ma'lumotlar brauzeringizda saqlanadi">Demo rejim</span>
  return (
    <div className={'app has-side' + (immersive ? ' immersive' : '')} data-side={sideOpen ? 'open' : 'closed'}>
      <header className="topbar">
        <Logo />
        {demo}
        <div className="topbar-right"><MyCorner /></div>
      </header>

      {/* the desktop menu (SOT365's Side); the page column must come right after it: the menu's motion moves that column */}
      <Side nav={nav.map((n) => (n.to === '/xabarlar' ? { ...n, badge: unread } : n))} open={sideOpen} setOpen={setSideOpen} demo={mode === 'demo'} />
      <div className="side-col side-edge">
        <span aria-hidden className="side-drop" />
        <main className="main"><Outlet /></main>
      </div>
      <div className="me-corner"><MyCorner /></div>

      <nav className="bottomnav" aria-label="Asosiy menyu">
        <div ref={bar} className="bottomnav-track pill-bar">
          {barPill}
          {nav.map(({ to, label, Icon, end }) => {
            const on = isOn(loc.pathname, to, end)
            return <NavLink key={to} to={to} end={end} className="bottomnav-link pill-item" data-pill-on={on}><Icon width={24} height={24} filled={on} />{to === '/xabarlar' && <UnreadBadge count={unread} />}<span>{label}</span></NavLink>
          })}
        </div>
      </nav>
    </div>
  )
}
