import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { X, Copy, Check } from 'lucide-react';
import { useSlidePill } from '@/ui/liquid-pill/slidePill';
import { cn } from '@/lib/utils';
import type { UserBrief } from '@/api/types';

/* ---------- numbers and dates ---------- */
export const sp = (n: number | null | undefined) => (n == null || Number.isNaN(n) ? '—' : Math.round(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' '));
export const som = (n: number | null | undefined) => (n == null ? '—' : `${sp(n)} so'm`);
export const somShort = (n: number) => (n >= 1e9 ? `${(n / 1e9).toFixed(1).replace('.', ',')} mlrd` : n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} mln` : n >= 1e4 ? `${Math.round(n / 1e3)} ming` : sp(n));
export const pct = (x: number) => `${(x * 100).toFixed(x < 0.1 ? 1 : 0).replace('.', ',')}%`;
const two = (n: number) => String(n).padStart(2, '0');
export const dmy = (v?: string) => { if (!v) return '—'; const d = new Date(v); return Number.isNaN(+d) ? '—' : `${two(d.getDate())}.${two(d.getMonth() + 1)}.${d.getFullYear()}`; };
export const dmyhm = (v?: string) => { if (!v) return '—'; const d = new Date(v); return Number.isNaN(+d) ? '—' : `${dmy(v)} ${two(d.getHours())}:${two(d.getMinutes())}`; };
export const hm = (d: Date) => `${two(d.getHours())}:${two(d.getMinutes())}`;
export function ago(v?: string) {
  if (!v) return '—';
  const s = (Date.now() - Date.parse(v)) / 1000;
  if (s < 60) return 'hozir';
  if (s < 3600) return `${Math.floor(s / 60)} daq oldin`;
  if (s < 86400) return `${Math.floor(s / 3600)} soat oldin`;
  if (s < 86400 * 30) return `${Math.floor(s / 86400)} kun oldin`;
  return dmy(v);
}
export const ROLE: Record<string, string> = { teacher: "O'qituvchi", student: "O'quvchi", admin: 'Admin' };

/* ---------- app-wide state ---------- */
type DrawerSpec = { title: string; count?: string; content: ReactNode };
type AppCtx = { mock: boolean; includeDemo: boolean; setIncludeDemo: (v: boolean) => void; open: (d: DrawerSpec) => void; toast: (t: string) => void };
export const App = createContext<AppCtx>(null!);
export const useApp = () => useContext(App);

/* ---------- small pieces ---------- */
export function Person({ u, sub }: { u?: UserBrief | null; sub?: ReactNode }) {
  if (!u) return <span className="text-text3">—</span>;
  const initials = u.full_name.trim().split(/\s+/).slice(0, 2).map(w => w[0]).join('').toUpperCase();
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <span aria-hidden className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[11.5px] font-semibold text-white" style={{ background: u.avatar_color || '#88888f', boxShadow: 'inset 0 1px 0 rgb(255 255 255 / .4)' }}>{initials}</span>
      <span className="min-w-0">
        <span className="block truncate text-[13.5px] font-semibold text-text">{u.full_name}</span>
        <span className="block truncate text-[12px] text-text3">{sub ?? `@${u.username}`}</span>
      </span>
    </span>
  );
}

export const DemoBadge = () => <span className="chip !border-[color:var(--amber-border,#f3d39b)] !bg-[#fff4e0] !text-[#9a5b00] dark:!bg-[#3a2e1a] dark:!text-[#ffcf7a]" data-testid="demo-badge">Demo ma'lumot</span>;

/** A row of choices with the liquid pill under the chosen one. */
export function LiquidTabs<T extends string>({ value, onChange, options, label, className }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; label: string; className?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const pill = useSlidePill(track);
  return (
    <div ref={track} role="radiogroup" aria-label={label} className={cn('liquid-track seg', className)}>
      {pill}
      {options.map(o => (
        <button key={o.value} type="button" role="radio" aria-checked={o.value === value} className="pill-item seg-item" data-pill-on={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Right-side list panel (full screen on a phone). */
export function Drawer({ spec, onClose }: { spec: DrawerSpec | null; onClose: () => void }) {
  useEffect(() => {
    if (!spec) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [spec, onClose]);
  if (!spec) return null;
  return (
    <>
      <div className="fade-in fixed inset-0 z-[60] bg-black/25" onClick={onClose} />
      <aside role="dialog" aria-label={spec.title} className="drawer-in pop fixed inset-y-0 right-0 z-[61] flex w-full flex-col md:inset-y-3 md:right-3 md:w-[560px] md:!rounded-[22px]" data-testid="drawer">
        <header className="flex items-center gap-3 border-b border-border px-5 py-4">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[17px] font-semibold tracking-[-0.01em]">{spec.title}</h2>
            {spec.count && <div className="mt-0.5 text-[13px] tabular-nums text-text2">{spec.count}</div>}
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Yopish"><X size={18} /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto">{spec.content}</div>
      </aside>
    </>
  );
}

export function Modal({ title, onClose, children, width = 440 }: { title: string; onClose: () => void; children: ReactNode; width?: number }) {
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/30 p-4 fade-in" onClick={onClose}>
      <div role="dialog" aria-label={title} className="pop sheet-in w-full !rounded-[22px] p-5" style={{ maxWidth: width }} onClick={e => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-[17px] font-semibold">{title}</h2>
          <button type="button" className="icon-btn !h-8 !w-8" onClick={onClose} aria-label="Yopish"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function CopyField({ label, value }: { label: string; value: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div>
      <div className="mb-1 text-[12px] font-medium text-text2">{label}</div>
      <div className="flex items-center gap-2">
        <code className="field flex-1 !font-mono !text-[14px] tabular-nums">{value}</code>
        <button type="button" className="btn btn-soft" onClick={() => { navigator.clipboard?.writeText(value); setOk(true); setTimeout(() => setOk(false), 1400); }}>
          {ok ? <Check size={15} /> : <Copy size={15} />}{ok ? 'Nusxalandi' : 'Nusxa'}
        </button>
      </div>
    </div>
  );
}

export function Toggle({ on, onChange, label, disabled, tone = 'red' }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean; tone?: 'red' | 'accent' }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled} onClick={() => onChange(!on)}
      className={cn('relative inline-flex h-[24px] w-[42px] shrink-0 rounded-full transition-colors duration-200 disabled:opacity-40', on ? (tone === 'red' ? 'bg-[#e5484d]' : 'bg-accent-fill') : 'bg-[var(--fill2,rgb(120_120_128/.24))]')}>
      <span className={cn('absolute top-[2px] h-5 w-5 rounded-full bg-white shadow transition-transform duration-200 ease-[cubic-bezier(.32,.72,0,1)]', on ? 'translate-x-[20px]' : 'translate-x-[2px]')} />
    </button>
  );
}

/** A number that opens its list: the whole element is the button. Zero stays plain. */
export function Opens({ n, onOpen, children, className }: { n: number; onOpen: () => void; children: ReactNode; className?: string }) {
  if (!n) return <span className={cn('text-text3', className)}>{children}</span>;
  return <button type="button" className={cn('opens-btn', className)} onClick={onOpen}>{children}</button>;
}
