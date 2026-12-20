import { useLayoutEffect, useRef, useState } from 'react'

/**
 * Segmentli tablar. Faol holat — ro'yxatning nusxasi, clip-path bilan kesiladi.
 * Shu sababli rang o'tishi bitta harakatda, uzilishsiz bo'ladi (Emil Kowalski usuli).
 */
export function Segmented<T extends string>({ items, value, onChange, label, className }: {
  items: readonly (readonly [T, string])[]
  value: T
  onChange: (v: T) => void
  label: string
  className?: string
}) {
  const wrap = useRef<HTMLDivElement>(null)
  const [clip, setClip] = useState<string>()
  const [ready, setReady] = useState(false)

  useLayoutEffect(() => {
    const el = wrap.current
    if (!el) return
    const measure = () => {
      const btn = el.querySelector<HTMLElement>(`[data-v="${value}"]`)
      if (!btn) return
      const total = el.offsetWidth
      const left = btn.offsetLeft
      const right = total - left - btn.offsetWidth
      setClip(`inset(0 ${right}px 0 ${left}px round 7px)`)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    // Birinchi o'lchovdan keyin animatsiyani yoqamiz — sahifa ochilganda sakramasin
    const raf = requestAnimationFrame(() => setReady(true))
    return () => { ro.disconnect(); cancelAnimationFrame(raf) }
  }, [value, items])

  return (
    <div className={'seg' + (className ? ' ' + className : '')}>
      <div className="seg-list" role="tablist" aria-label={label} ref={wrap}>
        {items.map(([k, l]) => (
          <button key={k} type="button" role="tab" data-v={k} aria-selected={value === k} className="seg-btn" onClick={() => onChange(k)}>{l}</button>
        ))}
      </div>
      <div className="seg-active" aria-hidden style={{ clipPath: clip }} data-ready={ready || undefined}>
        {items.map(([k, l]) => <span key={k} className="seg-btn" style={{ display: 'grid', placeItems: 'center' }}>{l}</span>)}
      </div>
    </div>
  )
}
