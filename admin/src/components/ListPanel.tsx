import { createContext, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { ChevronDown, ChevronLeft, ChevronRight, Download, SearchX, X } from 'lucide-react';
import type { Column, Row } from '@/lib/types';
import { project } from '@/project/config';
import { field, type By, type Result } from '@/lib/engine';
import { engine, fieldText } from '@/lib/project';
import { dayOf, EMPTY, fmtNum, fmtPct, fmtWhen, today } from '@/lib/format';
import { EmptyNote, ErrorNote } from '@/components/Panel';
import { Avatar, HUE, Segmented, Tag } from '@/components/ui/glass';
import { Calendar } from '@/components/ui/Calendar';
import { cn } from '@/lib/utils';
import { useTr } from '@/lib/i18n';

/** One list: the records of one number. */
export type ListPart = {
  label: string;
  entity: string;
  /** The records, or a function that asks the server for them. The count in the header is always the length of this list. */
  rows: Row[] | (() => Promise<Row[]>);
  /** A share opens its numerator; the header then reads «N / M · P%». */
  den?: number;
  /** A sum or a mean: the header repeats the number that was pressed. */
  agg?: { field: string; by: 'sum' | By };
  /** A cost per record: the list holds the records it was divided by; the head shows the sum and the cost. */
  per?: { sum: string; total: number; value: number | null; label: string };
};
export type ListSpec = {
  /** What was pressed: «Testbek · Yangi lid». */
  title: string;
  /** Where it was pressed: the period and the filters. */
  crumbs?: string[];
  /** More than one = the full detail of a row, a tab per metric. */
  parts: ListPart[];
};

/** A finished number as a list. */
export const partOf = (r: Result, label: string, by: By): ListPart => ({
  label, entity: r.measure.entity, rows: r.list, den: r.den,
  agg: r.measure.sum ? { field: r.measure.sum, by: 'sum' } : r.measure.avg ? { field: r.measure.avg, by } : undefined,
  per: r.kind === 'per' ? { sum: r.measure.per!.sum, total: r.total ?? 0, value: r.value, label: r.measure.label } : undefined,
});

const ListCtx = createContext<(s: ListSpec) => void>(() => {});
export const useList = () => useContext(ListCtx);

export function ListProvider({ children }: { children: ReactNode }) {
  const [spec, setSpec] = useState<ListSpec | null>(null);
  const { pathname } = useLocation();
  useEffect(() => { setSpec(null); }, [pathname]);
  return (
    <ListCtx.Provider value={setSpec}>
      {children}
      {spec && <ListPanel spec={spec} onClose={() => setSpec(null)} />}
    </ListCtx.Provider>
  );
}

// ── columns ──
const WIDTH: Record<Column['type'], string> = { text: 'minmax(160px,1.4fr)', stage: 'minmax(160px,1.2fr)', person: 'minmax(140px,1fr)', choice: 'minmax(130px,1fr)', date: '164px', hours: '140px', money: '140px', number: '110px' };
const isRight = (c: Column) => c.type === 'hours' || c.type === 'money' || c.type === 'number';
const isSelect = (c: Column) => c.type === 'choice' || c.type === 'person' || c.type === 'stage';
const PAGE = 100;
type Filters = { text: string; sel: Record<string, string[]>; dates: Record<string, { from: string; to: string }> };
const NONE: Filters = { text: '', sel: {}, dates: {} };

function ListPanel({ spec, onClose }: { spec: ListSpec; onClose: () => void }) {
  const tr = useTr();
  const [at, setAt] = useState(0);
  const part = spec.parts[at] ?? spec.parts[0];
  const entity = project.entities[part.entity];
  const box = useRef<HTMLDivElement>(null);

  // the records are here already, or come from the server
  const [got, setGot] = useState<{ part: ListPart; rows?: Row[]; error?: unknown }>();
  useEffect(() => {
    if (typeof part.rows !== 'function') return;
    let live = true;
    part.rows().then(rows => live && setGot({ part, rows }), error => live && setGot({ part, error }));
    return () => { live = false; };
  }, [part]);
  const mine = got?.part === part ? got : undefined;
  const loading = typeof part.rows === 'function' && !mine;
  const all = useMemo(() => (typeof part.rows === 'function' ? mine?.rows ?? [] : part.rows), [part, mine]);

  // A column with nothing in it is dropped; the name column always stays.
  const cols = useMemo(() => entity.columns.filter((c, i) => !c.excelOnly && (i === 0 || all.some(r => field(r, c.key)))), [entity, all]);
  const [f, setF] = useState(NONE);
  const [openF, setOpenF] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  useEffect(() => { setF(NONE); setOpenF(null); }, [part]);
  useEffect(() => { setPage(0); }, [f, part]);

  // The panel takes the keyboard while it is open and gives it back to what was pressed.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopImmediatePropagation(); if (openF) setOpenF(null); else onClose(); }
      if (e.key === 'Tab' && box.current) {
        const can = [...box.current.querySelectorAll<HTMLElement>('button:not(:disabled),a[href],input,[tabindex="0"]')].filter(x => x.offsetParent);
        const first = can[0], last = can[can.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last?.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus(); }
      }
    };
    window.addEventListener('keydown', key, true);
    return () => window.removeEventListener('keydown', key, true);
  }, [onClose, openF]);

  const name = entity.columns[0].key;
  const textCols = entity.columns.filter(c => c.type === 'text');
  const matchText = (r: Row) => {
    const n = f.text.trim().toLowerCase();
    if (!n) return true;
    if (n.startsWith('#')) return (r.ref ?? r.id).toLowerCase().startsWith(n.slice(1).trim());
    const d = /^[\d\s+()-]+$/.test(n) ? n.replace(/\D/g, '') : '';
    return textCols.some(c => field(r, c.key).toLowerCase().includes(n) || (!!d && field(r, c.key).replace(/\D/g, '').includes(d)));
  };
  const passes = (r: Row, skip?: string) => (skip === name || matchText(r)) && cols.every(c => {
    if (c.key === skip) return true;
    if (isSelect(c)) return !f.sel[c.key]?.length || f.sel[c.key].includes(field(r, c.key));
    const d = c.type === 'date' ? f.dates[c.key] : undefined;
    if (!d) return true;
    const v = dayOf(field(r, c.key));
    return !!v && v >= d.from && v <= d.to;
  });
  const rows = useMemo(() => all.filter(r => passes(r)), [all, f, cols]); // eslint-disable-line react-hooks/exhaustive-deps
  const filtered = rows.length !== all.length;
  const shown = rows.slice(page * PAGE, (page + 1) * PAGE), pages = Math.max(1, Math.ceil(rows.length / PAGE));
  const active = (c: Column) => (c.key === name ? !!f.text.trim() : isSelect(c) ? !!f.sel[c.key]?.length : !!f.dates[c.key]);

  // stage and category names are the interface's words; people, sources and titles are data
  const choice = (c: Column, v: string) => { const o = c.options?.find(x => x.value === v); return o ? tr(o.label) : v || EMPTY; };
  const agg = part.agg && aggregate(rows, part.agg);

  const exportXlsx = async () => {
    const XLSX = await import('xlsx');
    const links = rows.some(r => r.url);
    const head = ['ID', ...entity.columns.map(c => tr(c.label) + (c.type === 'hours' ? `, ${tr('soat')}` : '')), ...(links ? [tr('Havola')] : [])];
    const cell = (r: Row, c: Column) => {
      const v = r[c.key];
      if (v == null || v === '') return '';
      return c.type === 'date' ? fmtWhen(String(v)) : isSelect(c) ? choice(c, String(v)) : typeof v === 'number' ? Math.round(v * 100) / 100 : v;
    };
    const ws = XLSX.utils.aoa_to_sheet([head, ...rows.map(r => [r.ref ?? r.id, ...entity.columns.map(c => cell(r, c)), ...(links ? [r.url ?? ''] : [])])]);
    ws['!cols'] = head.map((_, i) => ({ wch: i === 0 ? 10 : 22 }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, tr(part.label).replace(/[[\]:*?/\\]+/g, ' ').slice(0, 31) || 'List');
    XLSX.writeFile(wb, `${`${spec.title} ${today()}`.replace(/[\\/:*?"<>|]+/g, '-')}.xlsx`);
  };

  const grid = `var(--idx) ${cols.map(c => c.width ?? WIDTH[c.type]).join(' ')}`;
  const idle = !loading && !mine?.error;
  return (
    <div className="fixed inset-0 z-[80] flex justify-end md:p-3" role="dialog" aria-modal="true" aria-label={spec.title} data-testid="list">
      <div className="fade-in absolute inset-0 bg-[rgb(20_22_40/0.32)]" onClick={onClose} data-testid="list-backdrop" />
      <div ref={box} tabIndex={-1} className="pop sheet-in relative flex h-full w-full flex-col overflow-hidden outline-none max-md:!rounded-none md:w-[min(1180px,94vw)] md:!rounded-[26px]">
        {/* What was pressed, the filters it was pressed under, its count. */}
        <div className="shrink-0 px-4 pb-4 pt-4 md:px-6 md:pt-5">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1 pt-1">
              <h2 className="text-[18px] font-semibold leading-snug tracking-[-0.015em] md:text-[20px]" data-testid="list-title">{spec.title}</h2>
              {!!spec.crumbs?.length && <div className="mt-2 flex flex-wrap gap-1.5">{spec.crumbs.map(c => <span key={c} className="chip"><span className="truncate">{c}</span></span>)}</div>}
            </div>
            <button type="button" onClick={onClose} aria-label={tr('Yopish')} className="icon-btn -mr-1.5" data-testid="list-close"><X size={20} /></button>
          </div>
          {spec.parts.length > 1 && (
            <Segmented className="mt-3" label={spec.title} value={String(at)} onChange={v => setAt(Number(v))}
              options={spec.parts.map((p, i) => ({ value: String(i), label: <>{tr(p.label)}{Array.isArray(p.rows) && <span className="tabular-nums text-text3">{fmtNum(p.rows.length)}</span>}</> }))} />
          )}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <div className="text-[28px] font-bold leading-none tracking-[-0.025em] tabular-nums" data-testid="list-count" data-n={idle ? all.length : undefined}>
              {!idle ? EMPTY : <>{filtered && `${fmtNum(rows.length)} / `}{fmtNum(all.length)}</>}
              {idle && !!part.den && !filtered && <span className="text-[16px] font-semibold text-text2"> / {fmtNum(part.den)} · {fmtPct(all.length / part.den)}</span>}
            </div>
            {agg != null && idle && (
              <div className="text-[13.5px] tabular-nums text-text2" data-testid="list-agg" data-value={Math.round(agg * 1e4) / 1e4}>
                {tr(part.agg!.by === 'sum' ? 'Summa' : part.agg!.by === 'med' ? 'Mediana' : "O'rtacha")}: <b className="font-semibold text-text">{fieldText(agg, part.entity, part.agg!.field, tr)}</b>
              </div>
            )}
            {part.per && idle && !filtered && (() => { const s = engine.measure(part.per.sum); return (
              <div className="text-[13.5px] tabular-nums text-text2" data-testid="list-per">
                {tr(s.label)}: <b className="font-semibold text-text">{fieldText(part.per.total, s.entity, s.sum!, tr)}</b> · {tr(part.per.label)}: <b className="font-semibold text-text">{fieldText(part.per.value, s.entity, s.sum!, tr)}</b>
              </div>
            ); })()}
            <div className="ml-auto flex items-center gap-2">
              {filtered && <button type="button" className="btn btn-quiet btn-sm" onClick={() => setF(NONE)}>{tr('Tozalash')}</button>}
              <button type="button" disabled={!rows.length} onClick={exportXlsx} className="btn btn-soft btn-sm" data-testid="list-excel"><Download size={14} className="text-green" /> Excel</button>
            </div>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-auto overscroll-contain border-t border-border">
          <div className="flex min-h-full flex-col [--idx:40px] md:[--idx:56px]" style={{ minWidth: all.length ? Math.max(340, 180 + (cols.length - 1) * 150) : undefined }}>
            {all.length > 0 && (
              <div className="sticky top-0 z-20 grid border-b border-border2 bg-bg2 text-[11.5px] font-semibold uppercase tracking-[.02em] text-text3" style={{ gridTemplateColumns: grid }}>
                <div className="sticky left-0 z-10 flex items-center bg-bg2 px-3 md:pl-6">#</div>
                {cols.map((c, i) => (
                  <div key={c.key} className={cn('relative flex items-center px-1.5 py-1.5 max-md:px-0', i === 0 && 'sticky left-[var(--idx)] z-10 bg-bg2', isRight(c) && 'justify-end')}>
                    {i === 0 || isSelect(c) || c.type === 'date' ? (
                      <button type="button" onClick={() => setOpenF(o => (o === c.key ? null : c.key))} aria-expanded={openF === c.key} data-testid={`filter-${c.key}`}
                        className={cn('inline-flex min-h-[30px] items-center gap-1 rounded-full px-2.5 text-left uppercase leading-tight [@media(pointer:coarse)]:min-h-[44px]', active(c) ? 'bg-accent-bg text-accent' : 'hover:bg-[var(--fill)]')}>
                        {tr(c.label)} <ChevronDown size={13} className="shrink-0" />
                      </button>
                    ) : <span className="px-2.5">{tr(c.label)}</span>}
                    {openF === c.key && <FilterPop col={c} first={i === 0} rows={all.filter(r => passes(r, c.key))} f={f} setF={setF} nameOf={v => choice(c, v)} onClose={() => setOpenF(null)} />}
                  </div>
                ))}
              </div>
            )}

            {loading ? <EmptyNote loading /> : mine?.error ? <div className="p-6"><ErrorNote error={mine.error} /></div>
              : !rows.length ? <div className="grid flex-1 place-items-center"><EmptyNote icon={SearchX}>Topilmadi</EmptyNote></div>
              : shown.map((r, i) => {
                const go = r.url ? () => window.open(r.url!, '_blank', 'noopener,noreferrer') : undefined;
                return (
                  <div key={r.id} data-testid="list-row" className={cn('group grid items-center border-b border-border text-[13.5px] hover:bg-bg3', go && 'cursor-pointer')} style={{ gridTemplateColumns: grid }}
                    title={go ? tr('Kartani ochish') : undefined}
                    // the #id link opens itself, and selecting text is not a click
                    onClick={go ? e => { if (!(e.target as HTMLElement).closest('a') && !window.getSelection()?.toString()) go(); } : undefined}>
                    <div className="sticky left-0 z-[1] flex items-center self-stretch bg-bg2 px-3 text-[12px] tabular-nums text-text3 group-hover:bg-bg3 md:pl-6">{page * PAGE + i + 1}</div>
                    {cols.map((c, ci) => (
                      <div key={c.key} className={cn('min-w-0 px-4 py-2 max-md:px-2.5', ci === 0 && 'sticky left-[var(--idx)] z-[1] flex flex-col self-stretch justify-center bg-bg2 leading-tight group-hover:bg-bg3', isRight(c) && 'text-right')}>
                        {ci === 0 ? (
                          <>
                            <span className="truncate font-semibold tabular-nums" title={field(r, c.key)}>{field(r, c.key) || EMPTY}</span>
                            {r.url ? <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-[12px] text-accent hover:underline">#{r.ref ?? r.id} ↗</a> : <span className="text-[12px] text-text3">#{r.ref ?? r.id}</span>}
                          </>
                        ) : <Value c={c} r={r} text={isSelect(c) ? choice(c, field(r, c.key)) : undefined} entity={part.entity} />}
                      </div>
                    ))}
                  </div>
                );
              })}
          </div>
        </div>

        {/* Nothing is cut silently: the range shown of the whole. */}
        {rows.length > 0 && (
          <div className="flex min-h-[52px] shrink-0 items-center gap-3 border-t border-border px-4 pb-[env(safe-area-inset-bottom)] text-[13px] tabular-nums text-text2 md:px-6">
            <span data-testid="list-range">{fmtNum(page * PAGE + 1)}–{fmtNum(Math.min(rows.length, (page + 1) * PAGE))} / {fmtNum(rows.length)}</span>
            {pages > 1 && (
              <div className="ml-auto flex items-center gap-1.5">
                <button type="button" disabled={page === 0} onClick={() => setPage(p => p - 1)} aria-label={tr('Oldingi sahifa')} className="icon-btn"><ChevronLeft size={17} /></button>
                <span>{page + 1} / {pages}</span>
                <button type="button" disabled={page >= pages - 1} onClick={() => setPage(p => p + 1)} aria-label={tr('Keyingi sahifa')} className="icon-btn"><ChevronRight size={17} /></button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function aggregate(rows: Row[], a: NonNullable<ListPart['agg']>) {
  const xs = rows.map(r => r[a.field]).filter((v): v is number => typeof v === 'number').sort((x, y) => x - y);
  if (a.by === 'sum') return xs.reduce((s, v) => s + v, 0);
  if (!xs.length) return null;
  const m = xs.length >> 1;
  return a.by === 'avg' ? xs.reduce((s, v) => s + v, 0) / xs.length : xs.length % 2 ? xs[m] : (xs[m - 1] + xs[m]) / 2;
}

function Value({ c, r, text, entity }: { c: Column; r: Row; text?: string; entity: string }) {
  const tr = useTr();
  const v = field(r, c.key);
  if (!v) return <span className="text-text3">{EMPTY}</span>;
  if (c.type === 'stage') { const o = c.options?.find(x => x.value === v); return <Tag color={o?.sem === 'won' ? HUE.green : o?.sem === 'lost' ? HUE.red : HUE.gray} title={text}>{text}</Tag>; }
  if (c.type === 'person') return <span className="flex items-center gap-2"><Avatar name={v} size={22} /><span className="truncate" title={v}>{v}</span></span>;
  if (c.type === 'date') return <span className="whitespace-nowrap tabular-nums">{fmtWhen(v)}</span>;
  if (isRight(c)) return <span className="whitespace-nowrap font-semibold tabular-nums">{fieldText(Number(v), entity, c.key, tr)}</span>;
  return <span className="block truncate" title={text ?? v}>{text ?? v}</span>;
}

/** The filter under a column's heading: search, a choice with counts, or dates. Drawn over the page, always inside the window. */
function FilterPop({ col, first, rows, f, setF, nameOf, onClose }: { col: Column; first: boolean; rows: Row[]; f: Filters; setF: (f: Filters) => void; nameOf: (v: string) => string; onClose: () => void }) {
  const tr = useTr();
  const mark = useRef<HTMLSpanElement>(null), ref = useRef<HTMLDivElement>(null);
  const [find, setFind] = useState('');
  const [pos, setPos] = useState<CSSProperties>({ visibility: 'hidden' });
  const width = col.type === 'date' ? 300 : 270;
  useLayoutEffect(() => {
    const r = mark.current?.parentElement?.getBoundingClientRect();
    if (r) setPos({ left: Math.max(12, Math.min(r.left + 4, window.innerWidth - width - 12)), top: Math.min(r.bottom + 4, window.innerHeight - (ref.current?.offsetHeight ?? 0) - 12) });
  }, [width]);
  useEffect(() => {
    const away = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node) && !mark.current?.parentElement?.contains(e.target as Node)) onClose(); };
    document.addEventListener('mousedown', away);
    return () => document.removeEventListener('mousedown', away);
  }, [onClose]);
  const sel = f.sel[col.key] ?? [];
  const setSel = (v: string[]) => setF({ ...f, sel: { ...f.sel, [col.key]: v } });
  const setDates = (v?: { from: string; to: string }) => { const dates = { ...f.dates }; if (v) dates[col.key] = v; else delete dates[col.key]; setF({ ...f, dates }); };
  const counts = useMemo(() => {
    const m = new Map<string, number>();
    for (const r of rows) { const v = field(r, col.key); m.set(v, (m.get(v) ?? 0) + 1); }
    for (const v of sel) if (!m.has(v)) m.set(v, 0);
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [rows, col, sel]);
  return (
    <>
      <span ref={mark} hidden />
      {createPortal(
        <div ref={ref} className="pop fade-in fixed z-[1000] p-3 text-[13px]" style={{ width, ...pos }} data-testid="filter-pop">
          {first ? <input autoFocus value={f.text} onChange={e => setF({ ...f, text: e.target.value })} placeholder={`${tr(col.label)}, #id`} className="field" />
            : col.type === 'date' ? <Calendar start={f.dates[col.key]?.from} end={f.dates[col.key]?.to} onChange={(from, to) => setDates({ from, to })} onDone={onClose} onClear={() => setDates()} />
            : (
              <>
                {counts.length > 8 && <input autoFocus value={find} onChange={e => setFind(e.target.value)} placeholder={tr('Qidirish')} className="field mb-2" />}
                <button type="button" className="mb-1 px-1.5 text-[12.5px] font-semibold text-accent [@media(pointer:coarse)]:min-h-[44px]" onClick={() => setSel([])}>{tr('Hammasi')}</button>
                <div className="max-h-[260px] overflow-y-auto">
                  {counts.filter(([v]) => !find || nameOf(v).toLowerCase().includes(find.toLowerCase())).map(([v, n]) => (
                    <label key={v} className="flex min-h-[34px] cursor-pointer items-center gap-2.5 rounded-[10px] px-1.5 hover:bg-[var(--fill)] [@media(pointer:coarse)]:min-h-[44px]">
                      <input type="checkbox" className="h-4 w-4 accent-[var(--accent-fill)]" checked={sel.includes(v)} onChange={e => setSel(e.target.checked ? [...sel, v] : sel.filter(x => x !== v))} />
                      <span className="flex-1 truncate" title={nameOf(v)}>{nameOf(v)}</span>
                      <span className="text-[12px] tabular-nums text-text3">{fmtNum(n)}</span>
                    </label>
                  ))}
                </div>
              </>
            )}
        </div>,
        document.body,
      )}
    </>
  );
}
