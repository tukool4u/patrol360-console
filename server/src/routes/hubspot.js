import { Router } from 'express';
import { hubspotController } from '../controllers/hubspot.js';

const router = Router();

router.post('/sync/:patrolId', (req, res) => hubspotController.sync(req, res));

export default router;
