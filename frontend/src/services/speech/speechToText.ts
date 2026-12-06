/**
 * Service de reconnaissance vocale (Speech-to-Text).
 *
 * Debranche de React : l'implementation par defaut utilise la Web Speech API
 * (`SpeechRecognition` / `webkitSpeechRecognition`). Cette API n'est pas
 * disponible dans tous les navigateurs (Firefox la refuse, certains WebView
 * ne l'exposent pas). Dans ce cas, `isSupported()` renvoie false et l'UI
 * affiche une explication accessible, sans simuler de fonctionnement.
 *
 * Le contrat `SpeechToTextService` permet de brancher ulterieurement un plugin
 * natif (`@capacitor-community/speech-recognition`) ou un service cloud, sans
 * modifier les composants.
 */

import type {
  SpeechError,
  SpeechRecognitionConstructor,
  SpeechRecognitionLike,
  SpeechRecognitionWindow,
  SttStatus,
} from '../../types';
import { isWebSpeechRecognitionSupported } from '../platform';

/** Resultat de reconnaissance transmis a l'UI. */
export interface SttResult {
  /** Texte accumule (resultats finaux). */
  finalText: string;
  /** Texte interimaire en cours de reconnaissance. */
  interimText: string;
}

export interface SpeechToTextService {
  isSupported(): boolean;
  start(options: { lang: string }): Promise<void>;
  stop(): void;
  abort(): void;
  onResult(listener: (result: SttResult) => void): () => void;
  onStatusChange(listener: (status: SttStatus) => void): () => void;
  onError(listener: (error: SpeechError) => void): () => void;
}

type ResultListener = (result: SttResult) => void;
type StatusListener = (status: SttStatus) => void;
type ErrorListener = (error: SpeechError) => void;

function getRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') {
    return null;
  }
  const w = window as unknown as SpeechRecognitionWindow;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Traduit les codes d'erreur natifs en messages accessibles en francais. */
function mapError(code: string): SpeechError {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return {
        code: 'permission-denied',
        message:
          "Acces au microphone refuse. Autorisez le microphone dans les reglages de l'application.",
      };
    case 'audio-capture':
      return {
        code: 'audio-capture',
        message:
          "Aucun microphone detecte. Verifiez qu'un microphone est branche et disponible.",
      };
    case 'network':
      return {
        code: 'network',
        message:
          "La reconnaissance vocale necessite une connexion reseau qui n'est pas disponible.",
      };
    case 'no-speech':
      return {
        code: 'no-speech',
        message: "Aucune parole detectee. Rapprochez-vous du microphone et reessayez.",
      };
    case 'aborted':
      return { code: 'aborted', message: "Reconnaissance interrompue." };
    default:
      return {
        code: 'unknown',
        message: "La reconnaissance vocale a rencontre une erreur inconnue.",
      };
  }
}

class WebSpeechToText implements SpeechToTextService {
  private recognition: SpeechRecognitionLike | null = null;

  private status: SttStatus = 'idle';

  private finalText = '';

  private readonly resultListeners = new Set<ResultListener>();

  private readonly statusListeners = new Set<StatusListener>();

  private readonly errorListeners = new Set<ErrorListener>();

  isSupported(): boolean {
    return isWebSpeechRecognitionSupported();
  }

  async start(options: { lang: string }): Promise<void> {
    if (!this.isSupported()) {
      this.emitError({
        code: 'not-supported',
        message:
          "La reconnaissance vocale n'est pas disponible dans ce navigateur. Essayez Chrome ou Edge, ou l'application native.",
      });
      return;
    }

    const Constructor = getRecognitionConstructor();
    if (!Constructor) {
      this.emitError({ code: 'not-supported', message: "Reconnaissance vocale indisponible." });
      return;
    }

    // On repart d'un etat propre.
    this.finalText = '';
    this.emitResult({ finalText: '', interimText: '' });

    const recognition = new Constructor();
    recognition.lang = options.lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => this.setStatus('listening');

    recognition.onresult = (event) => {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const transcript = result[0]?.transcript ?? '';
        if (result.isFinal) {
          this.finalText += transcript;
        } else {
          interim += transcript;
        }
      }
      this.emitResult({ finalText: this.finalText.trim(), interimText: interim.trim() });
    };

    recognition.onerror = (event) => {
      const mapped = mapError(event.error);
      // "no-speech" n'est pas bloquant : on repasse en idle.
      this.setStatus(mapped.code === 'no-speech' ? 'idle' : 'error');
      this.emitError(mapped);
    };

    recognition.onend = () => {
      // Si l'utilisateur n'a pas explicitement mis en pause, on repasse en idle.
      if (this.status === 'listening') {
        this.setStatus('idle');
      }
    };

    this.recognition = recognition;
    try {
      recognition.start();
    } catch {
      this.setStatus('error');
      this.emitError({
        code: 'unknown',
        message: "Impossible de demarrer la reconnaissance vocale.",
      });
    }
  }

  stop(): void {
    this.recognition?.stop();
    this.setStatus('processing');
  }

  abort(): void {
    this.recognition?.abort();
    this.recognition = null;
    this.setStatus('idle');
  }

  onResult(listener: ResultListener): () => void {
    this.resultListeners.add(listener);
    return () => this.resultListeners.delete(listener);
  }

  onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  onError(listener: ErrorListener): () => void {
    this.errorListeners.add(listener);
    return () => this.errorListeners.delete(listener);
  }

  private setStatus(status: SttStatus): void {
    this.status = status;
    this.statusListeners.forEach((listener) => listener(status));
  }

  private emitResult(result: SttResult): void {
    this.resultListeners.forEach((listener) => listener(result));
  }

  private emitError(error: SpeechError): void {
    this.errorListeners.forEach((listener) => listener(error));
  }
}

let instance: SpeechToTextService | null = null;

/** Fabrique le service de reconnaissance vocale (point d'extension unique). */
export function getSpeechToTextService(): SpeechToTextService {
  if (!instance) {
    instance = new WebSpeechToText();
  }
  return instance;
}