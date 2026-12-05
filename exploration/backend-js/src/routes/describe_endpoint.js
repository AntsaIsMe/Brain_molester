import { Router } from 'express';
import multer from 'multer';
import { describeImage } from '../controllers/describe_controller.js';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024,
  },
});

function uploadSingleImage(req, res, next) {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ detail: err.message || 'Invalid file upload.' });
    }
    return next();
  });
}

router.post('/', uploadSingleImage, describeImage);

export default router;
