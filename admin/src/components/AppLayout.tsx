import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { Sidebar } from './Sidebar';
import { ErrorBoundary } from './ErrorBoundary';
import { TopProgress } from './TopProgress';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { ListProvider } from './ListPanel';
import { Wallpaper } from './ui/glass';
import { useTr } from '@/lib/i18n';

export function AppLayout() {
  const tr = useTr();
  // A tablet starts with the narrow rail; after that the person's own choice wins.
  const [collapsed, setCollapsed] = useLocalStorage<boolean>('sidebar.collapsed', window.innerWidth >= 768 && window.innerWidth < 1280);
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  useEffect(() => { setMobileOpen(false); }, [location.pathname]);

  return (
    <div className="flex h-[100dvh] overflow-hidden">
      <Wallpaper />
      <Sidebar collapsed={collapsed} onToggleCollapsed={() => setCollapsed(c => !c)} mobileOpen={mobileOpen} onMobileClose={() => setMobileOpen(false)} />
      <main className="flex-1 flex flex-col overflow-hidden min-w-0 relative">
        <TopProgress />
        <button type="button" className="pop pressable md:hidden fixed top-3 left-4 z-30 grid h-11 w-11 place-items-center !rounded-full" onClick={() => setMobileOpen(true)} aria-label={tr('Menyuni ochish')} data-testid="menu">
          <Menu size={18} />
        </button>
        <ListProvider>
          <ErrorBoundary key={location.pathname}>
            <Outlet />
          </ErrorBoundary>
        </ListProvider>
      </main>
    </div>
  );
}
