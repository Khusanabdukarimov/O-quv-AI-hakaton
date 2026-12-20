import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTr } from '@/lib/i18n';
import { HUE } from '@/lib/hue';

/** The glass building blocks every page shares. Their look lives in index.css. */

export { HUE } from '@/lib/hue';

const tile = (color: string) => ({ '--tile': color }) as CSSProperties;

/** Still pastel orbs behind the glass. */
export const Wallpaper = () => <div className="wallpaper" aria-hidden />;

/** Glossy rounded-square icon, like an app icon. */
export function IconTile({ icon: Icon, color = HUE.accent, size = 'sm', className }: { icon: LucideIcon; color?: string; size?: 'xs' | 'sm' | 'md' | 'lg'; className?: string }) {
  const [box, glyph] = { xs: ['w-6 h-6 rounded-[7px]', 13], sm: ['w-7 h-7 rounded-[9px]', 15], md: ['w-9 h-9 rounded-[11px]', 18], lg: ['w-12 h-12 rounded-[15px]', 24] }[size] as [string, number];
  return (
    <span aria-hidden className={cn('icon-tile', box, className)} style={tile(color)}>
      <Icon size={glyph} strokeWidth={2.3} />
    </span>
  );
}

/**
 * KPI card: label in the card's own hue, glossy icon tile, then the number. With `onOpen` the whole card is the button;
 * `children` is everything under the label.
 */
export function KpiCard({ label, icon, color, onOpen, info, children, testId, mark, lines = 2 }: {
  label: string; icon: LucideIcon; color: string;
  onOpen?: () => void;
  /** RESTYLES ONLY: the old screen's «?» (an <InfoTip>), kept. */
  info?: ReactNode;
  children: ReactNode;
  testId?: string;
  /** What the card opens, for scripts/check.mjs (see markOf in Num.tsx). */
  mark?: Record<string, string | number | undefined>;
  /** Lines kept free for the label, so the numbers of a row line up. */
  lines?: number;
}) {
  const tr = useTr();
  return (
    <div
      className={cn('panel kpi', onOpen && 'card-hover')}
      style={tile(color)}
      data-testid={testId}
      {...mark}
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
      onClick={onOpen}
      onKeyDown={onOpen ? e => { if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onOpen(); } } : undefined}
    >
      {/* one reserved line: on a phone a longer neighbour label takes two, so this one grows with the row and the numbers stay level */}
      <div className={cn('flex items-start justify-between gap-1.5', lines === 1 && 'max-sm:flex-[1_0_auto]')} style={{ minHeight: `max(28px, ${lines * 1.25 * 13.5}px)` }}>
        <span className="kpi-label min-w-0 break-words text-[13px] sm:text-[13.5px] font-semibold leading-[1.25]">{tr(label)}{info}</span>
        <IconTile icon={icon} color={color} />
      </div>
      {children}
    </div>
  );
}

/** Round avatar with the initials (one letter when small); the colour is the person's own (from the name). */
const AVATAR = [['#5cc3ea', '#3a8fd0'], ['#a5d64c', '#62b544'], ['#ec7f78', '#c9484c'], ['#e2c04e', '#c59a2c'], ['#6fd98c', '#37ac60'], ['#b48cf0', '#7f5bd2'], ['#f5a25c', '#e07a2f'], ['#ef86b4', '#d3508a'], ['#62cfc3', '#2d9d93'], ['#8ea3f5', '#5b6fdc']];
export function Avatar({ name, size = 24 }: { name: string; size?: number }) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const [a, b] = AVATAR[h % AVATAR.length];
  return (
    <span aria-hidden className="inline-grid place-items-center shrink-0 rounded-full font-semibold text-white"
      style={{ width: size, height: size, fontSize: Math.round(size * (size < 28 ? 0.46 : 0.36)), background: `linear-gradient(160deg, ${a}, ${b})`, boxShadow: 'inset 0 1px 0 rgb(255 255 255 / .45)' }}>
      {(size < 28 ? name.trim()[0] ?? '?' : name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('')).toUpperCase()}
    </span>
  );
}

export type Segment<T extends string = string> = { value: T; label: ReactNode; icon?: LucideIcon; title?: string };

/** Segmented control with a sliding lens. Arrow keys move the choice; a row too wide for the phone scrolls inside itself. */
export function Segmented<T extends string>({ options, value, onChange, label, size = 'sm', block, vertical, className }: {
  options: Segment<T>[];
  value: T;
  onChange: (v: T) => void;
  /** What is being chosen, for screen readers. */
  label: string;
  size?: 'xs' | 'sm' | 'md';
  block?: boolean;
  vertical?: boolean;
  className?: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const place = () => {
    const el = wrap.current?.querySelector<HTMLElement>('[aria-checked="true"]');
    setLens(el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null);
  };
  // labels change width with the language, so the lens is measured after every render; state only changes when it moved
  useLayoutEffect(() => {
    const el = wrap.current?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (!el ? lens : (!lens || el.offsetLeft !== lens.x || el.offsetTop !== lens.y || el.offsetWidth !== lens.w || el.offsetHeight !== lens.h)) place();
  });
  useEffect(() => {
    const ro = new ResizeObserver(place);
    if (wrap.current) ro.observe(wrap.current);
    return () => ro.disconnect();
  }, []);
  // on a phone the chosen segment may sit outside the visible part
  useEffect(() => {
    const box = wrap.current, el = box?.querySelector<HTMLElement>('[aria-checked="true"]');
    if (box && el && box.scrollWidth > box.clientWidth) box.scrollTo({ left: el.offsetLeft - (box.clientWidth - el.offsetWidth) / 2, behavior: 'smooth' });
  }, [value]);

  const onKey = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const i = options.findIndex(o => o.value === value);
    onChange(options[(i + step + options.length) % options.length].value);
    requestAnimationFrame(() => wrap.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
  };
  const pad = { xs: 'min-h-[28px] px-2.5 text-[12px]', sm: 'min-h-[32px] px-3.5 text-[13px]', md: 'min-h-[38px] px-4 text-[14px]' }[size];
  return (
    <div ref={wrap} role="radiogroup" aria-label={label} onKeyDown={onKey}
      className={cn('relative isolate max-w-full gap-0.5 p-[3px] scrollbar-hide', vertical ? 'flex flex-col rounded-[20px]' : cn('grid-flow-col overflow-x-auto rounded-full', block ? 'grid w-full auto-cols-fr' : 'inline-grid auto-cols-max'), className)}
      style={{ background: 'var(--fill)' }}>
      {lens && <span aria-hidden className="lens" style={{ width: lens.w, height: lens.h, transform: `translate(${lens.x}px, ${lens.y}px)` }} />}
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="radio" aria-checked={on} tabIndex={on || (i === 0 && !options.some(x => x.value === value)) ? 0 : -1} title={o.title} onClick={() => onChange(o.value)}
            className={cn('pressable relative z-[1] inline-flex items-center justify-center gap-1.5 rounded-full whitespace-nowrap', pad, on ? 'font-semibold text-text' : 'font-medium text-text2 hover:text-text')}>
            {o.icon && <o.icon aria-hidden size={14} className="shrink-0" />}
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

/** Nothing to show yet: a calm icon and one line, so an empty block still looks finished. */
export function EmptyState({ icon: Icon, children, compact }: { icon: LucideIcon; children: ReactNode; compact?: boolean }) {
  return (
    <div className={cn('flex h-full flex-col items-center justify-center gap-3 px-6 text-center', compact ? 'py-8' : 'py-12')}>
      <span aria-hidden className="grid h-11 w-11 place-items-center rounded-[14px]" style={{ background: 'var(--fill)', color: 'var(--text3)' }}><Icon size={20} strokeWidth={1.9} /></span>
      <div className="text-[13.5px] font-medium" style={{ color: 'var(--text2)' }}>{children}</div>
    </div>
  );
}

/** Placeholder rows while a table loads. */
export function TableSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3 px-5 py-4" role="status" aria-busy="true">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4">
          <span className="skeleton h-6 w-6 !rounded-full shrink-0" />
          <span className="skeleton h-4" style={{ width: `${26 - (i % 3) * 4}%` }} />
          <span className="skeleton h-4 flex-1" />
        </div>
      ))}
    </div>
  );
}

/**
 * What a table row opens into. It stays as wide as the visible part of the table while the table itself scrolls sideways.
 * `plain` drops the inner card (an empty table's message).
 */
export function OpenedRow({ children, plain }: { children: ReactNode; plain?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState<number>();
  useLayoutEffect(() => {
    const scroller = ref.current?.closest<HTMLElement>('.overflow-x-auto');
    if (!scroller) return;
    const fit = () => setWidth(scroller.clientWidth);
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(scroller);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={ref} className={cn('sticky left-0', !plain && 'p-2.5 md:p-3')} style={{ width }}>
      {plain ? children : <div className="overflow-hidden rounded-[18px] border border-border bg-bg2">{children}</div>}
    </div>
  );
}

/** A small status word with its colour as a dot; the word itself stays ink. */
export const Tag = ({ color, children, title }: { color: string; children: ReactNode; title?: string }) => (
  <span className="chip whitespace-nowrap" title={title}><span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: color }} /><span className="truncate">{children}</span></span>
);
