import { useState } from 'react';
import { ArrowDown, ArrowUp } from 'lucide-react';
import type { Block } from '@/lib/types';
import { engine, textOf } from '@/lib/project';
import type { Result } from '@/lib/engine';
import { groupName, usePage } from '@/lib/page';
import { EmptyNote, Panel } from '@/components/Panel';
import { Avatar } from '@/components/ui/glass';
import { NameButton, Num } from '@/components/Num';
import { cn } from '@/lib/utils';

/**
 * Plain numbers per person, sortable by any heading. A number opens its list, the name (and any other place of the row)
 * the person's full detail. Below 1024 px a person takes two lines, so nothing scrolls sideways.
 */
export function People({ b }: { b: Extract<Block, { kind: 'people' }> }) {
  const p = usePage(), { tr } = p;
  const [sort, setSort] = useState<{ key: string; desc: boolean }>({ key: b.measures[0], desc: true });
  const used = [...new Set(b.measures.flatMap(k => engine.entitiesOf(k)))];
  const people = engine.typeOf(b.by) === 'person';
  const cells = (data: typeof p.data) => Object.fromEntries(b.measures.map(k => [k, p.result(k, data)])) as Record<string, Result>;
  const rows = engine.groups(b.by, p.data, used).map(g => ({ id: g.id, name: groupName(g, !!engine.optionsOf(b.by), tr), data: g.data, cells: cells(g.data) })).filter(r => b.measures.some(k => r.cells[k].n));
  const byName = (x: (typeof rows)[number], y: (typeof rows)[number]) => x.name.localeCompare(y.name);
  rows.sort((x, y) => (sort.key === 'name' ? byName(x, y) * (sort.desc ? -1 : 1) : ((x.cells[sort.key].value ?? -1) - (y.cells[sort.key].value ?? -1)) * (sort.desc ? -1 : 1) || byName(x, y)));
  const totals = cells(p.data);

  const heading = (key: string, label: string, className?: string) => {
    const on = sort.key === key, Arrow = sort.desc ? ArrowDown : ArrowUp;
    return (
      <button type="button" data-testid={`sort-${key}`} data-on={on || undefined} onClick={() => setSort({ key, desc: on ? !sort.desc : key !== 'name' })} className={cn('opens uppercase', on && 'text-text', className)}>
        {/* the arrow takes no room, so choosing a column never moves the heading */}
        {tr(label)}{on && <Arrow size={11} strokeWidth={2.8} className="-mr-3 ml-px inline-block align-[-1px]" />}
      </button>
    );
  };
  const label = (k: string) => engine.measure(k).label;
  const num = (c: Result, who: string) => <Num r={c} onOpen={() => p.open(c, who)}>{textOf(c, tr)}</Num>;
  const detail = (r?: (typeof rows)[number]) => () => p.openAll(r ? r.name : tr('Jami'), p.partsOf(b.measures, r ? r.data : p.data));
  const person = (name: string) => <span className="flex items-center gap-2.5">{people && <Avatar name={name} />}<span className="min-w-0 truncate font-medium">{name}</span></span>;
  const aria = (key: string) => (sort.key === key ? (sort.desc ? 'descending' : 'ascending') : undefined);
  const grid = { gridTemplateColumns: `repeat(${b.measures.length}, minmax(0, 1fr))` };

  return (
    <Panel title={b.title} icon={b.icon} color={b.color} info={b.info} note={b.note} flush>
      {p.loading || !rows.length ? <EmptyNote loading={p.loading} /> : (
        <>
          <table className="gt max-lg:hidden" style={{ tableLayout: 'fixed' }} data-table>
            <thead>
              <tr>
                <th className="!pl-5" style={{ width: '25%' }} aria-sort={aria('name')}>{heading('name', b.label)}</th>
                {b.measures.map((k, i) => <th key={k} className={cn('!text-right', i === b.measures.length - 1 && '!pr-5')} aria-sort={aria(k)}>{heading(k, label(k), 'text-right')}</th>)}
              </tr>
            </thead>
            <tbody className="gt-hover">
              {rows.map(r => (
                <tr key={r.id} onClick={detail(r)}>
                  <td className="!pl-5"><NameButton title={r.name} onOpen={detail(r)}>{person(r.name)}</NameButton></td>
                  {b.measures.map((k, i) => <td key={k} className={cn('num', i === b.measures.length - 1 && '!pr-5')}>{num(r.cells[k], r.name)}</td>)}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr onClick={detail()} className="cursor-pointer">
                <td className="!pl-5"><NameButton title={tr('Jami')} onOpen={detail()}>{tr('Jami')}</NameButton></td>
                {b.measures.map((k, i) => <td key={k} className={cn('num !font-bold', i === b.measures.length - 1 && '!pr-5')}>{num(totals[k], tr('Jami'))}</td>)}
              </tr>
            </tfoot>
          </table>

          <div className="text-[14px] lg:hidden" data-people>
            <div className="border-b border-border2 px-2 pb-1 text-[11px] font-semibold leading-tight text-text3 md:px-3">
              <div className="cell px-2 py-1.5">{heading('name', b.label, '!normal-case')}</div>
              <div className="grid items-end" style={grid}>{b.measures.map(k => <div key={k} className="cell flex min-h-[40px] items-end px-2 py-1.5">{heading(k, label(k), '!normal-case break-words text-left min-w-0')}</div>)}</div>
            </div>
            {rows.map(r => (
              <div key={r.id} data-row className="cursor-pointer border-b border-border px-2 py-1 md:px-3" onClick={detail(r)}>
                <div className="cell flex min-h-[44px] items-center px-2"><NameButton title={r.name} onOpen={detail(r)}>{person(r.name)}</NameButton></div>
                <div className="grid text-[15px] font-semibold" style={grid}>{b.measures.map(k => <div key={k} data-cell className="cell flex min-h-[44px] items-center px-2">{num(r.cells[k], r.name)}</div>)}</div>
              </div>
            ))}
            <div data-row className="cursor-pointer bg-bg3 px-2 py-1 md:px-3" onClick={detail()}>
              <div className="cell flex min-h-[44px] items-center px-2 font-bold"><NameButton title={tr('Jami')} onOpen={detail()}>{tr('Jami')}</NameButton></div>
              <div className="grid text-[15px] font-bold" style={grid}>{b.measures.map(k => <div key={k} data-cell className="cell flex min-h-[44px] items-center px-2">{num(totals[k], tr('Jami'))}</div>)}</div>
            </div>
          </div>
        </>
      )}
    </Panel>
  );
}
