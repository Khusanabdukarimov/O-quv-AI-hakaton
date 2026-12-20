import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Section, Tab } from '@/lib/types';
import { scoped, field, type By, type Pick, type Scope } from '@/lib/engine';
import { engine } from '@/lib/project';
import { dayOf, dmy, startOfMonth, today } from '@/lib/format';
import { PageProvider, type PageState } from '@/lib/page';
import { useTr } from '@/lib/i18n';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { Page } from '@/components/Page';
import { SectionTabs } from '@/components/SectionTabs';
import { Field, FilterBar } from '@/components/FilterBar';
import { MultiSelect } from '@/components/ui/MultiSelect';
import { Segmented } from '@/components/ui/glass';
import { ErrorNote } from '@/components/Panel';
import { Cards } from '@/components/Cards';
import { Blocks } from '@/components/blocks';
import { load } from '@/project/data';
import { project } from '@/project/config';

const NOTHING: Pick = { v: [], ex: false };
const fresh = (): Scope => ({ from: startOfMonth(), to: today(), picks: {} });
/** One choice for the whole dashboard: it stays when the person changes the page, a reload starts afresh. */
let kept: Scope | null = null;

/** Every page of the dashboard is this one, filled from the config. */
export function DashPage({ section, tab }: { section: Section; tab: Tab }) {
  const tr = useTr();
  const q = useQuery({ queryKey: ['data'], queryFn: load, refetchInterval: 5 * 60_000 });
  const [s, setS] = useState<Scope>(() => kept ?? fresh());
  const set = (next: Partial<Scope>) => { kept = { ...s, ...next }; setS(kept); };
  const [saved, setBy] = useLocalStorage<By>('by', 'avg');
  const by: By = tab.median && saved === 'med' ? 'med' : 'avg';

  const all = q.data?.data;
  // a filter this page does not offer must not work here unseen
  const scope = useMemo<Scope>(() => ({ ...s, picks: Object.fromEntries(tab.filters.filter(k => s.picks[k]?.v.length).map(k => [k, s.picks[k]])) }), [s, tab]);
  const data = useMemo(() => scoped(all ?? {}, project.entities, scope, tab), [all, scope, tab]);
  const firstDay = useMemo(() => {
    const days = Object.entries(project.entities).flatMap(([name, e]) => (e.date ? (all?.[name] ?? []).map(r => dayOf(field(r, e.date!))) : [])).filter(Boolean);
    return days.length ? days.reduce((a, b) => (a < b ? a : b)) : startOfMonth();
  }, [all]);

  /** A field's values on this page under the other filters, plus what is picked already. */
  const used = useMemo(() => new Set([...(tab.cards ?? []), ...tab.blocks.flatMap(b => ('measures' in b ? b.measures : 'measure' in b ? [b.measure] : b.kind === 'stages' ? [b.time, b.now] : b.kind === 'longest' ? [b.time] : []))].flatMap(k => engine.entitiesOf(k)).concat(tab.blocks.flatMap(b => (b.kind === 'matrix' ? [b.entity] : [])))), [tab]);
  const nameOf = (key: string, v: string) => { const o = engine.optionsOf(key)?.find(x => x.value === v); return !v ? tr('Belgilanmagan') : o ? tr(o.label) : v; };
  const optionsFor = (key: string) => {
    const d = scoped(all ?? {}, project.entities, scope, tab, key), present = new Set(scope.picks[key]?.v ?? []);
    for (const name of used) for (const r of d[name] ?? []) present.add(field(r, key));
    const order = engine.optionsOf(key)?.map(o => o.value);
    return [...present].sort((a, b) => (order ? order.indexOf(a) - order.indexOf(b) : nameOf(key, a).localeCompare(nameOf(key, b)))).map(v => ({ value: v, label: nameOf(key, v) }));
  };
  const picked = tab.filters.filter(k => scope.picks[k]);
  const timed = tab.period !== false;
  const crumbs = [
    ...(timed ? [scope.from === scope.to ? dmy(scope.from) : `${dmy(scope.from)} – ${dmy(scope.to)}`] : [tr(tab.label)]),
    ...picked.map(k => `${tr(engine.labelOf(k))}: ${scope.picks[k].ex ? '≠ ' : ''}${scope.picks[k].v.map(v => nameOf(k, v)).join(', ')}`),
  ];
  const chips = picked.map(k => ({ key: k, label: `${tr(engine.labelOf(k))}: ${scope.picks[k].ex ? '≠ ' : ''}${scope.picks[k].v.map(v => nameOf(k, v)).join(', ')}`, onRemove: () => set({ picks: { ...s.picks, [k]: NOTHING } }) }));
  const fields = tab.filters.map(k => (
    <Field key={k} label={engine.labelOf(k)}>
      <MultiSelect values={s.picks[k]?.v ?? []} except={s.picks[k]?.ex} onChange={(v, ex) => set({ picks: { ...s.picks, [k]: v.length || ex ? { v, ex } : NOTHING } })} options={optionsFor(k)} />
    </Field>
  ));

  const state: PageState = { section, tab, data, scope, by, loading: q.isLoading, crumbs };
  return (
    <PageProvider value={state}>
      <Page title={section.label} icon={section.icon} updatedAt={q.data?.updatedAt}>
        {(section.tabs.length > 1 || tab.median) && (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionTabs section={section} />
            {tab.median && <Segmented label={tr("O'lchov")} value={by} onChange={setBy} options={[{ value: 'avg', label: tr("O'rtacha") }, { value: 'med', label: tr('Mediana') }]} />}
          </div>
        )}
        {timed ? <FilterBar start={s.from} end={s.to} onRange={(from, to) => set({ from, to })} onReset={() => set(fresh())} extraCount={picked.length} firstDay={firstDay} chips={chips}>{fields.length > 0 && fields}</FilterBar>
          : fields.length > 0 && <div className="grid grid-cols-2 gap-3 md:max-w-[560px]">{fields}</div>}
        {q.isError && <ErrorNote error={q.error} />}
        {!!tab.cards?.length && <Cards keys={tab.cards} foot={tab.cardFoot} />}
        <Blocks blocks={tab.blocks} />
      </Page>
    </PageProvider>
  );
}
