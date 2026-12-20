import { NavLink } from 'react-router-dom';
import { ChevronLeft, ChevronRight, X, Moon, Sun } from 'lucide-react';
import { BrandMark } from './Brand';
import { Segmented } from './ui/glass';
import { cn } from '@/lib/utils';
import { useDarkMode } from '@/hooks/useDarkMode';
import { useI18n, LANGS } from '@/lib/i18n';
import { project } from '@/project/config';

type Props = { collapsed: boolean; onToggleCollapsed: () => void; mobileOpen: boolean; onMobileClose: () => void };

/** The floating glass rail: the brand, the sections, then language and theme at the bottom. A drawer on a phone. */
export function Sidebar({ collapsed, onToggleCollapsed, mobileOpen, onMobileClose }: Props) {
  const { theme, toggle } = useDarkMode();
  const { lang, setLang, tr } = useI18n();

  // Collapsed is a desktop state: on a phone the drawer always shows its labels.
  const rowClass = cn(
    'pressable flex items-center gap-3 rounded-full text-[14px] w-full min-h-[42px] px-3.5 max-md:min-h-[46px]',
    collapsed && 'md:justify-center md:w-[42px] md:mx-auto md:px-0',
  );
  const label = cn('truncate', collapsed && 'md:hidden');
  const languages = (short: boolean, vertical: boolean) => (
    <Segmented label={tr('Til')} value={lang} onChange={setLang} block={!vertical} vertical={vertical} size="sm" className="!auto-cols-auto [&>button]:px-1.5 [&>button]:text-[12px]"
      options={LANGS.map(l => ({ value: l.id, label: short ? l.short : l.label, title: l.label }))} />
  );
  const themeLabel = tr(theme === 'dark' ? 'Kunduzgi rejim' : 'Tungi rejim');

  return (
    <>
      {mobileOpen && <div className="fade-in md:hidden fixed inset-0 z-40 bg-black/35" onClick={onMobileClose} />}

      <aside
        className={cn(
          'rail flex shrink-0 flex-col transition-[width,transform] duration-300 ease-[cubic-bezier(.32,.72,0,1)]',
          'fixed inset-y-0 left-0 z-50 w-[280px] rounded-r-[26px] max-md:!bg-[image:none] max-md:[background-color:var(--pop)]',
          'md:static md:z-auto md:m-3 md:mr-0 md:rounded-[26px]',
          collapsed ? 'md:w-[72px]' : 'md:w-[236px]',
          // hidden, not only moved away: a closed drawer must not take the keyboard's focus
          mobileOpen ? 'translate-x-0' : '-translate-x-full max-md:invisible md:translate-x-0',
        )}
      >
        <div className={cn('flex items-center gap-3 px-4 pt-4 pb-3', collapsed && 'md:flex-col md:px-0')}>
          <BrandMark />
          <div className={cn('line-clamp-2 min-w-0 flex-1 break-words text-[17px] font-bold leading-tight tracking-[-0.02em]', collapsed && 'md:hidden')}>{project.brand.name}</div>
          <button type="button" className="icon-btn md:hidden" onClick={onMobileClose} aria-label={tr('Yopish')}><X size={18} /></button>
          <button type="button" className="icon-btn max-md:hidden !h-8 !w-8" onClick={onToggleCollapsed} aria-label={tr(collapsed ? 'Kengaytirish' : "Yig'ish")}>
            {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
          </button>
        </div>

        <nav aria-label={tr('Menyu')} className="flex-1 space-y-1 overflow-y-auto px-3 py-2">
          {project.sections.map(({ path, label: name, icon: Icon }) => (
            <NavLink key={path} to={`/${path}`} onClick={onMobileClose} title={collapsed ? tr(name) : undefined}
              className={({ isActive }) => cn(rowClass, isActive ? 'rail-lens font-semibold text-text' : 'font-medium text-text2 hover:bg-[var(--fill)] hover:text-text')}>
              {({ isActive }) => (
                <>
                  <Icon className={cn('h-[18px] w-[18px] shrink-0', isActive && 'text-accent')} />
                  <span className={label}>{tr(name)}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto space-y-1.5 px-3 pb-3 pt-2">
          <div className={cn('pb-1', collapsed && 'md:hidden')}>{languages(false, false)}</div>
          {collapsed && <div className="hidden justify-center pb-1 md:flex">{languages(true, true)}</div>}
          <button type="button" onClick={toggle} data-testid="theme" title={collapsed ? themeLabel : undefined} className={cn(rowClass, 'font-medium text-text2 hover:bg-[var(--fill)] hover:text-text')}>
            {theme === 'dark' ? <Sun className="h-[18px] w-[18px] shrink-0" /> : <Moon className="h-[18px] w-[18px] shrink-0" />}
            <span className={label}>{themeLabel}</span>
          </button>
        </div>
      </aside>
    </>
  );
}
