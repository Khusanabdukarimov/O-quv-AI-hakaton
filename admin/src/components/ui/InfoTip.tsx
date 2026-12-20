import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useTr } from '@/lib/i18n';

const WIDTH = 272;

/**
 * RESTYLES ONLY: a «?» the client's old screen already had, kept word for word (owner 2026-12-12: "we shouldn't remove
 * anything we had"). A NEW dashboard has no «?»: `npm test` fails an `info` unless `brand.restyle` is true, and
 * scripts/check.mjs fails a «?» without `data-kept-tip` and without --restyle.
 *
 * A small "?" that says how a number is counted. Opens on hover, click, tap or Enter; closes on Escape, an outside
 * click or scroll. The bubble is drawn over the page, so a card's edge never cuts it.
 */
export function InfoTip({ text }: { text: ReactNode }) {
  const tr = useTr();
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number } | null>(null);
  const [pinned, setPinned] = useState(false);

  const show = () => {
    const r = btn.current?.getBoundingClientRect();
    if (!r) return;
    const left = Math.max(12, Math.min(window.innerWidth - WIDTH - 12, r.left + r.width / 2 - WIDTH / 2));
    setPos(r.bottom > window.innerHeight - 200 ? { left, bottom: window.innerHeight - r.top + 8 } : { left, top: r.bottom + 8 });
  };
  const close = () => { setPos(null); setPinned(false); };

  useEffect(() => {
    if (!pos) return;
    const away = (e: Event) => { if (!btn.current?.contains(e.target as Node)) close(); };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', key, true);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', key, true);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [pos]);

  return (
    <>
      <button ref={btn} type="button" data-kept-tip aria-label={tr('Tushuntirish')} aria-expanded={!!pos} aria-describedby={pos ? id : undefined}
        onPointerEnter={e => { if (e.pointerType === 'mouse') show(); }}
        onPointerLeave={e => { if (e.pointerType === 'mouse' && !pinned) close(); }}
        onClick={e => { e.preventDefault(); e.stopPropagation(); if (pinned) close(); else { show(); setPinned(true); } }}
        onKeyDown={e => e.stopPropagation()}
        className="relative -my-1 ml-1.5 inline-grid h-[17px] w-[17px] shrink-0 cursor-help place-items-center rounded-full align-[-1px] text-[11px] font-semibold leading-none after:absolute after:-inset-2.5 after:content-['']"
        style={{ background: 'var(--fill)', color: 'var(--text3)' }}>?</button>
      {pos && createPortal(
        <div id={id} role="note" className="pop fade-in pointer-events-none fixed z-[1100] px-3.5 py-3 text-[13px] font-normal leading-snug"
          style={{ ...pos, width: WIDTH, color: 'var(--text2)' }}>{text}</div>,
        document.body,
      )}
    </>
  );
}
