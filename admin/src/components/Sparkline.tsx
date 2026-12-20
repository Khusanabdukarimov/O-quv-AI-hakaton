import { useId, useState, type PointerEvent } from 'react';

const W = 120, H = 36, P = 3;

/** A smooth curve through every point (Catmull-Rom as cubic Béziers) that never leaves the chart box. */
function curve(pts: (readonly [number, number])[]) {
  const y = (v: number) => Math.min(H - P, Math.max(P, v)).toFixed(1);
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i - 1] ?? pts[i], b = pts[i], c = pts[i + 1], e = pts[i + 2] ?? c;
    d += ` C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${y(b[1] + (c[1] - a[1]) / 6)} ${(c[0] - (e[0] - b[0]) / 6).toFixed(1)} ${y(c[1] - (e[1] - b[1]) / 6)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`;
  }
  return d;
}

/**
 * Thin trend line of a KPI card: its own series for the period, a soft fill and a dot on the last point. Pointing at it
 * shows that point's value and day. It takes no click: the card around it is one button, with no dead place in it.
 */
export function Sparkline({ values, labels, color, format }: {
  values: number[];
  labels?: string[];
  color: string;
  format: (v: number) => string;
}) {
  const id = useId().replace(/:/g, '');
  const [at, setAt] = useState<number | null>(null);
  const n = values.length;
  if (n < 2) return <div className="h-9 border-b border-border" />;   // nothing to draw yet: a quiet baseline

  const min = Math.min(...values), span = Math.max(...values) - min || 1;
  const pts = values.map((v, i) => [P + (i / (n - 1)) * (W - P * 2), P + (1 - (v - min) / span) * (H - P * 2)] as const);
  const line = curve(pts);
  const dot = pts[at ?? n - 1] ?? pts[n - 1];

  const index = (e: PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return Math.round(Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (n - 1));
  };
  return (
    <div className="relative h-9" data-testid="spark" onPointerMove={e => setAt(index(e))} onPointerLeave={() => setAt(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="spark-reveal block h-full w-full overflow-visible" aria-hidden>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={color} style={{ stopOpacity: 'var(--spark-a)' }} />
            <stop offset="1" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${line} L${W - P} ${H} L${P} ${H} Z`} fill={`url(#${id})`} />
        <path d={line} fill="none" stroke={color} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      {at != null && pts[at] && <span className="pointer-events-none absolute inset-y-0 w-px opacity-40" style={{ left: `${(dot[0] / W) * 100}%`, background: color }} />}
      <span className="pointer-events-none absolute h-[7px] w-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ left: `${(dot[0] / W) * 100}%`, top: `${(dot[1] / H) * 100}%`, background: color, boxShadow: '0 0 0 1.5px var(--bg2)' }} />
      {at != null && labels && pts[at] && (
        <div className="pop pointer-events-none absolute -top-1.5 z-10 !rounded-[12px] px-2.5 py-1.5 text-center whitespace-nowrap"
          style={{ left: `${Math.max(24, Math.min(76, (dot[0] / W) * 100))}%`, transform: 'translate(-50%,-100%)' }}>
          <div className="text-[13px] font-bold leading-none tabular-nums">{format(values[at])}</div>
          <div className="mt-1 text-[11px] leading-none" style={{ color: 'var(--text3)' }}>{labels[at]}</div>
        </div>
      )}
    </div>
  );
}
