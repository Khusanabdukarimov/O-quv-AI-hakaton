/* oxlint-disable -- copied from the Data365-Oqish video engine, kept as is */
import type { SceneProps } from '../types';

const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}-]/gu, '');

/** Word indexes covered by the key phrases. */
export function keyIndexes(words: string[], keys: string[]): Set<number> {
  const out = new Set<number>();
  const nw = words.map(norm);
  for (const k of keys) {
    const kw = k.split(/\s+/).map(norm).filter(Boolean);
    if (!kw.length) continue;
    for (let i = 0; i + kw.length <= nw.length; i++) {
      if (kw.every((w, j) => nw[i + j] === w)) { kw.forEach((_, j) => out.add(i + j)); break; }
    }
  }
  return out;
}

export const countWords = (text: string) => text.trim().split(/\s+/).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;

export function DefinitionScene({ data, clock, layout }: SceneProps) {
  const tall = layout === 'tall';
  const words: string[] = String(data.text ?? '').trim().split(/\s+/).filter(Boolean);
  const limit: number = data.limit ?? 20;
  const total = countWords(data.text ?? '');
  const keys = keyIndexes(words, data.keys ?? []);
  const aTerm = clock.at(0);
  // words are written during the 'text' beat
  const shown = clock.has(1) ? Math.min(words.length, Math.floor(clock.span(1) * 1.25 * words.length + 1)) : 0;
  let counted = 0;
  for (let i = 0; i < shown; i++) if (/[\p{L}\p{N}]/u.test(words[i])) counted++;
  const keyA = clock.at(2, 900);
  const verdict = clock.at(3);
  const ok = total <= limit;
  const ring = Math.min(1, counted / limit);
  const R = tall ? 34 : 46;
  const C = 2 * Math.PI * R;
  return (
    <div className="lp-body sc-def">
      <div className="sc-defhead" style={{ opacity: aTerm, transform: `translateY(${(1 - aTerm) * 16}px)` }}>
        <div className="sc-term">{data.term}</div>
        <div className="sc-counter" style={{ opacity: clock.has(1) ? 1 : 0.35 }}>
          <svg width={R * 2 + 12} height={R * 2 + 12} viewBox={`0 0 ${R * 2 + 12} ${R * 2 + 12}`} aria-hidden>
            <circle cx={R + 6} cy={R + 6} r={R} fill="none" stroke="var(--surface-2)" strokeWidth="7" />
            <circle cx={R + 6} cy={R + 6} r={R} fill="none" stroke={counted > limit ? 'var(--danger)' : verdict > 0 ? 'var(--good)' : 'var(--primary)'} strokeWidth="7" strokeLinecap="round"
              strokeDasharray={C} strokeDashoffset={C * (1 - ring)} transform={`rotate(-90 ${R + 6} ${R + 6})`} />
          </svg>
          <div className="sc-count"><b>{counted}</b><span>/{limit}</span></div>
        </div>
      </div>
      <div className="sc-deftext">
        {words.map((w, i) => {
          const on = i < shown;
          const isKey = keys.has(i);
          return (
            <span key={i} className={`sc-w${isKey && keyA > 0 ? ' key' : ''}`} style={{ opacity: on ? 1 : 0, ['--u' as any]: isKey ? keyA : 0 }}>
              {w}{' '}
            </span>
          );
        })}
      </div>
      <div className={`sc-verdict ${ok ? 'ok' : 'bad'}`} style={{ opacity: verdict, transform: `scale(${0.92 + verdict * 0.08})` }}>
        {ok ? `✓ ${total} so‘z · me’yorda` : `✗ ${total} so‘z · ${limit} dan ko‘p`}
      </div>
    </div>
  );
}
