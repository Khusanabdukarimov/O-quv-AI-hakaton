import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity } from 'lucide-react';
import { api } from '@/api/client';
import { TableSkeleton } from '@/components/ui/glass';
import { ago, dmyhm, LiquidTabs, Person, som, useApp } from '@/ui';
import { PageShell } from './Head';
import { EVENT } from './lists';

const FILTERS = [
  { value: '', label: 'Hammasi' }, { value: 'login', label: 'Kirish' }, { value: 'register', label: "Ro'yxat" },
  { value: 'purchase', label: 'Xarid' }, { value: 'ai_chat', label: 'AI' }, { value: 'video_view', label: "Ko'rish" }, { value: 'post_create', label: 'Fikr' },
];
const DOT: Record<string, string> = { purchase: '#c27a00', ai_chat: '#3fa7d6', ai_assist: '#3fa7d6', ai_video: '#3fa7d6', ai: '#3fa7d6', register: '#21a595', signup: '#21a595', login: '#3d5fd6' };

export function ActivityPage() {
  const { includeDemo } = useApp();
  const [type, setType] = useState('');
  const q = useQuery({ queryKey: ['events', type, 100, includeDemo], queryFn: () => api.events(type, 100, includeDemo), refetchInterval: 15_000 });
  return (
    <PageShell title="Faollik" icon={Activity} updatedAt={q.dataUpdatedAt}
      chips={<span className="chip"><i className="live-dot" />Jonli · 15 s</span>}>
      <div className="-my-2 max-w-full overflow-x-auto px-1 py-2 scrollbar-hide">
        <LiquidTabs label="Turi" value={type} onChange={setType} options={FILTERS} />
      </div>
      <section className="panel panel-dense overflow-hidden">
        {!q.data ? <div className="p-5"><TableSkeleton rows={8} /></div> : (
          <ul className="divide-y divide-[var(--border)]">
            {q.data.map(e => (
              <li key={e.id} className="fade-in flex items-center gap-3 px-4 py-2.5 md:px-5">
                <i className="h-2 w-2 shrink-0 rounded-full" style={{ background: DOT[e.type] ?? 'var(--text3)' }} />
                <span className="min-w-0 flex-1"><Person u={e.user} sub={e.text ?? (e.amount_uzs ? som(e.amount_uzs) : undefined)} /></span>
                <span className="chip max-w-[120px] truncate">{EVENT[e.type] ?? e.type}</span>
                <span className="w-[96px] text-right text-[12.5px] tabular-nums text-text3" title={dmyhm(e.created_at)}>{ago(e.created_at)}</span>
              </li>
            ))}
            {!q.data.length && <li className="px-5 py-10 text-center text-text3">Hozircha yo'q</li>}
          </ul>
        )}
      </section>
    </PageShell>
  );
}
