import { useEffect, useRef, useState } from 'react';
import type { SceneProps } from '../types';
import { Rich, Tex, fmtNum } from '../tex';

export function CheckpointScene({ data, clock, checkpoint }: SceneProps) {
  const [val, setVal] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);
  const answered = checkpoint?.answered;
  const gated = !!checkpoint?.gated;
  const qA = clock.at(0);
  const ansA = clock.at(1);
  const sol: string[] = data.solution ?? [];
  const options: string[] | undefined = data.options;

  useEffect(() => {
    if (gated && !answered && inputRef.current) inputRef.current.focus({ preventScroll: true });
  }, [gated, answered]);

  const submit = (g: string) => {
    if (!g.trim() || answered) return;
    checkpoint?.onAnswer(g.trim());
  };
  const correctText = typeof data.answer === 'number' ? fmtNum(data.answer, Number.isInteger(data.answer) ? undefined : 2) : String(data.answer ?? '');
  const showAnswer = ansA > 0 || !!answered;

  return (
    <div className="lp-body cp-wrap">
      <div className="cp-q" style={{ opacity: qA, transform: `translateY(${(1 - qA) * 16}px)` }}>
        <Rich text={data.question ?? ''} />
      </div>
      {data.tex && <div className="cp-tex" style={{ opacity: qA }}><Tex tex={data.tex} display /></div>}

      <div className="cp-answer" data-interactive style={{ opacity: qA }}>
        {options?.length ? (
          <div className="cp-options">
            {options.map((o, i) => {
              const picked = answered?.given === o;
              const right = showAnswer && String(data.answer) === o;
              return (
                <button key={i} className={`cp-opt${picked ? ' picked' : ''}${right ? ' right' : ''}${picked && !answered?.correct ? ' wrong' : ''}`} disabled={!!answered} onClick={() => submit(o)}>
                  <span className="cp-letter">{String.fromCharCode(65 + i)}</span>
                  <Rich text={o} />
                </button>
              );
            })}
          </div>
        ) : (
          <form className="cp-form" onSubmit={(e) => { e.preventDefault(); submit(val); }}>
            <input
              ref={inputRef}
              className={`cp-input${answered ? (answered.correct ? ' right' : ' wrong') : ''}`}
              inputMode="decimal"
              placeholder="Javobingiz"
              value={answered ? answered.given : val}
              disabled={!!answered}
              onChange={(e) => setVal(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
            />
            {!answered && <button className="cp-go" type="submit" disabled={!val.trim()}>Tekshirish</button>}
            {answered && <span className={`cp-mark ${answered.correct ? 'ok' : 'bad'}`}>{answered.correct ? '✓ To‘g‘ri' : '✗ Noto‘g‘ri'}</span>}
          </form>
        )}
      </div>

      {showAnswer && (
        <div className="cp-sol">
          {ansA > 0 && (
            <div className="cp-correct" style={{ opacity: ansA, transform: `translateY(${(1 - ansA) * 10}px)` }}>
              Javob: <b>{correctText}</b>
            </div>
          )}
          {sol.map((s, i) => {
            const a = clock.at(2 + i);
            if (a <= 0) return null;
            return (
              <div key={i} className="cp-solline" style={{ opacity: a * (clock.cur === 2 + i ? 1 : 0.6), transform: `translateY(${(1 - a) * 12}px)` }}>
                <Tex tex={s} display />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
