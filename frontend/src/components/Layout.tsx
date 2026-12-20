import { NavLink, Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'
import { Avatar } from './Avatar'
import { IconFeed, IconLogin, IconShorts, IconUser, IconVideo } from './Icons'

const NAV = [
  { to: '/', label: 'Fikrlar', Icon: IconFeed, end: true },
  { to: '/shorts', label: 'Shorts', Icon: IconShorts },
  { to: '/videolar', label: 'Videolar', Icon: IconVideo },
  { to: '/profil', label: 'Profil', Icon: IconUser },
]

export const Logo = () => (
  <Link to="/" className="logo" aria-label="OquvAI bosh sahifa">
    <span className="logo-mark">O</span>
    <span className="logo-text">Oquv<b>AI</b></span>
  </Link>
)

export function Layout() {
  const { user, mode } = useAuth()
  const loc = useLocation()
  const immersive = loc.pathname.startsWith('/shorts')
  const demo = mode === 'demo' && <span className="demo-badge" title="Backend topilmadi — ma'lumotlar brauzeringizda saqlanadi">Demo rejim</span>

  return (
    <div className={'app' + (immersive ? ' immersive' : '')}>
      <header className="topbar">
        <Logo />
        {demo}
        <div className="topbar-right">
          {user ? <Avatar user={user} size={30} /> : <Link to="/kirish" className="btn btn-sm">Kirish</Link>}
        </div>
      </header>

      <nav className="sidenav" aria-label="Asosiy menyu">
        <Logo />
        {NAV.map(({ to, label, Icon, end }) => (
          <NavLink key={to} to={to} end={end} className="sidenav-link" title={label}><Icon width={20} height={20} /><span>{label}</span></NavLink>
        ))}
        <div className="sidenav-bottom">
          {demo}
          {user ? (
            <Link to={`/profil/${user.username}`} className="sidenav-user">
              <Avatar user={user} size={32} link={false} />
              <span className="sidenav-user-text"><span className="name small">{user.full_name}</span><span className="muted small">@{user.username}</span></span>
            </Link>
          ) : (
            <NavLink to="/kirish" className="sidenav-link" title="Kirish"><IconLogin width={20} height={20} /><span>Kirish</span></NavLink>
          )}
        </div>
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
