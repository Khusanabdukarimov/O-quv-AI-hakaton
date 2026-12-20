import { createContext, useContext, useMemo, type ReactNode } from 'react';
import type { Data, Section, Tab } from './types';
import { engine } from './project';
import type { By, Result, Scope } from './engine';
import { partOf, useList, type ListPart } from '@/components/ListPanel';
import { useTr } from './i18n';

export type PageState = {
  section: Section;
  tab: Tab;
  /** The page's records, already inside the period and through every filter. */
  data: Data;
  scope: Scope;
  by: By;
  loading: boolean;
  /** The period and the picked filters in words; every list shows them. */
  crumbs: string[];
};
const Ctx = createContext<PageState | null>(null);
export const PageProvider = ({ value, children }: { value: PageState; children: ReactNode }) => <Ctx.Provider value={value}>{children}</Ctx.Provider>;

/** Everything a block needs: the records, the numbers made of them, and the ways to open a list. */
export function usePage() {
  const p = useContext(Ctx);
  if (!p) throw new Error('usePage must be used inside a page');
  const tr = useTr();
  const openList = useList();
  return useMemo(() => {
    const result = (key: string, data: Data = p.data) => engine.result(key, data, p.by);
    const label = (r: Result) => r.measure.label;
    /** The list of one number. `who` = the row it stands in. */
    const open = (r: Result, who?: string, name = tr(label(r))) => openList({ title: who ? `${who} · ${name}` : name, crumbs: p.crumbs, parts: [partOf(r, label(r), p.by)] });
    /** The full detail of a row: a tab per number that has something behind it. Shares repeat a list that is there already. */
    const openAll = (who: string, parts: ListPart[]) => {
      const some = parts.filter(x => !Array.isArray(x.rows) || x.rows.length);
      if (some.length) openList({ title: who, crumbs: p.crumbs, parts: some });
    };
    const partsOf = (keys: string[], data: Data) => keys.map(k => result(k, data)).filter(r => r.kind !== 'ratio' && r.kind !== 'per')
      .filter((r, i, all) => all.findIndex(x => x.measure.entity === r.measure.entity && x.n === r.n && x.list.every((row, j) => row === r.list[j])) === i)
      .map(r => partOf(r, label(r), p.by));
    return { ...p, tr, result, open, openAll, partsOf };
  }, [p, tr, openList]);
}
/** The name of a group: a person or a source as it is, a fixed option in the page's language. */
export const groupName = (g: { id: string; label: string }, isOption: boolean, tr: (s: string) => string) => (!g.id ? tr('Belgilanmagan') : isOption ? tr(g.label) : g.label);
