import sharp from 'sharp';

const GROQ_CHAT_COMPLETIONS_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_VISION_MODEL = 'qwen/qwen3.8-27b';
const REQUEST_TIMEOUT_MS = 30_000;

const LANGUAGE_LABELS = {
  fr: 'français',
  mg: 'malgache',
  en: 'anglais',
};

const SYSTEM_PROMPT = `Règles :

N'utilise AUCUNE couleur, ni expression qui en dépend (pas de « rouge », « sombre », « coloré », etc.). Décris plutôt formes, tailles, matières et positions.
Commence par l'essentiel : ce que montre l'image et où.
Indique la position des éléments avec des repères simples (à gauche, à droite, devant, derrière).
Pour les personnes : nombre, posture, geste, vêtements (sans couleur). Ne devine ni identité, ni âge exact.
Transcris tout texte visible important.
Signale uniquement ce qui est utile à la compréhension ou à la sécurité (obstacle, escalier, danger).
N'invente rien : si un détail est incertain, dis-le.
Phrases simples, sans fioritures.
Longueur : 1 à 3 phrases maximum, 50 mots au plus. Réponds uniquement par la description, dans la langue de l'utilisateur.`;

/**
 * Error carrying the HTTP status the controller should respond with.
 */
export class ImageServiceError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ImageServiceError';
    this.status = status;
  }
}

function buildLanguageHint(language) {
  return LANGUAGE_LABELS[language]
    ? `${LANGUAGE_LABELS[language]} (${language})`
    : language;
}

async function normalizeImageToDataUrl(buffer) {
  const jpegBuffer = await sharp(buffer)
    .rotate()
    .resize({ width: 1024, height: 1024, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 80 })
    .toBuffer();

  return `data:image/jpeg;base64,${jpegBuffer.toString('base64')}`;
}

/**
 * Describes an image in plain, color-free language via Groq Vision.
 *
 * @param {Object} params
 * @param {Buffer} params.buffer   Raw image bytes.
 * @param {string} [params.language='fr']  Response language code.
 * @returns {Promise<{ description: string, language: string, model: string }>}
 * @throws {ImageServiceError}
 */
export async function describeImage({ buffer, language = 'fr' }) {
  const apiKey = (process.env.GROK_API || process.env.GROQ_API_KEY || '').trim();
  if (!apiKey) {
    throw new ImageServiceError(503, 'Groq API key is not configured.');
  }

  let imageDataUrl;
  try {
    imageDataUrl = await normalizeImageToDataUrl(buffer);
  } catch {
    throw new ImageServiceError(400, 'Could not decode uploaded image.');
  }

  const model = (process.env.GROQ_VISION_MODEL || DEFAULT_VISION_MODEL).trim();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.2,
        max_completion_tokens: 200,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          {
            role: 'user',
            content: [
              { type: 'text', text: `Langue de la réponse : ${buildLanguageHint(language)}` },
              { type: 'image_url', image_url: { url: imageDataUrl } },
            ],
          },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      console.error(`Groq API non-OK response (${response.status}):`, errorBody);
      throw new ImageServiceError(
        502,
        `Groq API request failed with status ${response.status}.`
      );
    }

    const data = await response.json();
    const description = data?.choices?.[0]?.message?.content?.trim();
    if (!description) {
      console.error('Groq API returned empty description payload.');
      throw new ImageServiceError(502, 'Groq API returned an empty description.');
    }

    return { description, language, model: data?.model || model };
  } catch (err) {
    if (err instanceof ImageServiceError) throw err;
    if (err?.name === 'AbortError') {
      console.error('Groq API request timed out.');
      throw new ImageServiceError(504, 'Groq API request timed out.');
    }
    console.error('Error calling Groq API:', err?.message || err);
    throw new ImageServiceError(502, 'Failed to communicate with Groq API.');
  } finally {
    clearTimeout(timeoutId);
  }
}
