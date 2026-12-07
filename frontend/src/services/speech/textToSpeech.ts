/**
 * Service de synthese vocale (Text-to-Speech).
 *
 * Architecture volontairement debranchee de React : les composants et hooks
 * dependent de l'interface `TextToSpeechService`, pas de l'implementation.
 *
 * Deux implementations :
 * - `NativeTextToSpeech` : moteur TTS du systeme via
 *   `@capacitor-community/text-to-speech`. C'est celle utilisee dans l'APK
 *   (Android/iOS), car la WebView Android n'expose pas `speechSynthesis`.
 * - `WebSpeechTextToSpeech` : Web Speech API, utilisee dans un navigateur.
 */

import { QueueStrategy, TextToSpeech } from '@capacitor-community/text-to-speech';
import type { SpeechError, TtsStatus } from '../../types';
import { isNativePlatform, isWebSpeechSynthesisSupported } from '../platform';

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
  /** Charge les voix de facon asynchrone (le moteur natif demarre en differe). */
  loadVoices(): Promise<TtsVoice[]>;
  /** Change l'etat courant (appele a chaque transition). */
  speak(options: TtsSpeakOptions): Promise<void>;
  pause(): void;
  resume(): void;
  stop(): void;
  /** Abonne l'appelant aux changements d'etat de lecture. */
  onStatusChange(listener: (status: TtsStatus) => void): () => void;
  /** Abonne l'appelant aux erreurs. */
  onError(listener: (error: SpeechError) => void): () => void;
  /** Abonne l'appelant aux changements de liste de voix. */
  onVoicesChange(listener: (voices: TtsVoice[]) => void): () => void;
  /** Ouvre l'ecran systeme d'installation des voix (Android uniquement). */
  openInstall?(): Promise<void>;
}

type StatusListener = (status: TtsStatus) => void;
type ErrorListener = (error: SpeechError) => void;
type VoicesListener = (voices: TtsVoice[]) => void;

const NATIVE_RETRY_DELAY_MS = 150;
const NATIVE_MAX_RETRIES = 20;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/** Extrait un message lisible d'une erreur inconnue (plugin natif inclus). */
function describeError(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }
  if (typeof error === 'string') {
    return error;
  }
  if (error && typeof error === 'object' && 'message' in error) {
    const message = (error as { message?: unknown }).message;
    return typeof message === 'string' ? message : '';
  }
  return '';
}

function mapSynthesisError(reason: string): SpeechError {
  switch (reason) {
    case 'not-allowed':
      return {
        code: 'not-supported',
        message:
          "Le navigateur a bloque la lecture vocale. Touchez l'ecran puis relancez la lecture.",
      };
    case 'language-unavailable':
    case 'voice-unavailable':
      return {
        code: 'no-voice',
        message:
          "Aucune voix n'est installee pour cette langue. Installez une voix de synthese dans les reglages de l'appareil.",
      };
    case 'network':
      return {
        code: 'network',
        message: "La voix necessite une connexion reseau qui n'est pas disponible.",
      };
    default:
      return {
        code: 'synthesis-failed',
        message:
          "La lecture a echoue. Verifiez qu'une voix est disponible pour la langue choisie.",
      };
  }
}

/**
 * Implementation native (Android / iOS).
 *
 * Le plugin est deja embarque dans l'APK. Il faut neanmoins attendre
 * l'initialisation du moteur TTS : les premieres secondes, `speak()` peut
 * echouer avec « Not yet initialized ». On retente alors brievement.
 */
class NativeTextToSpeech implements TextToSpeechService {
  private status: TtsStatus = 'idle';

  private voices: TtsVoice[] = [];

  private lastOptions: TtsSpeakOptions | null = null;

  private pausedOptions: TtsSpeakOptions | null = null;

  private speakToken = 0;

  private readonly statusListeners = new Set<StatusListener>();

  private readonly errorListeners = new Set<ErrorListener>();

  private readonly voicesListeners = new Set<VoicesListener>();

  constructor() {
    // Les voix arrivent souvent apres le premier rendu.
    void this.loadVoices();
  }

  isSupported(): boolean {
    return isNativePlatform();
  }

  getVoices(): TtsVoice[] {
    return this.voices;
  }

  async loadVoices(): Promise<TtsVoice[]> {
    if (!this.isSupported()) {
      return [];
    }
    try {
      const result = await TextToSpeech.getSupportedVoices();
      this.voices = result.voices.map((voice) => ({
        uri: voice.voiceURI,
        name: voice.name,
        lang: voice.lang,
        default: voice.default,
      }));
      this.emitVoices();
    } catch (error) {
      // Moteur pas encore pret : les voix seront rechargees au premier speak.
      console.warn('[tts] native voices unavailable:', describeError(error));
    }
    return this.voices;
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

    const text = options.text.trim();
    if (text.length === 0) {
      this.emitError({ code: 'unknown', message: 'Aucun texte a lire.' });
      return;
    }

    const token = (this.speakToken += 1);
    this.lastOptions = { ...options, text };
    this.pausedOptions = null;
    this.setStatus('playing');

    let lastError: unknown = null;

    for (let attempt = 0; attempt < NATIVE_MAX_RETRIES; attempt += 1) {
      try {
        if (this.voices.length === 0) {
          await this.loadVoices();
        }

        const voiceIndex = options.voiceURI
          ? this.voices.findIndex((voice) => voice.uri === options.voiceURI)
          : -1;

        await TextToSpeech.speak({
          text,
          lang: options.lang,
          rate: options.rate,
          voice: voiceIndex >= 0 ? voiceIndex : undefined,
          // Une nouvelle annonce remplace la precedente (comportement attendu
          // pour les alertes d'obstacles et les descriptions de scene).
          queueStrategy: QueueStrategy.Flush,
          // iOS : joue meme si l'interrupteur silencieux est actif.
          category: 'playback',
        });

        if (token === this.speakToken) {
          this.setStatus('idle');
        }
        return;
      } catch (error) {
        lastError = error;
        const message = describeError(error);
        const notReady = /not yet initialized|not available/i.test(message);
        if (!notReady || attempt === NATIVE_MAX_RETRIES - 1) {
          break;
        }
        await delay(NATIVE_RETRY_DELAY_MS);
        if (token !== this.speakToken) {
          return;
        }
      }
    }

    if (token !== this.speakToken) {
      return;
    }

    this.setStatus('idle');
    const message = describeError(lastError);
    if (/language is not supported|not supported/i.test(message)) {
      this.emitError({
        code: 'no-voice',
        message:
          "Aucune voix n'est installee pour cette langue sur cet appareil. Installez les donnees de synthese vocale dans les reglages Android.",
      });
    } else {
      this.emitError({
        code: 'synthesis-failed',
        message:
          "La lecture a echoue. Verifiez que le moteur de synthese vocale est installe et active sur l'appareil.",
      });
    }
  }

  pause(): void {
    if (this.status !== 'playing' || !this.lastOptions) {
      return;
    }
    // Le plugin natif ne gere pas la pause : on coupe et on rejouera depuis le
    // debut au prochain `resume()`.
    this.pausedOptions = this.lastOptions;
    this.speakToken += 1;
    void TextToSpeech.stop().catch(() => {});
    this.setStatus('paused');
  }

  resume(): void {
    const options = this.pausedOptions;
    if (!options) {
      return;
    }
    this.pausedOptions = null;
    void this.speak(options);
  }

  stop(): void {
    this.speakToken += 1;
    this.pausedOptions = null;
    this.setStatus('idle');
    if (this.isSupported()) {
      void TextToSpeech.stop().catch(() => {});
    }
  }

  async openInstall(): Promise<void> {
    if (!this.isSupported()) {
      return;
    }
    await TextToSpeech.openInstall();
  }

  onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    return () => this.statusListeners.delete(listener);
  }

  onError(listener: ErrorListener): () => void {
    this.errorListeners.add(listener);
    return () => this.errorListeners.delete(listener);
  }

  onVoicesChange(listener: VoicesListener): () => void {
    this.voicesListeners.add(listener);
    return () => this.voicesListeners.delete(listener);
  }

  private setStatus(status: TtsStatus): void {
    this.status = status;
    this.statusListeners.forEach((listener) => listener(status));
  }

  private emitError(error: SpeechError): void {
    this.errorListeners.forEach((listener) => listener(error));
  }

  private emitVoices(): void {
    const voices = this.voices;
    this.voicesListeners.forEach((listener) => listener(voices));
  }
}

/**
 * Implementation basee sur la Web Speech API.
 * Gere l'evenement `voiceschanged` car les voix se chargent parfois en differe.
 */
class WebSpeechTextToSpeech implements TextToSpeechService {
  private speakToken = 0;

  private readonly statusListeners = new Set<StatusListener>();

  private readonly errorListeners = new Set<ErrorListener>();

  private readonly voicesListeners = new Set<VoicesListener>();

  constructor() {
    if (isWebSpeechSynthesisSupported()) {
      // Force un premier chargement des voix sur certains navigateurs.
      window.speechSynthesis.getVoices();
      window.speechSynthesis.addEventListener?.('voiceschanged', () => this.emitVoices());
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

  async loadVoices(): Promise<TtsVoice[]> {
    const voices = this.getVoices();
    this.emitVoices();
    return voices;
  }

  speak(options: TtsSpeakOptions): Promise<void> {
    if (!this.isSupported()) {
      this.emitError({
        code: 'not-supported',
        message:
          "La synthese vocale n'est pas disponible sur cet appareil ou dans ce navigateur.",
      });
      return Promise.resolve();
    }

    const text = options.text.trim();
    if (text.length === 0) {
      this.emitError({ code: 'unknown', message: 'Aucun texte a lire.' });
      return Promise.resolve();
    }

    const token = (this.speakToken += 1);
    const { lang, rate, voiceURI } = options;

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

    this.setStatus('playing');

    return new Promise<void>((resolve) => {
      let settled = false;
      const finish = () => {
        if (settled) {
          return;
        }
        settled = true;
        resolve();
      };

      utterance.onend = () => {
        if (token === this.speakToken) {
          this.setStatus('idle');
        }
        finish();
      };

      utterance.onerror = (event) => {
        const reason = (event as SpeechSynthesisErrorEvent).error;
        if (token === this.speakToken) {
          this.setStatus('idle');
          // "interrupted" / "canceled" sont des arrets volontaires.
          if (reason !== 'interrupted' && reason !== 'canceled') {
            this.emitError(mapSynthesisError(reason));
          }
        }
        finish();
      };

      // Chrome/Android : enchainer cancel() et speak() sans delai peut faire
      // perdre la nouvelle utterance. On laisse passer la boucle d'evenements.
      window.speechSynthesis.cancel();
      window.setTimeout(() => {
        if (token !== this.speakToken) {
          finish();
          return;
        }
        try {
          window.speechSynthesis.speak(utterance);
        } catch (error) {
          if (token === this.speakToken) {
            this.setStatus('idle');
            this.emitError({
              code: 'synthesis-failed',
              message: describeError(error) || "Impossible de demarrer la lecture vocale.",
            });
          }
          finish();
        }
      }, 0);
    });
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
    this.speakToken += 1;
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

  onVoicesChange(listener: VoicesListener): () => void {
    this.voicesListeners.add(listener);
    return () => this.voicesListeners.delete(listener);
  }

  private setStatus(status: TtsStatus): void {
    this.statusListeners.forEach((listener) => listener(status));
  }

  private emitError(error: SpeechError): void {
    this.errorListeners.forEach((listener) => listener(error));
  }

  private emitVoices(): void {
    const voices = this.getVoices();
    this.voicesListeners.forEach((listener) => listener(voices));
  }
}

let instance: TextToSpeechService | null = null;

/**
 * Fabrique le service de synthese vocale.
 *
 * Point d'extension unique : dans l'APK on utilise le moteur TTS natif, dans
 * un navigateur on garde la Web Speech API.
 */
export function getTextToSpeechService(): TextToSpeechService {
  if (!instance) {
    instance = isNativePlatform() ? new NativeTextToSpeech() : new WebSpeechTextToSpeech();
  }
  return instance;
}
