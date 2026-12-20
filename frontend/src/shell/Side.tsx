import { useLayoutEffect, useRef, useState, type ComponentType, type CSSProperties, type KeyboardEvent, type SVGProps } from 'react'
import { createPortal } from 'react-dom'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../auth'
import { Avatar } from '../components/Avatar'
import { IconLogin, IconPanel } from '../components/Icons'
import { useSlidePill } from '../ui/liquid-pill/slidePill'
import { keyTarget } from '../ui/liquid-pill/slidePillMath'
import { MyMenu } from './Person'
import { useMenuMotion, usePressAgain } from './sideMotion'
import './side.css'

import { isOn } from './sideState'

export interface NavEntry { to: string; label: string; Icon: ComponentType<SVGProps<SVGSVGElement> & { filled?: boolean }>; end?: boolean; badge?: number }

/** a page's name beside the closed rail (SOT365 shows a tooltip there) */
function useTip() {
  const [tip, setTip] = useState<{ label: string; x: number; y: number } | null>(null)
  const show = (label: string) => (e: { currentTarget: Element }) => {
    const b = e.currentTarget.getBoundingClientRect()
    setTip({ label, x: b.right + 10, y: b.top + b.height / 2 })
  }
  const node = tip && createPortal(<span role="tooltip" className="side-tip" style={{ left: tip.x, top: tip.y }}>{tip.label}</span>, document.body)
  return { node, show, hide: () => setTip(null) }
}

/**
 * The computer's menu, ported from SOT365 (shell/Side.tsx): the icons stay in the rail, their names come and go, and the page
 * glides to its new edge like a drop (sideMotion.ts). OquvAI has one list of pages, so the rail and the names are one list.
 */
export function Side({ nav, open, setOpen, demo }: { nav: NavEntry[]; open: boolean; setOpen: (v: boolean) => void; demo: boolean }) {
  const { user } = useAuth()
  const loc = useLocation()
  const side = useRef<HTMLElement>(null)
  const list = useRef<HTMLElement>(null)
  const pill = useSlidePill(list, { round: 'rail' })
  const { shown, before } = useMenuMotion(side, open)
  const tip = useTip()
  const toggle = () => {
    before()
    tip.hide()
    setOpen(!open)
  }
  const pressed = usePressAgain(toggle)
  // the words on their way out are a picture: no press, no focus, nothing to read
  useLayoutEffect(() => side.current?.querySelectorAll('[data-words]').forEach((el) => el.toggleAttribute('inert', !open)))

  const keys = (e: KeyboardEvent) => {
    const links = [...list.current!.querySelectorAll('a')]
    const to = keyTarget(links.indexOf(document.activeElement as HTMLAnchorElement), links.length, e.key)
    if (to === null) return
    e.preventDefault()
    links[to]?.focus()
  }
  const tipOn = (label: string) => (open ? {} : { onPointerEnter: tip.show(label), onPointerLeave: tip.hide, onFocus: tip.show(label), onBlur: tip.hide })
  const fold = open ? 'Menyuni yig‘ish' : 'Menyuni ochish'

  return (
    <aside ref={side} className="side" data-open={open} aria-label="Yon menyu">
      <span aria-hidden className="side-ground" />
      <div className="side-head">
        {shown && <div data-words><Link to="/" className="logo side-word" aria-label="OquvAI bosh sahifa"><span className="logo-word">Oquv</span><span className="logo-ai">AI</span></Link></div>}
        <button type="button" data-ride data-fold className="side-fold" aria-label={fold} aria-expanded={open} onClick={pressed} {...tipOn(fold)}>
          <IconPanel className="side-arrow" />
        </button>
      </div>
      <nav ref={list} aria-label="Asosiy menyu" onKeyDown={keys} className="side-nav">
        {pill}
        {nav.map(({ to, label, Icon, end, badge }, i) => {
          const on = isOn(loc.pathname, to, end)
          return (
            <NavLink key={to} to={to} end={end} draggable={false} data-pill-on={on} aria-label={open ? undefined : label} style={{ '--i': i } as CSSProperties} className="side-row pill-item" {...tipOn(label)}>
              <Icon width={20} height={20} filled={on} className="side-icon" />
              {!!badge && !open && <span aria-hidden className="side-dot" />}
              {shown && (
                <span data-words className="side-word" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}>{label}</span>
                  {!!badge && <span className="side-count">{badge > 99 ? '99+' : badge}<span className="sr-only"> o‘qilmagan</span></span>}
                </span>
              )}
            </NavLink>
          )
        })}
      </nav>
      <div data-ride className="side-foot" style={{ '--i': nav.length } as CSSProperties}>
        {shown && demo && <div data-words><span className="demo-badge side-word" title="Backend topilmadi — ma'lumotlar brauzeringizda saqlanadi">Demo rejim</span></div>}
        {user ? (
          <MyMenu side={open ? 'top' : 'right'}>
            <button type="button" className="side-me" aria-label={`${user.full_name}: profil menyusi`}>
              <Avatar user={user} size={36} link={false} />
              {shown && <span data-words className="side-me-text side-word"><span className="side-me-name">{user.full_name}</span><span className="side-me-user">@{user.username}</span></span>}
            </button>
          </MyMenu>
        ) : (
          <NavLink to="/kirish" className="side-row" aria-label="Kirish" {...tipOn('Kirish')}><IconLogin width={20} height={20} />{shown && <span data-words className="side-word">Kirish</span>}</NavLink>
        )}
      </div>
      {tip.node}
    </aside>
  )
}
