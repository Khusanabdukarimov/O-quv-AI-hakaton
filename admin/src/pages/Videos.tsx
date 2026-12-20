import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Search, Trash2, Video as VideoIcon } from 'lucide-react';
import { api } from '@/api/client';
import type { Video } from '@/api/types';
import { TableSkeleton } from '@/components/ui/glass';
import { LiquidTabs, Modal, Person, sp, som, useApp } from '@/ui';
import { PageShell } from './Head';

const KIND: Record<string, string> = { short: 'Shorts', long: 'Video', video: 'Video', full: 'Video' };

export function VideosPage() {
  const app = useApp();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<'' | 'short' | 'video' | 'paid'>('');
  const [del, setDel] = useState<Video | null>(null);
  const list = useQuery({ queryKey: ['videos'], queryFn: api.videos });
  const price = useMutation({
    mutationFn: ({ id, p }: { id: string; p: number }) => api.patchVideo(id, p),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['videos'] }); app.toast('Narx saqlandi'); },
    onError: (e: Error) => app.toast(`Xatolik: ${e.message}`),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.deleteVideo(id),
    onSuccess: () => { setDel(null); qc.invalidateQueries({ queryKey: ['videos'] }); app.toast("Video o'chirildi"); },
    onError: (e: Error) => app.toast(`Xatolik: ${e.message}`),
  });
  const s = q.trim().toLowerCase();
  const rows = (list.data ?? []).filter(v => (!s || `${v.title} ${v.author?.full_name ?? ''}`.toLowerCase().includes(s))
    && (!kind || (kind === 'paid' ? (v.price_uzs ?? 0) > 0 : kind === 'short' ? v.kind === 'short' : v.kind !== 'short')));

  return (
    <PageShell title="Videolar va narxlar" icon={VideoIcon} updatedAt={list.dataUpdatedAt}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 md:max-w-[360px]">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text3" />
          <input className="field w-full !pl-9" placeholder="Nomi yoki muallif" value={q} onChange={e => setQ(e.target.value)} aria-label="Qidirish" />
        </div>
        <div className="-my-2 max-w-full overflow-x-auto px-1 py-2 scrollbar-hide">
          <LiquidTabs label="Turi" value={kind} onChange={setKind} options={[{ value: '', label: 'Hammasi' }, { value: 'video', label: 'Video' }, { value: 'short', label: 'Shorts' }, { value: 'paid', label: 'Pullik' }]} />
        </div>
      </div>
      <section className="panel panel-dense overflow-hidden">
        {!list.data ? <div className="p-5"><TableSkeleton /></div> : (
          <div className="overflow-x-auto">
            <div className="px-4 pt-3 text-[12.5px] tabular-nums text-text3">{rows.length} ta</div>
            <table className="tbl min-w-[1000px]">
              <thead><tr><th>Video</th><th>Muallif</th><th>Turi</th><th className="r">Ko'rishlar</th><th className="r">Xaridlar</th><th className="r">Daromad</th><th>Narx</th><th /></tr></thead>
              <tbody>
                {rows.map(v => (
                  <tr key={v.id}>
                    <td className="max-w-[300px]">
                      <span className="flex items-center gap-3">
                        <span className="h-10 w-16 shrink-0 overflow-hidden rounded-[8px] bg-cover bg-center" style={{ background: v.poster_url ? `center/cover url(${v.poster_url})` : v.poster_gradient || 'var(--fill)' }} />
                        <span className="line-clamp-2 text-[13.5px] font-medium">{v.title}</span>
                      </span>
                    </td>
                    <td className="max-w-[200px]"><Person u={v.author} /></td>
                    <td><span className="chip">{KIND[v.kind] ?? v.kind}</span></td>
                    <td className={v.views ? 'r' : 'r text-text3'}>{sp(v.views ?? 0)}</td>
                    <td className={(v.purchases ?? v.purchases_count) ? 'r' : 'r text-text3'}>{sp(v.purchases ?? v.purchases_count ?? 0)}</td>
                    <td className={v.revenue_uzs ? 'r' : 'r text-text3'}>{v.revenue_uzs ? som(v.revenue_uzs) : v.revenue_uzs === 0 ? '0' : '—'}</td>
                    <td><PriceInput value={v.price_uzs ?? 0} onSave={p => price.mutate({ id: v.id, p })} /></td>
                    <td className="r"><button type="button" className="icon-btn" aria-label="O'chirish" onClick={() => setDel(v)}><Trash2 size={16} /></button></td>
                  </tr>
                ))}
                {!rows.length && <tr><td colSpan={8} className="py-10 text-center text-text3">Topilmadi</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {del && (
        <Modal title="Videoni o'chirish" onClose={() => setDel(null)}>
          <p className="mb-4 text-[14px]">«{del.title}»</p>
          <div className="flex gap-2">
            <button type="button" className="btn btn-soft flex-1" onClick={() => setDel(null)}>Bekor qilish</button>
            <button type="button" className="btn flex-1 text-white" style={{ background: '#e5484d' }} disabled={remove.isPending} onClick={() => remove.mutate(del.id)}><Trash2 size={15} />O'chirish</button>
          </div>
        </Modal>
      )}
    </PageShell>
  );
}

/** Price in so'm with spaced thousands; 0 = Bepul. Saves on Enter or leaving the field. */
function PriceInput({ value, onSave }: { value: number; onSave: (v: number) => void }) {
  const [text, setText] = useState<string | null>(null);
  const shown = text ?? (value ? sp(value) : '');
  const commit = () => {
    if (text == null) return;
    const n = Number(text.replace(/\D/g, '')) || 0;
    setText(null);
    if (n !== value) onSave(Math.min(100_000_000, n));
  };
  return (
    <span className="flex items-center gap-2">
      <input className="field !min-h-[32px] w-[120px] !py-1 text-right !text-[13px] tabular-nums" inputMode="numeric" placeholder="Bepul" aria-label="Narx"
        value={shown} onChange={e => setText(sp(Number(e.target.value.replace(/\D/g, '')) || 0).replace(/^0$/, ''))} onBlur={commit} onKeyDown={e => e.key === 'Enter' && (e.target as HTMLInputElement).blur()} />
      <span className="w-[34px] text-[12.5px] text-text3">{(text != null ? Number(text.replace(/\D/g, '')) : value) ? "so'm" : ''}</span>
    </span>
  );
}
