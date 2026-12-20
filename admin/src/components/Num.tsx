import type { CSSProperties, ReactNode } from 'react';
import type { Result } from '@/lib/engine';
import { cn } from '@/lib/utils';

/** Marks an element that opens a list with what the list must hold. scripts/check.mjs clicks every marked element and compares. */
export const markOf = (r: Pick<Result, 'kind' | 'n' | 'value'>) => ({ 'data-open': r.kind, 'data-n': r.n, 'data-value': r.value == null ? undefined : Math.round(r.value * 1e4) / 1e4 });

/**
 * A number that opens its list. Put it straight into a <td> or into a box with class «cell»: its click area is that
 * whole cell, not the digits. With nothing behind it, it is plain grey text and the row around it takes the click.
 */
export function Num({ r, children, onOpen, className, style }: { r: Pick<Result, 'kind' | 'n' | 'value'>; children: ReactNode; onOpen: () => void; className?: string; style?: CSSProperties }) {
  if (!r.n) return <span className={cn('tabular-nums text-text3', className)} style={style}>{children}</span>;
  return (
    <button type="button" {...markOf(r)} onClick={e => { e.stopPropagation(); onOpen(); }} className={cn('opens tabular-nums text-text', className)} style={style}>{children}</button>
  );
}

/** The name of a row: opens everything behind that row. Its click area is the whole name cell. */
export const NameButton = ({ children, title, onOpen, className }: { children: ReactNode; title: string; onOpen: () => void; className?: string }) => (
  <button type="button" data-name={title} title={title} onClick={e => { e.stopPropagation(); onOpen(); }} className={cn('opens w-full text-left', className)}>{children}</button>
);
