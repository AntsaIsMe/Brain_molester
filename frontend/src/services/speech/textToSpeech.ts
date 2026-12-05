/**
 * Service de synthese vocale (Text-to-Speech).
 *
 * Architecture volontairement debranchee de React : les composants et hooks
 * dependent de l'interface `TextToSpeechService`, pas de l'implementation.
 * L'implementation par defaut s'appuie sur la Web Speech API
 * (`window.speechSynthesis`), disponible dans les navigateurs modernes et la
 * plupart des WebView Android/iOS. Un plugin natif Capacitor
 * (`@capacitor-community/text-to-speech`) peut etre branche plus tard en
 * fournissant une autre implementation de cette meme interface, sans toucher
 * aux composants.
 */

import type { SpeechError, TtsStatus } from '../../types';
import { isWebSpeechSynthesisSupported } from '../platform';

/** Description normalisee d'une voix de synthese. */
export interface TtsVoice {
  uri: string;
  name: string;
  lang: string;
  default: boolean;
}

/** Options de lecture. */
export interface TtsSpeakOptions {
  text: string;
  lang: string;
  rate: number;
  voiceURI?: string | null;
}

/** Contrat du service de synthese vocale. */
export interface TextToSpeechService {
  /** Indique si le service est utilisable sur la plateforme courante. */
  isSupported(): boolean;
  /** Liste les voix disponibles (peut etre vide). */
  getVoices(): TtsVoice[];
  /** Change l'etat courant (appele a chaque transition). */
  speak(options: TtsSpeakOptions): Promise<void>;
  pause(): void;
  resume(): void;
  stop(): void;
  /** Abonne l'appelant aux changements d'etat de lecture. */
  onStatusChange(listener: (status: TtsStatus) => void): () => void;
  /** Abonne l'appelant aux erreurs. */
  onError(listener: (error: SpeechError) => void): () => void;
}

type StatusListener = (status: TtsStatus) => void;
type ErrorListener = (error: SpeechError) => void;

/**
 * Implementation basee sur la Web Speech API.
 * gere l'evenement `voiceschanged` car les voix se chargent parfois en differe.
 */
class WebSpeechTextToSpeech implements TextToSpeechService {
  private status: TtsStatus = 'idle';

  private readonly statusListeners = new Set<StatusListener>();

  private readonly errorListeners = new Set<ErrorListener>();

  constructor() {
    if (isWebSpeechSynthesisSupported()) {
      // Force un premier chargement des voix sur certains navigateurs.
      window.speechSynthesis.getVoices();
    }
  }

  isSupported(): boolean {
    return isWebSpeechSynthesisSupported();
  }

  getVoices(): TtsVoice[] {
    if (!isWebSpeechSynthesisSupported()) {
      return [];
    }
    return window.speechSynthesis.getVoices().map((voice) => ({
      uri: voice.voiceURI,
      name: voice.name,
      lang: voice.lang,
      default: voice.default,
    }));
  }

  async speak(options: TtsSpeakOptions): Promise<void> {
    if (!this.isSupported()) {
      this.emitError({
        code: 'not-supported',
        message:
          "La synthese vocale n'est pas disponible sur cet appareil ou dans ce navigateur.",
      });
      return;
    }

    const { text, lang, rate, voiceURI } = options;
    if (text.trim().length === 0) {
      this.emitError({
        code: 'unknown',
        message: 'Aucun texte a lire.',
      });
      return;
    }

    // On coupe toute lecture en cours avant de demarrer la nouvelle.
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;
    utterance.rate = rate;

    if (voiceURI) {
      const voice = window.speechSynthesis
        .getVoices()
        .find((item) => item.voiceURI === voiceURI);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }
    }

    utterance.onstart = () => this.setStatus('playing');
    utterance.onend = () => this.setStatus('idle');
    utterance.onerror = (event) => {
      // "interrupted" / "canceled" sont des arrets volontaires, pas des erreurs.
      const reason = (event as SpeechSynthesisErrorEvent).error;
      if (reason === 'interrupted' || reason === 'canceled') {
        this.setStatus('idle');
        return;
      }
      this.setStatus('idle');
      this.emitError({
        code: 'synthesis-failed',
        message:
          "La lecture a echoue. Verifiez qu'une voix est disponible pour la langue choisie.",
      });
    };

    this.setStatus('playing');
    window.speechSynthesis.speak(utterance);
  }

  pause(): void {
    if (!this.isSupported()) {
      return;
    }
    window.speechSynthesis.pause();
    this.setStatus('paused');
  }

  resume(): void {
    if (!this.isSupported()) {
      return;
    }
    window.speechSynthesis.resume();
    this.setStatus('playing');
  }

  stop(): void {
    if (!this.isSupported()) {
      return;
    }
    window.speechSynthesis.cancel();
    this.setStatus('idle');
  }

  onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  onError(listener: ErrorListener): () => void {
    this.errorListeners.add(listener);
    return () => this.errorListeners.delete(listener);
  }

  private setStatus(status: TtsStatus): void {
    this.status = status;
    this.statusListeners.forEach((listener) => listener(status));
  }

  private emitError(error: SpeechError): void {
    this.errorListeners.forEach((listener) => listener(error));
  }

  getStatus(): TtsStatus {
    return this.status;
  }
}

let instance: TextToSpeechService | null = null;

/**
 * Fabrique le service de synthese vocale.
 * Point d'extension unique : pour brancher un plugin natif, il suffit de
 * retourner ici une autre implementation de `TextToSpeechService`.
 */
export function getTextToSpeechService(): TextToSpeechService {
  if (!instance) {
    // Le meme service (Web Speech) est utilise sur le web et dans la WebView
    // native. Si une WebView ne fournit pas speechSynthesis, `isSupported()`
    // renverra false et l'interface affichera une explication accessible.
    instance = new WebSpeechTextToSpeech();
  }
  return instance;
}