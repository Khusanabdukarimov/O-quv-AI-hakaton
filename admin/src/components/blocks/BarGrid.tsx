import { useState } from 'react';
import { ArrowDown, ArrowUp, ChevronRight } from 'lucide-react';
import type { Result } from '@/lib/engine';
import { textOf } from '@/lib/project';
import { fmtNum } from '@/lib/format';
import { cn } from '@/lib/utils';
import { useTr } from '@/lib/i18n';
import { Avatar } from '@/components/ui/glass';
import { NameButton, Num } from '@/components/Num';

/**
 * `color`: the PANEL's hue, the same for every column of the table (owner 2026-12-12: eight columns in eight colours
 * "look busy"). `bar: false` = a plain number, for costs and averages (Lid narxi, Sotuv narxi) where a longer bar would
 * read as "better".
 */
export type GridCol = { key: string; label: string; color: string; bar?: boolean };
export type GridRow = { id: string; name: string; cells: Result[] };

/**
 * A number with its bar. Goes straight into a <td>: the whole cell opens the list.
 * The bar has its OWN track to the LEFT of the number (track = cell - number - 8px gap) and never runs under the digits
 * (owner 2026-12-12: a bar ending in the middle of «1 200 333» "looks broken"). The number is right-aligned, in ink.
 * Below 4% of the column's largest value no bar is drawn (the number stands alone, no stray sliver); from 4% up the bar is
 * at least a 10px pill, never a hairline. `bar={false}`: just the number.
 */
export function BarCell({ r, text, share, color, onOpen, bar = true, slot }: {
  r: Pick<Result, 'kind' | 'n' | 'value'>; text: string; share: number; color: string; onOpen: () => void; bar?: boolean;
  /** Characters of the column's longest number: every row keeps the same room for its number, so all tracks are one length and the bars share one scale. */
  slot?: number;
}) {
  const s = Math.max(0, Math.min(1, share || 0));
  return (
    <div className="flex min-h-[26px] items-center justify-end gap-2 px-2 font-semibold">
      {bar && (
        <span aria-hidden data-track className="relative h-2 min-w-0 flex-1">
          {s >= 0.04 && <span data-bar className="absolute inset-y-0 left-0 max-w-full rounded-full" style={{ width: `max(10px, ${s * 100}%)`, background: `color-mix(in srgb, ${color} var(--bar-a), transparent)` }} />}
        </span>
      )}
      <Num r={r} onOpen={onOpen} className="shrink-0 whitespace-nowrap text-right" style={bar && slot ? { minWidth: `${slot}ch` } : undefined}>{text}</Num>
    </div>
  );
}

/**
 * The main table: a pinned column of names, a bar cell per metric, a totals row. A number opens its list; every other
 * place of a row opens the row's full detail. Every heading sorts (first press: biggest first; again: the other way).
 * A wide table scrolls inside its own card, the page never does.
 */
export function BarGrid({ nameLabel, cols, rows, totals, people, onCell, onRow, onTotal, onAll }: {
  nameLabel: string;
  cols: GridCol[];
  rows: GridRow[];
  totals: Result[];
  /** The rows are people: show their avatars. */
  people?: boolean;
  onCell: (row: GridRow, i: number) => void;
  onRow: (row: GridRow) => void;
  onTotal: (i: number) => void;
  /** The «Jami» cell: the full detail of everybody. */
  onAll: () => void;
}) {
  const tr = useTr();
  const [sort, setSort] = useState<{ i: number; desc: boolean } | null>(null);
  const nameCol = people ? 290 : 210;
  const sorted = !sort ? rows : [...rows].sort((x, y) => {
    const d = sort.i < 0 ? x.name.localeCompare(y.name) : (x.cells[sort.i].value ?? -Infinity) - (y.cells[sort.i].value ?? -Infinity);
    return (sort.desc ? -d : d) || x.name.localeCompare(y.name);
  });
  const press = (i: number) => setSort(s => (s?.i === i ? { i, desc: !s.desc } : { i, desc: i >= 0 }));
  const heading = (i: number, label: string, right: boolean) => {
    const on = sort?.i === i, Arrow = sort?.desc ? ArrowDown : ArrowUp;
    return (
      <button type="button" data-testid={`sort-${i}`} data-on={on || undefined} onClick={() => press(i)} className={cn('opens uppercase', on && 'text-text')} title={label}>
        {/* the arrow takes no room, so choosing a column never moves the heading */}
        {right && on && <Arrow size={11} strokeWidth={2.8} className="-ml-3 mr-px inline-block align-[-1px]" />}{label}{!right && on && <Arrow size={11} strokeWidth={2.8} className="-mr-3 ml-px inline-block align-[-1px]" />}
      </button>
    );
  };
  const aria = (i: number) => (sort?.i === i ? (sort.desc ? 'descending' : 'ascending') : undefined);
  const max = cols.map((_, i) => Math.max(0, ...rows.map(r => r.cells[i].value ?? 0)));
  // a share is drawn against 100%, everything else against its column's biggest number
  const share = (r: Result, i: number) => (r.value ?? 0) / (r.kind === 'ratio' ? Math.max(1, max[i]) : max[i] || 1);
  // a plain column is as wide as its longest heading word or its longest number, whichever is wider; the bar columns share
  // what is left (at least 56px more than a plain one), so the track left of the number has room to read
  const texts = cols.map((_, i) => [...rows.map(r => textOf(r.cells[i], tr)), textOf(totals[i], tr)]);
  const slot = texts.map(xs => Math.max(1, ...xs.map(x => x.length)));
  const numPx = (x: string) => [...x].reduce((a, ch) => a + (/\s/.test(ch) ? 4 : 8.2), 0);
  const plainW = cols.map((c, i) => Math.ceil(Math.max(72, ...c.label.split(/\s+/).map(w => w.length * 7.6 + 32), ...texts[i].map(x => numPx(x) + 44))));
  const minW = (i: number) => (cols[i].bar === false ? plainW[i] : plainW[i] + 56);
  return (
    <div className="overflow-x-auto">
      <table className="gt" style={{ minWidth: Math.round(nameCol + cols.reduce((a, _, i) => a + minW(i), 0)), tableLayout: 'fixed' }} data-table>
        <thead>
          <tr>
            <th className="pin !pl-4 md:!pl-5" style={{ width: `min(44vw, ${nameCol}px)` }} aria-sort={aria(-1)}>{heading(-1, nameLabel, false)}</th>
            {cols.map((c, i) => <th key={c.key} className="!pr-5 !text-right" style={{ width: c.bar === false ? plainW[i] : undefined }} aria-sort={aria(i)}>{heading(i, c.label, true)}</th>)}
          </tr>
        </thead>
        <tbody className="gt-hover">
          {sorted.map((r, i) => (
            <tr key={r.id} onClick={() => onRow(r)}>
              <td className="pin !pl-4 md:!pl-5">
                <NameButton title={r.name} onOpen={() => onRow(r)}>
                  <span className="flex items-center gap-2">
                    <span className="w-5 shrink-0 text-[12.5px] text-text3 max-md:hidden">{fmtNum(i + 1)}</span>
                    <ChevronRight size={13} className="shrink-0 text-text3" />
                    {people && <Avatar name={r.name} />}
                    <span className="line-clamp-2 min-w-0 break-words font-medium max-md:leading-tight md:block md:truncate">{r.name}</span>
                  </span>
                </NameButton>
              </td>
              {cols.map((c, ci) => <td key={c.key} className="!py-[7px]"><BarCell r={r.cells[ci]} text={textOf(r.cells[ci], tr)} share={share(r.cells[ci], ci)} color={c.color} bar={c.bar !== false} slot={slot[ci]} onOpen={() => onCell(r, ci)} /></td>)}
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr onClick={onAll} className="cursor-pointer">
            <td className="pin !pl-4 md:!pl-5"><NameButton title={tr('Jami')} onOpen={onAll}>{tr('Jami')}</NameButton></td>
            {totals.map((t, i) => <td key={cols[i].key} className={cn('num !px-5 !font-bold')}><Num r={t} onOpen={() => onTotal(i)} className="!font-bold">{textOf(t, tr)}</Num></td>)}
          </tr>
        </tfoot>
      </table>
    </div>
  );
}
