import { useState } from 'react';
import { Lock } from 'lucide-react';
import { Wallpaper } from '@/components/ui/glass';
import { api, TOKEN_KEY } from '@/api/client';
import type { AdminUser } from '@/api/types';
import { DemoBadge } from '@/ui';
import { GoogleButton, GOOGLE_CLIENT_ID } from '@/components/GoogleButton';

export function Login({ mock, denied, onDone, onDenied }: { mock: boolean; denied: boolean; onDone: (u: AdminUser) => void; onDenied: () => void }) {
  const [login, setLogin] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  /** Same rule for the password and the Google sign-in: only role admin gets in, anyone else is turned away and nothing is stored. */
  const enter = async (get: () => Promise<{ token: string; user: AdminUser }>, wrong: string) => {
    setBusy(true); setErr('');
    try {
      const r = await get();
      if (r.user?.role !== 'admin') { onDenied(); return; }
      localStorage.setItem(TOKEN_KEY, r.token);
      onDone(r.user);
    } catch (x) { setErr(x instanceof Error && /401|invalid|noto/i.test(x.message) ? wrong : x instanceof Error ? x.message : 'Xatolik'); }
    finally { setBusy(false); }
  };
  const submit = (e: React.FormEvent) => { e.preventDefault(); void enter(() => api.login(login.trim(), password), "Login yoki parol noto'g'ri"); };
  const google = (credential: string) => void enter(() => api.googleLogin(credential), 'Google tokeni tasdiqlanmadi');
  return (
    <div className="grid min-h-[100dvh] place-items-center p-4">
      <Wallpaper />
      <form onSubmit={submit} className="panel page-in w-full max-w-[380px] !rounded-[26px] p-7" data-testid="login">
        <div className="mb-6 flex items-center gap-3">
          <span aria-hidden className="grid h-11 w-11 place-items-center rounded-[13px] bg-accent-fill text-[20px] font-bold text-white shadow-[inset_0_1px_0_rgb(255_255_255/.3)]">O</span>
          <h1 className="text-[22px] font-semibold tracking-[-0.02em]">OquvAI Admin</h1>
          {mock && <span className="ml-auto"><DemoBadge /></span>}
        </div>
        {GOOGLE_CLIENT_ID && (
          <>
            <div className={busy ? 'pointer-events-none opacity-60' : ''}><GoogleButton onCredential={google} onError={setErr} /></div>
            <div className="my-4 flex items-center gap-3 text-[12.5px] font-medium text-text3" aria-hidden>
              <span className="h-px flex-1 bg-border" />yoki<span className="h-px flex-1 bg-border" />
            </div>
          </>
        )}
        <label className="mb-1 block text-[12.5px] font-medium text-text2" htmlFor="login">Login yoki email</label>
        <input id="login" className="field mb-3 w-full" autoComplete="username" value={login} onChange={e => setLogin(e.target.value)} autoFocus />
        <label className="mb-1 block text-[12.5px] font-medium text-text2" htmlFor="pw">Parol</label>
        <input id="pw" type="password" className="field mb-4 w-full" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} />
        {(err || denied) && <div role="alert" className="mb-3 rounded-[12px] px-3 py-2 text-[13px]" style={{ background: 'var(--red-bg)', color: 'var(--red)' }}>{err || 'Faqat administratorlar uchun'}</div>}
        <button type="submit" className="btn btn-primary w-full" disabled={busy || !login || !password}><Lock size={15} />{busy ? 'Kirilmoqda…' : 'Kirish'}</button>
      </form>
    </div>
  );
}
