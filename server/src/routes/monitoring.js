import { Router } from 'express';
import { monitoring } from '../controllers/monitoring.js';

const router = Router();

router.get('/sms', (req, res) => monitoring.sms(req, res));
router.get('/voice', (req, res) => monitoring.voice(req, res));
router.get('/push', (req, res) => monitoring.push(req, res));

export default router;
