/**
 * Parole « en direct » pour l'assistant visuel (annonces d'obstacles, description
 * de scene). Contrairement a la page « Lire un texte », ce module gere une file
 * d'attente d'un element : une annonce non prioritaire attend la fin de la
 * precedente, une annonce prioritaire la remplace.
 *
 * Toutes les lectures passent par `getTextToSpeechService()` : moteur TTS natif
 * dans l'APK (la WebView Android n'implemente pas `speechSynthesis`), Web Speech
 * API dans un navigateur.
 *
 * Le malgache n'a pas de voix de synthese courante : le texte malgache est lu
 * avec une voix francaise (comportement herite de frontend-light).
 */

import type { AppLanguage, SpeechError } from '../../types';
import { getTextToSpeechService } from './textToSpeech';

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

type ErrorListener = (error: SpeechError) => void;

const errorListeners = new Set<ErrorListener>();
let errorWiringDone = false;

/** Remonte les erreurs TTS aux composants (description, annonces). */
function ensureErrorWiring(): void {
  if (errorWiringDone) {
    return;
  }
  errorWiringDone = true;
  getTextToSpeechService().onError((error) => {
    errorListeners.forEach((listener) => listener(error));
  });
}

/** Abonne l'appelant aux erreurs de lecture (renvoie la fonction de desabonnement). */
export function onCueSpeechError(listener: ErrorListener): () => void {
  errorListeners.add(listener);
  return () => errorListeners.delete(listener);
}

/** Incremente a chaque nouvelle lecture : invalide le `finally` de la precedente. */
let generation = 0;
let speaking = false;
let pending: Utterance | null = null;

function speakNow(utterance: Utterance): void {
  const text = utterance.text.trim();
  if (!text) {
    return;
  }

  ensureErrorWiring();

  const token = (generation += 1);
  speaking = true;
  const service = getTextToSpeechService();
  const lang = SPEECH_LANG[utterance.language] ?? 'fr-FR';

  void service
    .speak({ text, lang, rate: utterance.rate, voiceURI: null })
    .catch(() => {
      // L'erreur est deja remontee par `onError` du service.
    })
    .finally(() => {
      if (token !== generation) {
        return;
      }
      speaking = false;
      const next = pending;
      pending = null;
      if (next) {
        speakNow(next);
      }
    });
}

/** Lit un texte. File d'attente d'un element, sauf `priority: true` qui interrompt. */
export function speakText(text: string, language: AppLanguage = 'fr', options: SpeakOptions = {}): void {
  if (!text || text.trim().length === 0) {
    return;
  }

  const utterance: Utterance = { text, language, rate: options.rate ?? DEFAULT_RATE };

  if (options.priority) {
    pending = null;
    generation += 1;
    speaking = false;
    getTextToSpeechService().stop();
    speakNow(utterance);
    return;
  }

  if (speaking) {
    pending = utterance;
    return;
  }

  speakNow(utterance);
}

/** Arrete la parole en cours et vide la file d'attente. */
export function cancelSpeech(): void {
  pending = null;
  generation += 1;
  speaking = false;
  getTextToSpeechService().stop();
}
