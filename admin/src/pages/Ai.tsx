import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { BookOpen, Brain, HelpCircle, Library, Plus, RefreshCw, Upload, Wand2, X } from 'lucide-react';
import { api, ApiError } from '@/api/client';
import { EmptyNote, ErrorNote, Panel } from '@/components/Panel';
import { IconTile, TableSkeleton } from '@/components/ui/glass';
import { ago, dmyhm, sp, useApp } from '@/ui';
import { PageShell } from './Head';
import { C, useAnalytics } from './Overview';

const TOOL: Record<string, string> = { chat: 'Maslahatchi chat', lesson_plan: 'Dars rejasi', quiz: 'Test tuzish', explain: 'Tushuntirish', video: 'AI video' };
const LANG: Record<string, string> = { 'uz-latn': "O'zbek (lotin)", 'uz-cyrl': "O'zbek (kirill)", 'ru-cyrl': 'Rus', 'en-latn': 'Ingliz' };

export function AiPage() {
  const app = useApp();
  const { a, at } = useAnalytics(30);
  const gaps = useQuery({ queryKey: ['gaps'], queryFn: api.gaps, refetchInterval: 60_000 });
  const stats = useQuery({ queryKey: ['stats'], queryFn: api.stats });
  const qc = useQueryClient();
  const know = useQuery({ queryKey: ['knowledge'], queryFn: api.knowledge, refetchInterval: 120_000 });
  const reload = useMutation({
    mutationFn: api.reloadKnowledge,
    onSuccess: k => {
      qc.setQueryData(['knowledge'], k);
      qc.invalidateQueries({ queryKey: ['stats'] });
      app.toast(`Baza qayta yuklandi: ${sp(k.books.length)} ta kitob, ${sp(k.total_chunks)} ta bo'lak`);
    },
    onError: (e: Error) => app.toast(e instanceof ApiError && e.status === 404 ? "Bu server kitoblarni qayta yuklashni bilmaydi (eski versiya)" : `Xatolik: ${e.message}`),
  });
  const [adding, setAdding] = useState(false);
  const kn = know.data;
  const tools = Object.entries(a?.ai_by_tool ?? {}).sort((x, y) => y[1] - x[1]);
  const max = Math.max(1, ...tools.map(([, v]) => v));
  const chunks = kn?.total_chunks ?? a?.book_chunks ?? stats.data?.book_chunks;

  return (
    <PageShell title="AI va bilimlar bazasi" icon={Brain} demo={app.includeDemo} updatedAt={at}>
      <div className={`grid grid-cols-2 gap-3 ${kn ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
        <div className="panel kpi flex flex-col" style={{ '--tile': C.ai } as React.CSSProperties}>
          <div className="flex items-start justify-between gap-2"><span className="kpi-label text-[13px] font-semibold">AI so'rovlar (30 kun)</span><IconTile icon={Wand2} color={C.ai} /></div>
          <div className="kpi-big mt-auto pt-3">{a ? sp(a.totals.ai_requests) : '—'}</div>
        </div>
        <div className="panel kpi flex flex-col" style={{ '--tile': '#f49220' } as React.CSSProperties}>
          <div className="flex items-start justify-between gap-2"><span className="kpi-label text-[13px] font-semibold">Javobsiz savollar</span><IconTile icon={HelpCircle} color="#f49220" /></div>
          <div className="kpi-big mt-auto pt-3">{gaps.data ? sp(gaps.data.length) : '—'}</div>
        </div>
        {kn && (
          <div className="panel kpi flex flex-col" style={{ '--tile': C.active } as React.CSSProperties}>
            <div className="flex items-start justify-between gap-2"><span className="kpi-label text-[13px] font-semibold">Kitoblar</span><IconTile icon={Library} color={C.active} /></div>
            <div className="kpi-big mt-auto pt-3">{sp(kn.books.length)}</div>
          </div>
        )}
        {chunks != null && (
          <div className="panel kpi flex flex-col" style={{ '--tile': C.signups } as React.CSSProperties}>
            <div className="flex items-start justify-between gap-2"><span className="kpi-label text-[13px] font-semibold">Kitob bo'laklari</span><IconTile icon={BookOpen} color={C.signups} /></div>
            <div className="kpi-big mt-auto pt-3">{sp(chunks)}</div>
          </div>
        )}
      </div>
      <Panel title="Kitoblar bazasi" icon={Library} color={C.active} flush
        right={kn === null ? undefined : (
          <>
            {kn?.loaded_at && <span className="chip tabular-nums" title={ago(kn.loaded_at)}>Oxirgi yuklash: {dmyhm(kn.loaded_at)}</span>}
            <button type="button" className="btn btn-primary" disabled={!kn} onClick={() => setAdding(v => !v)}>
              {adding ? <X size={15} /> : <Plus size={15} />}Kitob qo'shish
            </button>
            <button type="button" className="btn btn-soft" disabled={!kn || reload.isPending} onClick={() => reload.mutate()}>
              <RefreshCw size={15} className={reload.isPending ? 'animate-spin' : ''} />Qayta yuklash
            </button>
          </>
        )}>
        {adding && kn && <AddBook onDone={() => setAdding(false)} />}
        {know.isError ? <div className="px-4 pb-5 md:px-5"><ErrorNote error={know.error} /></div>
          : know.isLoading ? <div className="px-4 pb-5 md:px-5"><TableSkeleton rows={4} /></div>
          : kn === null ? <div className="px-4 pb-5 md:px-5"><EmptyNote icon={BookOpen}>Bu server kitoblar bazasi holatini hali ko'rsatmaydi (eski versiya). Serverni yangilang.</EmptyNote></div>
          : !kn?.books.length ? <div className="px-4 pb-5 md:px-5"><EmptyNote icon={BookOpen}>Bazada kitob yo'q. knowledge/ papkasiga kitob qo'shib, tools/ingest.py ni ishga tushiring.</EmptyNote></div>
          : (
            <div className="overflow-x-auto">
              <table className="tbl sm:min-w-[560px]">
                <thead><tr><th>Kitob</th><th className="r">Bo'laklar</th><th className="r max-sm:hidden">Sahifalar</th><th className="max-sm:hidden">Til</th></tr></thead>
                <tbody>
                  {kn.books.map(b => (
                    <tr key={b.book}>
                      <td className="max-w-[420px]">
                        <span className="line-clamp-2 text-[13.5px] font-medium">{b.book}</span>
                        <span className="mt-0.5 block text-[12px] text-text3 sm:hidden">{LANG[b.lang] ?? b.lang}{b.pages ? ` · ${sp(b.pages)} bet` : ''}</span>
                      </td>
                      <td className="r">{sp(b.chunks)}</td>
                      <td className={b.pages ? 'r max-sm:hidden' : 'r text-text3 max-sm:hidden'}>{b.pages ? sp(b.pages) : '—'}</td>
                      <td className="max-sm:hidden"><span className="chip">{LANG[b.lang] ?? b.lang}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </Panel>
      <div className="grid gap-4 lg:grid-cols-[1fr_1.3fr]">
        <Panel title="Vositalar bo'yicha" icon={Wand2} color={C.ai}>
          {!a ? <TableSkeleton rows={4} /> : (
            <ul className="space-y-3">
              {tools.map(([k, v]) => (
                <li key={k} className="grid grid-cols-[130px_1fr_auto] items-center gap-3 text-[13.5px]">
                  <span className="text-text2">{TOOL[k] ?? k}</span>
                  <div className="fbar"><span style={{ width: `${v ? Math.max(4, (v / max) * 100) : 0}%`, background: C.ai }} /></div>
                  <b className="w-[56px] text-right font-semibold tabular-nums">{sp(v)}</b>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Kitoblarda javob topilmagan savollar" icon={HelpCircle} color="#f49220" flush>
          {!gaps.data ? <div className="p-5"><TableSkeleton /></div> : (
            <ul className="divide-y divide-[var(--border)]">
              {gaps.data.map((g, i) => (
                <li key={i} className="flex items-start gap-3 px-5 py-3 text-[13.5px]">
                  <span className="min-w-0 flex-1 leading-snug">{g.question}</span>
                  <span className="shrink-0 whitespace-nowrap text-[12px] text-text3">{ago(g.created_at)}</span>
                </li>
              ))}
              {!gaps.data.length && <li className="px-5 py-8 text-center text-text3">Hozircha yo'q</li>}
            </ul>
          )}
        </Panel>
      </div>
    </PageShell>
  );
}

const ACCEPT = '.pdf,.txt,.md,.docx,.epub';

function AddBook({ onDone }: { onDone: () => void }) {
  const app = useApp();
  const qc = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [drag, setDrag] = useState(false);
  const [pct, setPct] = useState(0);
  const up = useMutation({
    mutationFn: () => api.uploadBook(file!, title.trim(), author.trim(), p => setPct(p)),
    onSuccess: r => {
      qc.setQueryData(['knowledge'], r.status);
      qc.invalidateQueries({ queryKey: ['stats'] });
      app.toast(`${sp(r.chunks)} bo'lak qo'shildi: ${r.book}`);
      onDone();
    },
    onError: (e: Error) => { setPct(0); app.toast(e instanceof ApiError && e.status === 404 ? "Bu server kitob qo'shishni bilmaydi (eski versiya)" : `Xatolik: ${e.message}`); },
  });
  const pick = (f?: File | null) => {
    if (!f) return;
    setFile(f);
    if (!title) setTitle(f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' '));
  };
  const busy = up.isPending;
  const processing = busy && pct >= 1;
  return (
    <div className="px-4 pb-4 md:px-5">
      <div className="grid gap-3 rounded-2xl border border-border bg-bg2 p-3 md:grid-cols-[1.1fr_1fr] md:p-4">
        <button type="button" disabled={busy}
          className={`flex min-h-[112px] flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed px-3 text-center text-[13.5px] transition-colors ${drag ? 'border-accent bg-accent-bg' : 'border-border hover:bg-bg3'}`}
          onClick={() => input.current?.click()}
          onDragOver={e => { e.preventDefault(); setDrag(true); }}
          onDragLeave={() => setDrag(false)}
          onDrop={e => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files?.[0]); }}>
          <Upload size={20} className="text-text3" />
          {file ? <span className="line-clamp-2 font-medium">{file.name} <span className="text-text3">· {(file.size / 1048576).toFixed(1)} MB</span></span>
            : <span className="font-medium">Faylni shu yerga tashlang yoki tanlang</span>}
          <input ref={input} type="file" accept={ACCEPT} hidden onChange={e => pick(e.target.files?.[0])} />
        </button>
        <form className="flex flex-col gap-2.5" onSubmit={e => { e.preventDefault(); if (file && !busy) { setPct(0); up.mutate(); } }}>
          <input className="field" placeholder="Nomi" value={title} onChange={e => setTitle(e.target.value)} disabled={busy} />
          <input className="field" placeholder="Muallif" value={author} onChange={e => setAuthor(e.target.value)} disabled={busy} />
          {busy && (
            <div className="flex items-center gap-2.5 text-[12.5px] text-text2">
              <div className="fbar flex-1"><span style={{ width: `${Math.max(4, pct * 100)}%`, background: C.active }} className={processing ? 'animate-pulse' : ''} /></div>
              <span className="w-[86px] text-right tabular-nums">{processing ? "Bo'linmoqda…" : `${Math.round(pct * 100)}%`}</span>
            </div>
          )}
          <button type="submit" className="btn btn-primary mt-auto" disabled={!file || busy || file.size > 50 * 1048576}>
            <Plus size={15} />{busy ? 'Yuklanmoqda…' : "Bazaga qo'shish"}
          </button>
        </form>
      </div>
    </div>
  );
}
