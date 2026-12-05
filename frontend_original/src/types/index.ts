// Types partages par l'ensemble de l'application.

export type ConversionType = 'tts' | 'stt';

export type SpeechErrorCode =
  | 'not-supported'
  | 'no-voice'
  | 'permission-denied'
  | 'audio-capture'
  | 'network'
  | 'no-speech'
  | 'aborted'
  | 'synthesis-failed'
  | 'unknown';

/** Resultat normalise expose par les services de synthese vocale. */
export interface SpeechError {
  code: SpeechErrorCode;
  /** Message destine a l'utilisateur, deja traduit et accessible. */
  message: string;
}

/** Etat d'une lecture TTS. */
export type TtsStatus = 'idle' | 'playing' | 'paused';

/** Etat d'une reconnaissance STT. */
export type SttStatus = 'idle' | 'listening' | 'paused' | 'processing' | 'error';

/** Une entree de l'historique des conversions. */
export interface HistoryEntry {
  id: string;
  type: ConversionType;
  /** Texte source (pour TTS) ou texte reconnu (pour STT). */
  text: string;
  /** Langue utilisee (code BCP-47). */
  lang: string;
  /** Horodatage ISO de la conversion. */
  createdAt: string;
}

/** Pret reglages de l'application, persistes. */
export interface AppSettings {
  theme: 'system' | 'light' | 'dark';
  highContrast: boolean;
  /** Echelle de taille du texte (1 = normal). */
  textScale: number;
  ttsRate: number;
  ttsLang: string;
  ttsVoiceURI: string | null;
  sttLang: string;
  /** Annonces vocales complementaires (lecture des etats). */
  extraAnnouncements: boolean;
}

// ---------------------------------------------------------------------------
// Declarations minimales pour la Web Speech API de reconnaissance vocale.
// Ces interfaces ne font pas partie de la lib DOM standard de TypeScript.
// ---------------------------------------------------------------------------

export interface SpeechRecognitionAlternativeLike {
  readonly transcript: string;
  readonly confidence: number;
}

export interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  item(index: number): SpeechRecognitionAlternativeLike;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  readonly length: number;
  item(index: number): SpeechRecognitionResultLike;
  [index: number]: SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike extends Event {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike extends Event {
  readonly error: string;
  readonly message: string;
}

export interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onstart: (() => void) | null;
  onaudiostart: (() => void) | null;
  onspeechend: (() => void) | null;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

export interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}