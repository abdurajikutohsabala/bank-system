import { Router } from 'express';
import { transfer } from '../controllers/transferController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.post('/', authenticate, transfer);

export default router;
