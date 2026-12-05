
    import { Router } from 'express';
    import * as imgdescriController from '../controllers/imgdescriController.js';

    const router = Router();

    router.get('/', imgdescriController.descriImg);
    router.post('/', imgdescriController.create);


    export default router;
    