import { lazy, Suspense } from 'react';
import type { Grain, Result } from '@/lib/engine';

export type TrendProps = {
  color: string; from: string; to: string; grain: Grain;
  at: (bucket: string) => Result;
  name: (bucket: string) => string;
  text: (r: Result, short: boolean) => string;
  axis: (v: number) => string;
  onOpen: (r: Result, name: string) => void;
};
// The chart library is the heaviest part of the page, so it is loaded only where a chart stands.
const Chart = lazy(() => import('./TrendChart'));
export const Trend = (p: TrendProps) => (
  <div className="h-[260px] lg:h-full lg:min-h-[300px]" data-chart><Suspense fallback={<div className="skeleton h-full" />}><Chart {...p} /></Suspense></div>
);
