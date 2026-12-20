import { useQuery } from '@tanstack/react-query';
import { api } from '@/api/client';
import { TableSkeleton } from '@/components/ui/glass';
import { amountOf } from '@/api/types';
import { ago, dmyhm, Person, ROLE, som, useApp } from '@/ui';

/** The exact lists behind the numbers. Each one shows its own row count. */

export function UsersList({ role = '' }: { role?: string }) {
  const q = useQuery({ queryKey: ['users', '', role], queryFn: () => api.users('', role) });
  if (!q.data) return <div className="p-4"><TableSkeleton /></div>;
  return (
    <>
      <div className="px-5 pt-3 text-[12.5px] tabular-nums text-text3">{q.data.length} ta</div>
      <ul className="divide-y divide-[var(--border)]">
        {q.data.map(u => (
          <li key={u.id} className="flex items-center gap-3 px-5 py-2.5">
            <span className="min-w-0 flex-1"><Person u={u} /></span>
            <span className="chip">{ROLE[u.role] ?? u.role}</span>
            <span className="w-[92px] text-right text-[12.5px] text-text3">{ago(u.last_active_at ?? u.created_at)}</span>
          </li>
        ))}
      </ul>
    </>
  );
}

export function PurchasesList({ days, expected }: { days?: number; expected?: number }) {
  const { includeDemo } = useApp();
  const q = useQuery({ queryKey: ['purchases', includeDemo], queryFn: () => api.purchases(includeDemo), refetchInterval: 15_000 });
  if (!q.data) return <div className="p-4"><TableSkeleton /></div>;
  const since = days ? Date.now() - days * 86_400_000 : 0;
  const rows = q.data.filter(p => Date.parse(p.created_at) >= since);
  return (
    <>
      <div className="px-5 pt-3 text-[12.5px] tabular-nums text-text3">{expected && expected > rows.length ? `${rows.length} / ${expected}` : rows.length} ta · {som(rows.reduce((s, p) => s + amountOf(p), 0))}</div>
      <ul className="divide-y divide-[var(--border)]">
        {rows.map(p => (
          <li key={p.id} className="flex items-center gap-3 px-5 py-2.5">
            <span className="min-w-0 flex-1"><Person u={p.user} sub={p.video?.title} /></span>
            <span className="text-right">
              <span className="block text-[13.5px] font-semibold tabular-nums">{som(amountOf(p))}</span>
              <span className="block text-[12px] tabular-nums text-text3">{dmyhm(p.created_at)}</span>
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}

export const EVENT: Record<string, string> = { register: "Ro'yxatdan o'tdi", google_login: 'Google bilan kirdi', post_create: 'Fikr yozdi', comment_create: 'Izoh yozdi', follow: 'Obuna bo\'ldi', video_create: 'Video joyladi', short_view: "Shorts ko'rdi", ai_chat: 'AI maslahatchi', ai_assist: 'AI yordamchi', ai_video: 'AI video', ai_request: "AI so'rov", video_view: "Ko'rish", login: 'Kirish', signup: "Ro'yxatdan o'tish", post: 'Fikr', view: "Ko'rish", ai: "AI so'rov", purchase: 'Xarid', comment: 'Izoh', like: 'Like', payment: "To'lov" };

export function EventsList({ type = '', limit = 50 }: { type?: string; limit?: number }) {
  const { includeDemo } = useApp();
  const q = useQuery({ queryKey: ['events', type, limit, includeDemo], queryFn: () => api.events(type, limit, includeDemo), refetchInterval: 15_000 });
  if (!q.data) return <div className="p-4"><TableSkeleton /></div>;
  return (
    <ul className="divide-y divide-[var(--border)]">
      {q.data.map(e => (
        <li key={e.id} className="flex items-center gap-3 px-5 py-2.5">
          <span className="min-w-0 flex-1"><Person u={e.user} sub={e.text ?? (e.amount_uzs ? som(e.amount_uzs) : undefined)} /></span>
          <span className="chip">{EVENT[e.type] ?? e.type}</span>
          <span className="w-[92px] text-right text-[12.5px] tabular-nums text-text3">{ago(e.created_at)}</span>
        </li>
      ))}
      {!q.data.length && <li className="px-5 py-8 text-center text-text3">Hozircha yo'q</li>}
    </ul>
  );
}
