import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Lang, Theme } from '../data';

type UiValue = {
  lang: Lang;
  theme: Theme;
  setLang: (lang: Lang) => void;
  setTheme: (theme: Theme) => void;
  toggleLang: () => void;
  toggleTheme: () => void;
  tx: (en: string, zh: string) => string;
};

const UiContext = createContext<UiValue | null>(null);

function readStored<T extends string>(key: string, allowed: readonly T[]): T | null {
  try {
    const value = window.localStorage.getItem(key);
    return value && allowed.includes(value as T) ? (value as T) : null;
  } catch {
    return null;
  }
}

export function UiProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => readStored('cw-lang', ['en', 'zh']) ?? 'en');
  const [theme, setThemeState] = useState<Theme>(
    () => readStored('cw-theme', ['dark', 'light']) ?? 'dark',
  );

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-Hant' : 'en';
    try {
      window.localStorage.setItem('cw-lang', lang);
    } catch {
      /* storage can be unavailable in private contexts */
    }
  }, [lang]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#090b0c' : '#f1eee5');
    try {
      window.localStorage.setItem('cw-theme', theme);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const setLang = useCallback((value: Lang) => setLangState(value), []);
  const setTheme = useCallback((value: Theme) => setThemeState(value), []);
  const toggleLang = useCallback(
    () => setLangState((value) => (value === 'en' ? 'zh' : 'en')),
    [],
  );
  const toggleTheme = useCallback(
    () => setThemeState((value) => (value === 'dark' ? 'light' : 'dark')),
    [],
  );
  const tx = useCallback((en: string, zh: string) => (lang === 'en' ? en : zh), [lang]);

  const value = useMemo(
    () => ({ lang, theme, setLang, setTheme, toggleLang, toggleTheme, tx }),
    [lang, theme, setLang, setTheme, toggleLang, toggleTheme, tx],
  );

  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi(): UiValue {
  const value = useContext(UiContext);
  if (!value) throw new Error('useUi must be used inside UiProvider');
  return value;
}
