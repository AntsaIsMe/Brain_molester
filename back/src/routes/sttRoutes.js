
import { Router } from 'express';
import * as sttController from '../controllers/sttController.js';

const router = Router();

router.post('/', sttController.speechToText);

export default router;
    