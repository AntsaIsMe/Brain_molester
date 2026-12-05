import { Router } from 'express';
import multer from 'multer';
import sharp from 'sharp';
import { detect } from './helper_methods/yolo_inference.js';
import { getAngleDirectionAndDistance } from './helper_methods/yolo_helpers.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    // Generous limit for webcam frames; keeps memory bounded.
    fileSize: 10 * 1024 * 1024,
  },
});

router.post('/detect', upload.single('file'), async (req, res) => {
  // Validate file presence and type
  if (!req.file) {
    return res.status(400).json({ detail: 'Uploaded file must be an image.' });
  }
  if (!req.file.mimetype || !req.file.mimetype.startsWith('image/')) {
    return res.status(400).json({ detail: 'Uploaded file must be an image.' });
  }

  try {
    const imageBuffer = req.file.buffer;

    // Get frame dimensions (used for angle/direction calculation)
    const meta = await sharp(imageBuffer).metadata();
    const frameWidth = meta.width;
    const frameHeight = meta.height; // kept for parity / potential future use
    if (!frameWidth || !frameHeight) {
      return res.status(400).json({ detail: 'Could not read image dimensions.' });
    }

    // Run inference (model is lazy-loaded inside detect())
    const rawDetections = await detect(imageBuffer, 0.5);

    // Parse inference results into the same shape as the Python backend
    const detections = [];
    for (const det of rawDetections) {
      const xyxy = det.box; // [xmin, ymin, xmax, ymax]
      const confidence = Number(det.confidence);
      const label = det.class;

      // Convert xyxy [xmin, ymin, xmax, ymax] to xywh [xmin, ymin, w, h] for helper function
      const [xmin, ymin, xmax, ymax] = xyxy;
      const w = xmax - xmin;
      const h = ymax - ymin;
      const bbox = [xmin, ymin, w, h];

      if (confidence > 0.5) {
        const { angle, distance, direction } = getAngleDirectionAndDistance(
          bbox,
          frameWidth,
          label,
        );
        detections.push({
          box: xyxy,
          confidence,
          class: label,
          angle,
          distance,
          direction,
        });
      }
    }

    return res.json({ predictions: detections });
  } catch (err) {
    console.error('500 error in /yolo/detect:', err);
    return res.status(500).json({ detail: `Failed to process image: ${err.message}` });
  }
});

export default router;
