import {
  axisOf,
  boxAt,
  centre,
  dropAt,
  dropBox,
  glassAt,
  HOLD_MS,
  jelly,
  MAGNIFY,
  magnifyAt,
  momentOf,
  nearestIndex,
  plan,
  pressIndex,
  pullFor,
  releaseOf,
  rise,
  rubber,
  STEP_MS,
  stretchOf,
  transformOf,
  type Axis,
  type Box,
  type Course,
  type Drop,
  type Grow,
} from './slidePillMath'

/**
 * The liquid pill of a menu or a tab bar (owner, 2026-12-15: "when i press it expands … it shouldn't make it freeze"), as
 * the iPhone's tab bar behaves: pressed, the pill lifts and grows at once like a drop of glass; it stretches toward the new
 * item while it travels; a finger drags it; the words under it grow a little; it comes to rest softly. ui/slidePill.tsx is
 * its React side; this file knows no framework, and the skill «liquid-motion» ships the same file.
 *
 * Why it does not stutter: a press works out the WHOLE movement at once (slidePillMath `plan`: there, landed and flat
 * again) and hands it to the browser as keyframes of `transform` and `opacity`. From then on the browser's compositor plays
 * it, so the page that opens under it may keep the main thread busy for as long as it likes. A finger that stays down, a
 * drag or a new press reads where the drop is (arithmetic, no layout) and starts a new plan from there. Only a drag runs a
 * frame loop, because only a drag has to ask where the finger is.
 *
 * Layers: the flat pill (a second one only when the two items differ in size), the glass' body under the words and its rim
 * over them, and the two to four items the drop passes. The glass is there only while something moves.
 */
export type Motion = 'full' | 'plain' | 'none'

export interface LiquidLayers {
  /** the flat pill, twice: the second one takes over on an item of another size, so a pill is never seen stretched at rest */
  flat: [HTMLElement, HTMLElement]
  body: HTMLElement
  rim: HTMLElement
}

export interface LiquidOptions {
  grow: Grow
  /** how much the words under the drop grow (slidePillMath MAGNIFY) */
  magnify: number
  /** full: everything · plain: effects off, a short slide · none: less motion asked for, at once */
  motion: () => Motion
}

/** every item that can take the pill carries it; the chosen one has "true" (the last one wins) */
const ITEM = '[data-pill-on]'
const CHOSEN = '[data-pill-on="true"]'
/** a control inside the track that is not an item: its own job, never a drag of the pill */
const CONTROL = 'button, a, input, select, textarea, [role="button"], [contenteditable="true"]'
/** a press that moves this far has become a drag */
const DRAG_PX = 5
/** a finger let go this far outside the track still means its nearest item; further out it opens nothing */
const OUT_PX = 16
/** past the first or last item the drop gives a little: at least and at most this many px, whatever room the track has there */
const GIVE: [number, number] = [3, 10]
/** let go over an item the page has not chosen yet: the pill waits this long for it, then goes back */
const WAIT_MS = 1500
/** how fast the drop closes the gap to the finger when a drag starts away from it */
const CATCH_MS = 45
/** at most this many items grow in one movement: the two ends and what is nearest between them */
const ITEMS_MAX = 4

interface Layout {
  els: HTMLElement[]
  segs: Box[]
  axis: Axis
  lo: number
  hi: number
  roomLo: number
  roomHi: number
  /** where the track stands on the screen, and how much its parents draw it scaled (an entry animation) */
  left: number
  top: number
  kx: number
  ky: number
}

interface Press {
  id: number
  sx: number
  sy: number
  idx: number
  off: boolean
  dragged: boolean
  /** the pointer along and across the track when it went down, and its place from the pressed item's centre */
  across0: number
  grab: number
  timer: number
  /** still down after HOLD_MS: the drop stays up until it is let go */
  held: boolean
  menu: HTMLElement
}

const near = (a: number, b: number) => Math.abs(a - b) < 0.5
const sameBox = (a: Box | null, b: Box | null) => !!a && !!b && near(a.x, b.x) && near(a.y, b.y) && near(a.w, b.w) && near(a.h, b.h)
const sameSize = (a: { w: number; h: number }, b: { w: number; h: number }) => near(a.w, b.w) && near(a.h, b.h)

export class LiquidPill {
  private root: HTMLElement
  private ui: LiquidLayers
  private o: LiquidOptions
  private lay: Layout | null = null
  /** the item sizes may have changed: measure before the next movement */
  private stale = true
  private chosen: HTMLElement | null = null
  /** where the flat pill stands (or will, when the movement ends) */
  private box: Box | null = null
  private goal: HTMLElement | null = null
  private front = 0
  private size: [{ w: number; h: number }, { w: number; h: number }] = [
    { w: 0, h: 0 },
    { w: 0, h: 0 },
  ]
  private glass = { w: 0, h: 0 }
  private frames: Drop[] | null = null
  private anims: Animation[] = []
  private press: Press | null = null
  private drop: Drop | null = null
  private finger = { along: 0, across: 0, gap: 0 }
  private raf = 0
  private last = 0
  private wait = 0
  private muteUntil = 0
  private seen = new WeakSet<Element>()
  private ro: ResizeObserver | null = null

  constructor(root: HTMLElement, ui: LiquidLayers, o: LiquidOptions) {
    this.root = root
    this.ui = ui
    this.o = o
    root.addEventListener('pointerdown', this.onDown, true)
    root.addEventListener('click', this.onClick, true)
    root.addEventListener('dragstart', this.hush)
    root.addEventListener('contextmenu', this.hush)
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => this.resized())
      this.ro.observe(root)
    }
    this.sync()
  }

  destroy() {
    this.endPress()
    this.stopFrames()
    clearTimeout(this.wait)
    this.ro?.disconnect()
    this.root.removeEventListener('pointerdown', this.onDown, true)
    this.root.removeEventListener('click', this.onClick, true)
    this.root.removeEventListener('dragstart', this.hush)
    this.root.removeEventListener('contextmenu', this.hush)
  }

  /** something moves, or a finger holds the drop */
  get live() {
    return !!this.frames || !!this.drop
  }

  /* ------------------------------------------------ where things are ------------------------------------------------ */

  /**
   * The items in the track's own pixels. Reads layout, so it runs before a movement and never during one. A parent drawn
   * scaled (the page's entry, the side menu's fold) changes what the screen reports, not the track's own pixels: divided out.
   */
  private measure(): Layout | null {
    const el = this.root
    const els = [...el.querySelectorAll<HTMLElement>(ITEM)].filter((x) => x.offsetWidth > 0 || x.offsetHeight > 0)
    if (!els.length) return (this.lay = null)
    const rr = el.getBoundingClientRect()
    const cs = getComputedStyle(el)
    const ratio = (shown: number, own: number) => (own > 0 && shown > 0 && Math.abs(shown / own - 1) > 0.0005 ? shown / own : 1)
    const kx = ratio(rr.width, parseFloat(cs.width))
    const ky = ratio(rr.height, parseFloat(cs.height))
    const segs = els.map((x) => {
      const b = x.getBoundingClientRect()
      return { x: (b.left - rr.left) / kx + el.scrollLeft - el.clientLeft, y: (b.top - rr.top) / ky + el.scrollTop - el.clientTop, w: b.width / kx, h: b.height / ky }
    })
    const axis = axisOf(segs)
    const start = (b: Box) => (axis === 'x' ? b.x : b.y)
    const end = (b: Box) => (axis === 'x' ? b.x + b.w : b.y + b.h)
    const give = (room: number) => Math.min(GIVE[1], Math.max(GIVE[0], room))
    const cs2 = segs.map((s) => centre(s, axis))
    for (const x of els)
      if (!this.seen.has(x)) {
        this.seen.add(x)
        this.ro?.observe(x)
      }
    this.stale = false
    return (this.lay = {
      els,
      segs,
      axis,
      lo: Math.min(...cs2),
      hi: Math.max(...cs2),
      roomLo: give(Math.min(...segs.map(start))),
      roomHi: give((axis === 'x' ? el.scrollWidth : el.scrollHeight) - Math.max(...segs.map(end))),
      left: rr.left,
      top: rr.top,
      kx,
      ky,
    })
  }

  private along(e: PointerEvent, l: Layout) {
    return l.axis === 'x' ? (e.clientX - l.left) / l.kx + this.root.scrollLeft - this.root.clientLeft : (e.clientY - l.top) / l.ky + this.root.scrollTop - this.root.clientTop
  }

  private across(e: PointerEvent, l: Layout) {
    return l.axis === 'x' ? (e.clientY - l.top) / l.ky : (e.clientX - l.left) / l.kx
  }

  /** where the drop is now: from the plan's clock, from the finger, or the flat pill at rest */
  private now(): Drop {
    if (this.drop) return this.drop
    const axis = this.lay?.axis ?? 'x'
    if (this.frames) return momentOf(this.frames, Number(this.anims[0]?.currentTime ?? 0))
    return dropAt(this.box ? centre(this.box, axis) : 0)
  }

  /* ------------------------------------------------ the page says which item is chosen ------------------------------------------------ */

  /** after every render of the menu: the pill goes to the chosen item (nothing happens when it is there, or on its way) */
  sync() {
    const all = this.root.querySelectorAll<HTMLElement>(CHOSEN)
    const on = all.length ? all[all.length - 1]! : null
    const before = this.chosen
    this.chosen = on
    if (this.press) return
    if (!on) {
      this.stopFrames()
      this.box = null
      this.goal = null
      for (const f of this.ui.flat) delete f.dataset.on
      return
    }
    if (this.goal) {
      if (this.goal === on) {
        // the page has caught up with the press
        clearTimeout(this.wait)
        this.wait = 0
        if (this.live && !this.stale) return
        if (!this.live) this.goal = null
      } else if (this.wait && on === before) return
    }
    const l = this.remeasure()
    const next = l?.segs[l.els.indexOf(on)]
    if (!l || !next) return
    if (!this.live && sameBox(this.box, next)) return
    if (!this.box || (!this.live && before === on && (!this.goal || this.goal === on))) return this.place(next)
    this.go(on, before === on && this.live ? 'land' : 'slide')
  }

  /** the items changed size (a language, a count arriving, the window, the menu folding): the pill stays on its item */
  private resized() {
    this.stale = true
    if (this.press) return
    if (this.live && this.goal) {
      const l = this.remeasure()
      const b = l?.segs[l.els.indexOf(this.goal)]
      if (b && !sameBox(b, this.box)) this.go(this.goal, 'land')
      return
    }
    this.sync()
  }

  /** measures with the words at their own size */
  private remeasure() {
    if (this.live) {
      // the plan goes on from where the drop is; its keyframes are written again by the `go` that follows
      for (const x of this.lay?.els ?? []) for (const a of this.anims) if ((a.effect as KeyframeEffect | null)?.target === x) a.cancel()
      for (const x of this.lay?.els ?? []) x.style.transform = ''
    }
    return this.measure()
  }

  /** the flat pill on a box at once */
  private place(b: Box) {
    this.stopFrames()
    this.box = b
    this.stand(b)
  }

  private stand(b: Box) {
    const f = this.ui.flat[this.front]!
    const other = this.ui.flat[1 - this.front]!
    this.lay0(this.front, b)
    f.style.transform = transformOf(b, b)
    f.style.opacity = ''
    f.dataset.on = ''
    delete other.dataset.on
  }

  /** the one place where a flat pill gets a size: before a movement, never in one */
  private lay0(i: number, b: { w: number; h: number }) {
    if (sameSize(this.size[i]!, b)) return
    this.size[i] = { w: b.w, h: b.h }
    const s = this.ui.flat[i]!.style
    s.width = `${b.w}px`
    s.height = `${b.h}px`
  }

  /* ------------------------------------------------ a movement ------------------------------------------------ */

  /** sends the pill to an item. Without motion it is simply there. */
  private go(el: HTMLElement, kind: Course['kind']) {
    const motion = this.o.motion()
    const from = this.now()
    const l = this.stale || !this.lay || !this.lay.els.includes(el) ? this.remeasure() : this.lay
    const b = l?.segs[l.els.indexOf(el)]
    if (!l || !b) return
    this.goal = el
    if (motion === 'none' || !this.box) return this.place(b)
    this.run(l, from, b, motion === 'plain' ? 'plain' : kind)
  }

  private run(l: Layout, from: Drop, b: Box, kind: Course['kind']) {
    const { axis, segs } = l
    const { flat, body, rim } = this.ui
    const to = centre(b, axis)
    const lengthAt = (p: number) => {
      const s = boxAt(segs, axis, p)
      return axis === 'x' ? s.w : s.h
    }
    const frames = plan(from, { to, sizeAt: lengthAt, kind })
    // every second step is a keyframe (60 a second); the browser fills in between
    const picks = frames.filter((_, i) => i % 2 === 0 || i === frames.length - 1)
    const times = frames.map((_, i) => i).filter((i) => i % 2 === 0 || i === frames.length - 1)
    const end = frames.length - 1
    const boxes = picks.map((d) => dropBox(segs, axis, d, this.o.grow))
    const opts: KeyframeAnimationOptions = { duration: Math.max(1, end * STEP_MS), easing: 'linear', fill: 'both' }
    const old = this.anims
    const oldItems = this.lay?.els ?? []

    const a = this.front
    const swap = !sameSize(this.size[a]!, b)
    const z = swap ? 1 - a : a
    if (swap) this.lay0(z, b)
    // the other flat pill may still stand where an earlier movement began
    else delete flat[1 - a]!.dataset.on
    const start = picks[0]!.p
    const share = (d: Drop) => {
      const t = Math.abs(to - start) < 1 ? 1 : Math.min(1, Math.max(0, (d.p - start) / (to - start)))
      return t * t * (3 - 2 * t)
    }
    const key = (i: number, transform: string, opacity: number): Keyframe => ({ offset: end ? times[i]! / end : i, transform, opacity: +opacity.toFixed(3) })
    const anims: Animation[] = []
    const show = (el: HTMLElement, base: { w: number; h: number }, seen: (d: Drop) => number) => {
      el.dataset.on = ''
      el.style.opacity = ''
      anims.push(el.animate(boxes.map((v, i) => key(i, transformOf(base, v), seen(picks[i]!))), opts))
    }
    show(flat[a]!, this.size[a]!, (d) => (1 - glassAt(d.g)) * (swap ? 1 - share(d) : 1))
    if (swap) show(flat[z]!, this.size[z]!, (d) => (1 - glassAt(d.g)) * share(d))
    if (picks.some((d) => d.g > 0.01)) {
      this.layGlass(b, axis)
      show(body, this.glass, (d) => glassAt(d.g))
      show(rim, this.glass, (d) => glassAt(d.g))
      // the words the drop passes grow under it
      const grown = l.els
        .map((el, i) => ({ el, i, peak: Math.max(...picks.map((d) => magnifyAt(segs[i]!, axis, d, this.o.magnify))), end: i === l.els.indexOf(this.goal!) }))
        .filter((x) => x.peak > 1.004)
        .sort((x, y) => Number(y.end) - Number(x.end) || y.peak - x.peak)
        .slice(0, ITEMS_MAX)
      for (const { el, i } of grown) anims.push(el.animate(picks.map((d, n) => ({ offset: end ? times[n]! / end : n, transform: `scale(${magnifyAt(segs[i]!, axis, d, this.o.magnify).toFixed(4)})` })), opts))
    } else this.hideGlass()

    // the new keyframes are on before the old ones go: nothing is ever drawn in between
    for (const x of old) x.cancel()
    if (this.drop) for (const x of oldItems) x.style.transform = ''
    this.drop = null
    this.frames = frames
    this.anims = anims
    this.box = b
    this.front = z
    this.root.dataset.pillLive = ''
    const mine = anims[0]!
    if (kind !== 'hold') mine.onfinish = () => this.anims[0] === mine && this.landed()
  }

  /** flat again on its item: the glass and every layer of the movement go */
  private landed() {
    this.stopFrames()
    if (this.stale || (!this.wait && this.goal !== this.chosen)) this.sync()
  }

  private stopFrames() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
    if (this.box) this.stand(this.box)
    for (const a of this.anims) a.cancel()
    if (this.drop) for (const x of this.lay?.els ?? []) x.style.transform = ''
    this.anims = []
    this.frames = null
    this.drop = null
    this.hideGlass()
    delete this.root.dataset.pillLive
  }

  /**
   * The glass is laid out at the lifted size of one item (the one it goes to; in a drag, the one it is over), before it
   * moves: scaled far from its own size, its round ends would turn into flat ones.
   */
  private layGlass(b: Box, axis: Axis) {
    const { along, cross } = this.o.grow
    const g = axis === 'x' ? { w: b.w + along, h: b.h + cross } : { w: b.w + cross, h: b.h + along }
    if (sameSize(g, this.glass)) return
    this.glass = g
    for (const e of [this.ui.body, this.ui.rim]) {
      e.style.width = `${g.w}px`
      e.style.height = `${g.h}px`
    }
  }

  private hideGlass() {
    for (const e of [this.ui.body, this.ui.rim]) {
      delete e.dataset.on
      e.style.transform = ''
      e.style.opacity = ''
    }
  }

  /* ------------------------------------------------ the finger ------------------------------------------------ */

  private onDown = (e: PointerEvent) => {
    if (e.button !== 0 || !e.isPrimary || this.press || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    const target = e.target as Element | null
    if (!target || !this.root.contains(target) || !this.box) return
    const hit = target.closest?.<HTMLElement>(ITEM)
    const item = hit && this.root.contains(hit) ? hit : null
    const inner = target.closest?.(CONTROL)
    if (item) {
      if (item.matches('[disabled], [aria-disabled="true"]')) return
      // a button or link inside the item has its own job
      if (inner && inner !== item && item.contains(inner)) return
    } else if (inner && this.root.contains(inner)) return
    // at rest the items are measured afresh (the page may have scrolled); in a movement they are where they were
    const l = this.live && !this.stale && this.lay ? this.lay : this.remeasure()
    if (!l || l.els.length < 2) return
    const own = item ? l.els.indexOf(item) : -1
    if (item && own < 0) return
    const pointer = this.along(e, l)
    const idx = pressIndex(l.segs, l.axis, pointer, own)
    if (idx < 0) return
    clearTimeout(this.wait)
    this.wait = 0
    const menu = this.root.closest<HTMLElement>('aside') ?? this.root
    const p: Press = {
      id: e.pointerId,
      sx: e.clientX,
      sy: e.clientY,
      idx,
      off: !item,
      dragged: false,
      across0: this.across(e, l),
      grab: pointer - centre(l.segs[idx]!, l.axis),
      timer: 0,
      held: false,
      menu,
    }
    this.press = p
    // no text is selected while the pill is held: none starts, the menu's words cannot be picked (slidePill.css), and one left there goes
    menu.dataset.pillPress = ''
    document.addEventListener('selectstart', this.noSelect, true)
    const sel = getSelection()
    if (sel && !sel.isCollapsed && (menu.contains(sel.anchorNode) || menu.contains(sel.focusNode))) sel.removeAllRanges()
    addEventListener('pointermove', this.onMove)
    addEventListener('pointerup', this.onUp)
    addEventListener('pointercancel', this.onCancel)
    addEventListener('blur', this.back)
    document.addEventListener('visibilitychange', this.back)
    if (this.o.motion() !== 'full') return
    // the whole tap is under way before the finger is up: lift, travel, land. Beside the items it only lifts, where it stands
    const aim = p.off ? (this.goal ?? this.chosen) : l.els[idx]!
    if (!aim) return
    this.go(aim, 'tap')
    p.timer = window.setTimeout(() => {
      p.held = true
      this.go(aim, 'hold')
    }, HOLD_MS)
  }

  private onMove = (e: PointerEvent) => {
    const p = this.press
    const l = this.lay
    if (!p || !l || e.pointerId !== p.id) return
    const plain = this.o.motion() !== 'full'
    if (!p.dragged) {
      if (Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < DRAG_PX) return
      p.dragged = true
      clearTimeout(p.timer)
      try {
        // from here the press belongs to the track: the item's own click is muted and sent on release
        this.root.setPointerCapture(p.id)
      } catch {
        /* the pointer is already gone */
      }
      if (!plain) this.hold(l, this.along(e, l) - p.grab)
    }
    this.finger.along = this.along(e, l) - p.grab
    this.finger.across = this.across(e, l) - p.across0
    if (plain) {
      // effects off: the flat pill itself follows, one write per event
      const b = boxAt(l.segs, l.axis, this.finger.along)
      this.drop = dropAt(centre(b, l.axis))
      this.ui.flat[this.front]!.style.transform = transformOf(this.size[this.front]!, b)
    } else if (!this.raf) {
      this.last = performance.now()
      this.raf = requestAnimationFrame(this.follow)
    }
  }

  /** from the plan's keyframes to the finger, without a jump */
  private hold(l: Layout, along: number) {
    const d = this.now()
    this.finger.gap = d.p - along
    for (const e of [this.ui.body, this.ui.rim]) e.dataset.on = ''
    const old = this.anims
    this.drop = { ...d }
    this.frames = null
    this.anims = []
    this.root.dataset.pillLive = ''
    this.draw(l, this.drop)
    for (const a of old) a.cancel()
    this.last = performance.now()
  }

  /** a drag's frame: the drop under the finger, stretched by its speed */
  private follow = (t: number) => {
    this.raf = 0
    const d = this.drop
    const l = this.lay
    if (!d || !l || !this.press) return
    const ms = Math.min(50, Math.max(1, t - this.last))
    this.last = t
    this.finger.gap *= Math.exp(-ms / CATCH_MS)
    const was = d.p
    const p = rubber(this.finger.along + this.finger.gap, l.lo, l.hi, l.roomLo, l.roomHi)
    const v = d.v * 0.6 + ((p - was) / ms) * 1000 * 0.4
    const s = boxAt(l.segs, l.axis, p)
    const length = l.axis === 'x' ? s.w : s.h
    const q = d.q + (pullFor(this.finger.across) - d.q) * (1 - Math.exp(-ms / 40))
    this.drop = { p, v, ...rise(d, ms), ...jelly(d, stretchOf(v, length), ms), q, qv: 0 }
    this.draw(l, this.drop)
    // a finger that rests costs nothing: the next move starts the frames again
    const n = this.drop
    const still = Math.abs(this.finger.gap) < 0.1 && Math.abs(n.v) < 2 && Math.abs(n.s) < 0.003 && Math.abs(n.sv) < 0.05 && Math.abs(1 - n.g) < 0.004 && Math.abs(n.gv) < 0.05
    if (!still) this.raf = requestAnimationFrame(this.follow)
  }

  private draw(l: Layout, d: Drop) {
    this.layGlass(l.segs[nearestIndex(l.segs, l.axis, d.p)]!, l.axis)
    const b = dropBox(l.segs, l.axis, d, this.o.grow)
    const glass = glassAt(d.g)
    const t = transformOf(this.glass, b)
    for (const e of [this.ui.body, this.ui.rim]) {
      e.style.transform = t
      e.style.opacity = glass.toFixed(3)
    }
    const f = this.ui.flat[this.front]!
    f.style.transform = transformOf(this.size[this.front]!, b)
    f.style.opacity = (1 - glass).toFixed(3)
    l.els.forEach((el, i) => {
      const k = magnifyAt(l.segs[i]!, l.axis, d, this.o.magnify)
      const next = k > 1.0005 ? `scale(${k.toFixed(4)})` : ''
      if (el.style.transform !== next) el.style.transform = next
    })
  }

  private onUp = (e: PointerEvent) => {
    const p = this.press
    const l = this.lay
    if (!p || !l || e.pointerId !== p.id) return
    // a drag let go outside the menu opens nothing
    if (p.dragged) {
      this.muteUntil = performance.now() + 600
      const r = this.root.getBoundingClientRect()
      if (e.clientX < r.left - OUT_PX || e.clientX > r.right + OUT_PX || e.clientY < r.top - OUT_PX || e.clientY > r.bottom + OUT_PX) return this.back()
    }
    if (releaseOf(p.dragged, p.off) === 'back') return this.back()
    const full = this.o.motion() === 'full'
    const i = p.dragged ? nearestIndex(l.segs, l.axis, this.drop ? this.drop.p : this.finger.along) : p.idx
    const pick = l.els[i]
    this.endPress()
    if (!pick) return this.back()
    // a tap is already on its way and lands by itself; a hold or a drag is let go here
    if (p.dragged || p.held) this.go(pick, 'land')
    if (pick === this.chosen) return
    if (full || p.dragged)
      this.wait = window.setTimeout(() => {
        this.wait = 0
        if (this.goal !== this.chosen) this.sync()
      }, WAIT_MS)
    // a plain press ends in the item's own click; a drag was the track's, so the click is sent here
    if (p.dragged) pick.click()
  }

  private onCancel = (e: PointerEvent) => {
    if (this.press && e.pointerId === this.press.id) this.back()
  }

  /** the press came to nothing (cancelled, let go outside, the window lost it): the pill goes to the chosen item */
  private back = () => {
    if (this.press) this.endPress()
    const on = this.chosen
    if (!on) return
    if (this.live || this.goal !== on || this.o.motion() !== 'full') this.go(on, 'land')
  }

  private endPress() {
    const p = this.press
    if (!p) return
    this.press = null
    clearTimeout(p.timer)
    delete p.menu.dataset.pillPress
    removeEventListener('pointermove', this.onMove)
    removeEventListener('pointerup', this.onUp)
    removeEventListener('pointercancel', this.onCancel)
    removeEventListener('blur', this.back)
    document.removeEventListener('visibilitychange', this.back)
    document.removeEventListener('selectstart', this.noSelect, true)
    try {
      if (this.root.hasPointerCapture(p.id)) this.root.releasePointerCapture(p.id)
    } catch {
      /* already released */
    }
  }

  private noSelect = (e: Event) => {
    if (this.press) e.preventDefault()
  }

  private hush = (e: Event) => {
    if (this.press) e.preventDefault()
  }

  /** after a drag the browser's own click must not open anything twice */
  private onClick = (e: MouseEvent) => {
    if (e.isTrusted && performance.now() < this.muteUntil) {
      this.muteUntil = 0
      e.preventDefault()
      e.stopPropagation()
    }
  }
}

/** the press answers, per place: how much bigger than its item the lifted drop is (px), and how much the words grow */
export const PLACES = {
  /** a row of tabs or a bottom bar */
  full: { grow: { along: 20, cross: 14 }, magnify: MAGNIFY.item },
  /** a column of wide rows (a side menu) */
  rail: { grow: { along: 12, cross: 12 }, magnify: MAGNIFY.row },
} as const
