/**
 * The arithmetic of the liquid pill (ui/slidePill.tsx, ui/liquidLens.ts): where along the track it may go, which item it
 * lands on, and how the drop lifts, stretches and settles. Pure functions, no DOM. The same file is in the skill
 * «liquid-motion» (Agents-Hub/skills), for client dashboards.
 */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export type Axis = 'x' | 'y'

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t

/** the centre of a box along the axis */
export const centre = (b: Box, axis: Axis) => (axis === 'x' ? b.x + b.w / 2 : b.y + b.h / 2)

/** a row of items (tabs) slides across; a column of items (the side menu) slides down */
export function axisOf(segs: Box[]): Axis {
  if (segs.length < 2) return 'x'
  const xs = segs.map((s) => centre(s, 'x'))
  const ys = segs.map((s) => centre(s, 'y'))
  const spread = (v: number[]) => Math.max(...v) - Math.min(...v)
  return spread(xs) >= spread(ys) ? 'x' : 'y'
}

/** the item whose centre is closest to `pos` (a centre along the axis); -1 when there are none */
export function nearestIndex(segs: Box[], axis: Axis, pos: number): number {
  let best = -1
  let dist = Infinity
  segs.forEach((s, i) => {
    const d = Math.abs(centre(s, axis) - pos)
    if (d < dist) {
      dist = d
      best = i
    }
  })
  return best
}

/**
 * The pill's box with its centre at `pos` along the axis: between two items it takes the in-between size and place
 * (so it shows where it will land); `pos` is held between the first and the last item's centres. Items are sorted along
 * the axis first.
 */
export function boxAt(segs: Box[], axis: Axis, pos: number): Box {
  const sorted = [...segs].sort((a, b) => centre(a, axis) - centre(b, axis))
  const first = sorted[0]!
  const last = sorted[sorted.length - 1]!
  const p = clamp(pos, centre(first, axis), centre(last, axis))
  let i = 0
  while (i < sorted.length - 2 && centre(sorted[i + 1]!, axis) < p) i++
  const a = sorted[i]!
  const b = sorted[Math.min(i + 1, sorted.length - 1)]!
  const span = centre(b, axis) - centre(a, axis)
  const t = span > 0 ? (p - centre(a, axis)) / span : 0
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), w: lerp(a.w, b.w, t), h: lerp(a.h, b.h, t) }
}

/**
 * Which item a press takes hold of. On an item: that item. Anywhere else on the track (the menu's side padding, the gap
 * between two rows, the empty space under the last row): the item nearest along the axis, so the pill can be pulled from
 * any place in the menu (owner, 2026-12-14: a drag started beside the items selected the menu's words and the pill stayed).
 */
export function pressIndex(segs: Box[], axis: Axis, pointer: number, onItem: number): number {
  return onItem >= 0 ? onItem : nearestIndex(segs, axis, pointer)
}

/**
 * What letting go does: after a drag, open the item the pill is nearest to; a press that did not move opens the pressed
 * item by its own click, unless it started off the items (then nothing opens and the pill goes back).
 */
export function releaseOf(dragged: boolean, offItem: boolean): 'nearest' | 'own' | 'back' {
  if (dragged) return 'nearest'
  return offItem ? 'back' : 'own'
}

/**
 * Past the first or last item the pill gives a little (rubber band) but never leaves the track: `room` is the free space
 * between the end item and the track's edge on that side.
 */
export function rubber(pos: number, lo: number, hi: number, roomLo: number, roomHi: number): number {
  if (pos < lo) return lo - Math.min(Math.max(roomLo, 0), (lo - pos) * 0.18)
  if (pos > hi) return hi + Math.min(Math.max(roomHi, 0), (pos - hi) * 0.18)
  return pos
}

/**
 * How far the drop is pulled across the track for a pointer `d` px off its press point: a rubber band, so it follows
 * closely at first and gives less and less (never more than `max` px). Signed like `d`.
 */
export function pullFor(d: number, max = 5, soft = 26): number {
  return Math.sign(d) * max * (1 - Math.exp(-Math.abs(d) / soft))
}

/** the item's box under a centre that may sit past the first or last item (the bounce): the end item's size, moved */
export function boxNear(segs: Box[], axis: Axis, pos: number): Box {
  const inside = boxAt(segs, axis, pos)
  const c = centre(inside, axis)
  return axis === 'x' ? { ...inside, x: inside.x + (pos - c) } : { ...inside, y: inside.y + (pos - c) }
}

/** the tab a key goes to from tab `i` of `n` (arrows wrap, Home and End jump), or null for any other key */
export function keyTarget(i: number, n: number, key: string): number | null {
  if (n < 1) return null
  if (key === 'ArrowRight') return (i + 1) % n
  if (key === 'ArrowLeft') return (i - 1 + n) % n
  if (key === 'Home') return 0
  if (key === 'End') return n - 1
  return null
}

/* ---------------------------------------------------------------- the drop ---------------------------------------------------------------- */

/** a press still down after this long is a hold: the drop stays up until it is let go (a tap comes down by itself) */
export const HOLD_MS = 170
/** one step of the precomputed movement, ms (120 a second) */
export const STEP_MS = 1000 / 120
/** the longest movement, ms: whatever the numbers, the pill is down and flat by then */
export const MAX_MS = 1300

/**
 * The springs (k = stiffness, c = damping, mass 1). Below critical damping (2 * sqrt(k)) a value passes its target once
 * and comes back; that small pass is the soft settle.
 *  - travel: along the track. 90% of the way in about 150 ms, passes by about 2%
 *  - up:     the lift of a press. 90% in about 120 ms, so a finger gets its answer at once
 *  - down:   the drop coming to rest, slower than it rose
 *  - jelly:  the stretch. Looser than the travel, so after landing the drop is a touch short, then right
 *  - home:   the pull across the track going back
 *  - plain:  effects off: a slide with no lift, no stretch, no bounce
 */
export const SPRING = {
  travel: { k: 300, c: 27 },
  up: { k: 560, c: 36 },
  down: { k: 180, c: 20 },
  jelly: { k: 620, c: 27 },
  home: { k: 520, c: 30 },
  plain: { k: 520, c: 46 },
} as const

/** how much the stretch takes from speed (in the pill's own lengths per second), and its ends */
export const STRETCH = { gain: 0.036, max: 0.36, min: -0.09 } as const
/** how much the words under the drop grow at its middle */
export const MAGNIFY = { item: 0.075, row: 0.035 } as const

/** the drop at one moment: centre along the track, lift (0 flat … 1 up), stretch along the way, pull across, and their speeds per second */
export interface Drop {
  p: number
  v: number
  g: number
  gv: number
  s: number
  sv: number
  q: number
  qv: number
}

export const dropAt = (p: number): Drop => ({ p, v: 0, g: 0, gv: 0, s: 0, sv: 0, q: 0, qv: 0 })

/** one semi-implicit Euler step of a spring toward `to` */
const pull1 = (x: number, v: number, to: number, f: { k: number; c: number }, h: number): [number, number] => {
  const nv = v + (-f.k * (x - to) - f.c * v) * h
  return [x + nv * h, nv]
}

/** the stretch a speed asks for: measured in the pill's own lengths, so a 36 px menu row is as liquid as a 150 px tab */
export const stretchOf = (speed: number, size: number, gain: number = STRETCH.gain) => (size > 0 ? Math.min(STRETCH.max, (Math.abs(speed) / size) * gain) : 0)

/** the stretch follows its target on the loose spring (used by the plan and, step by step, by a drag) */
export function jelly(d: Drop, to: number, ms: number): Pick<Drop, 's' | 'sv'> {
  let { s, sv } = d
  for (let left = Math.min(ms, 64) / 1000; left > 1e-6; left -= 1 / 240) [s, sv] = pull1(s, sv, to, SPRING.jelly, Math.min(1 / 240, left))
  return { s: clamp(s, STRETCH.min, STRETCH.max), sv }
}

/** the lift of a held drop, step by step (a drag) */
export function rise(d: Drop, ms: number): Pick<Drop, 'g' | 'gv'> {
  let { g, gv } = d
  for (let left = Math.min(ms, 64) / 1000; left > 1e-6; left -= 1 / 240) [g, gv] = pull1(g, gv, 1, SPRING.up, Math.min(1 / 240, left))
  return { g, gv }
}

export interface Course {
  /** the centre to land on */
  to: number
  /** the pill's length along the track at a centre (the items differ) */
  sizeAt: (p: number) => number
  /** tap: up at once, down by itself when it arrives · hold: up and stays up · land: let go after a hold · slide: no lift (keyboard) · plain: effects off */
  kind: 'tap' | 'hold' | 'land' | 'slide' | 'plain'
}

/**
 * The whole movement from `from` to rest, worked out before it starts: a list of moments STEP_MS apart. The engine hands
 * it to the browser as keyframes, so the page can be busy and the drop still moves.
 */
export function plan(from: Drop, course: Course): Drop[] {
  const { to, kind, sizeAt } = course
  const out: Drop[] = [from]
  const way = Math.abs(to - from.p)
  const near = Math.max(2, way * 0.12)
  const move = kind === 'plain' ? SPRING.plain : SPRING.travel
  const gain = kind === 'plain' ? 0 : kind === 'slide' ? STRETCH.gain / 2 : STRETCH.gain
  const steps = Math.round(MAX_MS / STEP_MS)
  const sub = 2
  const h = STEP_MS / 1000 / sub
  let d = from
  let dropping = false
  for (let i = 1; i <= steps; i++) {
    let { p, v, g, gv, s, sv, q, qv } = d
    if (kind === 'land' || kind === 'tap') dropping ||= Math.abs(to - p) < near && (kind === 'land' || i * STEP_MS >= HOLD_MS)
    const lift = kind === 'hold' || ((kind === 'tap' || kind === 'land') && !dropping) ? 1 : 0
    for (let n = 0; n < sub; n++) {
      ;[p, v] = pull1(p, v, to, move, h)
      ;[g, gv] = pull1(g, gv, lift, lift > g ? SPRING.up : SPRING.down, h)
      ;[s, sv] = pull1(s, sv, stretchOf(v, sizeAt(p), gain), SPRING.jelly, h)
      ;[q, qv] = pull1(q, qv, 0, SPRING.home, h)
    }
    d = { p, v, g, gv, s: clamp(s, STRETCH.min, STRETCH.max), sv, q, qv }
    const still = Math.abs(p - to) < 0.15 && Math.abs(v) < 6 && Math.abs(g - lift) < 0.004 && Math.abs(gv) < 0.08 && Math.abs(s) < 0.003 && Math.abs(sv) < 0.08 && Math.abs(q) < 0.1
    const up = (kind === 'tap' || kind === 'land') && !dropping
    if ((still && !up) || i === steps) {
      out.push({ ...dropAt(to), g: kind === 'hold' ? 1 : 0 })
      break
    }
    out.push(d)
  }
  return out
}

/** the drop `ms` after a plan began */
export function momentOf(frames: Drop[], ms: number): Drop {
  const at = clamp(ms / STEP_MS, 0, frames.length - 1)
  const i = Math.min(Math.floor(at), frames.length - 1)
  const a = frames[i]!
  const b = frames[Math.min(i + 1, frames.length - 1)]!
  const t = at - i
  return { p: lerp(a.p, b.p, t), v: lerp(a.v, b.v, t), g: lerp(a.g, b.g, t), gv: lerp(a.gv, b.gv, t), s: lerp(a.s, b.s, t), sv: lerp(a.sv, b.sv, t), q: lerp(a.q, b.q, t), qv: lerp(a.qv, b.qv, t) }
}

/** how much bigger than its item the lifted drop is, in px: along the track and across it */
export interface Grow {
  along: number
  cross: number
}

/** a drop never gets thinner or wider across than this many px by stretching (a 240 px menu row would lose 36) */
const CROSS_MAX = 10

/** a lifted drop may stand out past the first and last item by its growth and this many px, never further (an action beside the track stays clear) */
const EDGE = 2

/** the box the drop is drawn in: the item's box at its centre, grown by the lift, stretched along the way and leaning into it */
export function dropBox(segs: Box[], axis: Axis, d: Drop, grow: Grow): Box {
  const flat = boxNear(segs, axis, d.p)
  const al = axis === 'x' ? flat.w : flat.h
  const cr = axis === 'x' ? flat.h : flat.w
  const along = (al + grow.along * d.g) * (1 + d.s)
  const cross = cr + grow.cross * d.g - clamp(cr * d.s * 0.42, -CROSS_MAX, CROSS_MAX) + Math.abs(d.q) * 0.9
  const pos = d.p + Math.sign(d.v) * Math.max(0, d.s) * al * 0.18
  const mid = (axis === 'x' ? flat.y + flat.h / 2 : flat.x + flat.w / 2) + d.q * 0.55
  // at the ends of the track the stretched drop presses against the edge and gets shorter, it does not run over it
  const out = (grow.along / 2) * Math.max(0, d.g) + EDGE
  const starts = segs.map((b) => (axis === 'x' ? b.x : b.y))
  const ends = segs.map((b) => (axis === 'x' ? b.x + b.w : b.y + b.h))
  const a = Math.max(pos - along / 2, Math.min(...starts) - out)
  const z = Math.min(pos + along / 2, Math.max(...ends) + out)
  return axis === 'x' ? { x: a, y: mid - cross / 2, w: z - a, h: cross } : { x: mid - cross / 2, y: a, w: cross, h: z - a }
}

/** how much of the glass shows (0 … 1) at a lift; the flat pill shows the rest, and at 0 only the flat pill is left */
export const glassAt = (g: number) => clamp(g * 1.7, 0, 1)

/** how much an item grows under the drop: most at the drop's middle, nothing once the drop has left it */
export function magnifyAt(seg: Box, axis: Axis, d: Drop, most: number): number {
  const size = axis === 'x' ? seg.w : seg.h
  const t = clamp(1 - Math.abs(d.p - centre(seg, axis)) / (size * 0.8), 0, 1)
  return 1 + most * clamp(d.g, 0, 1) * t * t * (3 - 2 * t)
}

/** the transform that draws box `v` on an element laid out at 0,0 with the size of `base` and its origin at the top left */
export function transformOf(base: { w: number; h: number }, v: Box): string {
  const kx = base.w > 0 ? v.w / base.w : 1
  const ky = base.h > 0 ? v.h / base.h : 1
  const t = `translate(${v.x.toFixed(2)}px, ${v.y.toFixed(2)}px)`
  return Math.abs(kx - 1) < 0.0005 && Math.abs(ky - 1) < 0.0005 ? t : `${t} scale(${kx.toFixed(4)}, ${ky.toFixed(4)})`
}
