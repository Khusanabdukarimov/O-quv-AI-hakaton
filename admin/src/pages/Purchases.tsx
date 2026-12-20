import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CreditCard, Coins, RefreshCw, ShoppingBag, Trophy, Video, Users, Percent } from 'lucide-react';
import { api } from '@/api/client';
import type { Payment, PayMethod, PayStatus } from '@/api/types';
import { Panel } from '@/components/Panel';
import { IconTile, TableSkeleton } from '@/components/ui/glass';
import { dmyhm, LiquidTabs, Person, pct, sp, som, useApp } from '@/ui';
import { PageShell } from './Head';
import { C, useAnalytics } from './Overview';
import { PurchasesList } from './lists';

const METHOD: Record<PayMethod, { label: string; color: string }> = { card: { label: 'Karta', color: '#3d5fd6' }, click: { label: 'Click', color: '#3fa7d6' }, payme: { label: 'Payme', color: '#21a595' } };
const STATUS: Record<PayStatus, { label: string; fg: string; bg: string }> = {
  paid: { label: "To'langan", fg: '#1e8e4e', bg: 'rgb(52 186 94 / .12)' },
  pending: { label: 'Kutilmoqda', fg: 'var(--text2)', bg: 'var(--fill)' },
  otp_sent: { label: 'SMS kod yuborildi', fg: '#9a5b00', bg: 'rgb(232 180 20 / .16)' },
  failed: { label: 'Xato', fg: 'var(--red)', bg: 'var(--red-bg)' },
  expired: { label: "Muddati o'tdi", fg: 'var(--text3)', bg: 'var(--fill)' },
};

function Stat({ label, value, icon, color, onOpen }: { label: string; value: string; icon: typeof Coins; color: string; onOpen?: () => void }) {
  return (
    <div className={`panel kpi flex flex-col ${onOpen ? 'card-hover' : ''}`} style={{ '--tile': color } as React.CSSProperties} role={onOpen ? 'button' : undefined} tabIndex={onOpen ? 0 : undefined} onClick={onOpen}>
      <div className="flex items-start justify-between gap-2"><span className="kpi-label text-[13px] font-semibold leading-[1.25]">{label}</span><IconTile icon={icon} color={color} /></div>
      <div className="kpi-big kpi-fit mt-auto whitespace-nowrap pt-3" style={{ '--len': value.length } as React.CSSProperties}>{value}</div>
    </div>
  );
}

export function PurchasesPage() {
  const app = useApp();
  const qc = useQueryClient();
  const days = 30;
  const { a, at } = useAnalytics(days);
  const [status, setStatus] = useState<'' | PayStatus>('');
  const pays = useQuery({ queryKey: ['payments'], queryFn: () => api.payments(), refetchInterval: 15_000 });
  const t = a?.totals;
  const all: Payment[] = pays.data?.items ?? [];
  const testMode = pays.data?.test_mode ?? app.mock;
  const rows = all.filter(p => !status || p.status === status);
  const paid = all.filter(p => p.status === 'paid');
  const byMethod = (['card', 'click', 'payme'] as PayMethod[]).map(m => ({ m, sum: paid.filter(p => p.method === m).reduce((s, p) => s + p.amount_uzs, 0), n: paid.filter(p => p.method === m).length }));
  const maxM = Math.max(1, ...byMethod.map(x => x.sum));
  const refresh = () => { qc.invalidateQueries({ queryKey: ['payments'] }); qc.invalidateQueries({ queryKey: ['analytics'] }); qc.invalidateQueries({ queryKey: ['purchases'] }); };

  return (
    <PageShell title="Xaridlar" icon={ShoppingBag} demo={app.includeDemo} updatedAt={Math.max(at || 0, pays.dataUpdatedAt || 0)}
      chips={<>
        {testMode && <span className="chip !border-transparent !bg-[rgb(232_180_20/.16)] !text-[#9a5b00] dark:!text-[#ffcf7a]" data-testid="pay-mode">Test rejim</span>}
        <button type="button" className="btn btn-soft btn-sm" onClick={refresh} aria-label="Yangilash"><RefreshCw size={14} />Yangilash</button>
      </>}>
      {!t ? <div className="panel p-5"><TableSkeleton rows={3} /></div> : (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Daromad (30 kun)" value={som(t.revenue_uzs)} icon={Coins} color={C.revenue} onOpen={t.purchases ? () => app.open({ title: 'Daromad (30 kun)', content: <PurchasesList days={days} expected={t.purchases} /> }) : undefined} />
          <Stat label="Xaridlar (30 kun)" value={sp(t.purchases)} icon={ShoppingBag} color={C.buy} onOpen={t.purchases ? () => app.open({ title: 'Xaridlar (30 kun)', content: <PurchasesList days={days} expected={t.purchases} /> }) : undefined} />
          <Stat label="Xaridorlar" value={sp(t.paying_users)} icon={Users} color={C.active} />
          <Stat label="Xaridorga o'rtacha" value={som(t.arppu_uzs)} icon={Percent} color={C.signups} />
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <Panel title="To'lovlar: boshlangan → to'langan" icon={CreditCard} color={C.active} >
          {pays.data === null ? <div className="py-6 text-center text-text3">—</div> : (
            <>
            <div className="mb-4 grid grid-cols-[1fr_auto] items-end gap-3" data-testid="pay-funnel">
              <div className="space-y-2">
                {([["Boshlangan", all.length, 'var(--text3)'], ["To'langan", paid.length, '#34ba5e']] as const).map(([l, v, c]) => (
                  <div key={l} className="grid grid-cols-[90px_1fr_auto] items-center gap-3 text-[13.5px]">
                    <span className="text-text2">{l}</span>
                    <div className="fbar"><span style={{ width: `${v ? Math.max(4, (v / Math.max(1, all.length)) * 100) : 0}%`, background: c }} /></div>
                    <b className={`w-[44px] text-right font-semibold tabular-nums ${v ? '' : 'text-text3'}`}>{sp(v)}{!pays.data?.complete && l === 'Boshlangan' ? '+' : ''}</b>
                  </div>
                ))}
              </div>
              <span className="chip tabular-nums">{all.length ? pct(paid.length / all.length) : '—'}</span>
            </div>
            <ul className="space-y-3 border-t border-border pt-4">
              {byMethod.map(x => (
                <li key={x.m} className="grid grid-cols-[70px_1fr_auto] items-center gap-3 text-[13.5px]">
                  <span className="text-text2">{METHOD[x.m].label}</span>
                  <div className="fbar"><span style={{ width: `${x.sum ? Math.max(4, (x.sum / maxM) * 100) : 0}%`, background: METHOD[x.m].color }} /></div>
                  <span className={`w-[150px] text-right tabular-nums ${x.sum ? '' : 'text-text3'}`}><b className="font-semibold">{som(x.sum)}</b> <span className="text-text3">· {x.n}</span></span>
                </li>
              ))}
            </ul>
            </>
          )}
        </Panel>
        <Panel title="Eng ko'p sotilgan videolar" icon={Video} color={C.revenue}>
          <ul className="space-y-2.5">
            {(a?.top_videos ?? []).filter(v => (v.revenue_uzs ?? 0) > 0).slice(0, 5).map(v => (
              <li key={v.id} className="flex items-center gap-3 text-[13.5px]">
                <span className="min-w-0 flex-1 truncate">{v.title}</span>
                <span className="tabular-nums text-text3">{sp(v.purchases ?? 0)} ta</span>
                <b className="w-[120px] text-right font-semibold tabular-nums">{som(v.revenue_uzs ?? 0)}</b>
              </li>
            ))}
            {!a?.top_videos?.some(v => (v.revenue_uzs ?? 0) > 0) && <li className="text-text3">—</li>}
          </ul>
        </Panel>
      </div>

      <Panel title="O'qituvchilar daromadi" icon={Trophy} color="#e8b414">
        <ul className="grid gap-x-6 gap-y-2.5 md:grid-cols-2">
          {(a?.top_teachers ?? []).slice(0, 6).map(x => (
            <li key={x.username} className="flex items-center gap-3">
              <span className="min-w-0 flex-1"><Person u={{ id: x.id ?? x.username, username: x.username, full_name: x.full_name, role: 'teacher', avatar_color: x.avatar_color }} sub={`${sp(x.videos ?? 0)} video · ${sp(x.followers ?? 0)} obunachi`} /></span>
              <b className={`text-right text-[13.5px] font-semibold tabular-nums ${x.earnings_uzs ? '' : 'text-text3'}`}>{som(x.earnings_uzs ?? 0)}</b>
            </li>
          ))}
          {!a?.top_teachers?.length && <li className="text-text3">—</li>}
        </ul>
      </Panel>

      <Panel title="To'lovlar" icon={CreditCard} color={C.active} flush
        right={<div className="-my-2 max-w-full overflow-x-auto px-1 py-2 scrollbar-hide"><LiquidTabs label="Holat" value={status} onChange={setStatus} options={[{ value: '', label: 'Hammasi' }, { value: 'paid', label: "To'langan" }, { value: 'otp_sent', label: 'SMS kod' }, { value: 'pending', label: 'Kutilmoqda' }, { value: 'failed', label: 'Xato' }]} /></div>}>
        {pays.data === undefined ? <div className="p-5"><TableSkeleton /></div> : pays.data === null ? <div className="px-5 pb-6 text-text3">To'lovlar hali ulanmagan</div> : (
          <div className="overflow-x-auto">
            <div className="px-5 text-[12.5px] tabular-nums text-text3">{rows.length} ta</div>
            <table className="tbl min-w-[900px]">
              <thead><tr><th>Xaridor</th><th>Video</th><th>Usul</th><th>Holat</th><th className="r">Summa</th><th>Sana</th></tr></thead>
              <tbody>
                {rows.map(p => (
                  <tr key={p.id}>
                    <td><Person u={p.user ? { id: p.user.id ?? p.user.username, username: p.user.username, full_name: p.user.full_name, role: 'student', avatar_color: p.user.avatar_color } : null} /></td>
                    <td className="max-w-[260px] truncate">{p.video?.title ?? '—'}</td>
                    <td className="whitespace-nowrap"><span className="flex items-center gap-2"><i className="h-2 w-2 rounded-full" style={{ background: METHOD[p.method]?.color }} />{METHOD[p.method]?.label ?? p.method}{p.card_mask && <span className="text-[12px] text-text3">{p.card_brand} {p.card_mask.slice(-4)}</span>}</span></td>
                    <td><span className="chip !border-transparent" style={{ color: STATUS[p.status]?.fg, background: STATUS[p.status]?.bg }}>{STATUS[p.status]?.label ?? p.status}</span>{p.is_test && <span className="ml-1.5 text-[11.5px] text-text3">test</span>}</td>
                    <td className="r font-semibold">{som(p.amount_uzs)}</td>
                    <td className="whitespace-nowrap text-text2">{dmyhm(p.paid_at || p.created_at)}</td>
                  </tr>
                ))}
                {!rows.length && <tr><td colSpan={6} className="py-10 text-center text-text3">Hozircha yo'q</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </PageShell>
  );
}
