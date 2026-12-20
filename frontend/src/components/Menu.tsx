import { useEffect, useRef, useState, type ReactNode } from 'react'
import { IconMore } from './Icons'

export interface MenuItem { label: string; icon?: ReactNode; danger?: boolean; confirm?: string; onSelect: () => void }

/** Kichik popover menyu. Trigger burchagidan o'sadi; xavfli amal ikki bosqichda tasdiqlanadi. */
export function Menu({ items, label = 'Boshqa amallar' }: { items: MenuItem[]; label?: string }) {
  const [open, setOpen] = useState(false)
  const [armed, setArmed] = useState<number | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) { setArmed(null); return }
    const down = (e: PointerEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('pointerdown', down)
    document.addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', down); document.removeEventListener('keydown', key) }
  }, [open])

  return (
    <div className="menu-wrap post-menu" ref={ref}>
      <button className="icon-btn" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}><IconMore /></button>
      {open && (
        <div className="menu" role="menu">
          {items.map((it, i) => {
            const isArmed = armed === i
            return (
              <button key={it.label} role="menuitem" className={'menu-item' + (it.danger ? ' danger' : '') + (isArmed ? ' confirm' : '')}
                onClick={() => {
                  if (it.confirm && !isArmed) { setArmed(i); return }
                  setOpen(false); it.onSelect()
                }}>
                {it.icon}{isArmed ? it.confirm : it.label}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
