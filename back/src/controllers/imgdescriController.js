import { describeImage as describeImageService, ImageServiceError } from '../services/imageServices.js';

function resolveLanguage(req) {
  const rawLanguage = req.body?.language ?? req.query?.language;
  return typeof rawLanguage === 'string' && rawLanguage.trim()
    ? rawLanguage.trim()
    : 'fr';
}

/**
 * POST handler: validates the request, delegates to the service, maps errors to HTTP.
 */
export async function describeImage(req, res) {
  if (!req.file?.mimetype?.startsWith('image/')) {
    return res.status(400).json({ detail: 'Uploaded file must be an image.' });
  }

  try {
    const result = await describeImageService({
      buffer: req.file.buffer,
      language: resolveLanguage(req),
    });
    return res.json(result);
  } catch (err) {
    if (err instanceof ImageServiceError) {
      return res.status(err.status).json({ detail: err.message });
    }
    console.error('Unexpected error in describeImage:', err?.message || err);
    return res.status(500).json({ detail: 'Internal server error.' });
  }
}