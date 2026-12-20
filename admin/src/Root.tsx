import { useCallback, useEffect, useRef, useState } from 'react';
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Activity, Brain, ChevronLeft, ChevronRight, LayoutDashboard, LogOut, Menu, Moon, ShoppingBag, Sun, Users, Video, X } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useSlidePill } from '@/ui/liquid-pill/slidePill';
import { Wallpaper } from '@/components/ui/glass';
import { useDarkMode } from '@/hooks/useDarkMode';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { cn } from '@/lib/utils';
import { api, detectMode, isMock, TOKEN_KEY } from '@/api/client';
import type { AdminUser } from '@/api/types';
import { App, Drawer } from '@/ui';
import { Login } from '@/pages/Login';
import { Overview } from '@/pages/Overview';
import { UsersPage } from '@/pages/Users';
import { VideosPage } from '@/pages/Videos';
import { PurchasesPage } from '@/pages/Purchases';
import { AiPage } from '@/pages/Ai';
import { ActivityPage } from '@/pages/Activity';

export const SECTIONS = [
  { path: 'umumiy', label: 'Umumiy', icon: LayoutDashboard, el: <Overview /> },
  { path: 'foydalanuvchilar', label: 'Foydalanuvchilar', icon: Users, el: <UsersPage /> },
  { path: 'videolar', label: 'Videolar va narxlar', icon: Video, el: <VideosPage /> },
  { path: 'xaridlar', label: 'Xaridlar', icon: ShoppingBag, el: <PurchasesPage /> },
  { path: 'ai', label: 'AI va bilimlar bazasi', icon: Brain, el: <AiPage /> },
  { path: 'faollik', label: 'Faollik', icon: Activity, el: <ActivityPage /> },
];

export function Root() {
  const [ready, setReady] = useState(false);
  const [mock, setMock] = useState(false);
  const [user, setUser] = useState<AdminUser | null>(null);
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    (async () => {
      const m = await detectMode();
      setMock(m);
      const t = localStorage.getItem(TOKEN_KEY);
      if (t) {
        try { const u = await api.me(); if (u.role === 'admin') setUser(u); else { localStorage.removeItem(TOKEN_KEY); setDenied(true); } }
        catch { localStorage.removeItem(TOKEN_KEY); }
      }
      setReady(true);
    })();
    const out = () => setUser(null), toMock = () => setMock(true);
    window.addEventListener('oquvai-logout', out);
    window.addEventListener('oquvai-mock', toMock);
    return () => { window.removeEventListener('oquvai-logout', out); window.removeEventListener('oquvai-mock', toMock); };
  }, []);

  if (!ready) return <><Wallpaper /><div className="grid h-[100dvh] place-items-center text-text3">…</div></>;
  if (!user) return <Login mock={mock} denied={denied} onDone={u => { setDenied(false); setUser(u); }} onDenied={() => setDenied(true)} />;
  return <Shell user={user} mock={mock} onLogout={() => { localStorage.removeItem(TOKEN_KEY); setUser(null); }} />;
}

function Shell({ user, mock, onLogout }: { user: AdminUser; mock: boolean; onLogout: () => void }) {
  const [collapsed, setCollapsed] = useLocalStorage<boolean>('admin.sidebar.collapsed', false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [includeDemo, setIncludeDemo] = useLocalStorage<boolean>('admin.includeDemo', true);
  const [drawer, setDrawer] = useState<{ title: string; count?: string; content: React.ReactNode } | null>(null);
  const [toastText, setToast] = useState('');
  const location = useLocation();
  const qc = useQueryClient();
  useEffect(() => { setMobileOpen(false); setDrawer(null); }, [location.pathname]);
  useEffect(() => { if (!toastText) return; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t); }, [toastText]);
  const close = useCallback(() => setDrawer(null), []);
  void qc;

  return (
    <App.Provider value={{ mock: mock || isMock(), includeDemo, setIncludeDemo, open: setDrawer, toast: setToast }}>
      <div className="flex h-[100dvh] overflow-hidden">
        <Wallpaper />
        <Sidebar user={user} collapsed={collapsed} onToggle={() => setCollapsed(c => !c)} mobileOpen={mobileOpen} onClose={() => setMobileOpen(false)} onLogout={onLogout} />
        <main className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
          <button type="button" className="pop pressable fixed left-4 top-3 z-30 grid h-11 w-11 place-items-center !rounded-full md:hidden" onClick={() => setMobileOpen(true)} aria-label="Menyuni ochish" data-testid="menu">
            <Menu size={18} />
          </button>
          <Routes>
            {SECTIONS.map(s => <Route key={s.path} path={`/${s.path}`} element={s.el} />)}
            <Route path="*" element={<Navigate to="/umumiy" replace />} />
          </Routes>
        </main>
      </div>
      <Drawer spec={drawer} onClose={close} />
      {toastText && <div className="pop fade-in fixed bottom-5 left-1/2 z-[80] -translate-x-1/2 !rounded-full px-4 py-2.5 text-[13.5px] font-medium">{toastText}</div>}
    </App.Provider>
  );
}

function Sidebar({ user, collapsed, onToggle, mobileOpen, onClose, onLogout }: { user: AdminUser; collapsed: boolean; onToggle: () => void; mobileOpen: boolean; onClose: () => void; onLogout: () => void }) {
  const { theme, toggle } = useDarkMode();
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
  const location = useLocation();
  const nav = useRef<HTMLElement>(null);
  const pill = useSlidePill(nav, { round: 'rail' });
  const row = cn('flex items-center gap-3 rounded-full text-[14px] w-full min-h-[42px] px-3.5 max-md:min-h-[46px]', collapsed && 'md:justify-center md:w-[44px] md:mx-auto md:px-0');
  const label = cn('truncate whitespace-nowrap transition-opacity duration-200', collapsed && 'md:hidden');
  return (
    <>
      {mobileOpen && <div className="fade-in fixed inset-0 z-40 bg-black/35 md:hidden" onClick={onClose} />}
      <aside className={cn(
        'rail flex shrink-0 flex-col transition-[width,transform] duration-[420ms] ease-[cubic-bezier(.32,.72,0,1)]',
        'fixed inset-y-0 left-0 z-50 w-[280px] rounded-r-[26px] max-md:!bg-[image:none] max-md:[background-color:var(--pop)]',
        'md:static md:z-auto md:m-3 md:mr-0 md:rounded-[26px]',
        collapsed ? 'md:w-[76px]' : 'md:w-[248px]',
        mobileOpen ? 'translate-x-0' : '-translate-x-full max-md:invisible md:translate-x-0',
      )} data-testid="sidebar">
        <div className={cn('flex items-center gap-3 px-4 pb-2 pt-4', collapsed && 'md:flex-col md:px-0')}>
          <span aria-hidden className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-[11px] bg-accent-fill text-[17px] font-bold text-white shadow-[inset_0_1px_0_rgb(255_255_255/.3)]">O</span>
          <div className={cn('min-w-0 flex-1 text-[17px] font-bold leading-tight tracking-[-0.02em]', collapsed && 'md:hidden')}>OquvAI<span className="ml-1 font-medium text-text3">Admin</span></div>
          <button type="button" className="icon-btn md:hidden" onClick={onClose} aria-label="Yopish"><X size={18} /></button>
          <button type="button" className="icon-btn !h-8 !w-8 max-md:hidden" onClick={onToggle} aria-label={collapsed ? 'Kengaytirish' : "Yig'ish"} data-testid="collapse">
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
          <nav ref={nav} aria-label="Menyu" className="menu relative isolate flex flex-col gap-1">
            {pill}
            {SECTIONS.map(({ path, label: name, icon: Icon }) => {
              const on = location.pathname === `/${path}`;
              return (
                <NavLink key={path} to={`/${path}`} onClick={onClose} title={collapsed ? name : undefined} aria-current={on ? 'page' : undefined}
                  className={cn('pill-item', row, on ? 'font-semibold text-text' : 'font-medium text-text2 hover:text-text')} data-pill-on={on} style={{ transformOrigin: '18px 50%' }}>
                  <Icon className={cn('h-[18px] w-[18px] shrink-0', on && 'text-accent')} />
                  <span className={label}>{name}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>
        <div className="mt-auto space-y-1 px-3 pb-3 pt-2">
          <div className={cn('flex items-center gap-2.5 px-2 pb-2', collapsed && 'md:hidden')}>
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-[12px] font-semibold text-white" style={{ background: user.avatar_color || '#5c5cd6' }}>{user.full_name.slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0 flex-1"><div className="truncate text-[13px] font-semibold">{user.full_name}</div><div className="truncate text-[12px] text-text3">@{user.username}</div></div>
          </div>
          <button type="button" onClick={toggle} title={collapsed ? 'Tungi rejim' : undefined} className={cn(row, 'pressable font-medium text-text2 hover:bg-[var(--fill)] hover:text-text')} data-testid="theme">
            {theme === 'dark' ? <Sun className="h-[18px] w-[18px] shrink-0" /> : <Moon className="h-[18px] w-[18px] shrink-0" />}
            <span className={label}>{theme === 'dark' ? 'Kunduzgi rejim' : 'Tungi rejim'}</span>
          </button>
          <button type="button" onClick={onLogout} title={collapsed ? 'Chiqish' : undefined} className={cn(row, 'pressable font-medium text-text2 hover:bg-[var(--fill)] hover:text-text')}>
            <LogOut className="h-[18px] w-[18px] shrink-0" /><span className={label}>Chiqish</span>
          </button>
        </div>
      </aside>
    </>
  );
}
