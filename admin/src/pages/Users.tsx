import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { KeyRound, Plus, Search, Users } from 'lucide-react';
import { api } from '@/api/client';
import type { AdminUser, Role } from '@/api/types';
import { TableSkeleton } from '@/components/ui/glass';
import { ago, CopyField, dmy, LiquidTabs, Modal, Person, Toggle, useApp } from '@/ui';
import { PageShell } from './Head';

type RoleF = '' | Role;

export function UsersPage() {
  const app = useApp();
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [role, setRole] = useState<RoleF>('');
  const [creating, setCreating] = useState(false);
  const [secret, setSecret] = useState<{ title: string; login: string; password: string } | null>(null);
  const list = useQuery({ queryKey: ['users', q, role], queryFn: () => api.users(q, role) });
  const patch = useMutation({
    mutationFn: ({ id, body }: { id: string; body: { role?: Role; blocked?: boolean } }) => api.patchUser(id, body),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['users'] }); app.toast('Saqlandi'); },
    onError: (e: Error) => app.toast(/self/.test(e.message) ? "O'zingizni o'zgartira olmaysiz" : `Xatolik: ${e.message}`),
  });
  const reset = useMutation({
    mutationFn: (u: AdminUser) => api.resetPassword(u.id),
    onSuccess: r => setSecret({ title: 'Yangi parol', login: r.user.username, password: r.password }),
    onError: (e: Error) => app.toast(`Xatolik: ${e.message}`),
  });

  return (
    <PageShell title="Foydalanuvchilar" icon={Users} updatedAt={list.dataUpdatedAt}
      chips={<button type="button" className="btn btn-primary" onClick={() => setCreating(true)} data-testid="new-user"><Plus size={16} />Yangi foydalanuvchi</button>}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-[220px] flex-1 md:max-w-[360px]">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text3" />
          <input className="field w-full !pl-9" placeholder="Ism, login yoki email" value={q} onChange={e => setQ(e.target.value)} aria-label="Qidirish" />
        </div>
        <div className="max-w-full overflow-x-auto px-1 py-2 -my-2 scrollbar-hide">
          <LiquidTabs label="Rol" value={role} onChange={setRole} options={[{ value: '', label: 'Hammasi' }, { value: 'teacher', label: "O'qituvchi" }, { value: 'student', label: "O'quvchi" }, { value: 'admin', label: 'Admin' }]} />
        </div>
      </div>
      <section className="panel panel-dense overflow-hidden">
        {!list.data ? <div className="p-5"><TableSkeleton /></div> : (
          <div className="overflow-x-auto">
            <div className="px-4 pt-3 text-[12.5px] tabular-nums text-text3">{list.data.length} ta</div>
            <table className="tbl min-w-[960px]">
              <thead><tr><th>Foydalanuvchi</th><th>Email</th><th>Rol</th><th>Bloklash</th><th>Oxirgi faollik</th><th>Qo'shilgan</th><th /></tr></thead>
              <tbody>
                {list.data.map(u => (
                  <tr key={u.id} style={u.blocked ? { opacity: 0.6 } : undefined}>
                    <td className="max-w-[260px]"><Person u={u} /></td>
                    <td className="text-text2">{u.email || '—'}</td>
                    <td>
                      <select className="field select-chevron !min-h-[32px] !py-1 !text-[13px]" value={u.role} aria-label="Rol" onChange={e => patch.mutate({ id: u.id, body: { role: e.target.value as Role } })}>
                        <option value="teacher">O'qituvchi</option><option value="student">O'quvchi</option><option value="admin">Admin</option>
                      </select>
                    </td>
                    <td><Toggle on={!!u.blocked} label="Bloklash" onChange={v => patch.mutate({ id: u.id, body: { blocked: v } })} /></td>
                    <td className="whitespace-nowrap text-text2">{ago(u.last_active_at)}</td>
                    <td className="whitespace-nowrap text-text2">{dmy(u.created_at)}</td>
                    <td className="r"><button type="button" className="btn btn-quiet btn-sm" onClick={() => reset.mutate(u)}><KeyRound size={14} />Parolni tiklash</button></td>
                  </tr>
                ))}
                {!list.data.length && <tr><td colSpan={7} className="py-10 text-center text-text3">Topilmadi</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {creating && <CreateUser onClose={() => setCreating(false)} onDone={r => { setCreating(false); setSecret({ title: 'Foydalanuvchi yaratildi', login: r.user.username, password: r.password }); qc.invalidateQueries({ queryKey: ['users'] }); }} />}
      {secret && (
        <Modal title={secret.title} onClose={() => setSecret(null)}>
          <div className="space-y-3">
            <CopyField label="Login" value={secret.login} />
            <CopyField label="Parol" value={secret.password} />
            <div className="chip">Parol faqat hozir ko'rinadi</div>
            <button type="button" className="btn btn-primary w-full" onClick={() => setSecret(null)}>Tayyor</button>
          </div>
        </Modal>
      )}
    </PageShell>
  );
}

function CreateUser({ onClose, onDone }: { onClose: () => void; onDone: (r: { user: AdminUser; password: string }) => void }) {
  const [f, setF] = useState({ full_name: '', email: '', role: 'teacher' as Role, subject: '' });
  const m = useMutation({ mutationFn: () => api.createUser({ ...f, email: f.email || undefined, subject: f.subject || undefined }), onSuccess: onDone });
  return (
    <Modal title="Yangi foydalanuvchi" onClose={onClose}>
      <form className="space-y-3" onSubmit={e => { e.preventDefault(); m.mutate(); }}>
        <label className="block"><span className="mb-1 block text-[12.5px] font-medium text-text2">Ism familiya</span><input className="field w-full" value={f.full_name} onChange={e => setF({ ...f, full_name: e.target.value })} autoFocus /></label>
        <label className="block"><span className="mb-1 block text-[12.5px] font-medium text-text2">Email</span><input type="email" className="field w-full" value={f.email} onChange={e => setF({ ...f, email: e.target.value })} /></label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block"><span className="mb-1 block text-[12.5px] font-medium text-text2">Rol</span>
            <select className="field select-chevron w-full" value={f.role} onChange={e => setF({ ...f, role: e.target.value as Role })}><option value="teacher">O'qituvchi</option><option value="student">O'quvchi</option><option value="admin">Admin</option></select></label>
          <label className="block"><span className="mb-1 block text-[12.5px] font-medium text-text2">Fan</span><input className="field w-full" value={f.subject} onChange={e => setF({ ...f, subject: e.target.value })} /></label>
        </div>
        {m.error && <div className="text-[13px]" style={{ color: 'var(--red)' }}>Xatolik: {(m.error as Error).message}</div>}
        <button type="submit" className="btn btn-primary w-full" disabled={!f.full_name.trim() || m.isPending}>{m.isPending ? 'Yaratilmoqda…' : 'Yaratish'}</button>
      </form>
    </Modal>
  );
}
