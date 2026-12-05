import { Router } from 'express';
import multer from 'multer';
import { uploadPdf, analyse } from '../controller/pdfController.js';  // check: controller or controllers?

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB
});

const router = Router();

router.post('/', upload.single('pdf'), uploadPdf);
router.post('/analyse', upload.single('pdf'), analyse);

export default router;