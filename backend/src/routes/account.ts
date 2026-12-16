import { Router } from 'express';
import { getBalance } from '../controllers/accountController';
import { authenticate } from '../middleware/auth';

const router = Router();

router.get('/balance', authenticate, getBalance);

export default router;
