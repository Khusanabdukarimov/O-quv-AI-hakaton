import { project } from '@/project/config';
import { makeEngine, problems, type Result } from './engine';
import { fmtHours, fmtMoney, fmtNum, fmtPct, setTimeZone, type Tr } from './format';

setTimeZone(project.brand.timeZone);
export const engine = makeEngine(project.entities, project.measures);
if (import.meta.env.DEV) for (const p of problems(project)) console.error(p);

/** A field's value in the words of its column: hours, money or a plain number. */
export function fieldText(v: number | null, entity: string, key: string, tr: Tr, short = false) {
  const type = project.entities[entity].columns.find(c => c.key === key)?.type;
  return type === 'hours' ? fmtHours(v, tr) : type === 'money' && short ? fmtMoney(v, project.brand.currency, tr) : fmtNum(v == null ? v : type === 'money' ? Math.round(v) : v);
}
/** The text of a number. `short` is for cards, where a long amount would not fit. */
export function textOf(r: Result, tr: Tr, short = false) {
  const { measure: m } = r;
  if (r.kind === 'per') { const s = engine.measure(m.per!.sum); return fieldText(r.value, s.entity, s.sum!, tr, short); }
  return r.kind === 'ratio' ? fmtPct(r.value) : r.kind === 'count' ? fmtNum(r.value) : fieldText(r.value, m.entity, (m.sum ?? m.avg)!, tr, short);
}
