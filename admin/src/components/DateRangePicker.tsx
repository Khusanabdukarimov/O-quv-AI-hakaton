import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/Calendar';
import { cn } from '@/lib/utils';
import { dmy } from '@/lib/format';
import { useTr } from '@/lib/i18n';

/** Width of the open calendar; fits a 360px phone. */
const WIDTH = 324;

/** The period field. The calendar is drawn over the page under it and always stays inside the window. */
export function DateRangePicker({ start, end, onChange, onClear }: { start: string; end: string; onChange: (start: string, end: string) => void; onClear?: () => void }) {
  const tr = useTr();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null), pop = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: 0, top: 0 });

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node) && !pop.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', key, true);
    return () => { document.removeEventListener('mousedown', away); document.removeEventListener('keydown', key, true); };
  }, [open]);
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = ref.current?.getBoundingClientRect(), h = pop.current?.offsetHeight ?? 0;
      if (r) setPos({ left: Math.max(12, Math.min(r.left, window.innerWidth - WIDTH - 12)), top: Math.max(12, Math.min(r.bottom + 6, window.innerHeight - h - 12)) });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [open]);

  return (
    <div ref={ref} className="w-[230px] max-w-full max-sm:w-full">
      <button type="button" onClick={() => setOpen(o => !o)} aria-expanded={open} className={cn('field flex items-center justify-between gap-2 whitespace-nowrap tabular-nums', open && 'field-open')} data-testid="date-range">
        <span className="truncate">{start ? `${dmy(start)} – ${dmy(end)}` : tr('Sana tanlang')}</span>
        <CalendarIcon size={15} className="shrink-0 text-text3" />
      </button>
      {open && createPortal(
        <div ref={pop} className="pop fade-in fixed z-[1000] !rounded-[22px] p-4" style={{ ...pos, width: WIDTH }}>
          <Calendar start={start} end={end} onChange={onChange} onDone={() => setOpen(false)} onClear={onClear} />
        </div>,
        document.body,
      )}
    </div>
  );
}
