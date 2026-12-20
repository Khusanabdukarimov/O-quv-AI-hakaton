import type { SceneProps } from '../types';
import { Rich } from '../tex';

const MARKS: Record<number, number> = { 1: 15, 2: 15, 3: 15, 4: 20, 5: 20, 6: 15 };

export function TitleScene({ data, clock, layout }: SceneProps) {
  const a = clock.at(0, 900);
  const b = clock.at(1, 800);
  const tall = layout === 'tall';
  return (
    <div className="lp-body sc-title">
      {data.task ? (
        <div className="sc-task" style={{ opacity: a, transform: `translateY(${(1 - a) * 10}px)` }}>
          <b>Task {data.task}</b>
          <span>{MARKS[data.task] ?? ''} marks</span>
        </div>
      ) : null}
      <div className="lp-h1" role="heading" aria-level={1} style={{ opacity: a, transform: `translateY(${(1 - a) * 22}px)` }}>
        <Rich text={data.title ?? ''} />
      </div>
      <div className="sc-rule" style={{ width: `${a * (tall ? 120 : 180)}px` }} />
      {data.subtitle && (
        <div className="sc-subtitle" style={{ opacity: b, transform: `translateY(${(1 - b) * 14}px)` }}>
          <Rich text={data.subtitle} />
        </div>
      )}
    </div>
  );
}
