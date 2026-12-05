/** Utilitaires divers, sans dependance aux composants React. */

/** Genere un identifiant unique simple (suffisant pour l'historique local). */
export function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Formate une date ISO en date/heure lisible, localisee en francais. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return new Intl.DateTimeFormat('fr-FR', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

/** Coupe un texte long pour l'apercu dans les listes. */
export function truncate(text: string, max = 120): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  if (clean.length <= max) {
    return clean;
  }
  return `${clean.slice(0, max - 1)}…`;
}

/** Somme de securite pour eviter la lecture d'un texte vide. */
export function isBlank(text: string): boolean {
  return text.trim().length === 0;
}

export interface AudioRecorderOptions {
  mimeType?: string;
  audioBitsPerSecond?: number;
}

export interface SendAudioResult {
  success: boolean;
  response?: Response;
  error?: Error;
}

export interface RecordAndSendAudioReturn {
  promise: Promise<SendAudioResult>;
  stop: () => void;
}

function getMediaRecorderMimeType(): string {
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

function createAudioChunksRecorder(
  stream: MediaStream,
  options: AudioRecorderOptions
): { recorder: MediaRecorder; chunks: Blob[] } {
  const mimeType = options.mimeType ?? getMediaRecorderMimeType();
  const recorder = new MediaRecorder(stream, {
    mimeType,
    audioBitsPerSecond: options.audioBitsPerSecond,
  });
  const chunks: Blob[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) {
      chunks.push(event.data);
    }
  };
  return { recorder, chunks };
}

export function recordAndSendAudio(
  button: HTMLButtonElement,
  url: string,
  options: AudioRecorderOptions = {}
): RecordAndSendAudioReturn {
  let stream: MediaStream | null = null;
  let recorder: MediaRecorder | null = null;
  let chunks: Blob[] = [];
  let stopped = false;

  const cleanup = () => {
    stream?.getTracks().forEach((track) => track.stop());
    stream = null;
    recorder = null;
    chunks = [];
    stopped = false;
    button.disabled = false;
    button.setAttribute('aria-pressed', 'false');
    button.textContent = button.dataset.originalText ?? 'Enregistrer';
  };

  const updateButtonState = (recording: boolean) => {
    button.disabled = false;
    button.setAttribute('aria-pressed', recording ? 'true' : 'false');
    button.textContent = recording
      ? button.dataset.pauseText ?? 'Pause'
      : button.dataset.originalText ?? 'Enregistrer';
  };

  const stopRecording = () => {
    if (recorder && recorder.state !== 'inactive' && !stopped) {
      stopped = true;
      recorder.stop();
    }
  };

  const promise = new Promise<SendAudioResult>((resolve) => {
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((mediaStream) => {
        stream = mediaStream;
        const recorderSetup = createAudioChunksRecorder(stream, options);
        recorder = recorderSetup.recorder;
        chunks = recorderSetup.chunks;

        if (!button.dataset.originalText) {
          button.dataset.originalText = button.textContent ?? 'Enregistrer';
        }
        if (!button.dataset.pauseText) {
          button.dataset.pauseText = 'Pause';
        }

        recorder.onstop = async () => {
          if (chunks.length === 0) {
            cleanup();
            resolve({ success: false, error: new Error('Aucun audio enregistre') });
            return;
          }

          const blob = new Blob(chunks, { type: recorder?.mimeType ?? 'audio/webm' });
          const formData = new FormData();
          formData.append('audio', blob, `recording.${blob.type.split('/')[1] || 'webm'}`);

          try {
            const response = await fetch(url, {
              method: 'POST',
              body: formData,
            });
            cleanup();
            resolve({ success: response.ok, response });
          } catch (error) {
            cleanup();
            resolve({ success: false, error: error as Error });
          }
        };

        recorder.onerror = (event) => {
          cleanup();
          resolve({ success: false, error: new Error(`Erreur d'enregistrement: ${event.error}`) });
        };

        button.disabled = false;
        button.onclick = () => {
          if (!recorder) return;
          if (recorder.state === 'inactive') {
            recorder.start(100);
            updateButtonState(true);
          } else if (recorder.state === 'recording') {
            recorder.pause();
            updateButtonState(false);
          } else if (recorder.state === 'paused') {
            recorder.resume();
            updateButtonState(true);
          }
        };

        updateButtonState(false);
      })
      .catch((error) => {
        cleanup();
        resolve({ success: false, error: error as Error });
      });
  });

  return { promise, stop: stopRecording };
}