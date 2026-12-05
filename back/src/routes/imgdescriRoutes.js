import { Router } from 'express';
import { describeImage } from '../controllers/imgdescriController.js';
import { uploadSingleImage } from '../middlewares/uploadImage.js';

const router = Router();

router.post('/', uploadSingleImage, describeImage);

export default router;
