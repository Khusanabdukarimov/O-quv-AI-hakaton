import type { CSSProperties } from 'react';
import { Activity } from 'lucide-react';
import { autoGrain, bucket, buckets, field } from '@/lib/engine';
import { engine, textOf } from '@/lib/project';
import { dayOf, dm, EMPTY, fmtNum } from '@/lib/format';
import { usePage } from '@/lib/page';
import { markOf } from '@/components/Num';
import { KpiCard } from '@/components/ui/glass';
import { InfoTip } from '@/components/ui/InfoTip';
import { Sparkline } from '@/components/Sparkline';

/** The headline numbers. Each card is one button; the line under the number is that metric's own history in the period. */
export function Cards({ keys, foot = 'trend' }: { keys: string[]; foot?: 'trend' | 'count' }) {
  const p = usePage(), { tr } = p;
  const n = keys.length, xl = n <= 6 ? n : Math.ceil(n / 2);
  return (
    <div className="kpi-flow" style={{ '--n-sm': Math.min(3, n), '--n-lg': n <= 4 ? n : 3, '--n-xl': xl } as CSSProperties}>
      {keys.map(key => {
        const r = p.result(key), m = r.measure, unit = tr(engine.entity(m.entity).unit);
        return (
          <KpiCard key={key} label={m.label} icon={m.icon ?? Activity} color={m.color} testId={`card-${key}`} mark={r.n ? markOf(r) : undefined} info={m.info && <InfoTip text={tr(m.info)} />} onOpen={r.n ? () => p.open(r) : undefined}>
            {/* --len lets a long amount («13,6 mln so'm») shrink to its card instead of running out of it */}
            <div className="kpi-num mt-auto whitespace-nowrap pt-2" style={{ '--len': (p.loading ? EMPTY : textOf(r, tr, true)).length } as CSSProperties}>{p.loading ? EMPTY : textOf(r, tr, true)}</div>
            {foot === 'count' ? (
              <div className="pt-3 text-[13px] tabular-nums text-text2">{p.loading ? EMPTY : r.kind === 'ratio' ? `${fmtNum(r.n)} / ${fmtNum(r.den)} ${unit}` : r.kind === 'count' ? unit : `${fmtNum(r.n)} ${unit}`}</div>
            ) : r.kind === 'ratio' ? (
              /* the trend line's height, so a bar card and a trend card stand level */
              <div className="mt-4 flex h-9 items-end"><div className="meter w-full"><span style={{ width: `${Math.min(1, r.value ?? 0) * 100}%`, background: m.color }} /></div></div>
            ) : <div className="pt-4"><History of={key} /></div>}
          </KpiCard>
        );
      })}
    </div>
  );
}

function History({ of }: { of: string }) {
  const p = usePage(), m = engine.measure(of), ents = engine.entitiesOf(of);
  if (ents.some(e => !engine.entity(e).date) || p.loading) return <div className="h-9" />;
  const g = autoGrain(p.scope.from, p.scope.to), ids = buckets(p.scope.from, p.scope.to, g);
  // each entity by its own date: a cost per lead needs the spend and the leads of the same day
  const by = new Map<string, typeof p.data>(ids.map(id => [id, Object.fromEntries(ents.map(e => [e, []]))]));
  for (const e of ents) for (const r of p.data[e] ?? []) by.get(bucket(dayOf(field(r, engine.entity(e).date!)), g))?.[e].push(r);
  const values = ids.map(id => p.result(of, by.get(id)!));
  return <Sparkline color={m.color} values={values.map(v => v.value ?? 0)} labels={ids.map(id => (g === 'month' ? id.split('-').reverse().join('.') : dm(id)))}
    format={v => textOf({ ...values[0], value: v }, p.tr, true)} />;
}
