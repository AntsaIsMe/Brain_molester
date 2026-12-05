import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SpeechError, SttStatus } from '../types';
import { getCustomSpeechToTextService, type CustomSttResult } from '../services/speech/customSpeechToText';
import { useSettings } from '../context/SettingsContext';
import { useAnnouncer } from '../context/AnnouncerContext';

export interface UseCustomSpeechToTextResult {
  supported: boolean;
  status: SttStatus;
  finalText: string;
  interimText: string;
  error: SpeechError | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
  clearError: () => void;
  reset: () => void;
}

/** Hook gérant l'état de la reconnaissance vocale via API serveur personnalisée. */
export function useCustomSpeechToText(): UseCustomSpeechToTextResult {
  const service = useMemo(() => getCustomSpeechToTextService(), []);
  const { settings } = useSettings();
  const { announce } = useAnnouncer();

  const [status, setStatus] = useState<SttStatus>('idle');
  const [result, setResult] = useState<CustomSttResult>({ finalText: '', interimText: '' });
  const [error, setError] = useState<SpeechError | null>(null);
  const supported = service.isSupported();

  useEffect(() => {
    const offResult = service.onResult?.((next) => setResult(next));
    const offStatus = service.onStatusChange?.((next) => {
      setStatus(next);
      if (next === 'listening') {
        announce('Écoute démarrée. Parlez maintenant.');
      } else if (next === 'processing') {
        announce('Traitement du texte en cours.');
      } else if (next === 'idle') {
        announce('Écoute terminée.');
      }
    });
    const offError = service.onError?.((err) => {
      setError(err);
      announce(err.message);
    });
    return () => {
      offResult?.();
      offStatus?.();
      offError?.();
    };
  }, [service, announce]);

  const start = useCallback(() => {
    setError(null);
    void service.start({ lang: settings.sttLang });
  }, [service, settings.sttLang]);

  const stop = useCallback(() => service.stop(), [service]);
  const abort = useCallback(() => service.abort(), [service]);
  const clearError = useCallback(() => setError(null), []);
  const reset = useCallback(() => {
    setResult({ finalText: '', interimText: '' });
  }, []);

  useEffect(() => {
    return () => service.abort();
  }, [service]);

  return {
    supported,
    status,
    finalText: result.finalText,
    interimText: result.interimText,
    error,
    start,
    stop,
    abort,
    clearError,
    reset,
  };
}