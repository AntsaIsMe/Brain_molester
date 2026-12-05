/**
 * Parole « en direct » pour l'assistant visuel (annonces d'obstacles, description
 * de scene). Contrairement a TextToSpeechService (lecture d'un texte complet),
 * ce module gere une file d'attente d'un element : une annonce non prioritaire
 * attend la fin de la precedente, une annonce prioritaire la remplace.
 *
 * Le malgache n'a pas de voix de synthese courante : le texte malgache est lu
 * avec une voix francaise (comportement herite de frontend-light).
 */

import type { AppLanguage } from '../../types';
import { isWebSpeechSynthesisSupported } from '../platform';

const SPEECH_LANG: Record<AppLanguage, string> = { fr: 'fr-FR', mg: 'fr-FR' };
const DEFAULT_RATE = 0.95;

interface Utterance {
  text: string;
  language: AppLanguage;
  rate: number;
}

export interface SpeakOptions {
  /** Interrompt la parole en cours au lieu d'attendre. */
  priority?: boolean;
  /** Vitesse de lecture (1 = normale). */
  rate?: number;
}

let cachedVoices: SpeechSynthesisVoice[] = [];
let current: SpeechSynthesisUtterance | null = null;
let pending: Utterance | null = null;

function pickVoice(voices: SpeechSynthesisVoice[], language: AppLanguage): SpeechSynthesisVoice | null {
  const tag = (SPEECH_LANG[language] ?? 'fr-FR').toLowerCase();
  const exact = voices.find((voice) => voice.lang.toLowerCase() === tag);
  if (exact) return exact;
  const prefix = tag.split('-')[0];
  const partial = voices.find((voice) => voice.lang.toLowerCase().startsWith(prefix));
  if (partial) return partial;
  return voices.find((voice) => voice.lang.toLowerCase().startsWith('fr')) ?? voices[0] ?? null;
}

/** Suit le chargement (parfois differe) des voix. Renvoie la fonction de desabonnement. */
export function subscribeVoices(): () => void {
  if (!isWebSpeechSynthesisSupported()) {
    return () => {};
  }

  const loadVoices = () => {
    cachedVoices = window.speechSynthesis.getVoices();
  };

  loadVoices();
  window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
  return () => window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
}

function speakNow({ text, language, rate }: Utterance): void {
  if (!isWebSpeechSynthesisSupported() || !text) return;

  current = null;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(cachedVoices, language);
  if (voice) utterance.voice = voice;
  utterance.lang = voice?.lang ?? SPEECH_LANG[language] ?? 'fr-FR';
  utterance.rate = rate;

  // Seule l'annonce courante a le droit de modifier l'etat : l'evenement
  // « interrupted » de l'annonce precedente peut arriver apres le demarrage de
  // la suivante et ne doit pas la marquer comme terminee.
  const finish = () => {
    if (current !== utterance) return;
    current = null;
    if (pending) {
      const next = pending;
      pending = null;
      speakNow(next);
    }
  };
  utterance.onend = finish;
  utterance.onerror = finish;

  current = utterance;
  window.speechSynthesis.speak(utterance);
}

/** Lit un texte. File d'attente d'un element, sauf `priority: true` qui interrompt. */
export function speakText(text: string, language: AppLanguage = 'fr', options: SpeakOptions = {}): void {
  if (!text) return;
  const utterance: Utterance = { text, language, rate: options.rate ?? DEFAULT_RATE };

  if (options.priority) {
    pending = null;
    speakNow(utterance);
    return;
  }
  if (current) {
    pending = utterance;
    return;
  }
  speakNow(utterance);
}

/** Arrete la parole en cours et vide la file d'attente. */
export function cancelSpeech(): void {
  pending = null;
  current = null;
  if (isWebSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}
