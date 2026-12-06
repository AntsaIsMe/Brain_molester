import { Router } from 'express';
import multer from 'multer';
import {
  uploadPdf,
  analyse,
  analyseWithDescriptions,
} from '../controllers/pdfController.js';

const router = Router();

// Keep the file in memory: the controllers read req.file.buffer
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
});

router.post('/upload', upload.single('file'), uploadPdf);
router.post('/analyse', upload.single('file'), analyse);
router.post('/analyse-with-descriptions', upload.single('file'), analyseWithDescriptions);

export default router;
