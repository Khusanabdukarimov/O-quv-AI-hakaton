import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { IconTile } from '@/components/ui/glass';
import { DemoBadge, hm, useApp } from '@/ui';

/** One page: title with its icon tile, status chips on the right, then the blocks. */
export function PageShell({ title, icon, chips, demo, updatedAt, children }: { title: string; icon: LucideIcon; chips?: ReactNode; demo?: boolean; updatedAt?: number; children: ReactNode }) {
  const app = useApp();
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden" data-testid="scroller">
      <div className="page-in mx-auto max-w-[1440px] px-4 pb-24 pt-3 md:px-6 md:pt-5">
        <header className="mb-4 flex min-h-[44px] flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 pl-14 max-md:basis-full md:pl-0">
            <IconTile icon={icon} size="md" />
            <h1 className="truncate text-[24px] font-semibold leading-tight tracking-[-0.025em] md:text-[28px]">{title}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {(app.mock || demo) && <DemoBadge />}
            {chips}
            {updatedAt ? <span className="chip tabular-nums">Yangilandi {hm(new Date(updatedAt))}</span> : null}
          </div>
        </header>
        <div className="space-y-4">{children}</div>
      </div>
    </div>
  );
}
