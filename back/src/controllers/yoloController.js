import sharp from 'sharp';
import { detect } from '../services/yoloInference.js';
import { getAngleDirectionAndDistance } from '../services/yoloHelpers.js';

/**
 * Runs YOLO object detection on an uploaded image and returns spatial navigation cues.
 */
export async function detectObjects(req, res) {
  if (!req.file?.mimetype?.startsWith('image/')) {
    return res.status(400).json({ detail: 'Uploaded file must be an image.' });
  }

  try {
    const imageBuffer = req.file.buffer;

    const meta = await sharp(imageBuffer).metadata();
    const frameWidth = meta.width;
    const frameHeight = meta.height;
    if (!frameWidth || !frameHeight) {
      return res.status(400).json({ detail: 'Could not read image dimensions.' });
    }

    const rawDetections = await detect(imageBuffer, 0.5);

    const predictions = [];
    for (const det of rawDetections) {
      const xyxy = det.box;
      const confidence = Number(det.confidence);
      const label = det.class;

      const [xmin, ymin, xmax, ymax] = xyxy;
      const bbox = [xmin, ymin, xmax - xmin, ymax - ymin];

      if (confidence > 0.5) {
        const { angle, distance, direction } = getAngleDirectionAndDistance(
          bbox,
          frameWidth,
          label,
        );
        predictions.push({
          box: xyxy,
          confidence,
          class: label,
          angle,
          distance,
          direction,
        });
      }
    }

    return res.json({ predictions });
  } catch (err) {
    console.error('500 error in /yolo/detect:', err);
    return res.status(500).json({ detail: `Failed to process image: ${err.message}` });
  }
}
