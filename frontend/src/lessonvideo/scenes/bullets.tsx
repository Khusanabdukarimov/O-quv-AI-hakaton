import type { SceneProps } from '../types';
import { Rich, Tex } from '../tex';

export function BulletsScene({ data, clock }: SceneProps) {
  const items: { text: string; tex?: string }[] = data.items ?? [];
  return (
    <div className="lp-body sc-list">
      {items.map((it, i) => {
        const a = clock.at(i);
        if (a <= 0) return null;
        const focus = i === clock.cur;
        return (
          <div key={i} className={`sc-item${focus ? ' on' : ''}`} style={{ opacity: a * (focus ? 1 : 0.62), transform: `translateX(${(1 - a) * -24}px)` }}>
            <span className="sc-dot">{i + 1}</span>
            <span className="sc-text">
              <Rich text={it.text} />
              {it.tex && <Tex tex={it.tex} className="sc-tex" />}
            </span>
          </div>
        );
      })}
    </div>
  );
}
