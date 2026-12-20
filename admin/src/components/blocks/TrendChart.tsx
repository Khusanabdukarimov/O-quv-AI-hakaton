import { useId } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { buckets } from '@/lib/engine';
import { dm } from '@/lib/format';
import type { TrendProps } from './Trend';

/** A calm line with a soft fill. Pointing shows the point; a click anywhere above it opens its records. */
export default function TrendChart({ color, from, to, grain, at, name, text, axis, onOpen }: TrendProps) {
  const fill = useId().replace(/:/g, '');
  // no data on a day: a sum or a count is a true 0, a mean or a share has no value and the line passes over it
  const rows = buckets(from, to, grain).map(id => { const r = at(id); return { id, r, v: r.value }; });
  const open = (i: unknown) => { const x = rows[Number(i ?? -1)]; if (x?.r.n) onOpen(x.r, name(x.id)); };
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={rows} margin={{ top: 8, right: 10, bottom: 0, left: 0 }} style={{ cursor: 'pointer' }} onClick={s => open(s?.activeTooltipIndex)}>
        <defs><linearGradient id={fill} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity="0.2" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
        <CartesianGrid stroke="var(--border)" vertical={false} />
        <XAxis dataKey="id" tickFormatter={(id: string) => (grain === 'month' ? `${id.slice(5)}.${id.slice(0, 4)}` : dm(id))} tick={{ fontSize: 12, fill: 'var(--text3)' }} tickLine={false} axisLine={false} tickMargin={8} minTickGap={18} />
        <YAxis tick={{ fontSize: 12, fill: 'var(--text3)' }} tickLine={false} axisLine={false} width="auto" allowDecimals={false} tickFormatter={axis} />
        <Tooltip cursor={{ stroke: 'var(--border2)' }} content={({ active, payload }) => {
          const x = payload?.[0]?.payload as (typeof rows)[number] | undefined;
          return active && x ? <div className="pop !rounded-[14px] px-3 py-2 text-[13px] tabular-nums"><div className="mb-1 text-[12px] text-text3">{name(x.id)}</div><b className="font-semibold" data-testid="trend-tip" data-n={x.r.n}>{text(x.r, false)}</b></div> : null;
        }} />
        <Area type="monotone" dataKey="v" connectNulls stroke={color} strokeWidth={2.25} fill={`url(#${fill})`} dot={rows.length > 40 ? false : { r: 3, fill: 'var(--bg2)', stroke: color, strokeWidth: 2 }}
          activeDot={{ r: 5, stroke: 'var(--bg2)', strokeWidth: 2, fill: color }} isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
