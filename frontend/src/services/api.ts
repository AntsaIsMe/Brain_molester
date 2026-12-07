/**
 * Client du backend (Node/Express) : detection d'objets, description de scene,
 * transcription vocale.
 *
 * - Navigateur (dev) : `VITE_API_BASE_URL` vide -> chemins relatifs, redirigés
 *   par le proxy Vite (voir vite.config.ts).
 * - APK : la WebView est servie depuis https://localhost, les chemins relatifs
 *   ne joindraient jamais le serveur. `VITE_API_BASE_URL` doit donc contenir
 *   l'URL absolue du backend au moment du build (voir .env.example).
 */

import type { AppLanguage, Detection, SceneDescription } from '../types';

// URL du backend. En dev, on laisse vide pour passer par le proxy Vite (/api, /health).
// En build (APK/web compilé), on cible le backend déployé par défaut.
const DEFAULT_API_BASE_URL = 'https://brain-molester.onrender.com';
const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL ?? (import.meta.env.PROD ? DEFAULT_API_BASE_URL : '')
)
  .trim()
  .replace(/\/+$/, '');

const TIMEOUT_HEALTH_MS = 4_000;
const TIMEOUT_DETECT_MS = 8_000;
const TIMEOUT_HEAVY_MS = 30_000;

function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`;
}

/**
 * fetch avec delai maximal. Sans cela, une requete qui ne repond jamais
 * (Wi-Fi instable) bloquerait indefiniment la boucle de detection.
 */
async function fetchWithTimeout(path: string, init: RequestInit, timeoutMs: number): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(apiUrl(path), { ...init, signal: controller.signal });
  } finally {
    window.clearTimeout(timer);
  }
}

async function parseErrorMessage(response: Response, fallback: string): Promise<string> {
  try {
    const payload = (await response.json()) as
      | { detail?: string; error?: string; message?: string }
      | null;
    return payload?.detail || payload?.error || payload?.message || fallback;
  } catch {
    return fallback;
  }
}

async function blobToHex(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/** Verifie que le backend est joignable. Ne leve jamais : renvoie false en cas d'echec. */
export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetchWithTimeout('/health', {}, TIMEOUT_HEALTH_MS);
    if (!response.ok) return false;
    const data = (await response.json()) as { status?: string } | null;
    return data?.status === 'ok';
  } catch {
    return false;
  }
}

/** Envoie une image de la camera au endpoint YOLO et renvoie les detections. */
export async function detectObjects(imageBlob: Blob): Promise<Detection[]> {
  const formData = new FormData();
  formData.append('file', imageBlob, 'frame.jpg');

  const response = await fetchWithTimeout(
    '/api/yolo/detect',
    { method: 'POST', body: formData },
    TIMEOUT_DETECT_MS,
  );

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Detection failed (${response.status})`));
  }

  const data = (await response.json()) as { predictions?: unknown };
  return Array.isArray(data.predictions) ? (data.predictions as Detection[]) : [];
}

/** Demande une description en langage naturel de l'image, dans la langue active. */
export async function describeScene(
  imageBlob: Blob,
  language: AppLanguage = 'fr',
): Promise<SceneDescription> {
  const formData = new FormData();
  formData.append('file', imageBlob, 'scene.jpg');
  formData.append('language', language);

  const response = await fetchWithTimeout(
    '/api/imgdescri',
    { method: 'POST', body: formData },
    TIMEOUT_HEAVY_MS,
  );

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Description failed (${response.status})`));
  }

  return (await response.json()) as SceneDescription;
}

/** Envoie un enregistrement audio (en hexadecimal) au endpoint STT et renvoie le texte. */
export async function transcribeAudio(audioBlob: Blob, lang: AppLanguage): Promise<string> {
  const audioHex = await blobToHex(audioBlob);
  if (!audioHex) {
    throw new Error('Recorded audio is empty.');
  }

  const response = await fetchWithTimeout(
    '/api/stt',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ audioHex, lang }),
    },
    TIMEOUT_HEAVY_MS,
  );

  if (!response.ok) {
    throw new Error(await parseErrorMessage(response, `Transcription failed (${response.status})`));
  }

  const data = (await response.json()) as { text?: unknown } | null;
  return typeof data?.text === 'string' ? data.text.trim() : '';
}
