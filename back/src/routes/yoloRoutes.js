import { Router } from 'express';
import { detectObjects } from '../controllers/yoloController.js';
import { uploadSingleImage } from '../middlewares/uploadImage.js';

const router = Router();

router.post('/detect', uploadSingleImage, detectObjects);

export default router;
