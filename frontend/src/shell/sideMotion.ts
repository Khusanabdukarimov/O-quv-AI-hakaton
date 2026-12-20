import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { ease, ms, ride, still } from './motion'

interface Places { edge: number; rides: Map<Element, DOMRect> }

/**
 * The side menu opens and closes like a drop: its edge runs ahead in the middle, passes the goal a little and comes back.
 * The page gets its new width once, before the first picture, and then only its picture glides there: all of it is
 * `transform` and `opacity`, played by the graphics chip, so it stays smooth on a weak or a busy computer (2026-12-17; before,
 * the page was laid out and painted anew in every frame, and the statistics lost frames).
 * The state is final at once; a press in the middle turns the movement round from where the eye sees it.
 *
 * In the aside: `data-ride` goes to its new place (the fold button, the foot of the rail), `data-words` come and go.
 * In the page's column: `.side-drop`, the curve of the edge, in the colour of the menu.
 */
export function useMenuMotion(side: RefObject<HTMLElement | null>, open: boolean) {
  // the words stay a moment longer than the menu: the page goes over them
  const [shown, setShown] = useState(open)
  if (open && !shown) setShown(true)
  const was = useRef<Places | null>(null)
  const page = useRef<Animation | null>(null)
  const curve = useRef<Animation[]>([])
  const last = useRef(open)

  useLayoutEffect(() => {
    if (last.current === open) return
    last.current = open
    const el = side.current
    const column = el?.nextElementSibling
    const places = was.current
    was.current = null
    if (!el || !column || still()) return setShown(open)

    for (const w of el.querySelectorAll<HTMLElement>('[data-words]')) {
      if (open) {
        if (w.dataset.away === undefined) {
          w.dataset.away = 'now'
          void w.offsetWidth // they start unseen
        }
        delete w.dataset.away
      } else w.dataset.away = ''
    }
    const long = ms('--long')
    const spring = { duration: long, easing: ease('--ease-spring') }
    if (places) {
      page.current?.cancel()
      const from = places.edge - el.getBoundingClientRect().right
      page.current = column.animate([{ transform: `translateX(${from}px)` }, { transform: 'translateX(0)' }], spring)
      places.rides.forEach((box, it) => it.isConnected && ride(it, box, spring))
    }
    const line = column.querySelector<HTMLElement>(':scope > .side-drop')
    if (line) {
      const now = new DOMMatrix(getComputedStyle(line).transform).a
      for (const a of curve.current) a.cancel()
      const way = [{ k: now, offset: 0, easing: 'ease-out' }, { k: 1, offset: 0.2, easing: 'ease-in-out' }, { k: 0, offset: 0.8, easing: 'linear' }, { k: 0, offset: 1, easing: 'linear' }]
      curve.current = [line.animate(way.map(({ k, ...at }) => ({ ...at, transform: `scaleX(${k})` })), long)]
    }
    if (open) return
    const timer = setTimeout(() => setShown(false), long)
    return () => clearTimeout(timer)
  }, [open, side])

  return {
    shown,
    /** just before the change: where everything stands now */
    before: () => {
      const el = side.current
      if (!el?.nextElementSibling || still()) return
      was.current = {
        edge: el.nextElementSibling.getBoundingClientRect().left,
        rides: new Map([...el.querySelectorAll('[data-ride]')].map((it) => [it, it.getBoundingClientRect()])),
      }
    },
  }
}

const AGAIN_MS = 500
const NEAR = 24
/**
 * The fold button goes away from under the pointer, and the logo or an order's strip comes there instead. A quick next press
 * at the same place still means the button. Give `pressed` the button's click.
 */
export function usePressAgain(press: () => void) {
  const now = useRef(press)
  now.current = press
  const spot = useRef<{ x: number; y: number; at: number } | null>(null)
  useEffect(() => {
    const catchIt = (e: MouseEvent) => {
      const s = spot.current
      if (!s || performance.now() - s.at > AGAIN_MS || Math.hypot(e.clientX - s.x, e.clientY - s.y) > NEAR) return
      if ((e.target as Element).closest('[data-fold]')) return
      e.preventDefault()
      e.stopPropagation()
      if (e.type !== 'click') return
      s.at = performance.now()
      now.current()
    }
    const kinds = ['pointerdown', 'mousedown', 'click'] as const
    for (const k of kinds) addEventListener(k, catchIt, true)
    return () => kinds.forEach((k) => removeEventListener(k, catchIt, true))
  }, [])
  return (e: { detail: number; clientX: number; clientY: number }) => {
    // a key has no place on the screen
    if (e.detail) spot.current = { x: e.clientX, y: e.clientY, at: performance.now() }
    press()
  }
}
