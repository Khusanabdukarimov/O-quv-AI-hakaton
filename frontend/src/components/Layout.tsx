import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'
import { Avatar } from './Avatar'
import { IconFeed, IconShorts, IconUser, IconVideo } from './Icons'

const NAV = [
  { to: '/', label: 'Fikrlar', Icon: IconFeed, end: true },
  { to: '/shorts', label: 'Shorts', Icon: IconShorts },
  { to: '/videolar', label: 'Videolar', Icon: IconVideo },
  { to: '/profil', label: 'Profil', Icon: IconUser },
]

export function Layout() {
  const { user, mode } = useAuth()
  const loc = useLocation()
  const immersive = loc.pathname.startsWith('/shorts')
  return (
    <div className={'app' + (immersive ? ' immersive' : '')}>
      <header className="topbar">
        <Link to="/" className="logo">Oquv<span>AI</span></Link>
        {mode === 'demo' && <span className="demo-badge" title="Backend topilmadi — ma'lumotlar brauzeringizda saqlanadi">Demo rejim</span>}
        <div className="topbar-right">
          {user ? <Avatar user={user} size={34} /> : <Link to="/kirish" className="btn btn-sm">Kirish</Link>}
        </div>
      </header>

      <nav className="sidenav" aria-label="Asosiy menyu">
        {NAV.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="sidenav-link"><Icon width={22} height={22} /> <span>{label}</span></NavLink>
        ))}
      </nav>

      <main className="main"><Outlet /></main>

      <nav className="bottomnav" aria-label="Asosiy menyu">
        {NAV.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="bottomnav-link"><Icon width={22} height={22} /><span>{label}</span></NavLink>
        ))}
      </nav>
    </div>
  )
}
