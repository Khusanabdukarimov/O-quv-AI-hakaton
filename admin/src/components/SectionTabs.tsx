import { NavLink } from 'react-router-dom';
import type { Section } from '@/lib/types';
import { cn } from '@/lib/utils';
import { useTr } from '@/lib/i18n';

export const tabUrl = (s: Section, path: string) => `/${s.path}${path ? `/${path}` : ''}`;

/** The pages of one section. A section with a single page has no tabs. */
export function SectionTabs({ section }: { section: Section }) {
  const tr = useTr();
  if (section.tabs.length < 2) return null;
  return (
    <nav aria-label={tr(section.label)} data-testid="section-tabs" className="scrollbar-hide inline-flex max-w-full gap-0.5 overflow-x-auto rounded-full p-[3px]" style={{ background: 'var(--fill)' }}>
      {section.tabs.map(t => (
        <NavLink key={t.path} to={tabUrl(section, t.path)} end
          className={({ isActive }) => cn('pressable inline-flex min-h-[38px] items-center whitespace-nowrap rounded-full px-5 text-[14px] [@media(pointer:coarse)]:min-h-[42px]',
            isActive ? 'rail-lens font-semibold text-text' : 'font-medium text-text2 hover:text-text')}>
          {tr(t.label)}
        </NavLink>
      ))}
    </nav>
  );
}
