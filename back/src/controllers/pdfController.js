import {
  extractPdfText,
  extractWithImageMarkers,
  replaceImageMarkers,
  InvalidPdfError,
} from '../services/pdfServices.js';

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