import {
  extractPdfText,
  extractWithImageMarkers,
  replaceImageMarkers,
  InvalidPdfError,
} from '../services/pdfServices.js';
import { describeImage } from '../services/imageServices.js';

const MAX_IMAGES = 10;   // protects the Groq quota on image-heavy PDFs
const CONCURRENCY = 3;   // parallel Groq requests

function sendError(res, err) {
  if (err instanceof InvalidPdfError) {
    return res.status(400).json({ error: err.message });
  }
  console.error(err);
  res.status(500).json({ error: 'Could not read the PDF' });
}

// Multipart form fields arrive as strings (or an array if the field is repeated)
function parseReplacements(raw) {
  if (raw == null || raw === '') return undefined;
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw);                 // '["a","b"]' or '"a"'
    return Array.isArray(parsed) || typeof parsed === 'string' ? parsed : raw;
  } catch {
    return raw;                                     // plain text: use it for every marker
  }
}

// Runs fn on every item, at most `limit` at a time, keeping the original order
async function mapLimit(items, limit, fn) {
  const results = new Array(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  });
  await Promise.all(workers);
  return results;
}

export const uploadPdf = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file received' });
  }
  try {
    res.json(await extractPdfText(req.file.buffer));
  } catch (err) {
    sendError(res, err);
  }
};

export const analyse = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file received' });
  }
  try {
    const pages = await extractWithImageMarkers(req.file.buffer);

    const joined = pages.map(p => p.text).join('\n\n');
    const text = replaceImageMarkers(joined, parseReplacements(req.body.replacements));

    res.json({
      totalPages: pages.length,
      imageCount: pages.reduce((sum, p) => sum + p.imageCount, 0),
      ocrPages: pages.filter(p => p.needsOcr).map(p => p.page),
      text,
    });
  } catch (err) {
    sendError(res, err);
  }
};

// Extracts the text, describes each image with the vision service,
// and writes the descriptions where the #img markers are.
export const analyseWithDescriptions = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file received' });
  }
  try {
    const rawLanguage = req.body?.language ?? req.query?.language;
    const language =
      typeof rawLanguage === 'string' && rawLanguage.trim() ? rawLanguage.trim() : 'fr';

    const pages = await extractWithImageMarkers(req.file.buffer, { includeImages: true });

    // marker N in the joined text <-> images[N]
    const images = pages.flatMap(p => p.images);

    // one request per distinct image (a logo repeated on every page is described once)
    const cache = new Map();
    const describe = img => {
      if (img.key && cache.has(img.key)) return cache.get(img.key);
      const promise = describeImage({ buffer: img.png, language })
        .then(r => r.description)
        .catch(err => {
          console.error('Image description failed:', err?.message || err);
          return null;
        });
      if (img.key) cache.set(img.key, promise);
      return promise;
    };

    const descriptions = await mapLimit(images, CONCURRENCY, (img, i) =>
      img.png && i < MAX_IMAGES ? describe(img) : null
    );

    // null entries leave the #img marker untouched
    const replacements = descriptions.map(d => (d ? `[Image : ${d}]` : null));

    const joined = pages.map(p => p.text).join('\n\n');
    const text = replaceImageMarkers(joined, replacements);

    res.json({
      totalPages: pages.length,
      imageCount: images.length,
      describedCount: descriptions.filter(Boolean).length,
      ocrPages: pages.filter(p => p.needsOcr).map(p => p.page),
      text,
    });
  } catch (err) {
    sendError(res, err);
  }
};
