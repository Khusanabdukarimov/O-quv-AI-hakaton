import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

export const optionRow = 'flex min-h-[38px] [@media(pointer:coarse)]:min-h-[44px] w-full items-center gap-2.5 rounded-[12px] px-3 text-left text-[13.5px] transition-colors';

/**
 * A field that opens a list under it. The list is drawn over the page (a portal), so no card edge cuts it; near the
 * bottom of the window it opens upwards. Closes on an outside click and Escape.
 */
export function Picker({ summary, active, minWidth, multi, children }: {
  summary: ReactNode;
  /** Something is chosen here: the field is marked. */
  active?: boolean;
  minWidth?: number;
  multi?: boolean;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const btnRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<React.CSSProperties | null>(null);
  const close = () => setOpen(false);

  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = btnRef.current?.getBoundingClientRect();
      if (!r) return;
      const width = Math.min(Math.max(r.width, minWidth ?? 220), window.innerWidth - 24);
      const up = window.innerHeight - r.bottom < 260 && r.top > window.innerHeight - r.bottom;
      setPos({
        width, left: Math.max(12, Math.min(r.left, window.innerWidth - width - 12)),
        maxHeight: Math.min(360, (up ? r.top : window.innerHeight - r.bottom) - 18),
        ...(up ? { bottom: window.innerHeight - r.top + 6 } : { top: r.bottom + 6 }),
      });
    };
    const away = (e: MouseEvent) => {
      if (!btnRef.current?.contains(e.target as Node) && !listRef.current?.contains(e.target as Node)) close();
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); btnRef.current?.focus(); } };
    place();
    document.addEventListener('mousedown', away);
    document.addEventListener('keydown', key, true);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      document.removeEventListener('mousedown', away);
      document.removeEventListener('keydown', key, true);
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, minWidth]);

  return (
    <>
      <button ref={btnRef} type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(o => !o)}
        className={cn('field flex items-center justify-between gap-2 text-left', open && 'field-open')}
        style={active && !open ? { borderColor: 'var(--accent)' } : undefined}>
        <span className="flex min-w-0 items-center gap-2"><span className="truncate">{summary}</span></span>
        <ChevronDown size={15} className={cn('shrink-0 text-text3 transition-transform duration-200', open && 'rotate-180')} />
      </button>
      {open && pos && createPortal(
        <div ref={listRef} role="listbox" aria-multiselectable={multi || undefined} className="pop fade-in fixed z-[1000] overflow-y-auto p-1.5" style={pos}>
          {children(close)}
        </div>,
        document.body,
      )}
    </>
  );
}
