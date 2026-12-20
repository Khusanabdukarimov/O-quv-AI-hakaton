import { useRef, type KeyboardEvent } from 'react'
import { useSlidePill } from '../ui/liquid-pill/slidePill'
import { keyTarget } from '../ui/liquid-pill/slidePillMath'

/** A row of tabs with the liquid pill under the chosen one. What a pick does stays with the page (`onPick`). */
export function Segmented<K extends string>({ items, value, onPick, label, className = '' }: {
  items: readonly (readonly [K, string])[]
  value: K
  onPick: (k: K) => void
  label: string
  className?: string
}) {
  const track = useRef<HTMLDivElement>(null)
  const pill = useSlidePill(track)
  const at = items.findIndex(([k]) => k === value)
  const onKey = (e: KeyboardEvent) => {
    const to = keyTarget(Math.max(0, at), items.length, e.key)
    if (to === null) return
    e.preventDefault()
    onPick(items[to]![0])
    track.current?.querySelectorAll<HTMLElement>('[role="tab"]')[to]?.focus()
  }
  return (
    <div className={'seg-wrap ' + className}>
      <div ref={track} role="tablist" aria-label={label} className="seg" onKeyDown={onKey}>
        {pill}
        {items.map(([k, l]) => (
          <button key={k} type="button" role="tab" aria-selected={k === value} tabIndex={k === value ? 0 : -1} className="seg-item pill-item" data-pill-on={k === value} onClick={() => onPick(k)}>
            {l}
          </button>
        ))}
      </div>
    </div>
  )
}
