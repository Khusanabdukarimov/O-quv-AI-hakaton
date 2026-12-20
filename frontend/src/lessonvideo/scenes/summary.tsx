import type { SceneProps } from '../types';
import { Rich, Tex } from '../tex';

export function SummaryScene({ data, clock }: SceneProps) {
  const pts: { text: string; tex?: string }[] = data.points ?? [];
  return (
    <div className="lp-body sc-sum">
      {pts.map((p, i) => {
        const a = clock.at(i);
        const tick = clock.at(i, 1100);
        return (
          <div key={i} className={`sc-sumcard${i === clock.cur ? ' on' : ''}`} style={{ opacity: a, transform: `translateY(${(1 - a) * 18}px)` }}>
            <svg className="sc-check" viewBox="0 0 24 24" width="30" height="30" aria-hidden>
              <circle cx="12" cy="12" r="11" fill="var(--good-soft)" />
              <path d="M7 12.5l3.2 3.2L17 9" fill="none" stroke="var(--good)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - tick} />
            </svg>
            <div className="sc-sumtext"><Rich text={p.text} /></div>
            {p.tex && <div className="sc-sumtex"><Tex tex={p.tex} /></div>}
          </div>
        );
      })}
    </div>
  );
}
