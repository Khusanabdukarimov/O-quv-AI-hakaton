import { useEffect, useRef, useState } from 'react';
import { useIsFetching } from '@tanstack/react-query';

/**
 * Thin top progress bar (nprogress-style): while any React Query is fetching it
 * trickles toward ~90%, then completes to 100% and fades out once everything
 * settles — so a filter/date change shows that fresh data is on the way.
 */
export function TopProgress() {
  const active = useIsFetching() > 0;
  const [visible, setVisible] = useState(false);
  const [width, setWidth] = useState(0);
  const trickle = useRef<ReturnType<typeof setInterval> | null>(null);
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (active) {
      if (hide.current) { clearTimeout(hide.current); hide.current = null; }
      setVisible(true);
      setWidth(w => (w < 18 ? 18 : w));
      if (!trickle.current) {
        trickle.current = setInterval(() => {
          setWidth(w => (w < 90 ? w + Math.max(0.4, (90 - w) * 0.06) : w));
        }, 260);
      }
    } else {
      if (trickle.current) { clearInterval(trickle.current); trickle.current = null; }
      setWidth(100);
      hide.current = setTimeout(() => { setVisible(false); setWidth(0); }, 320);
    }
  }, [active]);

  useEffect(() => () => {
    if (trickle.current) clearInterval(trickle.current);
    if (hide.current) clearTimeout(hide.current);
  }, []);

  return (
    <div
      aria-hidden
      style={{
        position: 'absolute', top: 0, left: 0, right: 0, height: 3, zIndex: 2000,
        pointerEvents: 'none', opacity: visible ? 1 : 0, transition: 'opacity .35s ease',
      }}
    >
      <div style={{
        height: '100%', width: `${width}%`,
        background: 'var(--accent-fill)',
        borderRadius: '0 3px 3px 0', transition: 'width .28s ease',
      }} />
    </div>
  );
}
