import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { WORDS } from '@/lib/words';
import { project } from '@/project/config';

export type Lang = 'uz' | 'ru' | 'en';
export const LANGS: { id: Lang; label: string; short: string }[] = [
  { id: 'uz', label: "O'zbekcha", short: "O'z" },
  { id: 'ru', label: 'Русский', short: 'Ру' },
  { id: 'en', label: 'English', short: 'EN' },
];

type Ctx = { lang: Lang; setLang: (l: Lang) => void; tr: (uz: string | null | undefined) => string };
const LangContext = createContext<Ctx | null>(null);
const KEY = 'lang';
const initial = (): Lang => {
  try { const s = localStorage.getItem(KEY); if (s === 'ru' || s === 'en' || s === 'uz') return s; } catch { /* private mode */ }
  return project.brand.lang;
};
const dict = { ...WORDS, ...project.words };

/** Interface texts without a translation, for scripts/check.mjs. Names and other data never go through tr(). */
const missed = new Set<string>();
(window as unknown as { __untranslated: Set<string> }).__untranslated = missed;

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initial);
  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = (l: Lang) => { setLangState(l); try { localStorage.setItem(KEY, l); } catch { /* private mode */ } };
  // The Uzbek text is the key. A text without a translation is shown as it is.
  const tr = useMemo(() => (uz: string | null | undefined): string => {
    if (!uz) return '';
    if (lang === 'uz') return uz;
    const w = dict[uz];
    if (!w) { missed.add(uz); return uz; }
    return w[lang === 'ru' ? 0 : 1];
  }, [lang]);
  const value = useMemo(() => ({ lang, setLang, tr }), [lang, tr]);
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>;
}

export function useI18n() {
  const c = useContext(LangContext);
  if (!c) throw new Error('useI18n must be used within LanguageProvider');
  return c;
}
export const useTr = () => useI18n().tr;
