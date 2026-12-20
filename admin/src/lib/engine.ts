/**
 * The one place where records become numbers. A number is always made together with its own list, so what a cell shows
 * and what it opens are the same records by construction. No React here: `npm test` runs it directly.
 */
import type { Column, Data, Entity, Measure, Option, Row, Tab } from './types.ts';
import { addDays, dayOf, mondayOf } from './format.ts';

/** The choice of one filter; `ex` = everything but these. */
export type Pick = { v: string[]; ex: boolean };
export type Scope = { from: string; to: string; picks: Record<string, Pick> };
export type By = 'avg' | 'med';

/** A finished number. `list` = exactly the records it counts; `value` is null when there is nothing to divide by. */
export type Result = {
  key: string;
  measure: Measure;
  kind: 'count' | 'ratio' | 'sum' | 'avg' | 'per';
  list: Row[];
  n: number;
  value: number | null;
  /** Ratio: how many records it is a share of. */
  den?: number;
  /** Per: the sum that was divided (the list holds the records it was divided by). */
  total?: number;
};

/** The day of a record by its entity's own date field: lets one table put spend (by day) and leads (by created) side by side. */
export const DAY = '@day';

export const columnOf = (e: Entity, key: string): Column | undefined => e.columns.find(c => c.key === key);
/** A field as text; records without it are grouped under ''. */
export const field = (r: Row, key: string) => (r[key] == null ? '' : String(r[key]));

const passes = (r: Row, picks: Scope['picks'], skip?: string) =>
  Object.entries(picks).every(([key, p]) => key === skip || !p.v.length || p.v.includes(field(r, key)) !== p.ex);

/** The records a page is about: inside the period, through every filter. `skip` leaves one filter out (for its own options). */
export function scoped(data: Data, entities: Record<string, Entity>, scope: Scope, tab: Pick_<Tab>, skip?: string): Data {
  const out: Data = {};
  for (const [name, e] of Object.entries(entities)) {
    const timed = tab.period !== false && e.date;
    out[name] = (data[name] ?? []).filter(r => {
      if (timed) { const d = dayOf(field(r, e.date!)); if (!d || d < scope.from || d > scope.to) return false; }
      return passes(r, scope.picks, skip);
    });
  }
  return out;
}
type Pick_<T extends { period?: boolean }> = { period?: T['period'] };

const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const quantile = (xs: number[], q: number) => { const s = [...xs].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.max(0, Math.ceil(q * s.length) - 1))]; };

export function makeEngine(entities: Record<string, Entity>, measures: Record<string, Measure>) {
  const get = (key: string): Measure => { const m = measures[key]; if (!m) throw new Error(`config: no metric «${key}»`); return m; };
  const listOf = (m: Measure, data: Data) => { const rows = data[m.entity] ?? []; return m.missing ? [] : m.test ? rows.filter(m.test) : rows; };

  /** The entities a metric reads: one, or two for a cost per record. */
  const entitiesOf = (key: string): string[] => { const m = get(key); return m.per ? [...new Set([get(m.per.sum).entity, get(m.per.count).entity])] : [m.entity]; };

  /** The number of a metric over these records, with its list. */
  function result(key: string, data: Data, by: By = 'avg'): Result {
    const measure = get(key);
    if (measure.per) {
      const sum = result(measure.per.sum, data), count = result(measure.per.count, data);
      return { key, measure, kind: 'per', list: count.list, n: count.n, total: sum.value ?? 0, value: count.n && !measure.missing ? (sum.value ?? 0) / count.n : null };
    }
    let list = listOf(measure, data);
    if (measure.avg) {
      list = list.filter(r => typeof r[measure.avg!] === 'number');       // a record that was not measured is not in the mean, nor in its list
      const xs = list.map(r => r[measure.avg!] as number);
      return { key, measure, kind: 'avg', list, n: list.length, value: !xs.length ? null : by === 'med' ? median(xs) : xs.reduce((a, b) => a + b, 0) / xs.length };
    }
    if (measure.sum) return { key, measure, kind: 'sum', list, n: list.length, value: measure.missing ? null : list.reduce((a, r) => a + (Number(r[measure.sum!]) || 0), 0) };
    if (measure.of) {
      const den = result(measure.of, data).n;
      return { key, measure, kind: 'ratio', list, n: list.length, den, value: den && !measure.missing ? list.length / den : null };
    }
    return { key, measure, kind: 'count', list, n: list.length, value: measure.missing ? null : list.length };
  }

  /** Every value of a field that the records have, with the records behind it. Fixed options keep their own order. */
  function groups(by: string, data: Data, used: string[], grain?: Grain): { id: string; label: string; color?: string; data: Data }[] {
    const map = new Map<string, Data>();
    const g = grain ?? null;
    for (const name of used) for (const r of data[name] ?? []) {
      const key = by === DAY ? entities[name]?.date ?? '' : by;
      const id = g ? bucket(dayOf(field(r, key)), g) : field(r, key);
      let d = map.get(id);
      if (!d) map.set(id, (d = Object.fromEntries(used.map(u => [u, [] as Row[]]))));
      d[name].push(r);
    }
    const options = optionsOf(by);
    const ids = [...map.keys()];
    if (g) ids.sort().reverse();
    else if (options) ids.sort((a, b) => place(options, a) - place(options, b));
    return ids.map(id => { const o = options?.find(x => x.value === id); return { id, label: o?.label ?? id, color: o?.color, data: map.get(id)! }; });
  }
  const place = (o: Option[], v: string) => { const i = o.findIndex(x => x.value === v); return i < 0 ? 999 : i; };

  function optionsOf(key: string): Option[] | undefined {
    for (const e of Object.values(entities)) { const o = columnOf(e, key)?.options; if (o) return o; }
  }
  const typeOf = (key: string) => { if (key === DAY) return 'date' as const; for (const e of Object.values(entities)) { const c = columnOf(e, key); if (c) return c.type; } };
  const labelOf = (key: string) => { if (key === DAY) return 'Sana'; for (const e of Object.values(entities)) { const c = columnOf(e, key); if (c) return c.label; } return key; };

  return { result, groups, optionsOf, typeOf, labelOf, entitiesOf, measure: get, entity: (name: string) => entities[name] };
}
export type Engine = ReturnType<typeof makeEngine>;

// ── time buckets ──
export type Grain = 'day' | 'week' | 'month';
export const bucket = (day: string, g: Grain) => (!day ? '' : g === 'day' ? day : g === 'week' ? mondayOf(day) : day.slice(0, 7));
/** Up to a month by day, up to four months by week, then by month. */
export function autoGrain(from: string, to: string): Grain {
  const days = (Date.parse(to) - Date.parse(from)) / 86_400_000;
  return days <= 31 ? 'day' : days <= 124 ? 'week' : 'month';
}
/** Every bucket of the period in order, the empty ones too: a line must not jump over a day without sales. */
export function buckets(from: string, to: string, g: Grain): string[] {
  const out: string[] = [];
  for (let d = from; d <= to && out.length < 800; d = addDays(d, 1)) { const b = bucket(d, g); if (out[out.length - 1] !== b) out.push(b); }
  return out;
}

/** What is wrong with a project's config, in words. Shown on the console in development and failed by `npm test`. */
export function problems(p: { brand?: { restyle?: boolean }; entities: Record<string, Entity>; measures: Record<string, Measure>; sections: { tabs: Tab[] }[] }): string[] {
  const out: string[] = [];
  if (!p.brand?.restyle) {
    for (const [k, m] of Object.entries(p.measures)) if (m.info) out.push(`metric ${k}: «info» («?») is only for a restyle that keeps the old screen's tooltip; a new dashboard has none`);
    for (const s of p.sections) for (const t of s.tabs) for (const b of t.blocks) if (b.info || b.note) out.push(`block ${b.title}: «info» / «note» (a «?» or a subtitle) is only for a restyle (brand.restyle: true)`);
  }
  const has = (e: string, f: string) => !!p.entities[e]?.columns.some(c => c.key === f);
  for (const [k, m] of Object.entries(p.measures)) {
    if (!p.entities[m.entity]) { out.push(`metric ${k}: no entity «${m.entity}»`); continue; }
    for (const f of [m.sum, m.avg]) if (f && !has(m.entity, f)) out.push(`metric ${k}: ${m.entity} has no column «${f}»`);
    if (m.per) {
      const [s, c] = [p.measures[m.per.sum], p.measures[m.per.count]];
      if (!s?.sum) out.push(`metric ${k}: «${m.per.sum}» must be a metric with \`sum\``);
      if (!c || c.sum || c.avg || c.of || c.per) out.push(`metric ${k}: «${m.per.count}» must be a plain count`);
      else if (c.entity !== m.entity) out.push(`metric ${k}: its entity must be «${c.entity}», the records it opens`);
    }
    if (m.of && !p.measures[m.of]) out.push(`metric ${k}: no metric «${m.of}»`);
    else if (m.of && p.measures[m.of].entity !== m.entity) out.push(`metric ${k}: «${m.of}» counts another entity, a share needs one`);
  }
  for (const s of p.sections) for (const t of s.tabs) {
    const used = new Set<string>();
    const ents = (k: string) => { const m = p.measures[k]; return !m ? [] : m.per ? [p.measures[m.per.sum]?.entity, p.measures[m.per.count]?.entity].filter(Boolean) as string[] : [m.entity]; };
    const metric = (k: string) => { if (p.measures[k]) ents(k).forEach(e => used.add(e)); else out.push(`page ${t.label}: no metric «${k}»`); };
    t.cards?.forEach(metric);
    for (const b of t.blocks) {
      const own: string[] = 'measures' in b ? b.measures : 'measure' in b ? [b.measure] : b.kind === 'stages' ? [b.time, b.now] : b.kind === 'longest' ? [b.time] : [];
      own.forEach(metric);
      const blockEnts = b.kind === 'matrix' ? [b.entity] : own.flatMap(ents);
      if (b.kind === 'matrix') used.add(b.entity);
      const dims = b.kind === 'matrix' ? [b.rows, b.cols] : b.kind === 'breakdown' ? b.tabs.map(x => x.by) : 'by' in b ? [b.by] : [];
      for (const d of dims) for (const e of new Set(blockEnts)) if (d === DAY ? !p.entities[e]?.date : !has(e, d)) out.push(`block ${b.title}: ${e} has no ${d === DAY ? 'date' : `column «${d}»`}`);
      if (b.kind === 'split') for (const v of [b.yes, b.no]) if (!blockEnts.some(e => p.entities[e]?.columns.find(c => c.key === b.by)?.options?.some(o => o.value === v))) out.push(`block ${b.title}: «${b.by}» has no option «${v}»`);
      if (b.kind === 'breakdown') {
        for (const k of b.bars ?? []) if (!b.measures.includes(k)) out.push(`block ${b.title}: bar column «${k}» is not one of its metrics`);
        if ((b.bars?.length ?? 0) > 2) out.push(`block ${b.title}: bars on at most 2 key columns, the rest are plain numbers (owner: many bars look busy)`);
      }
      if (b.kind === 'people' && b.measures.length > 5) out.push(`block ${b.title}: at most 5 metrics fit a phone, use «breakdown»`);
    }
    for (const f of t.filters) for (const e of used) if (!has(e, f)) out.push(`page ${t.label}: filter «${f}» does not reach ${e}`);
    // a two-answer card is short: beside a taller block it would leave an empty area (owner 2026-12-12), so pair it with its kind
    for (let i = 0, lines: Tab['blocks'][] = []; i <= t.blocks.length; i++) {
      const b = t.blocks[i], last = lines[lines.length - 1];
      if (b && b.half && last?.[0].half && last.length < 2) { last.push(b); continue; }
      if (last?.length === 2 && last.some(x => x.kind === 'split') && !last.every(x => x.kind === 'split')) out.push(`page ${t.label}: «${last[0].title}» and «${last[1].title}» share a row; put a two-answer card beside another two-answer card`);
      if (b) lines.push([b]);
    }
  }
  return out;
}
