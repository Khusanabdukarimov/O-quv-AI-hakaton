import { useState } from 'react';
import type { Block } from '@/lib/types';
import { autoGrain, bucket, columnOf, field, quantile, type Grain, type Result } from '@/lib/engine';
import { engine, fieldText, textOf } from '@/lib/project';
import { addDays, dayOf, dm, dmy, EMPTY, fmtNum, fmtPct, today } from '@/lib/format';
import { groupName, usePage } from '@/lib/page';
import { EmptyNote, Panel } from '@/components/Panel';
import { HUE, Segmented } from '@/components/ui/glass';
import { markOf, NameButton, Num } from '@/components/Num';
import { cn } from '@/lib/utils';
import { BarGrid, type GridRow } from './BarGrid';
import { People } from './People';
import { Trend } from './Trend';

type Of<K extends Block['kind']> = Extract<Block, { kind: K }>;
const head = (b: Block) => ({ title: b.title, icon: b.icon, color: b.color, info: b.info, note: b.note });

/** People × stages: the count in each crossing. */
function Matrix({ b }: { b: Of<'matrix'> }) {
  const p = usePage(), { tr } = p;
  const rows0 = (p.data[b.entity] ?? []).filter(r => !b.test || b.test(r));
  const options = engine.optionsOf(b.cols);
  const ids = options?.map(o => o.value) ?? [...new Set(rows0.map(r => field(r, b.cols)))];
  const colName = (id: string) => { const o = options?.find(x => x.value === id); return groupName({ id, label: o?.label ?? id }, !!o, tr); };
  const cols = ids.map(id => ({ key: id, label: colName(id), color: b.color ?? HUE.blue }));   // one calm hue per table: the panel's
  const count = (list: typeof rows0): Result => ({ key: '', measure: { label: '', entity: b.entity, color: '' }, kind: 'count', list, n: list.length, value: list.length });
  const cells = (list: typeof rows0) => ids.map(id => count(list.filter(r => field(r, b.cols) === id)));
  const people = engine.typeOf(b.rows) === 'person';
  const groups = engine.groups(b.rows, { [b.entity]: rows0 }, [b.entity]).map(g => ({ id: g.id, name: groupName(g, !!engine.optionsOf(b.rows), tr), list: g.data[b.entity] })).sort((x, y) => y.list.length - x.list.length);
  const rows: (GridRow & { list: typeof rows0 })[] = groups.map(g => ({ ...g, cells: cells(g.list) }));
  const totals = cells(rows0);
  const parts = (list: typeof rows0) => [{ label: 'Hammasi', entity: b.entity, rows: list }, ...ids.map((id, i) => ({ label: cols[i].label, entity: b.entity, rows: list.filter(r => field(r, b.cols) === id) }))];
  return (
    <Panel {...head(b)} flush>
      {p.loading || !rows.length ? <EmptyNote loading={p.loading} /> : (
        <BarGrid nameLabel={tr(b.rowsLabel)} cols={cols} rows={rows} totals={totals} people={people}
          onCell={(r, i) => p.open(r.cells[i], r.name, cols[i].label)} onRow={r => p.openAll(r.name, parts((r as typeof rows[number]).list))}
          onTotal={i => p.open(totals[i], tr('Jami'), cols[i].label)} onAll={() => p.openAll(tr('Jami'), parts(rows0))} />
      )}
    </Panel>
  );
}

const GRAINS: { value: Grain | 'auto'; label: string }[] = [{ value: 'auto', label: 'Avto' }, { value: 'day', label: 'Kun' }, { value: 'week', label: 'Hafta' }, { value: 'month', label: 'Oy' }];
const bucketName = (id: string, g: Grain) => (g === 'day' ? dmy(id) : g === 'week' ? `${dm(id)} – ${dmy(addDays(id, 6))}` : id.split('-').reverse().join('.'));

/** One set of metrics by person, by date or by source: a tab per cut. */
function Breakdown({ b }: { b: Of<'breakdown'> }) {
  const p = usePage(), { tr } = p;
  const [at, setAt] = useState(b.tabs[0].by);
  const [pick, setPick] = useState<Grain | 'auto'>('auto');
  const tab = b.tabs.find(t => t.by === at) ?? b.tabs[0];
  const type = engine.typeOf(tab.by), dated = type === 'date';
  const grain = dated ? (pick === 'auto' ? autoGrain(p.scope.from, p.scope.to) : pick) : undefined;
  const used = [...new Set(b.measures.flatMap(k => engine.entitiesOf(k)))];
  const cells = (data: typeof p.data) => b.measures.map(k => p.result(k, data));
  const totals = cells(p.data);
  // one calm hue per table (the panel's); bars only on the 1-2 key columns (`bars`, else the first count or sum), the rest
  // are plain numbers; costs and averages never get a bar
  const keyCols = b.bars ?? b.measures.filter((_, i) => ['count', 'sum'].includes(totals[i].kind)).slice(0, 1);
  const cols = b.measures.map((k, i) => ({ key: k, label: tr(engine.measure(k).label), color: b.color ?? HUE.blue, bar: keyCols.includes(k) && !['per', 'avg'].includes(totals[i].kind) }));
  const rows = engine.groups(tab.by, p.data, used, grain)
    .map(g => ({ id: g.id, name: grain && g.id ? bucketName(g.id, grain) : groupName(g, !!engine.optionsOf(tab.by), tr), data: g.data, cells: cells(g.data) }))
    .filter(r => r.cells.some(c => c.n));                                   // a row of zeros says nothing
  if (!dated && !engine.optionsOf(tab.by)) rows.sort((x, y) => (y.cells[0].value ?? 0) - (x.cells[0].value ?? 0));
  return (
    <Panel {...head(b)} flush right={(dated || b.tabs.length > 1) && (
      <>
        {dated && <Segmented label={tr('Sana')} size="xs" value={pick} onChange={setPick} options={GRAINS.map(g => ({ value: g.value, label: tr(g.label) }))} />}
        {b.tabs.length > 1 && <Segmented label={tr(b.title)} value={tab.by} onChange={setAt} options={b.tabs.map(t => ({ value: t.by, label: tr(t.label) }))} />}
      </>
    )}>
      {p.loading || !rows.length ? <EmptyNote loading={p.loading} /> : (
        <BarGrid nameLabel={tr(engine.labelOf(tab.by))} cols={cols} rows={rows} totals={totals} people={type === 'person'}
          onCell={(r, i) => p.open(r.cells[i], r.name)} onRow={r => p.openAll(r.name, p.partsOf(b.measures, (r as typeof rows[number]).data))}
          onTotal={i => p.open(totals[i], tr('Jami'))} onAll={() => p.openAll(tr('Jami'), p.partsOf(b.measures, p.data))} />
      )}
    </Panel>
  );
}

/** Shortest, average and longest time. Min and max open the records that hold them. */
function TimeBar({ b }: { b: Of<'timebar'> }) {
  const p = usePage(), { tr } = p;
  const r = p.result(b.measure), f = r.measure.avg!;
  const xs = r.list.map(x => x[f] as number), min = Math.min(...xs), max = Math.max(...xs);
  const only = (v: number): Result => { const list = r.list.filter(x => x[f] === v); return { ...r, list, n: list.length, value: v }; };
  const parts = r.n ? [{ label: 'Min', r: only(min), color: HUE.green }, { label: p.by === 'med' ? 'Mediana' : "O'rtacha", r, color: HUE.orange }, { label: 'Maks', r: only(max), color: HUE.red }] : [];
  return (
    <Panel {...head(b)}>
      {!parts.length ? <EmptyNote loading={p.loading} /> : (
        <div className="-mx-2 grid gap-x-4 gap-y-1 sm:grid-cols-3">
          {parts.map(x => (
            <button key={x.label} type="button" {...markOf(x.r)} onClick={() => p.open(x.r, tr(b.title), tr(x.label))} className="rounded-[14px] px-2 py-2 text-left transition-colors hover:bg-[var(--fill-hover)]">
              <span className="mb-2 flex items-baseline justify-between gap-3">
                <span className="text-[13px] font-medium text-text2">{tr(x.label)}</span>
                <span className="text-[17px] font-bold tabular-nums tracking-[-0.01em]">{fieldText(x.r.value, r.measure.entity, f, tr)}</span>
              </span>
              <span className="meter block !h-2"><span style={{ width: `${((x.r.value ?? 0) / (max || 1)) * 100}%`, background: x.color }} /></span>
            </button>
          ))}
        </div>
      )}
    </Panel>
  );
}

/** Time in each stage, how many passed it, how many stand in it now, its share of all the time. */
function Stages({ b }: { b: Of<'stages'> }) {
  const p = usePage(), { tr } = p;
  const [sort, setSort] = useState<'funnel' | 'share'>('funnel');
  const m = engine.measure(b.time), sum = (r: Result) => r.list.reduce((a, x) => a + (x[m.avg!] as number), 0);
  const all = sum(p.result(b.time)) || 1;
  const used = [...new Set([m.entity, engine.measure(b.now).entity])];
  const rows = engine.groups(b.by, p.data, used).map(g => { const time = p.result(b.time, g.data); return { ...g, name: groupName(g, !!engine.optionsOf(b.by), tr), time, now: p.result(b.now, g.data), share: sum(time) / all }; }).filter(s => s.time.n || s.now.n);
  if (sort === 'share') rows.sort((x, y) => y.share - x.share);
  const max = Math.max(1e-9, ...rows.map(s => s.time.value ?? 0)), top = Math.max(1e-9, ...rows.map(s => s.share));
  const unit = tr(p.by === 'med' ? 'Mediana' : "O'rtacha");
  return (
    <Panel {...head(b)} flush right={<Segmented label={tr('Saralash')} value={sort} onChange={setSort} options={[{ value: 'funnel', label: tr('Voronka tartibi') }, { value: 'share', label: tr("Vaqt ulushi bo'yicha") }]} />}>
      {p.loading || !rows.length ? <EmptyNote loading={p.loading} /> : (
        <div>
          <table className="gt max-md:!block" data-table>
            <thead className="max-md:hidden">
              <tr>
                <th className="w-[172px] !pl-5 lg:w-[220px]">{tr(b.label)}</th>
                <th>{unit}</th>
                <th className="w-[84px] !text-right lg:w-[110px]">{tr("O'tgan")}</th>
                <th className="w-[76px] !text-right lg:w-[110px]">{tr('Hozir')}</th>
                <th className="w-[124px] !pr-5 !text-right lg:w-[170px]">{tr('Vaqt ulushi')}</th>
              </tr>
            </thead>
            <tbody className="gt-hover max-md:!block">
              {rows.map(s => {
                const color = s.color ?? HUE.gray;
                const detail = () => p.openAll(s.name, p.partsOf([b.time, b.now], s.data));
                const list = () => p.open(s.time, s.name), now = () => p.open(s.now, s.name);
                const passed: Pick<Result, 'kind' | 'n' | 'value'> = { kind: 'count', n: s.time.n, value: s.time.n }, part = { kind: 'ratio' as const, n: s.time.n, value: s.share };
                return (
                  <tr key={s.id} onClick={detail} className="max-md:grid max-md:grid-cols-3 max-md:border-b max-md:border-border max-md:px-2 max-md:py-2 max-md:[&>td]:!border-0">
                    <td className="max-md:col-span-3 max-md:!px-2 max-md:!py-1.5 md:!pl-5">
                      <NameButton title={s.name} onOpen={detail}><span className="flex items-center gap-2 font-medium"><span aria-hidden className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: color }} />{s.name}</span></NameButton>
                    </td>
                    <td className="max-md:col-span-3 max-md:!px-2">
                      <div className="flex items-center gap-3">
                        <div className="meter !h-3 min-w-[48px] flex-1"><span style={{ width: `${((s.time.value ?? 0) / max) * 100}%`, background: color }} /></div>
                        <span className="w-[112px] shrink-0 text-right font-semibold"><Num r={s.time} onOpen={list}>{textOf(s.time, tr)}</Num></span>
                      </div>
                    </td>
                    <td className="num max-md:!px-2 max-md:!py-3 max-md:!text-left"><Small>{tr("O'tgan")}</Small><Num r={passed} onOpen={list}>{fmtNum(s.time.n)}</Num></td>
                    <td className="num max-md:!px-2 max-md:!py-3 max-md:!text-left"><Small>{tr('Hozir')}</Small><Num r={s.now} onOpen={now}>{textOf(s.now, tr)}</Num></td>
                    <td className="max-md:!px-2 max-md:!py-3 md:!pr-5">
                      <div className="flex items-center gap-3 max-md:gap-0">
                        <div className="meter flex-1 max-lg:hidden"><span style={{ width: `${(s.share / top) * 100}%`, background: HUE.gray }} /></div>
                        <Small>{tr('Vaqt ulushi')}</Small>
                        <span className="text-right font-semibold md:ml-auto md:w-[48px]"><Num r={part} onOpen={list}>{fmtPct(s.share, 1)}</Num></span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Panel>
  );
}
/** A phone shows the heading beside its number, because the table's head is gone there. */
const Small = ({ children }: { children: string }) => <span className="mr-1.5 text-[12px] font-normal text-text2 md:hidden">{children}</span>;

/** The usual time inside the long one: 95 of 100 records are within the light bar. */
function Longest({ b }: { b: Of<'longest'> }) {
  const p = usePage(), { tr } = p;
  const m = engine.measure(b.time), color = b.color ?? HUE.orange, faint = `color-mix(in srgb, ${color} 34%, transparent)`;
  const rows = engine.groups(b.by, p.data, [m.entity]).map(g => ({ g, r: p.result(b.time, g.data) })).filter(x => x.r.n)
    .map(x => ({ ...x, name: groupName(x.g, !!engine.optionsOf(b.by), tr), p95: quantile(x.r.list.map(r => r[m.avg!] as number), 0.95) }));
  const max = Math.max(1e-9, ...rows.map(x => Math.max(x.p95, x.r.value ?? 0)));
  const key = (c: string, text: string) => <span className="inline-flex items-center gap-1.5"><span aria-hidden className="h-2 w-4 rounded-full" style={{ background: c }} />{text}</span>;
  return (
    <Panel {...head(b)} right={<span className="flex items-center gap-x-4 text-[12.5px] text-text2">{key(color, tr(p.by === 'med' ? 'Mediana' : "O'rtacha"))}{key(faint, '95%')}</span>}>
      {p.loading || !rows.length ? <EmptyNote loading={p.loading} /> : (
        <div className="-mx-2.5">
          {rows.map(x => (
            <button key={x.g.id} type="button" {...markOf(x.r)} onClick={() => p.open(x.r, x.name)} className="block w-full rounded-[14px] px-2.5 py-[9px] text-left transition-colors hover:bg-[var(--fill-hover)]">
              <span className="mb-1.5 flex items-baseline justify-between gap-3 text-[13.5px]"><span className="text-text2">{x.name}</span><b className="whitespace-nowrap font-semibold tabular-nums">{fieldText(x.p95, m.entity, m.avg!, tr)}</b></span>
              <span className="relative block h-2.5 overflow-hidden rounded-full" style={{ background: 'var(--fill)' }}>
                <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${(x.p95 / max) * 100}%`, background: faint }} />
                <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${((x.r.value ?? 0) / max) * 100}%`, background: color }} />
              </span>
            </button>
          ))}
        </div>
      )}
    </Panel>
  );
}

/**
 * A field with many answers: ONE ranked list, biggest first. Each row is one button: the full name, the bar inline, the
 * count and its share of the total. The total stands in the head and opens every record.
 */
function Bars({ b }: { b: Of<'bars'> }) {
  const p = usePage(), { tr } = p;
  const total = p.result(b.measure), color = b.color ?? total.measure.color;
  const rows = engine.groups(b.by, { [total.measure.entity]: total.list }, [total.measure.entity]).map(g => ({ id: g.id, name: groupName(g, !!engine.optionsOf(b.by), tr), r: p.result(b.measure, g.data) }))
    .sort((x, y) => Number(!x.id) - Number(!y.id) || (y.r.value ?? 0) - (x.r.value ?? 0));   // «Belgilanmagan» (no answer) always last
  const max = Math.max(1e-9, ...rows.map(x => x.r.value ?? 0));
  return (
    <Panel {...head(b)} flush right={!!total.n && (
      <button type="button" {...markOf(total)} onClick={() => p.open(total, undefined, tr(b.title))} className="chip pressable tabular-nums hover:text-text">{tr('Jami')} {textOf(total, tr, true)}</button>
    )}>
      {p.loading || !rows.length ? <EmptyNote loading={p.loading} /> : (
        <div className="px-1.5 pb-3 md:px-2.5" data-ranked>
          {rows.map(x => (
            <button key={x.id} type="button" {...markOf(x.r)} onClick={() => p.open(x.r, tr(b.title), x.name)}
              className="grid w-full grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-3 gap-y-1.5 rounded-[14px] px-2.5 py-2 text-left text-[13.5px] transition-colors hover:bg-[var(--fill-hover)] sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto_auto]">
              <span className="min-w-0 break-words text-text">{x.name}</span>
              <span className="meter col-span-3 row-start-2 block sm:col-span-1 sm:row-start-auto"><span style={{ width: `${((x.r.value ?? 0) / max) * 100}%`, background: color }} /></span>
              <b className="min-w-[2.5ch] whitespace-nowrap text-right font-semibold tabular-nums">{textOf(x.r, tr)}</b>
              <span className="w-[52px] whitespace-nowrap text-right tabular-nums text-text2">{total.value ? fmtPct((x.r.value ?? 0) / total.value, 0) : EMPTY}</span>
            </button>
          ))}
        </div>
      )}
    </Panel>
  );
}

/**
 * A field with two answers, calm (owner 2026-12-12: "can we illustrate more calmer"): the «Ha» share as the headline
 * (28 / 600, ink) with «Ha · 22 ta» beside it, one 8 px rounded bar (Ha in the hue at 85 %, Yo'q light neutral,
 * Belgilanmagan very faint, 2 px gaps), then one compact row per answer. The bar is a picture only; the headline, the rows
 * and «Jami» open the lists. The card is as tall as its content: pair two-answer cards with each other.
 */
function Split({ b }: { b: Of<'split'> }) {
  const p = usePage(), { tr } = p;
  const total = p.result(b.measure);
  const of = (v: string | null) => { const list = total.list.filter(r => (v == null ? ![b.yes, b.no].includes(field(r, b.by)) : field(r, b.by) === v)); return { ...total, kind: 'count' as const, list, n: list.length, value: list.length, den: undefined }; };
  const name = (v: string) => groupName({ id: v, label: engine.optionsOf(b.by)?.find(o => o.value === v)?.label ?? v }, true, tr);
  const hue = b.color ?? HUE.green;
  const parts = [
    { id: b.yes, label: name(b.yes), r: of(b.yes), color: `color-mix(in srgb, ${hue} 85%, transparent)` },
    { id: b.no, label: name(b.no), r: of(b.no), color: 'var(--split-no)' },
    { id: '', label: tr('Belgilanmagan'), r: of(null), color: 'var(--split-none)' },
  ].filter(x => x.r.n || x.id);
  const yes = parts[0];
  const share = (n: number) => (total.n ? n / total.n : 0);
  const open = (x: typeof yes) => p.open(x.r, tr(b.title), x.label);
  return (
    <Panel {...head(b)} right={!!total.n && (
      <button type="button" {...markOf(total)} onClick={() => p.open(total, undefined, tr(b.title))} className="chip pressable tabular-nums hover:text-text">{tr('Jami')} {fmtNum(total.n)}</button>
    )}>
      {p.loading || !total.n ? <EmptyNote loading={p.loading} /> : (
        <div data-split>
          <button type="button" {...markOf(yes.r)} onClick={() => yes.r.n && open(yes)} aria-label={`${yes.label}: ${fmtNum(yes.r.n)}`}
            className={cn('-mx-1.5 flex items-baseline gap-2.5 rounded-[12px] px-1.5 py-0.5 text-left transition-colors [@media(pointer:coarse)]:min-h-[40px] [@media(pointer:coarse)]:items-center', yes.r.n ? 'hover:bg-[var(--fill-hover)]' : 'cursor-default')}>
            <span className="text-[28px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-text">{fmtPct(share(yes.r.n), 0)}</span>
            <span className="text-[13.5px] tabular-nums text-text2">{`${yes.label} · ${fmtNum(yes.r.n)} ${tr('ta')}`.trim()}</span>
          </button>
          <div aria-hidden className="mt-3 flex h-2 w-full gap-[2px]">
            {parts.filter(x => x.r.n).map(x => <span key={x.id} className="h-full min-w-[4px] rounded-full" style={{ flex: `${x.r.n} 1 0`, background: x.color }} />)}
          </div>
          <div className="-mx-2.5 mt-2.5">
            {parts.map(x => (
              <button key={x.id} type="button" {...(x.r.n ? markOf(x.r) : {})} onClick={() => x.r.n && open(x)} disabled={!x.r.n}
                className="flex min-h-[34px] w-full items-center gap-2.5 rounded-[12px] px-2.5 text-left text-[13.5px] transition-colors enabled:hover:bg-[var(--fill-hover)] disabled:cursor-default [@media(pointer:coarse)]:min-h-[44px]">
                <span aria-hidden className="h-2 w-2 shrink-0 rounded-full" style={{ background: x.color }} />
                <span className="min-w-0 flex-1 break-words text-text2">{x.label}</span>
                <span className={cn('font-semibold tabular-nums', x.r.n ? 'text-text' : 'text-text3')}>{fmtNum(x.r.n)}</span>
                <span className="w-[44px] text-right tabular-nums text-text3">{fmtPct(share(x.r.n), 0)}</span>
              </button>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}

/** One point per day, week or month; a click on the chart opens that point's records. */
function TrendBlock({ b }: { b: Of<'trend'> }) {
  const p = usePage(), { tr } = p;
  const m = engine.measure(b.measure), date = engine.entity(m.entity).date!;
  const rows = p.data[m.entity] ?? [];
  const from = p.tab.period === false ? rows.map(r => dayOf(field(r, date))).filter(Boolean).sort()[0] ?? today() : p.scope.from, to = p.tab.period === false ? today() : p.scope.to;
  const g = autoGrain(from, to);
  return (
    <Panel {...head(b)}>
      {p.loading || !p.result(b.measure).n ? <EmptyNote loading={p.loading} /> : (
        <Trend color={b.color ?? m.color} from={from} to={to} grain={g}
          at={id => p.result(b.measure, { ...p.data, [m.entity]: rows.filter(r => bucket(dayOf(field(r, date)), g) === id) })}
          name={id => bucketName(id, g)} text={(r, short) => textOf(r, tr, short)} axis={v => (columnOf(engine.entity(m.entity), m.avg ?? m.sum ?? '') ? fieldText(v, m.entity, (m.avg ?? m.sum)!, tr, true) : m.of ? fmtPct(v, 0) : fmtNum(v))}
          onOpen={(r, name) => p.open(r, tr(b.title), name)} />
      )}
    </Panel>
  );
}

export function BlockView({ b }: { b: Block }) {
  switch (b.kind) {
    case 'matrix': return <Matrix b={b} />;
    case 'breakdown': return <Breakdown b={b} />;
    case 'people': return <People b={b} />;
    case 'timebar': return <TimeBar b={b} />;
    case 'stages': return <Stages b={b} />;
    case 'longest': return <Longest b={b} />;
    case 'bars': return <Bars b={b} />;
    case 'split': return <Split b={b} />;
    case 'trend': return <TrendBlock b={b} />;
    case 'custom': return <b.render block={b} />;
  }
}

/** Every block in its order; neighbours marked `half` stand side by side on a wide screen. */
export function Blocks({ blocks }: { blocks: Block[] }) {
  const lines: Block[][] = [];
  for (const b of blocks) { const last = lines[lines.length - 1]; if (b.half && last?.[0].half && last.length < 2) last.push(b); else lines.push([b]); }
  return <>{lines.map((l, i) => <div key={i} className={cn('grid gap-4 [&>*]:min-w-0', l.length > 1 && 'lg:grid-cols-2')}>{l.map(b => <BlockView key={b.title} b={b} />)}</div>)}</>;
}
