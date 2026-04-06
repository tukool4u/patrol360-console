import { Router } from 'express';
import { dashboardController } from '../controllers/dashboard.js';

const router = Router();

router.get('/health', (req, res) => dashboardController.health(req, res));
router.get('/business', (req, res) => dashboardController.business(req, res));

export default router;
