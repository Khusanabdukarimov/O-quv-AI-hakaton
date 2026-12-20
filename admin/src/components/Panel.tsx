import type { ReactNode } from 'react';
import { Inbox, type LucideIcon } from 'lucide-react';
import { useTr } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { EmptyState, IconTile, TableSkeleton } from '@/components/ui/glass';
import { InfoTip } from '@/components/ui/InfoTip';
import { isRestarting, RESTART_MSG } from '@/api/client';

/** Titled glass card every table and chart on a page sits in. */
export function Panel({ title, icon, color, right, children, flush = false, info, note, className }: {
  title: string;
  icon: LucideIcon;
  color?: string;
  /** Controls at the header's right edge; on a phone they take their own line. */
  right?: ReactNode;
  children: ReactNode;
  /** Drop the body padding: tables supply their own. */
  flush?: boolean;
  /** RESTYLES ONLY: the old screen's «?» text for this block, kept word for word. */
  info?: string;
  /** RESTYLES ONLY: the old screen's subtitle or note under this block's title, kept word for word, quiet grey. */
  note?: string;
  className?: string;
}) {
  const tr = useTr();
  return (
    <section data-block className={cn('panel panel-dense flex flex-col overflow-hidden', className)}>
      <header className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 pb-3 pt-4 md:px-5">
        <div className="flex min-w-0 items-center gap-2.5">
          <IconTile icon={icon} color={color} />
          <div className="min-w-0">
            <h2 className="text-[16px] font-semibold leading-tight tracking-[-0.01em]">{tr(title)}{info && <InfoTip text={tr(info)} />}</h2>
            {note && <p data-kept-note className="mt-0.5 text-[12.5px] leading-snug text-text2">{tr(note)}</p>}
          </div>
        </div>
        {right && <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2 max-sm:w-full sm:ml-auto">{right}</div>}
      </header>
      <div className={cn('min-w-0 flex-1', !flush && 'px-4 pb-5 md:px-5')}>{children}</div>
    </section>
  );
}

/** «Nothing here» of a block; `loading` draws placeholder rows instead. */
export function EmptyNote({ children, loading, icon = Inbox }: { children?: ReactNode; loading?: boolean; icon?: LucideIcon }) {
  const tr = useTr();
  if (loading) return <TableSkeleton />;
  return <EmptyState icon={icon}>{typeof children === 'string' ? tr(children) : (children ?? tr("Ma'lumot yo'q"))}</EmptyState>;
}

/** A request that failed: what happened, in the page's own colours. */
export function ErrorNote({ error }: { error: unknown }) {
  const tr = useTr();
  // Server restarting (deploy): a calm grey note; main.tsx refetches failed queries every 5 s.
  if (isRestarting(error)) return (
    <div role="status" className="rounded-[18px] border px-4 py-3 text-[13px] text-text2" style={{ borderColor: 'var(--border, rgba(0,0,0,0.08))' }}>
      {tr(RESTART_MSG)}
    </div>
  );
  return (
    <div role="alert" className="rounded-[18px] border px-4 py-3 text-[13px]" style={{ background: 'var(--red-bg)', borderColor: 'var(--red-border)', color: 'var(--red)' }}>
      {tr('Xatolik')}: {error instanceof Error ? error.message : String(error)}
    </div>
  );
}
