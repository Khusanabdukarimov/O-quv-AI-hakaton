import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, SlidersHorizontal, X } from 'lucide-react';
import { Segmented } from '@/components/ui/glass';
import { DateRangePicker } from '@/components/DateRangePicker';
import { cn } from '@/lib/utils';
import { addDays, dmy, startOfMonth, today } from '@/lib/format';
import { useTr } from '@/lib/i18n';

/** The last one spans from the first day that has data. */
const presets = (firstDay: string) => [
  { label: 'Bugun', f: today(), t: today() },
  { label: '7 kun', f: addDays(today(), -6), t: today() },
  { label: '30 kun', f: addDays(today(), -29), t: today() },
  { label: 'Bu oy', f: startOfMonth(), t: today() },
  { label: 'Barchasi', f: firstDay, t: today() },
];

/** One labelled control in the filter grid. */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  const tr = useTr();
  return (
    <div className="min-w-0">
      <div className="mb-1.5 text-[12px] font-medium text-text3">{tr(label)}</div>
      {children}
    </div>
  );
}

/**
 * «Filtrlar» pill with the chosen period beside it. It opens the date range, quick presets and the page's own filters
 * (children). The pill stays in reach: it hides while scrolling down and comes back on the way up.
 */
export function FilterBar({ start, end, onRange, onReset, extraCount = 0, firstDay, chips = [], children }: {
  start: string;
  end: string;
  onRange: (s: string, e: string) => void;
  onReset: () => void;
  /** How many non-date filters are active, shown as a badge. */
  extraCount?: number;
  firstDay: string;
  /** The picked filters as chips beside the period: a chip opens the filters, its × takes that filter off. */
  chips?: { key: string; label: string; onRemove: () => void }[];
  children?: ReactNode;
}) {
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const PRESETS = presets(firstDay);
  const preset = PRESETS.find(p => p.f === start && p.t === end);

  const rootRef = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);
  const [floating, setFloating] = useState(false);
  // Opening the panel moves the page under the scroller, which reads as a scroll: ignore it for a moment.
  const suppressUntil = useRef(0);
  const toggle = () => { setOpen(o => !o); setHidden(false); suppressUntil.current = performance.now() + 500; };
  useEffect(() => {
    let sp = rootRef.current?.parentElement ?? null;
    while (sp && sp !== document.body && !/auto|scroll/.test(getComputedStyle(sp).overflowY)) sp = sp.parentElement;
    if (!sp) return;
    const scroller = sp;
    let last = scroller.scrollTop;
    const onScroll = () => {
      const cur = scroller.scrollTop, delta = cur - last;
      last = cur;
      setFloating(cur > 64);
      if (performance.now() < suppressUntil.current || Math.abs(delta) < 6) return;
      if (delta > 0 && cur > 90) setHidden(true);
      else if (delta < 0) setHidden(false);
    };
    scroller.addEventListener('scroll', onScroll, { passive: true });
    return () => scroller.removeEventListener('scroll', onScroll);
  }, []);

  // The panel ends above the window's bottom edge wherever it opens, and scrolls inside itself.
  const panelRef = useRef<HTMLDivElement>(null);
  const [maxHeight, setMaxHeight] = useState<number>();
  useLayoutEffect(() => {
    if (!open) return;
    const fit = () => { const top = panelRef.current?.getBoundingClientRect().top; if (top != null) setMaxHeight(Math.max(320, window.innerHeight - top - 12)); };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, [open, floating]);

  return (
    <div ref={rootRef} className={cn('sticky top-2 z-20 transition-transform duration-300 ease-[cubic-bezier(.32,.72,0,1)]', floating && 'max-md:pl-14', hidden && !open && '-translate-y-[180%] pointer-events-none')} data-testid="filter-bar">
      <div className={cn('inline-flex max-w-full items-center gap-3 rounded-full transition-shadow', floating && 'pop !rounded-full pr-4')}>
        <button type="button" onClick={toggle} aria-expanded={open} data-testid="filter-toggle" className={cn('btn btn-soft', floating && '!border-transparent !shadow-none')}>
          <SlidersHorizontal size={15} /> {tr('Filtrlar')}
          {extraCount > 0 && <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-accent-fill px-1 text-[11px] font-semibold tabular-nums text-white">{extraCount}</span>}
          <ChevronDown size={15} className={cn('text-text3 transition-transform duration-200', open && 'rotate-180')} />
        </button>
        <span className="truncate text-[13.5px] text-text2">
          <span className="max-sm:hidden">{tr('Davr')}: </span><b className="font-semibold tabular-nums text-text" data-testid="filter-period">{preset && `${tr(preset.label)} · `}{start === end ? dmy(start) : `${dmy(start)} – ${dmy(end)}`}</b>
        </span>
      </div>
      {chips.length > 0 && !floating && (
        <div className="mt-2 flex flex-wrap gap-1.5" data-testid="filter-chips">
          {chips.map(c => (
            <span key={c.key} className="chip max-w-full !pr-1 text-text">
              <button type="button" onClick={toggle} className="min-w-0 truncate text-left" title={c.label}>{c.label}</button>
              <button type="button" onClick={c.onRemove} aria-label={`${tr('Olib tashlash')}: ${c.label}`} className="hit grid h-5 w-5 shrink-0 place-items-center rounded-full text-text2 hover:bg-[var(--fill)] hover:text-text"><X size={12} strokeWidth={2.6} /></button>
            </span>
          ))}
        </div>
      )}

      {open && (
        <div ref={panelRef} style={{ maxHeight }} className={cn('pop fade-in mt-2.5 max-h-[calc(100dvh-76px)] overflow-y-auto !rounded-[26px] p-4 md:p-5', floating && 'max-md:-ml-14')} data-testid="filter-panel">
          <div className="flex flex-wrap items-center gap-2.5">
            <DateRangePicker start={start} end={end} onChange={onRange} onClear={onReset} />
            <Segmented label={tr('Davr')} className="max-sm:w-full max-sm:!auto-cols-auto max-sm:[&>button]:px-1.5" value={preset?.label ?? ''} onChange={l => { const p = PRESETS.find(x => x.label === l); if (p) onRange(p.f, p.t); }}
              options={PRESETS.map(p => ({ value: p.label, label: tr(p.label) }))} />
          </div>
          {children && <div className="mt-4 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">{children}</div>}
          <div className="mt-4 flex justify-end">
            <button type="button" onClick={onReset} className="btn btn-quiet btn-sm">{tr('Tozalash')}</button>
          </div>
        </div>
      )}
    </div>
  );
}
