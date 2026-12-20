/* Copied 1:1 from SOT365 (Reveo(Data)/app/src/ui/kit/motion.ts): still, ms, ease, ride. */
import { pillMotionNow } from '../ui/liquid-pill/pillMotion'

/**
 * The movement every part shares. Names for CSS are in motion.css, times and curves in styles/tokens.css.
 * Rules: the final state is in the page at once and only the picture moves, so nothing waits for a movement, and a press
 * in the middle of one starts from what the eye sees.
 */

/** less motion asked for: the final state at once, everywhere */
export const still = () => typeof window === 'undefined' || pillMotionNow() === 'none'

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim()
/** a time from tokens.css as a number: ms('--slow') */
export function ms(name: string) {
  const v = token(name)
  return (parseFloat(v) || 0) * (/\ds$/.test(v) ? 1000 : 1)
}
export const ease = (name: '--ease-calm' | '--ease-spring') => token(name) || 'ease-out'

/* ---------- a thing that has a new place ---------- */

/** Plays the way from where a thing was to where it is now; the place itself is final at once. */
export function ride(el: Element, was: DOMRect, options: KeyframeAnimationOptions) {
  for (const a of el.getAnimations()) if (a.id === 'ride') a.cancel()
  const now = el.getBoundingClientRect()
  const [x, y] = [was.x - now.x, was.y - now.y]
  if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) return
  el.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'translate(0, 0)' }], { ...options, id: 'ride', composite: 'add' })
}

