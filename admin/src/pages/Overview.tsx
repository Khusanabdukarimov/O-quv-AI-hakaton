import { useState, type CSSProperties, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Brain, Coins, LayoutDashboard, Lightbulb, ShoppingBag, TrendingUp, Filter, Users, UserCheck } from 'lucide-react';
import { api } from '@/api/client';
import type { Analytics, SeriesPoint } from '@/api/types';
import { ErrorNote, Panel } from '@/components/Panel';
import { IconTile, TableSkeleton } from '@/components/ui/glass';
import { LiquidTabs, pct, sp, som, somShort, Toggle, useApp } from '@/ui';
import { PageShell } from './Head';
import { PurchasesList, UsersList } from './lists';

export const C = { active: '#3d5fd6', signups: '#21a595', revenue: '#7c6be6', ai: '#3fa7d6', buy: '#c27a00' };
type Days = '7' | '30' | '90';

export function useAnalytics(days: number) {
  const app = useApp();
  const now = useQuery({ queryKey: ['analytics', days, app.includeDemo], queryFn: () => api.analytics(days, app.includeDemo), refetchInterval: 60_000 });
  const wide = useQuery({ queryKey: ['analytics', days * 2, app.includeDemo], queryFn: () => api.analytics(days * 2, app.includeDemo), refetchInterval: 120_000 });
  const before = wide.data ? wide.data.series.slice(0, Math.max(0, wide.data.series.length - days)) : null;
  // no false comparisons: the earlier period counts only when nearly all its days have data
  const covered = before && before.length >= days && before.filter(p => p.active_users > 0 || p.logins > 0).length >= 0.8 * before.length;
  const prev = covered ? before : null;
  return { a: now.data, prev, at: now.dataUpdatedAt, error: now.error };
}

const sum = (s: SeriesPoint[] | null | undefined, k: keyof SeriesPoint) => (s ?? []).reduce((a, p) => a + (Number(p[k]) || 0), 0);
const mean = (s: SeriesPoint[] | null | undefined, k: keyof SeriesPoint) => (s?.length ? sum(s, k) / s.length : 0);

function Delta({ now, before }: { now: number; before: number | null }) {
  if (before == null || before === 0) return <span className="kpi-delta text-text3">—</span>;
  const d = (now - before) / before, up = d >= 0;
  return <span className="kpi-delta" style={{ color: up ? 'var(--green, #1e8e4e)' : 'var(--text2)' }}>{up ? '↑' : '↓'} {pct(Math.abs(d))}</span>;
}

function Kpi({ label, icon, color, value, delta, note, onOpen, testId, className }: { label: string; icon: typeof Users; color: string; value: string; delta: ReactNode; note?: string; onOpen?: () => void; testId: string; className?: string }) {
  return (
    <div className={`panel kpi flex flex-col ${onOpen ? 'card-hover' : ''} ${className ?? ''}`} style={{ '--tile': color } as CSSProperties} role={onOpen ? 'button' : undefined} tabIndex={onOpen ? 0 : undefined}
      onClick={onOpen} onKeyDown={e => { if (onOpen && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onOpen(); } }} data-testid={testId}>
      <div className="flex items-start justify-between gap-2">
        <span className="kpi-label text-[13px] font-semibold leading-[1.25]">{label}</span>
        <IconTile icon={icon} color={color} />
      </div>
      <div className="kpi-big kpi-fit mt-auto whitespace-nowrap pt-3" style={{ '--len': String(value).length } as CSSProperties}>{value}</div>
      <div className="mt-1.5 flex items-center gap-1.5 text-[12px] text-text3">{delta}<span className="max-sm:hidden">{note ?? 'oldingi davrga'}</span></div>
    </div>
  );
}

const tick = { fontSize: 11.5, fill: 'var(--text3)' };
const dm = (d: string) => `${d.slice(8, 10)}.${d.slice(5, 7)}`;
function Tip({ active, payload, label, money }: { active?: boolean; payload?: { name: string; value: number; color: string }[]; label?: string; money?: boolean }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="pop !rounded-[12px] px-3 py-2 text-[12.5px]">
      <div className="mb-1 font-semibold">{label && dm(label)}</div>
      {payload.map(p => <div key={p.name} className="flex items-center gap-2 tabular-nums"><span className="h-2 w-2 rounded-full" style={{ background: p.color }} />{p.name}<b className="ml-auto pl-3">{money ? som(p.value) : sp(p.value)}</b></div>)}
    </div>
  );
}

export function Overview() {
  const app = useApp();
  const [days, setDays] = useState<Days>('30');
  const n = Number(days);
  const { a, prev, at, error } = useAnalytics(n);
  const t = a?.totals;

  return (
    <PageShell title="Umumiy" icon={LayoutDashboard} demo={app.includeDemo} updatedAt={at}
      chips={<label className="chip !gap-2 !pr-1.5">Demo ma'lumotni qo'shish<Toggle tone="accent" on={app.includeDemo} onChange={app.setIncludeDemo} label="Demo ma'lumotni qo'shish" /></label>}>
      <div className="flex flex-wrap items-center gap-3">
        <LiquidTabs label="Davr" value={days} onChange={setDays} options={[{ value: '7', label: '7 kun' }, { value: '30', label: '30 kun' }, { value: '90', label: '90 kun' }]} />
      </div>
      {error && !a && <ErrorNote error={error} />}
      {!t ? <div className="panel p-5"><TableSkeleton rows={4} /></div> : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
            <Kpi testId="kpi-users" label="Foydalanuvchilar (jami)" icon={Users} color={C.signups} value={sp(t.users)} note="yangi" delta={<span className="kpi-delta" style={{ color: t.new_users ? 'var(--green, #1e8e4e)' : 'var(--text3)' }}>+{sp(t.new_users)}</span>}
              onOpen={t.users && (app.mock || !app.includeDemo) ? () => app.open({ title: 'Foydalanuvchilar', content: <UsersList /> }) : undefined} />
            <Kpi testId="kpi-active" label="Faol (7 kun)" icon={UserCheck} color={C.active} value={sp(t.active_users_7d)} delta={<Delta now={mean(a.series, 'active_users')} before={prev ? mean(prev, 'active_users') : null} />} />
            <Kpi testId="kpi-revenue" label="Daromad" icon={Coins} color={C.revenue} value={som(t.revenue_uzs)} delta={<Delta now={sum(a.series, 'revenue_uzs')} before={prev ? sum(prev, 'revenue_uzs') : null} />}
              onOpen={t.revenue_uzs ? () => app.open({ title: 'Daromad', content: <PurchasesList days={n} expected={t.purchases} /> }) : undefined} />
            <Kpi testId="kpi-purchases" label="Xaridlar" icon={ShoppingBag} color={C.buy} value={sp(t.purchases)} delta={<Delta now={sum(a.series, 'purchases')} before={prev ? sum(prev, 'purchases') : null} />}
              onOpen={t.purchases ? () => app.open({ title: 'Xaridlar', content: <PurchasesList days={n} expected={t.purchases} /> }) : undefined} />
            <Kpi className="max-lg:col-span-2" testId="kpi-ai" label="AI so'rovlar" icon={Brain} color={C.ai} value={sp(t.ai_requests)} delta={<Delta now={sum(a.series, 'ai_requests')} before={prev ? sum(prev, 'ai_requests') : null} />} />
          </div>

          <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
            <Panel title="Foydalanuvchilar dinamikasi" icon={TrendingUp} color={C.active}
              right={<div className="flex items-center gap-3 text-[12.5px] text-text2"><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: C.active }} />Faol</span><span className="flex items-center gap-1.5"><i className="h-2 w-2 rounded-full" style={{ background: C.signups }} />Ro'yxatdan o'tganlar</span></div>}>
              <div className="h-[260px]">
                <ResponsiveContainer>
                  <AreaChart data={a.series} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <defs>
                      <linearGradient id="ga" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.active} stopOpacity={0.22} /><stop offset="1" stopColor={C.active} stopOpacity={0} /></linearGradient>
                      <linearGradient id="gs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={C.signups} stopOpacity={0.18} /><stop offset="1" stopColor={C.signups} stopOpacity={0} /></linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="date" tickFormatter={dm} tick={tick} axisLine={false} tickLine={false} minTickGap={24} />
                    <YAxis tick={tick} axisLine={false} tickLine={false} allowDecimals={false} />
                    <Tooltip content={<Tip />} cursor={{ stroke: 'var(--text3)', strokeDasharray: '3 3' }} />
                    <Area type="monotone" dataKey="active_users" name="Faol" stroke={C.active} strokeWidth={2} fill="url(#ga)" animationDuration={500} />
                    <Area type="monotone" dataKey="signups" name="Ro'yxatdan o'tganlar" stroke={C.signups} strokeWidth={2} fill="url(#gs)" animationDuration={500} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </Panel>
            <Panel title="Kunlik daromad" icon={Coins} color={C.revenue}>
              <div className="h-[260px]">
                <ResponsiveContainer>
                  <BarChart data={a.series} margin={{ top: 8, right: 4, left: -6, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" />
                    <XAxis dataKey="date" tickFormatter={dm} tick={tick} axisLine={false} tickLine={false} minTickGap={20} />
                    <YAxis tick={tick} axisLine={false} tickLine={false} tickFormatter={v => somShort(v)} width={70} />
                    <Tooltip content={<Tip money />} cursor={{ fill: 'var(--fill)' }} />
                    <Bar dataKey="revenue_uzs" name="Daromad" fill={C.revenue} radius={[4, 4, 0, 0]} maxBarSize={14} animationDuration={500} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </Panel>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Funnel a={a} />
            <Panel title="Tahlil" icon={Lightbulb} color="#e8b414">
              <ul className="space-y-2">
                {a.insights.map((x, i) => (
                  <li key={i} className="flex items-start gap-3 rounded-[12px] bg-[var(--fill)] px-3 py-2.5 text-[13.5px] leading-snug">
                    <span className="mt-[6px] h-2 w-2 shrink-0 rounded-full" style={{ background: x.kind === 'up' || x.kind === 'good' ? '#34ba5e' : x.kind === 'warn' || x.kind === 'down' ? '#f49220' : '#3478f6' }} />
                    {x.text}
                  </li>
                ))}
                {!a.insights.length && <li className="text-text3">—</li>}
              </ul>
            </Panel>
          </div>
        </>
      )}
    </PageShell>
  );
}

function Funnel({ a }: { a: Analytics }) {
  const f = a.funnel;
  const steps = [
    ["Ro'yxatdan o'tdi", f.registered], ['Faol', f.active], ['Kontent yaratdi', f.created_content], ['AI ishlatdi', f.used_ai], ['Sotib oldi', f.purchased],
  ] as const;
  const top = f.registered || 1;
  return (
    <Panel title="Voronka" icon={Filter} color={C.active}>
      <ul className="space-y-3">
        {steps.map(([label, v], i) => (
          <li key={label} className="grid grid-cols-[minmax(110px,150px)_1fr_auto] items-center gap-3 text-[13.5px]">
            <span className="text-text2">{label}</span>
            <div className="fbar"><span style={{ width: `${Math.max(v ? 3 : 0, (v / top) * 100)}%`, background: C.active, opacity: 1 - i * 0.13 }} /></div>
            <span className="w-[86px] text-right tabular-nums"><b className="font-semibold">{sp(v)}</b> <span className="text-text3">{i ? pct(v / top) : ''}</span></span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
