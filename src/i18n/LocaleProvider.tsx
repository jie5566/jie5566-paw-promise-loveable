import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { defaultLocale, locales, strings, type Locale, type Strings } from './strings';
import { fill, type L } from './l10n';

interface LocaleContextValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Strings;
  /** Pick the current language from a bilingual text and fill {placeholders}. */
  tr: (text: L, vars?: Record<string, string | number | undefined>) => string;
  /** Fill placeholders in an interface string. */
  f: (text: string, vars: Record<string, string | number | undefined>) => string;
  formatDate: (iso: string | Date) => string;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);
const KEY = 'paw-promise-locale';

function initial(): Locale {
  try {
    const saved = sessionStorage.getItem(KEY);
    if (saved && (locales as readonly string[]).includes(saved)) return saved as Locale;
  } catch {
    /* ignore */
  }
  return defaultLocale;
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initial);

  useEffect(() => {
    document.documentElement.lang = locale;
    try {
      sessionStorage.setItem(KEY, locale);
    } catch {
      /* ignore */
    }
  }, [locale]);

  const setLocale = useCallback((l: Locale) => setLocaleState(l), []);

  const value = useMemo<LocaleContextValue>(() => {
    const tr = (text: L, vars?: Record<string, string | number | undefined>) =>
      vars ? fill(text[locale], vars) : text[locale];
    const f = (text: string, vars: Record<string, string | number | undefined>) => fill(text, vars);
    const fmt = new Intl.DateTimeFormat(locale === 'sv' ? 'sv-SE' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
    const formatDate = (d: string | Date) => fmt.format(typeof d === 'string' ? new Date(d) : d);
    return { locale, setLocale, t: strings[locale], tr, f, formatDate };
  }, [locale, setLocale]);

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  const ctx = useContext(LocaleContext);
  if (!ctx) throw new Error('useLocale must be used inside <LocaleProvider>');
  return ctx;
}
