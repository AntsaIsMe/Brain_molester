
    import { Router } from 'express';
    import * as pdfController from '../controllers/pdfController.js';

    const router = Router();
    router.post('/', pdfController.analyse);
    export default router;
    