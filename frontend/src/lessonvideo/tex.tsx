/* oxlint-disable -- copied from the Data365-Oqish video engine, kept as is */
// OquvAI copy: KaTeX is not bundled (school-level lessons, no maths markup). TeX is shown as light plain text:
// \frac{a}{b} -> a/b, \cdot -> ·, highlight macros keep their colour class, other commands are dropped.
import { memo, type ReactNode } from 'react';

const SIMPLE: [RegExp, string][] = [
  [/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '$1/$2'],
  [/\\cdot/g, '·'], [/\\times/g, '×'], [/\\div/g, '÷'], [/\\le(q)?/g, '≤'], [/\\ge(q)?/g, '≥'],
  [/\\neq/g, '≠'], [/\\quad|\\,|\\;/g, ' '], [/\\text\{([^{}]*)\}/g, '$1'],
];

function plain(tex: string): string {
  let s = tex;
  for (const [re, to] of SIMPLE) s = s.replace(re, to);
  return s.replace(/\\[a-zA-Z]+/g, '').replace(/[{}]/g, '').replace(/\s+/g, ' ').trim();
}

function texNodes(tex: string): ReactNode[] {
  return tex.split(/(\\hl[bgr]?\{[^{}]*\})/g).filter(Boolean).map((p, i) => {
    const m = /^\\(hl[bgr]?)\{([^{}]*)\}$/.exec(p);
    return m ? <span key={i} className={m[1]}>{plain(m[2])}</span> : <span key={i}>{plain(p)}</span>;
  });
}

/** Light TeX-as-text, memoised by props. */
export const Tex = memo(function Tex({ tex, display, className }: { tex: string; display?: boolean; className?: string }) {
  return <span className={(className ? className + ' ' : '') + (display ? 'lv-tex lv-tex-d' : 'lv-tex')}>{texNodes(String(tex ?? ''))}</span>;
});

/** Plain text that may contain $..$ KaTeX parts. */
export const Rich = memo(function Rich({ text, className }: { text: string; className?: string }) {
  const parts = String(text ?? '').split(/(\$[^$]+\$)/g).filter(Boolean);
  return (
    <span className={className}>
      {parts.map((p, i) => (p.startsWith('$') && p.endsWith('$') && p.length > 2 ? <Tex key={i} tex={p.slice(1, -1)} /> : <span key={i}>{p}</span>))}
    </span>
  );
});

/** Exam-style number: keeps integers, otherwise dp decimals; minus as a real minus sign. */
export function fmtNum(v: unknown, dp?: number): string {
  if (v === null || v === undefined || v === '') return '';
  if (typeof v === 'string') return v.replace(/^-/, '−');
  const n = Number(v);
  if (!Number.isFinite(n)) return String(v);
  const s = dp !== undefined ? n.toFixed(dp) : Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100);
  return s.replace(/^-/, '−');
}
