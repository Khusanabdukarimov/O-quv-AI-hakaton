import { useEffect, useRef, useState, type ReactNode } from 'react'
import { IconClose } from './Icons'

/**
 * Pastdan chiqadigan panel (Vaul uslubida): translateY(100%) dan kiradi, iOS egri chizig'i,
 * sudrab yopish — masofa yoki tezlik (flick) yetarli bo'lsa yopiladi, yuqoriga tortishda qarshilik.
 */
export function Drawer({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const [mounted, setMounted] = useState(open)
  const [shown, setShown] = useState(false)
  const panel = useRef<HTMLDivElement>(null)
  const drag = useRef<{ y: number; t: number; id: number } | null>(null)
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    if (open) {
      setMounted(true)
      const r = requestAnimationFrame(() => requestAnimationFrame(() => setShown(true)))
      return () => cancelAnimationFrame(r)
    }
    setShown(false)
    const t = setTimeout(() => setMounted(false), 500)
    return () => clearTimeout(t)
  }, [open])

  useEffect(() => {
    if (!open) return
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [open, onClose])

  if (!mounted) return null

  const onDown = (e: React.PointerEvent) => {
    if (drag.current) return // ikkinchi barmoqni e'tiborsiz qoldiramiz
    drag.current = { y: e.clientY, t: performance.now(), id: e.pointerId }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    setDragging(true)
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id || !panel.current) return
    const dy = e.clientY - d.y
    // Yuqoriga — qarshilik bilan, pastga — 1:1
    const y = dy < 0 ? -Math.sqrt(-dy) * 2 : dy
    panel.current.style.transform = `translateY(${y}px)`
  }
  const onUp = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d || e.pointerId !== d.id || !panel.current) return
    drag.current = null
    setDragging(false)
    const dy = e.clientY - d.y
    const velocity = Math.abs(dy) / (performance.now() - d.t)
    panel.current.style.transform = ''
    if (dy > 0 && (dy > panel.current.offsetHeight * 0.3 || velocity > 0.11) && dy > 8) onClose()
  }

  return (
    <>
      <div className="drawer-overlay" data-open={shown} onClick={onClose} />
      <div className="drawer" ref={panel} data-open={shown} data-dragging={dragging || undefined} role="dialog" aria-modal="true" aria-label={title}>
        <div onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <div className="drawer-handle" />
          <div className="drawer-head">
            <b>{title}</b>
            <button className="icon-btn" onPointerDown={(e) => e.stopPropagation()} onClick={onClose} aria-label="Yopish"><IconClose /></button>
          </div>
        </div>
        <div className="drawer-body">{children}</div>
      </div>
    </>
  )
}
