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

function resolveLanguage(req) {
  const rawLanguage = req.body?.language ?? req.query?.language;
  const language =
    typeof rawLanguage === 'string' && rawLanguage.trim() ? rawLanguage.trim() : 'fr';
  const languageHint = LANGUAGE_LABELS[language]
    ? `${LANGUAGE_LABELS[language]} (${language})`
    : language;
  return { language, languageHint };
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
 * Describes an uploaded image in plain, color-free language via Groq Vision.
 */
export async function describeImage(req, res) {
  if (!req.file?.mimetype?.startsWith('image/')) {
    return res.status(400).json({ detail: 'Uploaded file must be an image.' });
  }

  const apiKey = (process.env.GROK_API || process.env.GROQ_API_KEY || '').trim();
  if (!apiKey) {
    return res.status(503).json({ detail: 'Groq API key is not configured.' });
  }

  let imageDataUrl;
  try {
    imageDataUrl = await normalizeImageToDataUrl(req.file.buffer);
  } catch {
    return res.status(400).json({ detail: 'Could not decode uploaded image.' });
  }

  const { language, languageHint } = resolveLanguage(req);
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
          {
            role: 'system',
            content: SYSTEM_PROMPT,
          },
          {
            role: 'user',
            content: [
              {
                type: 'text',
                text: `Langue de la réponse : ${languageHint}`,
              },
              {
                type: 'image_url',
                image_url: { url: imageDataUrl },
              },
            ],
          },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      console.error(`Groq API non-OK response (${response.status}):`, errorBody);
      return res.status(502).json({
        detail: `Groq API request failed with status ${response.status}.`,
      });
    }

    const data = await response.json();
    const description = data?.choices?.[0]?.message?.content?.trim();
    if (!description) {
      console.error('Groq API returned empty description payload.');
      return res.status(502).json({ detail: 'Groq API returned an empty description.' });
    }

    return res.json({
      description,
      language,
      model: data?.model || model,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      console.error('Groq API request timed out.');
      return res.status(504).json({ detail: 'Groq API request timed out.' });
    }
    console.error('Error calling Groq API:', err?.message || err);
    return res.status(502).json({ detail: 'Failed to communicate with Groq API.' });
  } finally {
    clearTimeout(timeoutId);
  }
}
