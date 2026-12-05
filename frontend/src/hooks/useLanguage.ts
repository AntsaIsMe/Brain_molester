import { useCallback } from 'react';
import { useSettings } from '../context/SettingsContext';
import { translate, type TranslationKey } from '../i18n/translations';
import type { AppLanguage } from '../types';

export interface UseLanguageResult {
  language: AppLanguage;
  setLanguage: (language: AppLanguage) => void;
  t: (key: TranslationKey) => string;
}

/**
 * Langue de l'assistant visuel (FR / MG), stockee dans les reglages de
 * l'application. Remplace le LanguageContext de frontend-light.
 */
export function useLanguage(): UseLanguageResult {
  const { settings, updateSettings } = useSettings();
  const language = settings.language;

  const setLanguage = useCallback(
    (next: AppLanguage) => updateSettings({ language: next }),
    [updateSettings],
  );

  const t = useCallback((key: TranslationKey) => translate(language, key), [language]);

  return { language, setLanguage, t };
}
