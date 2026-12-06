import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SpeechError, SttStatus } from '../types';
import {
  getSpeechToTextService,
  type SttResult,
} from '../services/speech/speechToText';
import { useSettings } from '../context/SettingsContext';
import { useAnnouncer } from '../context/AnnouncerContext';

export interface UseSpeechToTextResult {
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

/** Hook gerant l'etat de la reconnaissance vocale. */
export function useSpeechToText(): UseSpeechToTextResult {
  const service = useMemo(() => getSpeechToTextService(), []);
  const { settings } = useSettings();
  const { announce } = useAnnouncer();

  const [status, setStatus] = useState<SttStatus>('idle');
  const [result, setResult] = useState<SttResult>({ finalText: '', interimText: '' });
  const [error, setError] = useState<SpeechError | null>(null);
  const supported = service.isSupported();

  useEffect(() => {
    const offResult = service.onResult((next) => setResult(next));
    const offStatus = service.onStatusChange((next) => {
      setStatus(next);
      if (next === 'listening') {
        announce('Ecoute demarree. Parlez maintenant.');
      } else if (next === 'processing') {
        announce('Traitement du texte.');
      } else if (next === 'idle') {
        announce('Ecoute terminee.');
      }
    });
    const offError = service.onError((err) => {
      setError(err);
      announce(err.message);
    });
    return () => {
      offResult();
      offStatus();
      offError();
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

  // Abandon au demontage.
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