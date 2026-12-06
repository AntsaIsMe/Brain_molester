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
  speak: (text: string) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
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

  // Recharge la liste des voix (chargement parfois differe).
  useEffect(() => {
    if (!supported) {
      return;
    }
    const load = () => setVoices(service.getVoices());
    load();
    const synth = window.speechSynthesis;
    if (synth && 'addEventListener' in synth) {
      synth.addEventListener('voiceschanged', load);
      return () => synth.removeEventListener('voiceschanged', load);
    }
    return undefined;
  }, [service, supported]);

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
    speak,
    pause,
    resume,
    stop,
    clearError,
  };
}