import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { CurriculumView, Locale, Meta, TutorMessage } from '../shared/types.ts';
import { api } from './api.ts';
import { translator, type Translate } from './i18n.ts';

export type ThemeChoice = 'system' | 'light' | 'dark';

interface AppState {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  theme: ThemeChoice;
  setTheme: (theme: ThemeChoice) => void;
  t: Translate;
  meta: Meta | null;
  setMeta: (meta: Meta) => void;
  refreshMeta: (recheck?: boolean) => Promise<void>;
  curriculum: CurriculumView | null;
  refreshCurriculum: () => Promise<void>;
  loadError: string | null;
  settingsOpen: boolean;
  setSettingsOpen: (open: boolean) => void;
  tutorOpen: boolean;
  setTutorOpen: (open: boolean) => void;
  /** Tutor panel width in pixels, or null for the default width. */
  tutorWidth: number | null;
  setTutorWidth: (width: number | null) => void;
  /** Tutor conversations, one per screen, kept while the page stays open. */
  thread: (key: string) => TutorMessage[];
  setThread: (key: string, messages: TutorMessage[]) => void;
}

const Ctx = createContext<AppState | null>(null);

function stored(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function store(key: string, value: string | null): void {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    // Private windows may refuse storage; the setting then lasts for this visit.
  }
}

function initialLocale(): Locale {
  const saved = stored('rb.locale');
  if (saved === 'ko' || saved === 'en') return saved;
  return navigator.language.toLowerCase().startsWith('ko') ? 'ko' : 'en';
}

function initialTheme(): ThemeChoice {
  const saved = stored('rb.theme');
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [theme, setThemeState] = useState<ThemeChoice>(initialTheme);
  const [meta, setMeta] = useState<Meta | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumView | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Where the tutor would cover the lesson, it starts closed and opens on request.
  const [tutorOpen, setTutorOpenState] = useState(() => {
    if (window.matchMedia('(max-width: 1100px)').matches) return false;
    return stored('rb.tutor') !== 'closed';
  });
  const [tutorWidth, setTutorWidthState] = useState(() => {
    const saved = Number(stored('rb.tutorWidth'));
    return saved > 0 ? saved : null;
  });
  const threads = useRef(new Map<string, TutorMessage[]>());
  const [, bump] = useState(0);

  const setLocale = useCallback((next: Locale) => {
    store('rb.locale', next);
    setLocaleState(next);
  }, []);

  const setTheme = useCallback((next: ThemeChoice) => {
    store('rb.theme', next === 'system' ? null : next);
    setThemeState(next);
  }, []);

  const setTutorOpen = useCallback((open: boolean) => {
    store('rb.tutor', open ? 'open' : 'closed');
    setTutorOpenState(open);
  }, []);

  const setTutorWidth = useCallback((width: number | null) => {
    store('rb.tutorWidth', width === null ? null : String(width));
    setTutorWidthState(width);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const apply = () => {
      document.documentElement.dataset.theme = theme === 'system' ? (media.matches ? 'dark' : 'light') : theme;
    };
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);

  const refreshMeta = useCallback(async (recheck = false) => {
    setMeta(await api.meta(recheck));
  }, []);

  const refreshCurriculum = useCallback(async () => {
    try {
      setCurriculum(await api.curriculum(locale));
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : String(err));
    }
  }, [locale]);

  useEffect(() => {
    void refreshCurriculum();
  }, [refreshCurriculum]);

  useEffect(() => {
    refreshMeta().catch(() => {});
  }, [refreshMeta]);

  const thread = useCallback((key: string) => threads.current.get(key) ?? [], []);
  const setThread = useCallback((key: string, messages: TutorMessage[]) => {
    if (messages.length === 0) threads.current.delete(key);
    else threads.current.set(key, messages);
    bump((n) => n + 1);
  }, []);

  const t = useMemo(() => translator(locale), [locale]);

  const value: AppState = {
    locale,
    setLocale,
    theme,
    setTheme,
    t,
    meta,
    setMeta,
    refreshMeta,
    curriculum,
    refreshCurriculum,
    loadError,
    settingsOpen,
    setSettingsOpen,
    tutorOpen,
    setTutorOpen,
    tutorWidth,
    setTutorWidth,
    thread,
    setThread,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
