import multer from 'multer';

const MAX_IMAGE_SIZE_BYTES = 10 * 1024 * 1024;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_IMAGE_SIZE_BYTES,
  },
});

/**
 * Parses a single multipart image upload under field "file" and rejects missing or non-image payloads.
 */
export function uploadSingleImage(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ detail: err.message || 'Invalid file upload.' });
    }
    if (!req.file?.mimetype?.startsWith('image/')) {
      return res.status(400).json({ detail: 'Uploaded file must be an image.' });
    }
    return next();
  });
}
