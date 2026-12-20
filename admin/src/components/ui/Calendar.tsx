import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { dmy, today } from '@/lib/format';
import { useTr } from '@/lib/i18n';

const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
const WEEKDAYS = ['Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh', 'Ya'];
const iso = (y: number, m: number, d: number) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

/** Digits only, the dots come by themselves: 01072026 → 01.07.2026. */
const mask = (raw: string) => { const d = raw.replace(/\D/g, '').slice(0, 8); return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('.'); };
const parse = (s: string) => {
  const m = s.match(/^(\d{2})\.(\d{2})\.(\d{4})$/);
  if (!m) return null;
  const v = `${m[3]}-${m[2]}-${m[1]}`, d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : null;
};

/** The inside of every date choice: the range typed, or picked in two clicks; the month name zooms out to months and years. */
export function Calendar({ start, end, onChange, onDone, onClear }: {
  start?: string;
  end?: string;
  onChange: (start: string, end: string) => void;
  /** A range was finished with the second click. */
  onDone?: () => void;
  onClear?: () => void;
}) {
  const tr = useTr();
  const at = (start || today()).split('-').map(Number);
  const [view, setView] = useState({ y: at[0], m: at[1] - 1 });
  const [first, setFirst] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [zoom, setZoom] = useState<'days' | 'months' | 'years'>('days');
  const [typed, setTyped] = useState({ from: start ? dmy(start) : '', to: end ? dmy(end) : '' });
  useEffect(() => { setTyped({ from: start ? dmy(start) : '', to: end ? dmy(end) : '' }); }, [start, end]);

  const commit = (side: 'from' | 'to') => {
    const v = parse(typed[side]);
    if (!v) { setTyped(t => ({ ...t, [side]: (side === 'from' ? start : end) ? dmy((side === 'from' ? start : end)!) : '' })); return; }
    if (side === 'from') onChange(v, end && end >= v ? end : v); else onChange(start && start <= v ? start : v, v);
    setFirst(null);
    setView({ y: Number(v.slice(0, 4)), m: Number(v.slice(5, 7)) - 1 });
  };
  const pick = (day: string) => {
    if (!first) { setFirst(day); return; }
    onChange(...(first <= day ? [first, day] : [day, first]) as [string, string]);
    setFirst(null);
    onDone?.();
  };
  // While picking: from the first click to the pointer; otherwise the range in use.
  const [a, b] = first ? (hover && hover < first ? [hover, first] : [first, hover ?? first]) : [start, end];
  const step = (n: number) => setView(v => (zoom === 'days' ? { y: v.y + Math.floor((v.m + n) / 12), m: (v.m + n + 12) % 12 } : { ...v, y: v.y + n * (zoom === 'months' ? 1 : 12) }));
  const years = view.y - (view.y % 12);
  const offset = (new Date(view.y, view.m, 1).getDay() + 6) % 7, days = new Date(view.y, view.m + 1, 0).getDate(), now = today();
  const tile = (on: boolean) => cn('pressable h-12 rounded-[14px] text-[13px]', on ? 'bg-accent-fill font-semibold text-white' : 'bg-[var(--fill)] text-text2 hover:text-text');
  const input = (side: 'from' | 'to', label: string) => (
    <label className="min-w-0 flex-1">
      <span className="mb-1 block text-[12px] font-medium text-text3">{tr(label)}</span>
      <input value={typed[side]} onChange={e => { const v = mask(e.target.value); setTyped(t => ({ ...t, [side]: v })); }} onBlur={() => commit(side)}
        onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} placeholder="—" inputMode="numeric" maxLength={10} className="field tabular-nums"
        style={typed[side].length === 10 && !parse(typed[side]) ? { borderColor: 'var(--red)' } : undefined} />
    </label>
  );

  return (
    <div className="normal-case tracking-normal" data-testid="calendar">
      <div className="mb-3 flex items-end gap-2">{input('from', 'Dan')}{input('to', 'Gacha')}</div>
      <div className="mb-2 flex items-center justify-between">
        <button type="button" onClick={() => step(-1)} className="icon-btn" aria-label={tr('Oldingi')}><ChevronLeft size={16} /></button>
        <button type="button" className="btn btn-quiet !text-[14px] !text-text" title={tr('Oy / yilni tanlash')} onClick={() => setZoom(z => (z === 'days' ? 'months' : z === 'months' ? 'years' : 'days'))}>
          {zoom === 'days' ? `${tr(MONTHS[view.m])} ${view.y}` : zoom === 'months' ? view.y : `${years} – ${years + 11}`}
        </button>
        <button type="button" onClick={() => step(1)} className="icon-btn" aria-label={tr('Keyingi')}><ChevronRight size={16} /></button>
      </div>

      {zoom === 'days' && (
        <div className="grid grid-cols-7 gap-y-1" onMouseLeave={() => setHover(null)}>
          {WEEKDAYS.map(w => <div key={w} className="pb-1 text-center text-[12px] font-medium text-text3">{tr(w)}</div>)}
          {Array.from({ length: offset }, (_, i) => <div key={`b${i}`} />)}
          {Array.from({ length: days }, (_, i) => {
            const day = iso(view.y, view.m, i + 1), edge = day === a || day === b;
            return (
              <button key={day} type="button" onClick={() => pick(day)} onMouseEnter={() => setHover(day)}
                className={cn('relative h-10 text-[13.5px] font-normal tabular-nums', a && b && a !== b && day >= a && day <= b && 'bg-accent-bg', day === a && 'rounded-l-full', day === b && 'rounded-r-full')}>
                <span className={cn('mx-auto grid h-9 w-9 place-items-center rounded-full', edge ? 'bg-accent-fill font-semibold text-white' : 'hover:bg-[var(--fill)]',
                  day === now && !edge && 'font-semibold text-accent ring-1 ring-inset ring-accent')}>{i + 1}</span>
              </button>
            );
          })}
        </div>
      )}
      {zoom === 'months' && <div className="grid grid-cols-3 gap-1.5">{MONTHS.map((mo, i) => <button key={mo} type="button" className={tile(i === view.m)} onClick={() => { setView(v => ({ ...v, m: i })); setZoom('days'); }}>{tr(mo)}</button>)}</div>}
      {zoom === 'years' && <div className="grid grid-cols-3 gap-1.5">{Array.from({ length: 12 }, (_, i) => years + i).map(y => <button key={y} type="button" className={tile(y === view.y)} onClick={() => { setView(v => ({ ...v, y })); setZoom('months'); }}>{y}</button>)}</div>}

      {onClear && <div className="mt-3 flex justify-end"><button type="button" className="btn btn-quiet btn-sm" onClick={() => { setFirst(null); onClear(); }}>{tr('Tozalash')}</button></div>}
    </div>
  );
}
