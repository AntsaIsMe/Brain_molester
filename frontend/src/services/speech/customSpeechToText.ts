/**
 * Service STT personnalisé qui envoie l'audio brut vers une API serveur.
 * Remplace la Web Speech API par un appel réseau vers un endpoint de transcription.
 */

import type { SpeechError, SttStatus } from '../../types';

export interface CustomSttResult {
  finalText: string;
  interimText: string;
}

export interface CustomSpeechToTextService {
  isSupported(): boolean;
  start(options: { lang: string }): Promise<void>;
  stop(): void;
  abort(): void;
  onResult(listener: (result: CustomSttResult) => void): () => void;
  onStatusChange(listener: (status: SttStatus) => void): () => void;
  onError(listener: (error: SpeechError) => void): () => void;
}

type ResultListener = (result: CustomSttResult) => void;
type StatusListener = (status: SttStatus) => void;
type ErrorListener = (error: SpeechError) => void;

// Même résolution que services/api.ts : vide en dev (proxy Vite), backend déployé en build.
const DEFAULT_API_BASE_URL = 'https://brain-molester.onrender.com';
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.PROD ? DEFAULT_API_BASE_URL : '')
)
  .trim()
  .replace(/\/+$/, '');

const API_URL = import.meta.env.VITE_STT_API_URL ?? `${API_BASE_URL}/api/stt`;

class CustomWebSpeechToText implements CustomSpeechToTextService {
  private mediaRecorder: MediaRecorder | null = null;
  private stream: MediaStream | null = null;
  private chunks: Blob[] = [];
  private resultListeners = new Set<ResultListener>();
  private statusListeners = new Set<StatusListener>();
  private errorListeners = new Set<ErrorListener>();
  private currentLang = 'fr-FR';

  isSupported(): boolean {
    return typeof navigator !== 'undefined' && 
           'mediaDevices' in navigator && 
           'getUserMedia' in navigator.mediaDevices &&
           'MediaRecorder' in window;
  }

  async start(options: { lang: string }): Promise<void> {
    if (!this.isSupported()) {
      this.emitError({
        code: 'not-supported',
        message: "L'enregistrement audio n'est pas disponible dans ce navigateur.",
      });
      return;
    }

    this.currentLang = options.lang;

    try {
      this.stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        } 
      });

      const mimeType = this.getSupportedMimeType();
      this.mediaRecorder = new MediaRecorder(this.stream, { mimeType });
      this.chunks = [];

      this.mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          this.chunks.push(event.data);
        }
      };

      this.mediaRecorder.onstop = async () => {
        this.setStatus('processing');
        await this.sendAudioForTranscription();
      };

      this.mediaRecorder.onerror = (event) => {
        this.emitError({
          code: 'unknown',
          message: `Erreur d'enregistrement: ${event.error?.message ?? 'inconnue'}`,
        });
      };

      this.mediaRecorder.start(100);
      this.setStatus('listening');
    } catch (error) {
      this.emitError({
        code: 'permission-denied',
        message: "Accès au microphone refusé. Autorisez le microphone dans les réglages.",
      });
    }
  }

  stop(): void {
    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
      this.mediaRecorder.stop();
    }
  }

  abort(): void {
    if (this.mediaRecorder) {
      if (this.mediaRecorder.state !== 'inactive') {
        this.mediaRecorder.stop();
      }
      this.mediaRecorder = null;
    }
    this.stream?.getTracks().forEach(track => track.stop());
    this.stream = null;
    this.chunks = [];
    this.setStatus('idle');
    this.clearListeners();
  }

  private async sendAudioForTranscription(): Promise<void> {
    if (this.chunks.length === 0) {
      this.emitError({
        code: 'no-speech',
        message: "Aucun audio enregistré. Rapprochez-vous du microphone et réessayez.",
      });
      this.setStatus('idle');
      return;
    }

    const blob = new Blob(this.chunks, { type: this.mediaRecorder?.mimeType ?? 'audio/webm' });
    const formData = new FormData();
    formData.append('audio', blob, `recording.${this.getExtensionFromMimeType(blob.type)}`);
    formData.append('lang', this.currentLang);

    try {
      const response = await fetch(API_URL, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message ?? `Erreur serveur: ${response.status}`);
      }

      const data = await response.json();
      const text = data.text ?? data.transcription ?? '';
      
      this.emitResult({ finalText: text, interimText: '' });
      this.setStatus('idle');
    } catch (error) {
      this.emitError({
        code: 'network',
        message: error instanceof Error ? error.message : "Erreur de connexion au serveur de transcription.",
      });
      this.setStatus('error');
    }
  }

  private getSupportedMimeType(): string {
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/ogg;codecs=opus',
      'audio/ogg',
      'audio/mp4',
      'audio/wav',
    ];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return 'audio/webm';
  }

  private getExtensionFromMimeType(mimeType: string): string {
    const map: Record<string, string> = {
      'audio/webm': 'webm',
      'audio/ogg': 'ogg',
      'audio/mp4': 'mp4',
      'audio/wav': 'wav',
      'audio/mpeg': 'mp3',
    };
    for (const [key, ext] of Object.entries(map)) {
      if (mimeType.startsWith(key)) return ext;
    }
    return 'webm';
  }

  private setStatus(status: SttStatus): void {
    this.statusListeners.forEach(listener => listener(status));
  }

  private emitResult(result: CustomSttResult): void {
    this.resultListeners.forEach(listener => listener(result));
  }

  private emitError(error: SpeechError): void {
    this.errorListeners.forEach(listener => listener(error));
  }

  private clearListeners(): void {
    this.resultListeners.clear();
    this.statusListeners.clear();
    this.errorListeners.clear();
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
}

let instance: CustomSpeechToTextService | null = null;

export function getCustomSpeechToTextService(): CustomSpeechToTextService {
  if (!instance) {
    instance = new CustomWebSpeechToText();
  }
  return instance;
}