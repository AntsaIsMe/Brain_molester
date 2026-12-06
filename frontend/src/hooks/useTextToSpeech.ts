import { useCallback, useEffect, useMemo, useState } from 'react';
import type { SpeechError, TtsStatus } from '../types';
import {
  getTextToSpeechService,
  type TtsVoice,
} from '../services/speech/textToSpeech';
import { useSettings } from '../context/SettingsContext';
import { useAnnouncer } from '../context/AnnouncerContext';

export interface UseTextToSpeechResult {
  supported: boolean;
  status: TtsStatus;
  voices: TtsVoice[];
  error: SpeechError | null;
  /** Vrai si la plateforme permet d'ouvrir l'installateur de voix (Android). */
  canInstallVoices: boolean;
  speak: (text: string) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
  openInstall: () => void;
  clearError: () => void;
}

/**
 * Hook gerant l'etat de lecture TTS.
 * Il abstrait le service et reagit aux reglages (langue, vitesse, voix).
 */
export function useTextToSpeech(): UseTextToSpeechResult {
  const service = useMemo(() => getTextToSpeechService(), []);
  const { settings } = useSettings();
  const { announce } = useAnnouncer();

  const [status, setStatus] = useState<TtsStatus>('idle');
  const [voices, setVoices] = useState<TtsVoice[]>(() => service.getVoices());
  const [error, setError] = useState<SpeechError | null>(null);
  const supported = service.isSupported();

  // Abonnements aux evenements du service.
  useEffect(() => {
    const offStatus = service.onStatusChange((next) => {
      setStatus(next);
      if (next === 'playing') {
        announce('Lecture demarree.');
      } else if (next === 'paused') {
        announce('Lecture en pause.');
      } else if (next === 'idle') {
        announce('Lecture terminee.');
      }
    });
    const offError = service.onError((err) => {
      setError(err);
      announce(err.message);
    });
    return () => {
      offStatus();
      offError();
    };
  }, [service, announce]);

  // Charge les voix (differe sur le moteur natif comme sur le web).
  useEffect(() => {
    let active = true;
    const apply = (next: TtsVoice[]) => {
      if (active) {
        setVoices(next);
      }
    };
    const off = service.onVoicesChange(apply);
    void service.loadVoices().then(apply).catch(() => {});
    return () => {
      active = false;
      off();
    };
  }, [service]);

  const speak = useCallback(
    (text: string) => {
      setError(null);
      void service.speak({
        text,
        lang: settings.ttsLang,
        rate: settings.ttsRate,
        voiceURI: settings.ttsVoiceURI,
      });
    },
    [service, settings.ttsLang, settings.ttsRate, settings.ttsVoiceURI],
  );

  const pause = useCallback(() => service.pause(), [service]);
  const resume = useCallback(() => service.resume(), [service]);
  const stop = useCallback(() => service.stop(), [service]);
  const openInstall = useCallback(() => {
    void service.openInstall?.().catch(() => {});
  }, [service]);
  const clearError = useCallback(() => setError(null), []);

  // Arret de la lecture au demontage.
  useEffect(() => {
    return () => service.stop();
  }, [service]);

  return {
    supported,
    status,
    voices,
    error,
    canInstallVoices: Boolean(service.openInstall),
    speak,
    pause,
    resume,
    stop,
    openInstall,
    clearError,
  };
}
