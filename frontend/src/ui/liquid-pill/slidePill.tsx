import { useLayoutEffect, useRef, type RefObject } from 'react'
import { pillMotionNow } from './pillMotion'
import { LiquidPill, PLACES, type LiquidLayers } from './liquidLens'
import './slidePill.css'

/**
 * The liquid pill under the chosen item of a menu or a tab bar, as the iPhone's tab bar (owner, 2026-12-15). Pressed, it
 * lifts and grows at once; it stretches toward the new item while it travels, follows a finger, and settles softly
 * (ui/liquidLens.ts). Every item that can take the pill carries `data-pill-on` and the class `pill-item`; the chosen one
 * has `data-pill-on="true"` (the last one wins: a live dashboard's page beats the «Dashboard» section above it).
 *
 *   const nav = useRef<HTMLElement>(null)
 *   const pill = useSlidePill(nav)                      // a column of rows (the side menu): { round: 'rail' }
 *   <nav ref={nav} className="relative">{pill}<a className="pill-item" data-pill-on={on}>…</a></nav>
 *
 * The pill is drawn for the eye only (aria-hidden): the items keep their own roles, keys and clicks.
 */
export function useSlidePill(root: RefObject<HTMLElement | null>, { round = 'full' }: { round?: keyof typeof PLACES } = {}) {
  const a = useRef<HTMLSpanElement>(null)
  const b = useRef<HTMLSpanElement>(null)
  const body = useRef<HTMLSpanElement>(null)
  const rim = useRef<HTMLSpanElement>(null)
  const pill = useRef<{ el: HTMLElement; engine: LiquidPill } | null>(null)

  // after every render: the engine belongs to the element now on the page, and the pill to its chosen item
  useLayoutEffect(() => {
    const el = root.current
    if (pill.current && pill.current.el !== el) {
      pill.current.engine.destroy()
      pill.current = null
    }
    if (!el || !a.current || !b.current || !body.current || !rim.current) return
    if (pill.current) return pill.current.engine.sync()
    const ui: LiquidLayers = { flat: [a.current, b.current], body: body.current, rim: rim.current }
    pill.current = { el, engine: new LiquidPill(el, ui, { ...PLACES[round], motion: pillMotionNow }) }
  })
  useLayoutEffect(
    () => () => {
      pill.current?.engine.destroy()
      pill.current = null
    },
    [],
  )

  const shape = round === 'rail' ? ' pill-rail' : ''
  return (
    <>
      <span ref={a} aria-hidden className={`pill-flat${shape}`} />
      <span ref={b} aria-hidden className={`pill-flat${shape}`} />
      <span ref={body} aria-hidden className={`pill-drop${shape}`} />
      <span ref={rim} aria-hidden className={`pill-rim${shape}`} />
    </>
  )
}
