import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { IconTile } from './ui/glass';
import { dayOf, dm, timeOf, today } from '@/lib/format';
import { useTr } from '@/lib/i18n';

/** «Yangilandi HH:MM»: when the source was last read. The one freshness sign of a page. */
function Freshness({ at }: { at?: string }) {
  const tr = useTr();
  return <span className="chip tabular-nums" data-testid="freshness">{tr('Yangilandi')} {at ? `${dayOf(at) === today() ? '' : `${dm(dayOf(at))} `}${timeOf(at)}` : '—'}</span>;
}

/** One page: the scroller, the large title with its icon tile, when the data last came in, then the page's blocks. */
export function Page({ title, icon, updatedAt, actions, children }: { title: string; icon: LucideIcon; updatedAt?: string; actions?: ReactNode; children: ReactNode }) {
  const tr = useTr();
  return (
    <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden" data-testid="scroller">
      <div className="page-in mx-auto max-w-[1440px] px-4 pb-24 pt-3 md:px-6 md:pt-5">
        {/* on a phone the menu button sits left of the title, and the facts take the line under it */}
        <header className="mb-3 flex min-h-[44px] flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 pl-14 max-md:basis-full md:pl-0">
            <IconTile icon={icon} size="md" />
            <h1 className="truncate text-[24px] font-bold leading-tight tracking-[-0.025em] md:text-[28px]">{tr(title)}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2"><Freshness at={updatedAt} />{actions}</div>
        </header>
        <div className="space-y-4">{children}</div>
      </div>
    </div>
  );
}
