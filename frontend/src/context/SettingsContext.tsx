import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { AppSettings } from '../types';

const STORAGE_KEY = 'aureo.settings.v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  highContrast: false,
  textScale: 1,
  ttsRate: 1,
  ttsLang: 'fr-FR',
  ttsVoiceURI: null,
  sttLang: 'fr-FR',
  extraAnnouncements: false,
  language: 'fr',
};

interface SettingsContextValue {
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  resetSettings: () => void;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

function loadSettings(): AppSettings {
  if (typeof localStorage === 'undefined') {
    return DEFAULT_SETTINGS;
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return DEFAULT_SETTINGS;
    }
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function persistSettings(settings: AppSettings): void {
  if (typeof localStorage === 'undefined') {
    return;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Stockage indisponible : on ignore.
  }
}

/** Applique le theme et l'echelle de texte sur les elements racine. */
function applyToDocument(settings: AppSettings): void {
  if (typeof document === 'undefined') {
    return;
  }
  const root = document.documentElement;
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;

  const useDark = settings.theme === 'dark' || (settings.theme === 'system' && prefersDark);

  root.classList.toggle('aureo-dark', useDark);
  root.classList.toggle('aureo-contrast', settings.highContrast);
  root.style.setProperty('--aureo-text-scale', String(settings.textScale));

  // Synchronise also the Ionic color scheme for native UI parts.
  root.style.colorScheme = useDark ? 'dark' : 'light';
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  useEffect(() => {
    persistSettings(settings);
    applyToDocument(settings);
  }, [settings]);

  // Re-applique le theme si l'utilisateur change la preference systeme.
  useEffect(() => {
    if (settings.theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return;
    }
    const query = window.matchMedia('(prefers-color-scheme: dark)');
    const handler = () => applyToDocument(settings);
    query.addEventListener('change', handler);
    return () => query.removeEventListener('change', handler);
  }, [settings]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((current) => ({ ...current, ...patch }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({ settings, updateSettings, resetSettings }),
    [settings, updateSettings, resetSettings],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings doit etre utilise dans un SettingsProvider.');
  }
  return context;
}